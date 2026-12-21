import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, ShieldCheck, ShieldAlert } from 'lucide-react';
import {
  formatIssueDateChinese,
  type CertTemplateVersionSnapshot,
  type ManagedCertificateRecord,
} from '../data/certificateData';

export interface CertificateRenderValues {
  awardName: string;
  certNo: string;
  issueDate: string;
  competitionTitle: string;
  competitionCategory: string;
  university: string;
  teamName?: string;
  recipientName: string;
  captainName?: string;
  membersSummary?: string;
  verifyCode: string;
  qrVerifyUrl: string;
}

export const CertificateQrCode: React.FC<{
  value: string;
  size?: number;
  className?: string;
}> = ({ value, size = 76, className = '' }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'https://xxcup.edu.cn', {
      width: Math.max(160, size * 2),
      margin: 1,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`bg-white border border-slate-200 rounded flex items-center justify-center text-slate-400 ${className}`}
      >
        <QrCode className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="证书防伪二维码"
      style={{ width: size, height: size }}
      className={`rounded bg-white p-1 border border-slate-200/90 shadow-2xs ${className}`}
    />
  );
};

export function resolveVariableValue(
  varKey: string,
  values: CertificateRenderValues
): string {
  switch (varKey) {
    case '${奖项名称}':
      return values.awardName || '【奖项名称】';
    case '${证书编号}':
      return values.certNo || '【证书编号】';
    case '${发证日期}':
      return formatIssueDateChinese(values.issueDate);
    case '${赛事名称}':
      return values.competitionTitle || '【赛事名称】';
    case '${赛事类别}':
      return values.competitionCategory || '防护赛';
    case '${院校名称}':
      return values.university || '【院校名称】';
    case '${队伍名称}':
      return values.teamName || values.recipientName || '【队伍名称】';
    case '${姓名}':
      return values.recipientName || '【姓名】';
    case '${队长姓名}':
      return values.captainName ? `队长：${values.captainName}` : '';
    case '${队员名单}':
      return values.membersSummary ? `成员：${values.membersSummary}` : '';
    default:
      return varKey;
  }
}

export const OfficialSealSvg: React.FC<{
  label: string;
  size?: number;
}> = ({ label, size = 96 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    className="select-none pointer-events-none opacity-85"
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="54" fill="none" stroke="#B91C1C" strokeWidth="3.5" />
    <circle cx="60" cy="60" r="47" fill="none" stroke="#B91C1C" strokeWidth="1" strokeDasharray="2 2" />
    <path
      id="certSealArcPath"
      d="M 18,60 A 42,42 0 1,1 102,60"
      fill="none"
    />
    <text fill="#B91C1C" fontSize="9.5" fontWeight="700" letterSpacing="1.1">
      <textPath href="#certSealArcPath" startOffset="50%" textAnchor="middle">
        {(label || '全国大学生信息安全竞赛组委会').slice(0, 18)}
      </textPath>
    </text>
    <polygon
      points="60,36 65.5,52 82,52 68.5,61.5 73.5,77.5 60,68 46.5,77.5 51.5,61.5 38,52 54.5,52"
      fill="#B91C1C"
      opacity="0.9"
    />
    <text
      x="60"
      y="96"
      textAnchor="middle"
      fill="#B91C1C"
      fontSize="8.5"
      fontWeight="700"
      letterSpacing="1"
    >
      证书专用章
    </text>
  </svg>
);

export const CertificateVisualPreview: React.FC<{
  snapshot: CertTemplateVersionSnapshot;
  values: CertificateRenderValues;
  watermarkMode?: 'none' | 'preview' | 'voided' | 'template_sample';
  showPlaceholderTags?: boolean;
  onSimulateQrScan?: () => void;
  compact?: boolean;
}> = ({
  snapshot,
  values,
  watermarkMode = 'none',
  showPlaceholderTags = false,
  onSimulateQrScan,
  compact = false,
}) => {
  const isLandscape = snapshot.orientation === 'landscape';
  const themeStyle =
    snapshot.bgTheme === 'crimson_honor'
      ? {
          bg: 'from-[#FFFDF9] via-[#FFF9F2] to-[#FDF2E9]',
          outerBorder: 'border-[#B45309]',
          innerBorder: 'border-[#D97706]/50',
          titleColor: 'text-[#991B1B]',
          accentBar: 'from-[#991B1B] via-[#D97706] to-[#991B1B]',
        }
      : snapshot.bgTheme === 'sky_modern'
      ? {
          bg: 'from-[#FFFFFF] via-[#F4F9FF] to-[#E6F1FF]',
          outerBorder: 'border-[#0369A1]',
          innerBorder: 'border-[#38BDF8]/60',
          titleColor: 'text-[#0C4A6E]',
          accentBar: 'from-[#0284C7] via-[#38BDF8] to-[#0284C7]',
        }
      : {
          bg: 'from-[#FFFDF8] via-[#F8FAFC] to-[#EFF6FF]',
          outerBorder: 'border-[#1E3A8A]',
          innerBorder: 'border-[#C59B27]/60',
          titleColor: 'text-[#1E3A8A]',
          accentBar: 'from-[#1E3A8A] via-[#C59B27] to-[#1E3A8A]',
        };

  const scaleFactor = compact ? 0.72 : 1;

  return (
    <div
      className={`relative w-full mx-auto overflow-hidden rounded-xl border-2 ${themeStyle.outerBorder} bg-gradient-to-br ${themeStyle.bg} shadow-md select-none ${
        isLandscape ? 'aspect-[1.414/1] max-w-[760px]' : 'aspect-[1/1.414] max-w-[520px]'
      }`}
    >
      {/* 自定义上传底图 */}
      {snapshot.bgImageUrl && (
        <img
          src={snapshot.bgImageUrl}
          alt="证书底图"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
      )}

      {/* 内嵌雕花双框线 */}
      <div
        className={`absolute inset-3 sm:inset-4 border ${themeStyle.innerBorder} rounded-lg pointer-events-none`}
      />
      <div
        className={`absolute inset-4 sm:inset-5 border border-dashed ${themeStyle.innerBorder} rounded pointer-events-none opacity-65`}
      />

      {/* 顶部官方抬头文件头 */}
      <div
        className="absolute left-0 right-0 text-center px-8 pointer-events-none"
        style={{ top: isLandscape ? '6.5%' : '5.5%' }}
      >
        <div
          className={`font-black tracking-[0.22em] ${themeStyle.titleColor}`}
          style={{ fontSize: `${Math.round((isLandscape ? 22 : 20) * scaleFactor)}px` }}
        >
          荣 誉 证 书
        </div>
        <div
          className="text-[10px] font-bold tracking-[0.26em] text-slate-500 mt-0.5 uppercase"
          style={{ fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px` }}
        >
          CERTIFICATE OF HONOR · XXCUP
        </div>
        <div
          className={`mx-auto mt-1.5 h-[2px] w-36 bg-gradient-to-r ${themeStyle.accentBar} rounded-full`}
        />
      </div>

      {/* 动态变量排版层 */}
      {snapshot.placements
        .filter((p) => p.enabled)
        .map((p) => {
          const resolved = showPlaceholderTags ? p.key : resolveVariableValue(p.key, values);
          if (!resolved) return null;
          const alignClass =
            p.align === 'left'
              ? 'text-left -translate-x-0'
              : p.align === 'right'
              ? 'text-right -translate-x-full'
              : 'text-center -translate-x-1/2';
          const weightClass =
            p.fontWeight === 'extrabold'
              ? 'font-extrabold'
              : p.fontWeight === 'bold'
              ? 'font-bold'
              : p.fontWeight === 'semibold'
              ? 'font-semibold'
              : 'font-normal';
          const isMonoField = p.key === '${证书编号}' || p.key === '${发证日期}';

          return (
            <div
              key={p.key}
              style={{
                left: `${p.xPct}%`,
                top: `${p.yPct}%`,
                fontSize: `${Math.max(10, Math.round(p.fontSize * scaleFactor))}px`,
                color: p.color,
              }}
              className={`absolute -translate-y-1/2 max-w-[82%] leading-snug break-words px-2 ${alignClass} ${weightClass} ${
                isMonoField ? 'font-mono-num' : ''
              } ${showPlaceholderTags ? 'bg-sky-50/80 border border-sky-300/80 rounded px-1.5 py-0.5' : ''}`}
            >
              {isMonoField && !showPlaceholderTags
                ? `${p.key === '${证书编号}' ? '证书编号：' : '发证日期：'}${resolved}`
                : resolved}
            </div>
          );
        })}

      {/* 电子印章层 */}
      <div
        className="absolute pointer-events-none"
        style={{
          right: isLandscape ? '16%' : '14%',
          bottom: isLandscape ? '12%' : '12%',
        }}
      >
        {snapshot.sealImageUrl ? (
          <img
            src={snapshot.sealImageUrl}
            alt="电子印章"
            style={{ width: Math.round(86 * scaleFactor), height: Math.round(86 * scaleFactor) }}
            className="object-contain opacity-90"
          />
        ) : (
          <OfficialSealSvg label={snapshot.sealLabel} size={Math.round(86 * scaleFactor)} />
        )}
      </div>

      {/* 防伪二维码与校验码底栏 */}
      <div
        className="absolute left-6 right-6 flex items-end justify-between gap-3"
        style={{ bottom: isLandscape ? '6%' : '5%' }}
      >
        <div className="flex items-center gap-2.5">
          {(snapshot.antiFakeMethod === 'qrcode' || snapshot.antiFakeMethod === 'both') && (
            <div className="flex flex-col items-center">
              <CertificateQrCode
                value={
                  watermarkMode === 'preview'
                    ? 'PREVIEW-UNACTIVATED'
                    : values.qrVerifyUrl
                }
                size={Math.round((isLandscape ? 54 : 50) * scaleFactor)}
              />
              {onSimulateQrScan && watermarkMode === 'none' && (
                <button
                  type="button"
                  onClick={onSimulateQrScan}
                  className="mt-1 text-[10px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  模拟扫码核验
                </button>
              )}
            </div>
          )}
          <div className="text-[10px] text-slate-600 space-y-0.5 leading-tight">
            <div className="font-semibold text-slate-700 flex items-center gap-1">
              {watermarkMode === 'voided' ? (
                <>
                  <ShieldAlert className="w-3 h-3 text-red-600" />
                  <span className="text-red-700 font-bold">证书已作废</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3 h-3 text-[#0284C7]" />
                  <span>
                    {watermarkMode === 'preview'
                      ? '防伪码未激活（预生成核对样张）'
                      : `官方数字防伪验证 (${snapshot.verifyAlgorithm})`}
                  </span>
                </>
              )}
            </div>
            {(snapshot.antiFakeMethod === 'verify_code' || snapshot.antiFakeMethod === 'both') && (
              <div className="font-mono-num text-[10px] text-slate-500">
                校验码：{watermarkMode === 'preview' ? 'PREVIEW-NOT-ACTIVATED' : values.verifyCode}
              </div>
            )}
            <div className="font-mono-num text-[9px] text-slate-400">
              模板 {snapshot.version} · 规则 {snapshot.numberingRuleVersion}
            </div>
          </div>
        </div>
      </div>

      {/* 水印覆盖层 */}
      {watermarkMode === 'preview' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden bg-slate-900/5">
          <div className="-rotate-24 text-center px-6 py-2.5 rounded-xl border-2 border-amber-500/70 bg-amber-50/85 text-amber-800 shadow-sm">
            <div className="text-sm sm:text-base font-black tracking-widest">
              预生成 / 预览样张
            </div>
            <div className="text-[11px] font-bold">
              防伪码未激活 · 仅限向导内人工核对，未正式入库
            </div>
          </div>
        </div>
      )}

      {watermarkMode === 'voided' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden bg-red-950/10">
          <div className="-rotate-24 px-8 py-3 rounded-xl border-4 border-red-600/80 bg-white/85 text-red-700 shadow-md text-center">
            <div className="text-xl sm:text-2xl font-black tracking-[0.25em]">已作废 · INVALID</div>
            <div className="text-[11px] font-bold mt-0.5">本证书已失效，不得作为有效获奖证明</div>
          </div>
        </div>
      )}

      {watermarkMode === 'template_sample' && (
        <div className="absolute top-3 right-3 pointer-events-none px-2 py-0.5 rounded bg-slate-800/75 text-white text-[10px] font-bold tracking-wider">
          模板样张 SAMPLE · {snapshot.version}
        </div>
      )}
    </div>
  );
};

export async function downloadCertificatePng(cert: ManagedCertificateRecord): Promise<void> {
  const snap = cert.templateSnapshot;
  const isLandscape = snap.orientation === 'landscape';
  const width = isLandscape ? 1600 : 1131;
  const height = isLandscape ? 1131 : 1600;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 背景底色
  const grad = ctx.createLinearGradient(0, 0, width, height);
  if (snap.bgTheme === 'crimson_honor') {
    grad.addColorStop(0, '#FFFDF9');
    grad.addColorStop(1, '#FDF2E9');
  } else if (snap.bgTheme === 'sky_modern') {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#E6F1FF');
  } else {
    grad.addColorStop(0, '#FFFDF8');
    grad.addColorStop(1, '#EFF6FF');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 如果有上传背景底图
  if (snap.bgImageUrl) {
    try {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        bgImg.onload = () => resolve();
        bgImg.onerror = () => resolve();
        bgImg.src = snap.bgImageUrl!;
      });
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, width, height);
      }
    } catch {
      // fallback to gradient
    }
  }

  // 外边框与内雕花框线
  const primaryColor =
    snap.bgTheme === 'crimson_honor'
      ? '#B45309'
      : snap.bgTheme === 'sky_modern'
      ? '#0369A1'
      : '#1E3A8A';
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // 抬头
  ctx.fillStyle = primaryColor;
  ctx.textAlign = 'center';
  ctx.font = `900 ${isLandscape ? 54 : 50}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText('荣 誉 证 书', width / 2, isLandscape ? 145 : 155);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('CERTIFICATE OF HONOR · XXCUP', width / 2, isLandscape ? 182 : 192);

  // 动态变量绘制
  const values: CertificateRenderValues = {
    awardName: cert.awardName,
    certNo: cert.certNo,
    issueDate: cert.issueDate,
    competitionTitle: cert.competitionTitle,
    competitionCategory: cert.competitionCategory,
    university: cert.university,
    teamName: cert.teamName,
    recipientName: cert.recipientName,
    captainName: cert.captainName,
    membersSummary: cert.membersSummary,
    verifyCode: cert.verifyCode,
    qrVerifyUrl: cert.qrVerifyUrl,
  };

  snap.placements
    .filter((p) => p.enabled)
    .forEach((p) => {
      const val = resolveVariableValue(p.key, values);
      if (!val) return;
      const text =
        p.key === '${证书编号}'
          ? `证书编号：${val}`
          : p.key === '${发证日期}'
          ? `发证日期：${val}`
          : val;
      ctx.fillStyle = p.color || '#0F172A';
      ctx.textAlign = p.align;
      const px = (p.xPct / 100) * width;
      const py = (p.yPct / 100) * height;
      const scaledSize = Math.round(p.fontSize * 2.15);
      const weight =
        p.fontWeight === 'extrabold'
          ? '800'
          : p.fontWeight === 'bold'
          ? '700'
          : p.fontWeight === 'semibold'
          ? '600'
          : '400';
      ctx.font = `${weight} ${scaledSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(text, px, py, width * 0.82);
    });

  // 电子公章
  const sealX = width * 0.78;
  const sealY = height * 0.78;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "PingFang SC", sans-serif';
  ctx.fillText('竞赛组委会', 0, -24);
  ctx.font = '900 34px sans-serif';
  ctx.fillText('★', 0, 14);
  ctx.font = '700 16px "PingFang SC", sans-serif';
  ctx.fillText('证书专用章', 0, 48);
  ctx.restore();

  // 防伪二维码
  if (snap.antiFakeMethod === 'qrcode' || snap.antiFakeMethod === 'both') {
    try {
      const qrDataUrl = await QRCode.toDataURL(cert.qrVerifyUrl, { width: 200, margin: 1 });
      const qrImg = new Image();
      await new Promise<void>((resolve) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => resolve();
        qrImg.src = qrDataUrl;
      });
      if (qrImg.complete && qrImg.naturalWidth > 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(88, height - 216, 132, 132);
        ctx.drawImage(qrImg, 94, height - 210, 120, 120);
      }
    } catch {
      // ignore QR draw failure
    }
  }

  // 防伪校验码文本
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'left';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  const codeX = snap.antiFakeMethod === 'verify_code' ? 92 : 238;
  ctx.fillText(`官方数字防伪验证 (${snap.verifyAlgorithm})`, codeX, height - 150);
  if (snap.antiFakeMethod === 'verify_code' || snap.antiFakeMethod === 'both') {
    ctx.fillStyle = '#475569';
    ctx.fillText(`校验码：${cert.verifyCode}`, codeX, height - 118);
  }
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(`模板 ${cert.templateVersion} · 编号规则 ${cert.numberingRuleVersion}`, codeX, height - 88);

  const link = document.createElement('a');
  link.download = `${cert.certNo}_${cert.recipientName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
