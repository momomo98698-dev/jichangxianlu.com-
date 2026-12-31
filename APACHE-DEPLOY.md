# APACHE-DEPLOY｜Apache 2.4+ 静态部署与回退操作手册

> **验证状态标注**：`NOT_RUN`（当前交付环境为本地开发机，无真实线上 Apache 2.4+ 服务器，因此以下配置未经线上实机验证；严禁伪造服务器验收结果。）

## 一、部署产物与配置文件

- **静态产物目录**：执行获批准的构建后生成的 `docs/.vitepress/dist/` 全部内容上传至虚拟主机站点根目录（如 `/var/www/jichangxianlu.com/public_html/`）。
- **随附 `.htaccess` 模板**：仓库已准备 [`deploy/apache/.htaccess`](deploy/apache/.htaccess)，部署时复制到站点根目录并按环境复核后启用。

## 二、上线前 14 项 Apache 核对清单

1. **目录首页（DirectoryIndex）**：确认 `DirectoryIndex index.html` 与 `Options -Indexes` 生效，访问 `/topics/dedicated/` 自动返回 `topics/dedicated/index.html` 且不暴露目录列表。
2. **深层 URL 直接访问与刷新**：直接请求 `/guides/airport-lines/`、`/brands/guangsuyun/`、`/clients/clash-verge-rev/` 并刷新，均返回 HTTP `200`。
3. **真实 404**：配置 `ErrorDocument 404 /404.html`，请求任意不存在路径须返回真实 HTTP `404` 状态码与本站中文 404 页面（且该页带 `noindex, nofollow`）。
4. **HTTPS 与规范域名**：仅在申请并绑定有效 SSL 证书且获得正式上线授权后，取消 `.htaccess` 中 `RewriteCond %{HTTPS}` 与 `HTTP_HOST` 注释。
5. **单跳 301 规范重定向**：验证 `http://www.jichangxianlu.com/...` → `https://jichangxianlu.com/...` 最多一次 301 跳转，杜绝多跳链路。
6. **静态资源与长缓存**：`/assets/*` 哈希文件设置 1 年不可变缓存，`/images/*` 与 `/icons/*` 设置 30 天缓存。
7. **字体策略**：本站使用系统宋体/无衬线字体回退，无第三方远程字体依赖；若未来自托管 `.woff2` 字体，已预设 `AddType font/woff2 .woff2`。
8. **Pagefind 检索资源与 WASM MIME**：已声明 `AddType application/wasm .wasm`，部署后须验证 `/pagefind/pagefind.js` 与 `.wasm` 响应头为正确 MIME 且可正常搜索。
9. **Gzip / Deflate 压缩**：确认已启用 `mod_deflate` 对 HTML/CSS/JS/JSON/XML/SVG/WASM 启用传输压缩。
10. **Sitemap 与 robots.txt 缓存**：`sitemap.xml` 与 `rss.xml` 设置 `max-age=0, must-revalidate`；`robots.txt` 设置 `max-age=300`；正式上线时确认 `robots.txt` 为 `Allow: /` 且无 `X-Robots-Tag: noindex`。
11. **AllowOverride 权限**：主站点配置 `<Directory>` 中至少开启 `AllowOverride FileInfo Indexes Options`（或将 `.htaccess` 规则直接合入 VirtualHost 提升性能）。
12. **所需 Apache 模块**：`mod_rewrite`、`mod_headers`、`mod_mime`、`mod_deflate`、`mod_expires`、`mod_dir`。
13. **安全响应头**：`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy`。
14. **Cloudflare Pages 备选兼容**：仓库同时保留 `.node-version`（`22`）与 `docs/public/_headers`，可零配置构建输出 `docs/.vitepress/dist`。

## 三、配置异常快速回退方法

1. 若 `.htaccess` 引发 HTTP `500`（多因主机未启用 `mod_headers` 或禁用 `Options`），立即将根目录 `.htaccess` 重命名为 `.htaccess.bak` 即可恢复基础 HTML 访问；
2. 通过 `apachectl configtest` 与站点 `error.log` 定位不支持的指令后，逐块启用对应 `<IfModule>` 段落；
3. 若需整站回退到上一静态版本，采用目录软链接原子切换（`ln -sfn releases/<prev-sha> current && systemctl reload apache2`）。
