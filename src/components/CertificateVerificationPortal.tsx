import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ManagedCertificateRecord } from '../data/certificateData';
import { maskIdCardSafe } from '../data/certificateData';
import {
  CertificateVisualPreview,
  downloadCertificatePng,
} from './CertificateRenderer';

// ============================================================================
// 轻量图形验证码生成与校验组件（防刷防遍历）
// ============================================================================
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCaptchaText(length = 4): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  return out;
}

export const GraphicCaptchaBox: React.FC<{
  code: string;
  onRefresh: () => void;
}> = ({ code, onRefresh }) => (
  <button
    type="button"
    onClick={onRefresh}
    title="点击刷新图形验证码"
    className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center gap-1.5 shrink-0 cursor-pointer select-none"
  >
    <svg width="74" height="26" viewBox="0 0 74 26" aria-hidden="true">
      <rect width="74" height="26" rx="4" fill="#F8FAFC" />
      <line x1="4" y1="7" x2="70" y2="19" stroke="#CBD5E1" strokeWidth="1" />
      <line x1="8" y1="21" x2="66" y2="5" stroke="#BAE6FD" strokeWidth="1" />
      {code.split('').map((ch, idx) => (
        <text
          key={`${ch}-${idx}`}
          x={10 + idx * 16}
          y={19}
          fill={idx % 2 === 0 ? '#0369A1' : '#1E3A8A'}
          fontFamily="JetBrains Mono, monospace"
          fontSize="15"
          fontWeight="800"
          transform={`rotate(${idx % 2 === 0 ? -6 : 6} ${10 + idx * 16} 14)`}
        >
          {ch}
        </text>
      ))}
    </svg>
    <RefreshCw className="w-3 h-3 text-slate-400" />
  </button>
);

// ============================================================================
// 单张证书核验结果卡片（有效 / 已作废 / 未查到统一逻辑）
// ============================================================================
export const CertificateVerifyResultCard: React.FC<{
  cert: ManagedCertificateRecord;
  onDownload: (cert: ManagedCertificateRecord) => void;
  onSimulateQrScan?: (cert: ManagedCertificateRecord) => void;
}> = ({ cert, onDownload, onSimulateQrScan }) => {
  const [showFullName, setShowFullName] = useState(false);

  if (cert.status === 'voided') {
    return (
      <div className="rounded-2xl border-2 border-red-300 bg-red-50/60 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-red-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-red-800">
                该证书已作废 / 已失效
              </div>
              <div className="text-xs text-red-700 mt-0.5">
                本证书已被组委会核销作废，不得作为有效获奖凭证或保研/评优依据
              </div>
            </div>
          </div>
          <div className="text-right font-mono-num">
            <div className="text-[11px] text-red-600">证书编号</div>
            <div className="text-sm font-extrabold text-red-900">{cert.certNo}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white/80 rounded-xl p-4 border border-red-200/80">
          <div>
            <div className="text-slate-500">原获奖对象</div>
            <div className="font-bold text-slate-800 mt-0.5">{cert.recipientName}</div>
          </div>
          <div>
            <div className="text-slate-500">作废时间</div>
            <div className="font-mono-num font-bold text-red-700 mt-0.5">
              {cert.voidedAt || '-'}
            </div>
          </div>
          <div>
            <div className="text-slate-500">作废原因</div>
            <div className="font-bold text-red-800 mt-0.5">{cert.voidReason || '已作废失效'}</div>
          </div>
          {cert.reissueNewCertNo && (
            <div className="sm:col-span-3 pt-2 border-t border-red-100 text-slate-700">
              关联补办新证书编号：
              <strong className="font-mono-num text-[#0284C7] ml-1">
                {cert.reissueNewCertNo}
              </strong>
              （请使用新证书编号进行核验）
            </div>
          )}
        </div>

        <CertificateVisualPreview
          snapshot={cert.templateSnapshot}
          watermarkMode="voided"
          compact
          values={{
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
          }}
        />
      </div>
    );
  }

  // 待发放 & 已发送均属于有效证书
  const displayRecipientName =
    showFullName || cert.recipientType === '参赛院校' || cert.recipientType === '参赛队伍'
      ? cert.recipientName
      : cert.recipientName.length <= 2
      ? `${cert.recipientName[0]}*`
      : `${cert.recipientName[0]}${'*'.repeat(cert.recipientName.length - 2)}${
          cert.recipientName[cert.recipientName.length - 1]
        }`;

  return (
    <div className="rounded-2xl border-2 border-[#0284C7]/30 bg-gradient-to-br from-[#F8FAFC] via-white to-[#F0F9FF] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-emerald-700 font-extrabold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>核验状态：真实有效 · 官方数字签章已验证</span>
          </div>
          <h4 className="text-lg font-extrabold text-slate-900 mt-0.5">
            {cert.competitionTitle}
          </h4>
        </div>
        <div className="text-left sm:text-right font-mono-num">
          <div className="text-xs text-slate-400">证书编号</div>
          <div className="text-sm font-bold text-slate-900">{cert.certNo}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <div className="text-slate-400">获奖对象（{cert.recipientType}）</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-2">
            <span>{displayRecipientName}</span>
            {cert.recipientType !== '参赛院校' && cert.recipientType !== '参赛队伍' && (
              <button
                type="button"
                onClick={() => setShowFullName((v) => !v)}
                className="text-[11px] font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                {showFullName ? '脱敏' : '显示全名'}
              </button>
            )}
          </div>
        </div>
        <div>
          <div className="text-slate-400">赛事类别 / 奖项名称</div>
          <div className="text-sm font-extrabold text-[#0284C7] mt-0.5">
            {cert.competitionCategory} · {cert.awardName}
          </div>
        </div>
        <div>
          <div className="text-slate-400">所属高等院校</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">{cert.university}</div>
        </div>
        {cert.teamName && (
          <div>
            <div className="text-slate-400">参赛战队名称</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{cert.teamName}</div>
          </div>
        )}
        {cert.idCard && (
          <div>
            <div className="text-slate-400">证件号（脱敏）</div>
            <div className="text-sm font-mono-num font-semibold text-slate-800 mt-0.5">
              {maskIdCardSafe(cert.idCard)}
            </div>
          </div>
        )}
        <div>
          <div className="text-slate-400">签发日期</div>
          <div className="text-sm font-mono-num font-semibold text-slate-800 mt-0.5">
            {cert.issueDate}
          </div>
        </div>
      </div>

      {/* 高清电子证书样张 */}
      <CertificateVisualPreview
        snapshot={cert.templateSnapshot}
        watermarkMode="none"
        onSimulateQrScan={onSimulateQrScan ? () => onSimulateQrScan(cert) : undefined}
        values={{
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
        }}
      />

      <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
        <div className="font-mono-num">
          防伪校验码：{cert.verifyCode} · 算法：{cert.templateSnapshot.verifyAlgorithm}
        </div>
        <button
          type="button"
          onClick={() => onDownload(cert)}
          className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>下载高清电子证书 (PNG)</span>
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 独立电子证书公开查询与防伪验证页面
// ============================================================================
export interface FrontendCertificateVerifyPageProps {
  certificates: ManagedCertificateRecord[];
  initialQrCertNo?: string;
  initialQrCode?: string;
  onVerifyQuery: (params: {
    certNo: string;
    identity: string;
    verifyCode?: string;
    mode: 'dual_match' | 'qr_scan' | 'verify_code';
  }) => {
    ok: boolean;
    error?: string;
    result?: 'valid' | 'voided' | 'not_found' | 'rate_limited';
    cert?: ManagedCertificateRecord;
  };
  onDownloadCertificate: (cert: ManagedCertificateRecord) => void;
  onBackHome: () => void;
}

export const FrontendCertificateVerifyPage: React.FC<
  FrontendCertificateVerifyPageProps
> = ({
  certificates,
  initialQrCertNo = '',
  initialQrCode = '',
  onVerifyQuery,
  onDownloadCertificate,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'dual_match' | 'verify_code'>(
    initialQrCertNo ? 'verify_code' : 'dual_match'
  );
  const [certNoInput, setCertNoInput] = useState(initialQrCertNo);
  const [identityInput, setIdentityInput] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState(initialQrCode);
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaText());
  const [captchaInput, setCaptchaInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [verifyOutput, setVerifyOutput] = useState<{
    searched: boolean;
    result?: 'valid' | 'voided' | 'not_found' | 'rate_limited';
    cert?: ManagedCertificateRecord;
    message?: string;
  } | null>(() => {
    if (initialQrCertNo) {
      const matched = certificates.find(
        (c) =>
          c.certNo.toUpperCase() === initialQrCertNo.toUpperCase() &&
          (!initialQrCode || c.verifyCode.toUpperCase() === initialQrCode.toUpperCase())
      );
      if (matched) {
        return {
          searched: true,
          result: matched.status === 'voided' ? 'voided' : 'valid',
          cert: matched,
        };
      }
      return {
        searched: true,
        result: 'not_found',
        message: '未查询到有效证书，请核对证书编号与防伪码',
      };
    }
    return null;
  });

  const liveMatchedCert = useMemo(() => {
    if (!verifyOutput?.cert) return undefined;
    return certificates.find((c) => c.id === verifyOutput.cert!.id) || verifyOutput.cert;
  }, [verifyOutput, certificates]);

  const sampleCerts = useMemo(
    () => certificates.slice(0, 4),
    [certificates]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certNoInput.trim()) {
      setFormError('请输入证书编号');
      return;
    }
    if (mode === 'dual_match' && !identityInput.trim()) {
      setFormError('防遍历核验要求：请同时输入获奖对象真实姓名（或院校/队伍名称）');
      return;
    }
    if (mode === 'verify_code' && !verifyCodeInput.trim()) {
      setFormError('请输入防伪校验码');
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setFormError('图形验证码错误，请重新输入');
      setCaptchaCode(generateCaptchaText());
      setCaptchaInput('');
      return;
    }

    setFormError(null);
    const res = onVerifyQuery({
      certNo: certNoInput.trim(),
      identity: identityInput.trim(),
      verifyCode: verifyCodeInput.trim(),
      mode,
    });
    setCaptchaCode(generateCaptchaText());
    setCaptchaInput('');

    if (!res.ok && res.result === 'rate_limited') {
      setFormError(res.error || '查询过于频繁，请稍后再试');
      setVerifyOutput({
        searched: true,
        result: 'rate_limited',
        message: res.error,
      });
      return;
    }

    setVerifyOutput({
      searched: true,
      result: res.result,
      cert: res.cert,
      message: res.error,
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F8FF] text-slate-900">
      {/* 顶部返回栏 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>返回官网首页</span>
            </button>
            <div className="h-5 w-[1px] bg-slate-200" />
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#165CCC]" />
              <span className="text-sm sm:text-base font-extrabold text-slate-900">
                官方电子证书公开查询与防伪核验平台
              </span>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#165CCC] hidden sm:inline">
            一证一码 · 国密数字签章核验
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 查询表单卡片 */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                电子获奖证书真伪查验
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                支持「证书编号 + 获奖对象姓名双重匹配」与「防伪校验码/二维码扫码」两种核验方式；已作废证书将明确提示失效
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('dual_match');
                  setFormError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  mode === 'dual_match'
                    ? 'bg-white text-[#165CCC] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                编号 + 姓名双重核验
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('verify_code');
                  setFormError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  mode === 'verify_code'
                    ? 'bg-white text-[#165CCC] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                编号 + 防伪校验码核验
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  证书编号 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={certNoInput}
                  onChange={(e) => setCertNoInput(e.target.value)}
                  placeholder="例如：XXCUP-2026-08921"
                  className="w-full px-3.5 py-2.5 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#165CCC] focus:outline-none"
                />
              </div>

              {mode === 'dual_match' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    获奖对象真实姓名 / 队伍 / 院校 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={identityInput}
                    onChange={(e) => setIdentityInput(e.target.value)}
                    placeholder="须与证书上名称一致（防遍历）"
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#165CCC] focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    防伪校验码 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={verifyCodeInput}
                    onChange={(e) => setVerifyCodeInput(e.target.value)}
                    placeholder="例如：SM3:9F8A-4C2E..."
                    className="w-full px-3.5 py-2.5 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#165CCC] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  图形验证码 <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="输入右侧字符"
                    maxLength={6}
                    className="flex-1 min-w-0 px-3 py-2.5 text-xs font-mono-num uppercase bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#165CCC] focus:outline-none"
                  />
                  <GraphicCaptchaBox
                    code={captchaCode}
                    onRefresh={() => setCaptchaCode(generateCaptchaText())}
                  />
                </div>
              </div>
            </div>

            {formError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span>快捷填充测试样例：</span>
                {sampleCerts.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setMode('dual_match');
                      setCertNoInput(s.certNo);
                      setIdentityInput(s.recipientName);
                      setCaptchaInput(captchaCode);
                      setFormError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] text-slate-700 font-mono-num cursor-pointer"
                  >
                    {s.recipientName}（{s.status === 'voided' ? '已作废示例' : s.recipientType}）
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#165CCC] hover:bg-[#134B91] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>立即防伪核验</span>
              </button>
            </div>
          </form>
        </div>

        {/* 核验结果展示区 */}
        {verifyOutput && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6">
            {verifyOutput.result === 'not_found' || !liveMatchedCert ? (
              <div className="py-10 text-center space-y-2">
                <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
                <div className="text-base font-extrabold text-slate-800">
                  {verifyOutput.message || '未查询到有效证书，请核对证书编号与姓名'}
                </div>
                <p className="text-xs text-slate-500">
                  为保护获奖隐私与防止编号遍历，系统仅在证书编号与真实姓名/对象名称完全匹配时返回证书明细。
                </p>
              </div>
            ) : (
              <CertificateVerifyResultCard
                cert={liveMatchedCert}
                onDownload={(cert) => {
                  downloadCertificatePng(cert);
                  onDownloadCertificate(cert);
                }}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};
