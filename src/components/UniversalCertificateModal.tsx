import React, { useEffect, useState } from 'react';
import { AlertTriangle, Download, Eye, X } from 'lucide-react';
import {
  formatIssueDateChinese,
  type CertCompetitionCategory,
  type CertificateMainStatus,
  type CertRecipientType,
} from '../data/certificateData';

export interface UniversalCertificatePreviewData {
  certNo: string;
  competitionTitle: string;
  competitionCategory: CertCompetitionCategory | string;
  awardName: string;
  recipientType: CertRecipientType | string;
  recipientName: string;
  university?: string;
  teamName?: string;
  captainName?: string;
  membersSummary?: string;
  issueDate: string;
  status?: CertificateMainStatus;
  voidReason?: string;
  voidedAt?: string;
  reissueNewCertNo?: string;
  isDraftPreview?: boolean;
}

function getRecipientHeading(recipientType: string): string {
  switch (recipientType) {
    case '参赛院校':
      return '获奖单位';
    case '参赛队伍':
      return '获奖队伍';
    case '指导教师':
      return '获奖指导教师';
    case '参赛学生':
      return '获奖学生';
    default:
      return '获奖对象';
  }
}

/**
 * 渲染通用无章电子证书（A4 横向比例，仅包含必要奖项信息，无公章/印章）
 */
export const UniversalCertificateCard: React.FC<{
  data: UniversalCertificatePreviewData;
}> = ({ data }) => {
  const isVoided = data.status === 'voided';
  const recipientHeading = getRecipientHeading(data.recipientType);
  const formattedDate = formatIssueDateChinese(data.issueDate || '');
  const showUniversityLine =
    data.university &&
    data.university.trim() &&
    data.university.trim() !== data.recipientName.trim();
  const showTeamLine =
    data.teamName &&
    data.teamName.trim() &&
    data.teamName.trim() !== data.recipientName.trim();
  const subOrgParts = [
    showUniversityLine ? data.university!.trim() : '',
    showTeamLine ? data.teamName!.trim() : '',
  ].filter(Boolean);

  const memberMetaParts = [
    data.captainName?.trim() ? `队长：${data.captainName.trim()}` : '',
    data.membersSummary?.trim() ? `成员：${data.membersSummary.trim()}` : '',
  ].filter(Boolean);

  return (
    <div
      className="relative w-full mx-auto overflow-hidden rounded-sm bg-[#FFFEFB] aspect-[1.414/1] select-none shadow-[0_18px_48px_-16px_rgba(22,42,101,0.28)]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 70% at 50% 42%, #FFFFFF 0%, #FAF8F2 68%, #F3EFE4 100%)',
      }}
    >
      {/* 外层深海蓝礼仪细框 + 内层哑金双框线 */}
      <div className="absolute inset-2.5 sm:inset-4 border border-[#1E3A8A]/35 pointer-events-none" />
      <div className="absolute inset-3.5 sm:inset-5 border border-[#B08D3B]/45 pointer-events-none" />

      {/* 四角建筑感 L 形几何饰角（极简克制，无花哨印章） */}
      <svg
        className="absolute inset-3.5 sm:inset-5 w-[calc(100%-1.75rem)] h-[calc(100%-1.75rem)] sm:w-[calc(100%-2.5rem)] sm:h-[calc(100%-2.5rem)] pointer-events-none"
        viewBox="0 0 800 560"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Top-left */}
        <path d="M 0 34 L 0 0 L 34 0" fill="none" stroke="#1E3A8A" strokeWidth="2.5" opacity="0.6" />
        <path d="M 8 24 L 8 8 L 24 8" fill="none" stroke="#B08D3B" strokeWidth="1.2" opacity="0.8" />
        {/* Top-right */}
        <path d="M 766 0 L 800 0 L 800 34" fill="none" stroke="#1E3A8A" strokeWidth="2.5" opacity="0.6" />
        <path d="M 776 8 L 792 8 L 792 24" fill="none" stroke="#B08D3B" strokeWidth="1.2" opacity="0.8" />
        {/* Bottom-left */}
        <path d="M 0 526 L 0 560 L 34 560" fill="none" stroke="#1E3A8A" strokeWidth="2.5" opacity="0.6" />
        <path d="M 8 536 L 8 552 L 24 552" fill="none" stroke="#B08D3B" strokeWidth="1.2" opacity="0.8" />
        {/* Bottom-right */}
        <path d="M 766 560 L 800 560 L 800 526" fill="none" stroke="#1E3A8A" strokeWidth="2.5" opacity="0.6" />
        <path d="M 776 552 L 792 552 L 792 536" fill="none" stroke="#B08D3B" strokeWidth="1.2" opacity="0.8" />
      </svg>

      {/* 证书主体内容区 */}
      <div className="relative h-full w-full px-8 sm:px-14 py-7 sm:py-11 flex flex-col justify-between text-center">
        {/* 顶部赛事抬头 */}
        <div className="space-y-1.5 sm:space-y-2.5">
          <div className="text-[11px] sm:text-xs font-medium tracking-[0.14em] text-[#4E5878] line-clamp-1">
            {data.competitionTitle || '全国网数智安全大赛'}
          </div>
          <h3
            className="text-2xl sm:text-[2.1rem] font-bold tracking-[0.38em] text-[#1E3A8A] pl-[0.38em] leading-tight"
            style={{ fontFamily: '"Source Serif 4", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif' }}
          >
            荣誉证书
          </h3>
          <div className="flex items-center justify-center gap-3 pt-0.5">
            <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-[#B08D3B]/70" />
            <span className="text-[9px] sm:text-[10px] tracking-[0.26em] text-[#9A7A31] font-medium">
              Certificate of Honor
            </span>
            <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-[#B08D3B]/70" />
          </div>
        </div>

        {/* 核心获奖信息 */}
        <div className="flex-1 flex flex-col items-center justify-center py-2 sm:py-4 space-y-2 sm:space-y-3">
          <div className="text-[11px] sm:text-xs text-[#64748B] tracking-[0.18em]">
            {recipientHeading}
          </div>

          <div className="w-full max-w-[88%]">
            <div
              className="text-xl sm:text-3xl font-bold text-[#1E293B] tracking-[0.06em] pb-1.5 border-b border-[#B08D3B]/40 inline-block min-w-[160px] sm:min-w-[260px] px-4 sm:px-6 break-words"
              style={{ fontFamily: '"Source Serif 4", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif' }}
            >
              {data.recipientName || '—'}
            </div>
          </div>

          {subOrgParts.length > 0 && (
            <div className="text-xs sm:text-sm text-[#475569] font-medium tracking-[0.04em]">
              {subOrgParts.join(' · ')}
            </div>
          )}

          {memberMetaParts.length > 0 && (
            <div className="text-[11px] sm:text-xs text-[#64748B] max-w-[82%] leading-relaxed">
              {memberMetaParts.join(' / ')}
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#334155] leading-relaxed pt-1 sm:pt-2 max-w-[82%]">
            在本次赛事
            {data.competitionCategory ? `「${data.competitionCategory}」` : ''}
            中表现优异，特授予
          </p>

          <div
            className="text-2xl sm:text-[2rem] font-bold tracking-[0.12em] text-[#9A6B16] pt-0.5 leading-snug"
            style={{ fontFamily: '"Source Serif 4", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif' }}
          >
            {data.awardName || '—'}
          </div>
        </div>

        {/* 底部元信息栏（无印章、无冗余装饰） */}
        <div className="pt-3 sm:pt-4 border-t border-[#1E3A8A]/12 flex flex-wrap items-end justify-between gap-3 text-left">
          <div className="space-y-0.5">
            <div className="text-[10px] sm:text-[11px] text-[#64748B]">
              证书编号：
              <span className="font-mono-num text-[#1E293B] font-semibold">
                {data.certNo || '—'}
              </span>
            </div>
            {data.competitionCategory && (
              <div className="text-[10px] sm:text-[11px] text-[#64748B]">
                赛事类别：
                <span className="text-[#334155] font-medium">{data.competitionCategory}</span>
              </div>
            )}
          </div>

          <div className="text-right space-y-0.5">
            <div className="text-[10px] sm:text-[11px] text-[#64748B]">发证日期</div>
            <div className="text-[11px] sm:text-xs font-mono-num font-semibold text-[#1E293B]">
              {formattedDate || data.issueDate || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* 已作废提示遮罩（仅在已作废证书时呈现） */}
      {isVoided && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-white/35">
          <div className="-rotate-12 px-8 sm:px-12 py-2.5 border-2 border-red-600/80 bg-white/90 text-red-700 text-center">
            <div className="text-xl sm:text-2xl font-bold tracking-[0.28em] pl-[0.28em]">
              已作废
            </div>
            <div className="text-[11px] font-medium mt-0.5 tracking-wide">
              本证书已失效，不得作为有效获奖凭证
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';
  for (const ch of chars) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * 导出与通用预览完全一致的无章电子证书 PNG
 */
export async function downloadUniversalCertificatePng(
  data: UniversalCertificatePreviewData
): Promise<void> {
  const width = 1600;
  const height = 1131;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 背景纸面渐变
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    80,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.68, '#FAF8F2');
  grad.addColorStop(1, '#F3EFE4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 双框线
  ctx.strokeStyle = 'rgba(30, 58, 138, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  ctx.strokeStyle = 'rgba(176, 141, 59, 0.48)';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 62, width - 124, height - 124);

  // 四角 L 形饰角
  const cornerOuter = (x: number, y: number, dx: number, dy: number) => {
    ctx.strokeStyle = 'rgba(30, 58, 138, 0.62)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 64);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 64, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(176, 141, 59, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + dx * 16, y + dy * 48);
    ctx.lineTo(x + dx * 16, y + dy * 16);
    ctx.lineTo(x + dx * 48, y + dy * 16);
    ctx.stroke();
  };
  cornerOuter(62, 62, 1, 1);
  cornerOuter(width - 62, 62, -1, 1);
  cornerOuter(62, height - 62, 1, -1);
  cornerOuter(width - 62, height - 62, -1, -1);

  const serif = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
  const sans = '"PingFang SC", "Microsoft YaHei", sans-serif';
  const mono = '"JetBrains Mono", monospace';

  ctx.textAlign = 'center';

  // 赛事名称
  ctx.fillStyle = '#4E5878';
  ctx.font = `500 24px ${sans}`;
  ctx.fillText(data.competitionTitle || '全国网数智安全大赛', width / 2, 152, width - 260);

  // 荣誉证书主标题
  ctx.fillStyle = '#1E3A8A';
  ctx.font = `700 72px ${serif}`;
  ctx.fillText('荣 誉 证 书', width / 2, 250);

  // 英文副标与两侧金线
  ctx.strokeStyle = 'rgba(176, 141, 59, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 280, 290);
  ctx.lineTo(width / 2 - 145, 290);
  ctx.moveTo(width / 2 + 145, 290);
  ctx.lineTo(width / 2 + 280, 290);
  ctx.stroke();

  ctx.fillStyle = '#9A7A31';
  ctx.font = `500 18px ${sans}`;
  ctx.fillText('Certificate of Honor', width / 2, 296);

  // 获奖对象类型
  ctx.fillStyle = '#64748B';
  ctx.font = `400 24px ${sans}`;
  ctx.fillText(getRecipientHeading(data.recipientType), width / 2, 412);

  // 获奖对象名称
  ctx.fillStyle = '#1E293B';
  ctx.font = `700 60px ${serif}`;
  const recipientDisplay = data.recipientName || '—';
  ctx.fillText(recipientDisplay, width / 2, 496, width - 280);

  const nameMetrics = ctx.measureText(recipientDisplay);
  const lineHalf = Math.min(width * 0.34, Math.max(200, nameMetrics.width / 2 + 44));
  ctx.strokeStyle = 'rgba(176, 141, 59, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - lineHalf, 518);
  ctx.lineTo(width / 2 + lineHalf, 518);
  ctx.stroke();

  // 所属院校与队伍
  const showUni =
    data.university?.trim() && data.university.trim() !== recipientDisplay.trim();
  const showTeam =
    data.teamName?.trim() && data.teamName.trim() !== recipientDisplay.trim();
  const orgLine = [showUni ? data.university!.trim() : '', showTeam ? data.teamName!.trim() : '']
    .filter(Boolean)
    .join(' · ');
  let cursorY = 576;
  if (orgLine) {
    ctx.fillStyle = '#475569';
    ctx.font = `500 27px ${sans}`;
    ctx.fillText(orgLine, width / 2, cursorY, width - 280);
    cursorY += 46;
  }

  // 队长与成员摘要
  const memberParts = [
    data.captainName?.trim() ? `队长：${data.captainName.trim()}` : '',
    data.membersSummary?.trim() ? `成员：${data.membersSummary.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' / ');
  if (memberParts) {
    ctx.fillStyle = '#64748B';
    ctx.font = `400 22px ${sans}`;
    const wrapped = wrapCanvasText(ctx, memberParts, width - 340).slice(0, 2);
    wrapped.forEach((line) => {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += 34;
    });
    cursorY += 10;
  }

  // 获奖陈述
  ctx.fillStyle = '#334155';
  ctx.font = `400 28px ${sans}`;
  const statement = `在本次赛事${
    data.competitionCategory ? `「${data.competitionCategory}」` : ''
  }中表现优异，特授予`;
  ctx.fillText(statement, width / 2, Math.max(cursorY + 18, 668), width - 280);

  // 奖项名称
  ctx.fillStyle = '#9A6B16';
  ctx.font = `700 64px ${serif}`;
  ctx.fillText(data.awardName || '—', width / 2, Math.max(cursorY + 114, 768), width - 260);

  // 底部水平分割线
  ctx.strokeStyle = 'rgba(30, 58, 138, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(132, 916);
  ctx.lineTo(width - 132, 916);
  ctx.stroke();

  // 左下：证书编号 & 赛事类别
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = `400 22px ${sans}`;
  ctx.fillText('证书编号：', 136, 972);
  ctx.fillStyle = '#1E293B';
  ctx.font = `600 22px ${mono}`;
  ctx.fillText(data.certNo || '—', 252, 972);

  if (data.competitionCategory) {
    ctx.fillStyle = '#64748B';
    ctx.font = `400 22px ${sans}`;
    ctx.fillText(`赛事类别：${data.competitionCategory}`, 136, 1012);
  }

  // 右下：发证日期（不加盖章）
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = `400 21px ${sans}`;
  ctx.fillText('发证日期', width - 136, 972);
  ctx.fillStyle = '#1E293B';
  ctx.font = `600 23px ${mono}`;
  ctx.fillText(formatIssueDateChinese(data.issueDate || '') || data.issueDate || '—', width - 136, 1012);

  const link = document.createElement('a');
  const safeNo = (data.certNo || 'certificate').replace(/[^\w\-一-龥]/g, '_');
  const safeName = (data.recipientName || 'preview').replace(/[^\w\-一-龥]/g, '_');
  link.download = `${safeNo}_${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export interface UniversalCertificatePreviewModalProps {
  data: UniversalCertificatePreviewData | null;
  onClose: () => void;
}

/**
 * 通用电子证书预览弹窗（支持 Esc 关闭、作废提示与待生成样张提示）
 */
export const UniversalCertificatePreviewModal: React.FC<
  UniversalCertificatePreviewModalProps
> = ({ data, onClose }) => {
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!data) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [data, onClose]);

  if (!data) return null;

  const isVoided = data.status === 'voided';
  const canDownload = !data.isDraftPreview && !isVoided;

  const handleDownload = async () => {
    if (!canDownload || downloading) return;
    setDownloading(true);
    try {
      await downloadUniversalCertificatePng(data);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="电子证书预览"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-4 h-4 text-[#165CCC] shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 whitespace-nowrap">
                  电子证书预览
                </h3>
                <span className="text-xs text-slate-400 font-mono-num truncate">
                  {data.certNo || '待分配编号'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>{data.recipientType || '获奖对象'}</span>
                <span aria-hidden="true">·</span>
                <span>{data.awardName || '—'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {data.isDraftPreview
                    ? '待生成预检预览（未入库）'
                    : isVoided
                    ? '已作废'
                    : data.status === 'sent'
                    ? '已发送'
                    : data.status === 'pending_send'
                    ? '待发放'
                    : '有效证书'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="关闭预览"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 证书画布舞台 */}
        <div className="p-5 sm:p-7 bg-slate-100/80 space-y-4 max-h-[76vh] overflow-y-auto">
          {isVoided && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">该证书已作废 / 已失效</div>
                <div className="text-red-700">
                  作废时间：<span className="font-mono-num">{data.voidedAt || '-'}</span>
                  <span className="mx-2">·</span>
                  作废原因：{data.voidReason || '-'}
                  {data.reissueNewCertNo && (
                    <>
                      <span className="mx-2">·</span>
                      关联新证书编号：<span className="font-mono-num font-semibold">{data.reissueNewCertNo}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {data.isDraftPreview && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              当前为步骤 5 可生成清单预览效果，仅用于核对奖项信息排版，确认生成后正式入库为待发放证书。
            </div>
          )}

          <div className="max-w-[780px] mx-auto">
            <UniversalCertificateCard data={data} />
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            通用电子证书版式 · 展示核心奖项信息（无加盖印章）
          </div>
          <div className="flex items-center gap-2">
            {canDownload && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="px-4 py-2 rounded-lg bg-[#165CCC] hover:bg-[#134B91] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloading ? '导出中...' : '下载图片'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
