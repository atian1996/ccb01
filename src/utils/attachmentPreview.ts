export type AttachmentPreviewCategory = 'image' | 'document' | 'video' | 'unsupported';

export interface PreviewableAttachmentMeta {
  name: string;
  ext?: string;
  sizeLabel?: string;
  uploadedAt?: string;
  fileUrl?: string;
  slotLabel?: string;
  teamName?: string;
  university?: string;
  workTitle?: string;
  workSummary?: string;
  workInnovation?: string;
  propositionDirection?: string;
  kind?: 'work_attachment' | 'proof_document';
  extraLines?: string[];
  workCode?: string;
  workVersion?: string;
}

export interface DocumentWatermarkContext {
  userAccount: string;
  userName: string;
  stageLabel: string;
  workCode: string;
  openedAt: string;
  watermarkText: string;
  watermarkParts?: { label: string; value: string }[];
}

const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']);
const DOCUMENT_EXTS = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'md',
]);
const VIDEO_EXTS = new Set(['mp4', 'mov', 'mkv', 'avi', 'webm']);

export function resolveAttachmentExt(name: string, ext?: string): string {
  const cleanExt = (ext || '').trim().toLowerCase().replace(/^\./, '');
  if (cleanExt) return cleanExt;
  const parts = (name || '').trim().toLowerCase().split('.');
  if (parts.length > 1) {
    return parts[parts.length - 1] || '';
  }
  return '';
}

export function getAttachmentPreviewCategory(
  name: string,
  ext?: string
): AttachmentPreviewCategory {
  const resolved = resolveAttachmentExt(name, ext);
  if (IMAGE_EXTS.has(resolved)) return 'image';
  if (DOCUMENT_EXTS.has(resolved)) return 'document';
  if (VIDEO_EXTS.has(resolved)) return 'video';
  return 'unsupported';
}

export function isPreviewableAttachment(name: string, ext?: string): boolean {
  return getAttachmentPreviewCategory(name, ext) !== 'unsupported';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(raw: string): string {
  return escapeHtml(raw);
}

/**
 * 为未附带本地真实文件 Blob 的演示图片生成高清矢量预览图（SVG Data URI）
 */
export function buildMockPreviewImageDataUrl(meta: PreviewableAttachmentMeta): string {
  const isProof =
    meta.kind === 'proof_document' ||
    /证明|成绩单|公章|公函|推荐|盖章|证书|授权/.test(meta.name);
  const titleText = escapeXml(meta.name.slice(0, 44));
  const univText = escapeXml(meta.university || '全国高等学校网络安全竞赛参赛高校');
  const teamText = escapeXml(meta.teamName || '参赛代表队');
  const workText = escapeXml((meta.workTitle || '网络安全创新作品方案').slice(0, 38));
  const timeText = escapeXml(meta.uploadedAt || '2026-10-27 16:00:00');
  const extUpper = escapeXml(resolveAttachmentExt(meta.name, meta.ext).toUpperCase() || 'IMG');

  if (isProof) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="680" viewBox="0 0 960 680" fill="none">
      <rect width="960" height="680" fill="#F1F5F9"/>
      <rect x="64" y="40" width="832" height="600" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="92" y="68" width="776" height="544" rx="10" fill="none" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="6 4"/>
      <rect x="92" y="68" width="776" height="84" rx="8" fill="#F8FAFC"/>
      <text x="480" y="108" text-anchor="middle" fill="#0F172A" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="24" font-weight="800">${univText} · 官方核验证明扫描件</text>
      <text x="480" y="136" text-anchor="middle" fill="#64748B" font-family="ui-monospace, Menlo, monospace" font-size="13">FILE: ${titleText} · FORMAT: ${extUpper}</text>
      <line x1="120" y1="176" x2="840" y2="176" stroke="#0284C7" stroke-width="2"/>
      <text x="128" y="220" fill="#334155" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">一、核验主体与材料摘要</text>
      <rect x="128" y="238" width="704" height="176" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>
      <text x="152" y="274" fill="#475569" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="15">申报高校 / 机构：<tspan fill="#0F172A" font-weight="700">${univText}</tspan></text>
      <text x="152" y="308" fill="#475569" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="15">关联参赛队伍：<tspan fill="#0369A1" font-weight="700">${teamText}</tspan></text>
      <text x="152" y="342" fill="#475569" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="15">材料 / 作品说明：<tspan fill="#0F172A">${workText}</tspan></text>
      <text x="152" y="376" fill="#475569" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="15">上传归档时间：<tspan fill="#334155" font-family="ui-monospace, monospace">${timeText}</tspan></text>
      <text x="128" y="454" fill="#334155" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">二、电子核验结果</text>
      <rect x="128" y="472" width="440" height="96" rx="10" fill="#ECFDF5" stroke="#A7F3D0"/>
      <text x="152" y="508" fill="#065F46" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="15" font-weight="700">✓ 扫描件清晰度与签名盖章核验通过</text>
      <text x="152" y="538" fill="#047857" font-family="ui-monospace, Menlo, monospace" font-size="12">SHA-256: 9F86D081884C7D659A2FEAA0C55AD015</text>
      <g transform="translate(715, 495) rotate(-12)">
        <circle cx="0" cy="0" r="66" fill="none" stroke="#DC2626" stroke-width="4" stroke-opacity="0.78"/>
        <circle cx="0" cy="0" r="58" fill="none" stroke="#DC2626" stroke-width="1.5" stroke-opacity="0.68"/>
        <text x="0" y="-12" text-anchor="middle" fill="#DC2626" fill-opacity="0.85" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13" font-weight="800">高校竞赛管理部门</text>
        <text x="0" y="14" text-anchor="middle" fill="#DC2626" fill-opacity="0.85" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="800">审核专用章</text>
        <text x="0" y="36" text-anchor="middle" fill="#DC2626" fill-opacity="0.75" font-family="ui-monospace, monospace" font-size="10">2026-VERIFIED</text>
      </g>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="680" viewBox="0 0 1080 680" fill="none">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1080" y2="680" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="680" fill="url(#bg)"/>
    <g stroke="#38BDF8" stroke-opacity="0.12" stroke-width="1">
      <line x1="0" y1="120" x2="1080" y2="120"/>
      <line x1="0" y1="240" x2="1080" y2="240"/>
      <line x1="0" y1="360" x2="1080" y2="360"/>
      <line x1="0" y1="480" x2="1080" y2="480"/>
      <line x1="180" y1="0" x2="180" y2="680"/>
      <line x1="360" y1="0" x2="360" y2="680"/>
      <line x1="540" y1="0" x2="540" y2="680"/>
      <line x1="720" y1="0" x2="720" y2="680"/>
      <line x1="900" y1="0" x2="900" y2="680"/>
    </g>
    <rect x="52" y="42" width="976" height="72" rx="12" fill="#0B1324" stroke="#334155"/>
    <text x="80" y="76" fill="#F8FAFC" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="20" font-weight="800">${titleText}</text>
    <text x="80" y="100" fill="#94A3B8" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">${univText} · ${teamText} · ${workText}</text>
    <rect x="930" y="60" width="74" height="32" rx="8" fill="#0284C7"/>
    <text x="967" y="81" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, monospace" font-size="13" font-weight="700">${extUpper}</text>

    <rect x="76" y="160" width="260" height="170" rx="14" fill="#0F2942" stroke="#38BDF8" stroke-width="2"/>
    <text x="206" y="216" text-anchor="middle" fill="#38BDF8" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">接入与策略决策层</text>
    <text x="206" y="250" text-anchor="middle" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">零信任身份鉴权 / 流量清洗</text>
    <text x="206" y="280" text-anchor="middle" fill="#94A3B8" font-family="ui-monospace, monospace" font-size="12">Latency &lt; 8.5 ms</text>

    <line x1="336" y1="245" x2="404" y2="245" stroke="#38BDF8" stroke-width="3" stroke-dasharray="6 4"/>
    <rect x="410" y="160" width="260" height="170" rx="14" fill="#0F2942" stroke="#10B981" stroke-width="2"/>
    <text x="540" y="216" text-anchor="middle" fill="#34D399" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">核心检测与内生安全引擎</text>
    <text x="540" y="250" text-anchor="middle" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">可信执行环境 / 污点隔离沙箱</text>
    <text x="540" y="280" text-anchor="middle" fill="#94A3B8" font-family="ui-monospace, monospace" font-size="12">Detection Rate 99.2%</text>

    <line x1="670" y1="245" x2="738" y2="245" stroke="#34D399" stroke-width="3" stroke-dasharray="6 4"/>
    <rect x="744" y="160" width="260" height="170" rx="14" fill="#0F2942" stroke="#818CF8" stroke-width="2"/>
    <text x="874" y="216" text-anchor="middle" fill="#A5B4FC" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">审计存证与态势大屏</text>
    <text x="874" y="250" text-anchor="middle" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">全链路溯源 / 自动化合规报告</text>
    <text x="874" y="280" text-anchor="middle" fill="#94A3B8" font-family="ui-monospace, monospace" font-size="12">Throughput 4,200 QPS</text>

    <rect x="76" y="380" width="928" height="236" rx="14" fill="#0B1324" stroke="#334155" stroke-width="1.5"/>
    <text x="108" y="422" fill="#E2E8F0" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="16" font-weight="700">实测对比指标与架构验证示意</text>
    <rect x="108" y="452" width="260" height="128" rx="10" fill="#132238" stroke="#1E3A5F"/>
    <text x="132" y="492" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="28" font-weight="800">99.2%</text>
    <text x="132" y="528" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">异常威胁拦截准确率</text>
    <rect x="410" y="452" width="260" height="128" rx="10" fill="#132238" stroke="#1E3A5F"/>
    <text x="434" y="492" fill="#34D399" font-family="ui-monospace, monospace" font-size="28" font-weight="800">1.8%</text>
    <text x="434" y="528" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">系统附加性能损耗</text>
    <rect x="712" y="452" width="260" height="128" rx="10" fill="#132238" stroke="#1E3A5F"/>
    <text x="736" y="492" fill="#A5B4FC" font-family="ui-monospace, monospace" font-size="28" font-weight="800">72h</text>
    <text x="736" y="528" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">连续高压稳定运行验证</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildWatermarkNoticeHtml(watermarkCtx?: DocumentWatermarkContext): string {
  if (!watermarkCtx) return '';
  const parts = watermarkCtx.watermarkParts || [];
  const textHtml =
    parts.length > 0
      ? `已启用动态防泄密水印：${parts
          .map((p) => `${escapeHtml(p.label)} <strong>${escapeHtml(p.value)}</strong>`)
          .join(' · ')}`
      : watermarkCtx.watermarkText
      ? `已启用动态防泄密水印：<strong>${escapeHtml(watermarkCtx.watermarkText)}</strong>`
      : '当前安全策略未勾选水印展示字段，已按策略关闭预览水印叠加';
  return `<div class="wm-notice"><span>🛡️ ${textHtml}</span><span class="wm-hint">请勿截屏、外传评审材料</span></div>`;
}

function buildWatermarkOverlayHtml(watermarkCtx?: DocumentWatermarkContext): string {
  if (!watermarkCtx || !watermarkCtx.watermarkText) return '';
  const primary = escapeHtml(watermarkCtx.watermarkText);
  const secondary = escapeHtml(`${watermarkCtx.userName} · ${watermarkCtx.stageLabel}专用预览水印`);
  const tiles = Array.from({ length: 12 })
    .map(
      () =>
        `<div class="wm-tile"><span class="wm-primary">${primary}</span><span class="wm-secondary">${secondary}</span></div>`
    )
    .join('');
  return `<div class="wm-overlay" aria-hidden="true"><div class="wm-grid">${tiles}</div></div>`;
}

const WATERMARK_SHARED_CSS = `
    .wm-notice { background: #f0f9ff; border-bottom: 1px solid #bae6fd; color: #0369a1; padding: 8px 24px; font-size: 11px; font-weight: 600; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .wm-notice strong { font-family: ui-monospace, monospace; }
    .wm-hint { color: #64748b; font-weight: 500; }
    .wm-overlay { position: fixed; inset: 0; z-index: 9999; pointer-events: none; user-select: none; overflow: hidden; }
    .wm-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 56px 32px; width: 135%; height: 135%; margin-left: -12%; margin-top: -8%; transform: rotate(-22deg); align-items: center; justify-items: center; }
    .wm-tile { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .wm-primary { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; color: rgba(30, 41, 59, 0.18); white-space: nowrap; letter-spacing: 0.4px; }
    .wm-secondary { font-size: 11px; font-weight: 600; color: rgba(51, 65, 85, 0.14); margin-top: 3px; white-space: nowrap; }
`;

/**
 * 构建 PDF / 文档类型（PDF、Word、PPT、Excel、Markdown、TXT）的新窗口预览 HTML 文档
 */
function buildDocumentPreviewHtml(
  meta: PreviewableAttachmentMeta,
  watermarkCtx?: DocumentWatermarkContext
): string {
  const ext = resolveAttachmentExt(meta.name, meta.ext);
  const extUpper = escapeHtml((ext || 'DOC').toUpperCase());
  const safeName = escapeHtml(meta.name);
  const safeSize = escapeHtml(meta.sizeLabel || '—');
  const safeTime = escapeHtml(meta.uploadedAt || '2026-10-27 16:00:00');
  const safeUniv = escapeHtml(meta.university || '参赛高校');
  const safeTeam = escapeHtml(meta.teamName || '参赛团队');
  const safeWorkTitle = escapeHtml(meta.workTitle || meta.name);
  const safeDirection = escapeHtml(meta.propositionDirection || '自由作品赛 / 综合创新方向');
  const safeSummary = escapeHtml(
    meta.workSummary ||
      '该附件已完成平台规范化电子归档及完整性核验，支持在线审阅、章节浏览与打印留存。'
  );
  const innovationLines = (meta.workInnovation || '1. 面向实际业务痛点构建安全架构；\n2. 具备可验证原型系统与性能测试报告。')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  const isProof =
    meta.kind === 'proof_document' ||
    /证明|成绩单|公章|公函|推荐|盖章|证书|授权/.test(meta.name);
  const isSlides = ext === 'ppt' || ext === 'pptx';
  const isSheet = ext === 'xls' || ext === 'xlsx' || ext === 'csv';

  const extraItemsHtml = (meta.extraLines || [])
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  const bodySection = isProof
    ? `
      <div class="doc-sheet">
        <div class="proof-banner">
          <div class="tag">官方核验归档件 · ${extUpper}</div>
          <h1>${safeUniv} · 赛事晋级推荐与成绩证明材料</h1>
          <p class="meta">文件名称：${safeName} ｜ 大小：${safeSize} ｜ 归档时间：${safeTime}</p>
        </div>
        <div class="section">
          <h2>一、申报单位与材料信息</h2>
          <table class="info-table">
            <tr><th>申报高校</th><td>${safeUniv}</td><th>材料类型</th><td>${escapeHtml(meta.slotLabel || '校赛成绩单及公章证明')}</td></tr>
            <tr><th>关联队伍</th><td>${safeTeam}</td><th>上传时间</th><td>${safeTime}</td></tr>
            <tr><th>完整性摘要</th><td colspan="3"><code>SHA-256: 9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822CD15D6C15B0F00A08</code></td></tr>
          </table>
        </div>
        ${
          extraItemsHtml
            ? `<div class="section"><h2>二、申报名单明细核验</h2><ul class="list">${extraItemsHtml}</ul></div>`
            : ''
        }
        <div class="section seal-row">
          <div class="verify-box">
            <strong>核验说明</strong>
            <p>本文件由高校竞赛管理部门经校内选拔及成绩复核后上传提交，已包含校赛评审结果、排序名次及院系/教务签章确认页，供组委会秘书处初审查验。</p>
          </div>
          <div class="seal">
            <div class="seal-inner">
              <span>${safeUniv}</span>
              <strong>竞赛审核专用章</strong>
              <small>2026-VERIFIED</small>
            </div>
          </div>
        </div>
      </div>`
    : isSlides
    ? `
      <div class="slides-stack">
        <div class="slide cover-slide">
          <div class="slide-badge">SLIDE 01 / 03 · 封面页</div>
          <h1>${safeWorkTitle}</h1>
          <p class="slide-sub">${safeTeam}（${safeUniv}）· ${safeDirection}</p>
          <p class="slide-meta">演示文稿：${safeName}（${safeSize}）</p>
        </div>
        <div class="slide">
          <div class="slide-badge">SLIDE 02 / 03 · 方案概述与创新亮点</div>
          <h2>核心设计思路与创新突破</h2>
          <p class="para">${safeSummary}</p>
          <ul class="list">${innovationLines}</ul>
        </div>
        <div class="slide">
          <div class="slide-badge">SLIDE 03 / 03 · 实验评测与答辩要点</div>
          <h2>系统原型验证与答辩汇报提纲</h2>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-val">99.2%</div><div class="kpi-lbl">关键安全检测准确率</div></div>
            <div class="kpi"><div class="kpi-val">&lt; 15ms</div><div class="kpi-lbl">端到端处理附加延迟</div></div>
            <div class="kpi"><div class="kpi-val">100%</div><div class="kpi-lbl">核心模块开源可复现</div></div>
          </div>
        </div>
      </div>`
    : isSheet
    ? `
      <div class="doc-sheet">
        <div class="doc-header">
          <div class="tag">${extUpper} 数据表格预览</div>
          <h1>${safeName}</h1>
          <p class="meta">所属队伍：${safeTeam}（${safeUniv}） ｜ 文件大小：${safeSize} ｜ 上传时间：${safeTime}</p>
        </div>
        <div class="section">
          <h2>结构化数据预览（示例核验视图）</h2>
          <table class="info-table">
            <thead>
              <tr><th>序号</th><th>项目 / 指标名称</th><th>所属队伍</th><th>所属高校</th><th>核验状态</th></tr>
            </thead>
            <tbody>
              <tr><td>1</td><td>${safeWorkTitle}</td><td>${safeTeam}</td><td>${safeUniv}</td><td>已归档核验</td></tr>
              <tr><td>2</td><td>赛道与方向归属</td><td>${safeDirection}</td><td>${safeUniv}</td><td>数据一致</td></tr>
              <tr><td>3</td><td>文档上传完整性</td><td>${safeName}</td><td>${safeSize}</td><td>校验通过</td></tr>
            </tbody>
          </table>
        </div>
      </div>`
    : `
      <div class="doc-sheet">
        <div class="doc-header">
          <div class="tag">${extUpper} 在线文档预览 · ${escapeHtml(meta.slotLabel || '作品附件')}</div>
          <h1>${safeWorkTitle}</h1>
          <p class="meta">申报队伍：${safeTeam}（${safeUniv}） ｜ 赛道方向：${safeDirection}</p>
          <p class="meta">文件名：${safeName} ｜ 文件大小：${safeSize} ｜ 上传时间：${safeTime}</p>
        </div>
        <div class="section">
          <h2>第一章 作品概述与设计背景</h2>
          <p class="para">${safeSummary}</p>
        </div>
        <div class="section">
          <h2>第二章 核心技术创新点</h2>
          <ul class="list">${innovationLines}</ul>
        </div>
        <div class="section">
          <h2>第三章 系统架构与评测验证要点</h2>
          <p class="para">本文档详细阐述了系统的总体安全架构设计、核心模块实现细节、实验环境部署方式及对比评测结果。审核专家与管理人员可结合演示视频与源代码包进行综合审阅。</p>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-val">完整</div><div class="kpi-lbl">架构与接口规范</div></div>
            <div class="kpi"><div class="kpi-val">可复现</div><div class="kpi-lbl">实验环境与脚本</div></div>
            <div class="kpi"><div class="kpi-val">已校验</div><div class="kpi-lbl">材料规范性检查</div></div>
          </div>
        </div>
      </div>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} - 在线预览</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; background: #eef2f6; color: #0f172a; }
    .topbar { position: sticky; top: 0; z-index: 20; background: #0f172a; color: #f8fafc; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; box-shadow: 0 2px 10px rgba(15,23,42,0.2); }
    .topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .ext-pill { background: #0284c7; color: #fff; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px; }
    .fname { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fsize { font-size: 12px; color: #94a3b8; font-family: ui-monospace, monospace; white-space: nowrap; }
    .topbar-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .btn { border: 1px solid #334155; background: #1e293b; color: #f8fafc; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; text-decoration: none; }
    .btn:hover { background: #334155; }
    .btn-primary { background: #0284c7; border-color: #0284c7; }
    .btn-primary:hover { background: #0369a1; }
    .container { max-width: 920px; margin: 28px auto 48px; padding: 0 20px; }
    .doc-sheet { background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 40px 48px; box-shadow: 0 12px 30px rgba(15,23,42,0.08); }
    .doc-header, .proof-banner { border-bottom: 2px solid #0284c7; padding-bottom: 18px; margin-bottom: 24px; }
    .tag { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; margin-bottom: 10px; }
    h1 { margin: 0 0 10px; font-size: 22px; line-height: 1.4; color: #0f172a; }
    h2 { margin: 0 0 12px; font-size: 16px; color: #0369a1; border-left: 4px solid #0284c7; padding-left: 10px; }
    .meta { margin: 4px 0 0; font-size: 12px; color: #64748b; }
    .section { margin-bottom: 24px; }
    .para { font-size: 14px; line-height: 1.85; color: #334155; margin: 0; }
    .list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.85; color: #334155; }
    .info-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .info-table th, .info-table td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; }
    .info-table th { background: #f8fafc; color: #475569; font-weight: 700; width: 16%; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 14px; }
    .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; text-align: center; }
    .kpi-val { font-size: 20px; font-weight: 800; color: #0284c7; }
    .kpi-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }
    .seal-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    .verify-box p { margin: 6px 0 0; font-size: 13px; color: #475569; line-height: 1.7; }
    .seal { width: 126px; height: 126px; border: 3px solid rgba(220,38,38,0.78); border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transform: rotate(-12deg); }
    .seal-inner { text-align: center; color: rgba(220,38,38,0.85); font-size: 11px; line-height: 1.4; padding: 8px; }
    .seal-inner strong { display: block; font-size: 13px; margin: 2px 0; }
    .slides-stack { display: flex; flex-direction: column; gap: 20px; }
    .slide { background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 36px 42px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
    .cover-slide { background: linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%); color: #fff; border: none; }
    .cover-slide h1 { color: #fff; font-size: 26px; margin-top: 8px; }
    .cover-slide .slide-badge { background: rgba(255,255,255,0.18); color: #fff; }
    .slide-sub { font-size: 15px; opacity: 0.92; margin: 10px 0 4px; }
    .slide-meta { font-size: 12px; opacity: 0.78; }
    .slide-badge { display: inline-block; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; background: #e0f2fe; color: #0369a1; margin-bottom: 12px; }
    @media print { .topbar { display: none; } body { background: #fff; } .container { margin: 0; padding: 0; } .doc-sheet, .slide { box-shadow: none; border-color: #e2e8f0; page-break-inside: avoid; } }
    ${WATERMARK_SHARED_CSS}
  </style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-left">
      <span class="ext-pill">${extUpper}</span>
      <span class="fname">${safeName}</span>
      <span class="fsize">(${safeSize})</span>
    </div>
    <div class="topbar-actions">
      <button type="button" class="btn btn-primary" onclick="window.print()">打印 / 另存为 PDF</button>
      <button type="button" class="btn" onclick="window.close()">关闭窗口</button>
    </div>
  </div>
  ${buildWatermarkNoticeHtml(watermarkCtx)}
  <div class="container">${bodySection}</div>
  ${buildWatermarkOverlayHtml(watermarkCtx)}
</body>
</html>`;
}

function buildEmbeddedFileWatermarkHtml(
  meta: PreviewableAttachmentMeta,
  watermarkCtx: DocumentWatermarkContext
): string {
  const ext = resolveAttachmentExt(meta.name, meta.ext);
  const extUpper = escapeHtml((ext || 'PDF').toUpperCase());
  const safeName = escapeHtml(meta.name);
  const safeSize = escapeHtml(meta.sizeLabel || '—');
  const safeUrl = escapeHtml(meta.fileUrl || '');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} - 受控水印预览</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; height: 100%; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; background: #0f172a; color: #f8fafc; overflow: hidden; display: flex; flex-direction: column; }
    .topbar { position: relative; z-index: 10000; background: #0f172a; color: #f8fafc; padding: 10px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid #1e293b; flex-shrink: 0; }
    .topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .ext-pill { background: #0284c7; color: #fff; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 6px; }
    .fname { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fsize { font-size: 12px; color: #94a3b8; font-family: ui-monospace, monospace; white-space: nowrap; }
    .btn { border: 1px solid #334155; background: #1e293b; color: #f8fafc; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; }
    .btn:hover { background: #334155; }
    .frame-wrap { position: relative; flex: 1; width: 100%; background: #ffffff; }
    iframe { width: 100%; height: 100%; border: none; display: block; background: #ffffff; }
    ${WATERMARK_SHARED_CSS}
    .wm-notice { position: relative; z-index: 10000; flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-left">
      <span class="ext-pill">${extUpper}</span>
      <span class="fname">${safeName}</span>
      <span class="fsize">(${safeSize})</span>
    </div>
    <div>
      <button type="button" class="btn" onclick="window.close()">关闭窗口</button>
    </div>
  </div>
  ${buildWatermarkNoticeHtml(watermarkCtx)}
  <div class="frame-wrap">
    <iframe src="${safeUrl}" title="${safeName}"></iframe>
    ${buildWatermarkOverlayHtml(watermarkCtx)}
  </div>
</body>
</html>`;
}

/**
 * 新打开窗口预览 PDF / 文档类型附件（避免直接调用 window.open，通过同步 <a target="_blank"> 打开）
 */
export function openDocumentPreviewInNewWindow(
  meta: PreviewableAttachmentMeta,
  watermarkCtx?: DocumentWatermarkContext
): void {
  const ext = resolveAttachmentExt(meta.name, meta.ext);
  let targetUrl = '';
  let shouldRevoke = false;

  if (meta.fileUrl && (ext === 'pdf' || ext === 'txt' || ext === 'md')) {
    if (watermarkCtx) {
      const html = buildEmbeddedFileWatermarkHtml(meta, watermarkCtx);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      targetUrl = URL.createObjectURL(blob);
      shouldRevoke = true;
    } else {
      targetUrl = meta.fileUrl;
    }
  } else {
    const html = buildDocumentPreviewHtml(meta, watermarkCtx);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    targetUrl = URL.createObjectURL(blob);
    shouldRevoke = true;
  }

  const link = document.createElement('a');
  link.href = targetUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (shouldRevoke) {
    setTimeout(() => URL.revokeObjectURL(targetUrl), 120000);
  }
}
