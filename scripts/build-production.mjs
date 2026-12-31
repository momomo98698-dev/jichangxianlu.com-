#!/usr/bin/env node
/**
 * 正式构建闸门（build:production）：
 * 与私有预览物理分离。先核查审核版本（未过期）与获准清单；无明确人工授权绝不产出可直接上线的正式部署包。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const approvalPath = path.resolve(ROOT, 'private/reports/RELEASE-APPROVAL.json');

export function validateReleaseApproval(approval, nowDateStr = '2026-12-31') {
  if (!approval || typeof approval !== 'object') {
    return { approved: false, reason: '缺少正式发布审核单（RELEASE-APPROVAL.json）' };
  }
  if (approval.status !== 'APPROVED') {
    return { approved: false, reason: `当前审核状态为 ${approval.status || 'UNSET'}，尚未获得人工正式上线批准` };
  }
  if (!approval.approvalVersion || !approval.approvedBy) {
    return { approved: false, reason: '缺少审核版本号或人工审批人签名' };
  }
  if (!approval.expiresOn || approval.expiresOn < nowDateStr) {
    return { approved: false, reason: `审核版本已过期（expiresOn=${approval.expiresOn || 'none'} < ${nowDateStr}），严禁沿用过期审核版本` };
  }
  if (!Array.isArray(approval.approvedPaths) || approval.approvedPaths.length === 0) {
    return { approved: false, reason: '获准发布清单为空' };
  }
  return { approved: true, reason: 'OK' };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let approval = null;
  if (fs.existsSync(approvalPath)) {
    approval = JSON.parse(fs.readFileSync(approvalPath, 'utf8'));
  } else {
    // Write explicit pending human review template
    approval = {
      siteId: 'jichangxianlu',
      domain: 'jichangxianlu.com',
      status: 'NEEDS_HUMAN_REVIEW',
      approvalVersion: 'V5.0-PENDING',
      approvedBy: null,
      expiresOn: '2026-12-30',
      sitePromoAuthorized: false,
      approvedPaths: [],
      note: '未经项目方人工审核签署前，build:production 严禁生成可直接上线部署包。',
    };
    fs.mkdirSync(path.dirname(approvalPath), { recursive: true });
    fs.writeFileSync(approvalPath, JSON.stringify(approval, null, 2) + '\n', 'utf8');
  }

  const check = validateReleaseApproval(approval);
  console.log(JSON.stringify({
    command: 'build:production',
    status: check.approved ? 'READY' : 'BLOCKED',
    ...check,
  }, null, 2));

  if (!check.approved) {
    process.exit(2);
  }
}
