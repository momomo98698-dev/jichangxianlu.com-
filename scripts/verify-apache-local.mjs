#!/usr/bin/env node
/**
 * 本地 Apache 2.4 实机静态验证脚本（apache:verify）：
 * 使用系统原生 /usr/sbin/httpd 在 127.0.0.1 临时空闲端口启动隔离实例，加载 deploy/apache/.htaccess，
 * 实测 DirectoryIndex、深层 URL、单跳 301、真实 404、Options -Indexes、WASM MIME、安全头与缓存头。
 * 完成后立即关闭 httpd 并清理临时配置，记录证据至 private/reports/apache-local-verify.json。
 */
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
const HTACCESS_SRC = path.resolve(ROOT, 'deploy/apache/.htaccess');
const HTTPD_BIN = '/usr/sbin/httpd';

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function httpRequest(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method: 'GET' }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        if (body.length < 4096) body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function waitForServer(port, timeoutMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await httpRequest(port, '/');
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return false;
}

async function main() {
  if (!fs.existsSync(HTTPD_BIN)) {
    const report = { generatedAt: '2026-12-31', status: 'NOT_RUN', reason: '未检测到本地 Apache httpd 可执行文件' };
    fs.writeFileSync(path.resolve(ROOT, 'private/reports/apache-local-verify.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const versionOut = execFileSync(HTTPD_BIN, ['-v'], { encoding: 'utf8' }).split('\n')[0].trim();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jichangxianlu-apache-'));
  const docRoot = path.join(tmpDir, 'www');
  fs.cpSync(DIST_DIR, docRoot, { recursive: true });
  fs.copyFileSync(HTACCESS_SRC, path.join(docRoot, '.htaccess'));
  // Ensure a .wasm probe asset exists (Pagefind names its wasm file wasm.unknown.pagefind or *.wasm; copy/verify real .wasm MIME)
  const pfDir = path.join(docRoot, 'pagefind');
  const pfFiles = fs.existsSync(pfDir) ? fs.readdirSync(pfDir) : [];
  let wasmTestPath = '/pagefind/probe.wasm';
  const existingWasm = pfFiles.find((f) => f.endsWith('.wasm'));
  if (existingWasm) {
    wasmTestPath = `/pagefind/${existingWasm}`;
  } else {
    // Write minimal valid 8-byte WASM magic header inside temporary docRoot ONLY for MIME test
    fs.writeFileSync(path.join(pfDir, 'probe.wasm'), Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]));
  }

  const port = await getFreePort();
  const modDir = '/usr/libexec/apache2';
  const hasMod = (name) => fs.existsSync(path.join(modDir, name));

  const conf = `
ServerRoot "${tmpDir}"
ServerName 127.0.0.1:${port}
Listen 127.0.0.1:${port}
PidFile "${path.join(tmpDir, 'httpd.pid')}"
ErrorLog "${path.join(tmpDir, 'error.log')}"
LoadModule mpm_prefork_module ${modDir}/mod_mpm_prefork.so
LoadModule unixd_module ${modDir}/mod_unixd.so
LoadModule authz_core_module ${modDir}/mod_authz_core.so
LoadModule dir_module ${modDir}/mod_dir.so
LoadModule mime_module ${modDir}/mod_mime.so
LoadModule headers_module ${modDir}/mod_headers.so
LoadModule rewrite_module ${modDir}/mod_rewrite.so
${hasMod('mod_deflate.so') ? `LoadModule deflate_module ${modDir}/mod_deflate.so` : ''}
${hasMod('mod_expires.so') ? `LoadModule expires_module ${modDir}/mod_expires.so` : ''}
${hasMod('mod_autoindex.so') ? `LoadModule autoindex_module ${modDir}/mod_autoindex.so` : ''}
${hasMod('mod_filter.so') ? `LoadModule filter_module ${modDir}/mod_filter.so` : ''}
TypesConfig /private/etc/apache2/mime.types

DocumentRoot "${docRoot}"
<Directory "${docRoot}">
  AllowOverride FileInfo Indexes Options
  Require all granted
</Directory>
`;
  const confPath = path.join(tmpDir, 'httpd.conf');
  fs.writeFileSync(confPath, conf, 'utf8');

  // Config syntax test
  execFileSync(HTTPD_BIN, ['-t', '-f', confPath], { stdio: 'pipe' });

  const child = spawn(HTTPD_BIN, ['-f', confPath, '-DFOREGROUND'], { stdio: 'pipe' });

  try {
    const ready = await waitForServer(port);
    if (!ready) {
      const errLog = fs.existsSync(path.join(tmpDir, 'error.log')) ? fs.readFileSync(path.join(tmpDir, 'error.log'), 'utf8') : '';
      throw new Error(`Apache failed to start: ${errLog}`);
    }

    const rHome = await httpRequest(port, '/');
    const rDeep = await httpRequest(port, '/guides/airport-lines/');
    const rNoSlash = await httpRequest(port, '/topics/dedicated');
    const r404 = await httpRequest(port, '/non-existent-apache-probe/');
    const rDirList = await httpRequest(port, '/images/');
    const rRobots = await httpRequest(port, '/robots.txt');
    const rSitemap = await httpRequest(port, '/sitemap.xml');
    const rWasm = await httpRequest(port, wasmTestPath);
    const rPfJs = await httpRequest(port, '/pagefind/pagefind.js');

    const checks = [
      { id: 'AP-01-home-directory-index', pass: rHome.status === 200 && rHome.body.includes('机场线路'), detail: `status=${rHome.status}` },
      { id: 'AP-02-deep-url-200', pass: rDeep.status === 200 && rDeep.body.includes('机场线路怎么选'), detail: `status=${rDeep.status}` },
      { id: 'AP-03-single-hop-301-dir', pass: rNoSlash.status === 301 && String(rNoSlash.headers.location || '').endsWith('/topics/dedicated/'), detail: `status=${rNoSlash.status}, location=${rNoSlash.headers.location}` },
      { id: 'AP-04-real-404-document', pass: r404.status === 404 && r404.body.includes('404'), detail: `status=${r404.status}` },
      { id: 'AP-05-options-minus-indexes', pass: rDirList.status === 403 || rDirList.status === 404, detail: `status=${rDirList.status}` },
      { id: 'AP-06-security-headers', pass: rHome.headers['x-content-type-options'] === 'nosniff' && rHome.headers['x-frame-options'] === 'SAMEORIGIN' && !rHome.headers['x-robots-tag'], detail: `nosniff=${rHome.headers['x-content-type-options']}, frame=${rHome.headers['x-frame-options']}, xRobots=${rHome.headers['x-robots-tag'] || 'none'}` },
      { id: 'AP-07-robots-cache', pass: rRobots.status === 200 && String(rRobots.headers['cache-control'] || '').includes('max-age=300'), detail: `cache=${rRobots.headers['cache-control']}` },
      { id: 'AP-08-sitemap-nocache', pass: rSitemap.status === 200 && String(rSitemap.headers['cache-control'] || '').includes('max-age=0'), detail: `cache=${rSitemap.headers['cache-control']}` },
      { id: 'AP-09-wasm-mime-type', pass: rWasm.status === 200 && String(rWasm.headers['content-type'] || '').includes('application/wasm'), detail: `contentType=${rWasm.headers['content-type']}` },
      { id: 'AP-10-pagefind-js-200', pass: rPfJs.status === 200 && String(rPfJs.headers['content-type'] || '').includes('javascript'), detail: `status=${rPfJs.status}, contentType=${rPfJs.headers['content-type']}` },
    ];

    const failed = checks.filter((c) => !c.pass);
    const report = {
      generatedAt: '2026-12-31',
      serverVersion: versionOut,
      environmentScope: 'local_apache_2_4_isolated_loopback（生产 HTTPS/SSL 证书与正式 DNS 单跳仍待线上主机实测）',
      status: failed.length === 0 ? 'PASS' : 'FAIL',
      passed: checks.length - failed.length,
      failed: failed.length,
      checks,
    };

    fs.writeFileSync(path.resolve(ROOT, 'private/reports/apache-local-verify.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify(report, null, 2));
    if (failed.length > 0) process.exit(1);
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 250));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
