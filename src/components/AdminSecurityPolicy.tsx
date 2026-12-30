import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Edit3,
  Save,
  RotateCcw,
  X,
  Lock,
  Info,
  AlertTriangle,
  Eye,
  Stamp,
} from 'lucide-react';
import type { AuditLogEntry } from './AuthAndUserCenter';

export interface PasswordPolicyConfig {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireDigit: boolean;
  requireSpecial: boolean;
  minCategoryCount: number;
  validityDays: number;
  remindBeforeDays: number;
  disallowHistoryReuse: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface PreviewWatermarkConfig {
  showAccount: boolean;
  showPreviewTime: boolean;
  showWorkCode: boolean;
}

export interface PreviewPolicyConfig {
  watermark: PreviewWatermarkConfig;
  updatedAt?: string;
  updatedBy?: string;
}

export interface SecurityPolicyConfig {
  passwordPolicy: PasswordPolicyConfig;
  previewPolicy: PreviewPolicyConfig;
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_PASSWORD_POLICY: PasswordPolicyConfig = {
  minLength: 8,
  maxLength: 32,
  requireUppercase: true,
  requireLowercase: true,
  requireDigit: true,
  requireSpecial: true,
  minCategoryCount: 3,
  validityDays: 90,
  remindBeforeDays: 7,
  disallowHistoryReuse: true,
};

export const DEFAULT_PREVIEW_POLICY: PreviewPolicyConfig = {
  watermark: {
    showAccount: true,
    showPreviewTime: true,
    showWorkCode: true,
  },
};

export const DEFAULT_SECURITY_POLICY: SecurityPolicyConfig = {
  passwordPolicy: DEFAULT_PASSWORD_POLICY,
  previewPolicy: DEFAULT_PREVIEW_POLICY,
};

const STORAGE_KEY = 'greatwall_cup_password_policy_v1';
const SECURITY_STORAGE_KEY = 'greatwall_cup_security_policy_v1';

export function loadSecurityPolicy(): SecurityPolicyConfig {
  try {
    const unifiedRaw = localStorage.getItem(SECURITY_STORAGE_KEY);
    if (unifiedRaw) {
      const parsed = JSON.parse(unifiedRaw) as Partial<SecurityPolicyConfig>;
      return {
        passwordPolicy: {
          ...DEFAULT_PASSWORD_POLICY,
          ...(parsed.passwordPolicy || {}),
        },
        previewPolicy: {
          ...DEFAULT_PREVIEW_POLICY,
          ...(parsed.previewPolicy || {}),
          watermark: {
            ...DEFAULT_PREVIEW_POLICY.watermark,
            ...(parsed.previewPolicy?.watermark || {}),
          },
        },
        updatedAt: parsed.updatedAt || parsed.passwordPolicy?.updatedAt,
        updatedBy: parsed.updatedBy || parsed.passwordPolicy?.updatedBy,
      };
    }

    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Partial<PasswordPolicyConfig>;
      return {
        passwordPolicy: { ...DEFAULT_PASSWORD_POLICY, ...legacyParsed },
        previewPolicy: {
          watermark: { ...DEFAULT_PREVIEW_POLICY.watermark },
        },
        updatedAt: legacyParsed.updatedAt,
        updatedBy: legacyParsed.updatedBy,
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    passwordPolicy: { ...DEFAULT_PASSWORD_POLICY },
    previewPolicy: {
      watermark: { ...DEFAULT_PREVIEW_POLICY.watermark },
    },
  };
}

export function buildWatermarkPartsFromConfig(params: {
  userAccount: string;
  openedAt: string;
  workCode: string;
  watermark?: PreviewWatermarkConfig;
}): { key: 'account' | 'previewTime' | 'workCode'; label: string; value: string }[] {
  const cfg = params.watermark || DEFAULT_PREVIEW_POLICY.watermark;
  const parts: { key: 'account' | 'previewTime' | 'workCode'; label: string; value: string }[] = [];
  if (cfg.showAccount) {
    parts.push({ key: 'account', label: '账号', value: params.userAccount });
  }
  if (cfg.showPreviewTime) {
    parts.push({ key: 'previewTime', label: '预览时间', value: params.openedAt });
  }
  if (cfg.showWorkCode) {
    parts.push({ key: 'workCode', label: '作品编号', value: params.workCode });
  }
  return parts;
}

interface AdminSecurityPolicyProps {
  adminName: string;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminSecurityPolicy: React.FC<AdminSecurityPolicyProps> = ({
  adminName,
  onAddAuditLog,
  onToast,
}) => {
  const [savedPolicy, setSavedPolicy] = useState<SecurityPolicyConfig>(() =>
    loadSecurityPolicy()
  );

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<SecurityPolicyConfig>(savedPolicy);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(savedPolicy);
      setErrorMsg(null);
    }
  }, [savedPolicy, isEditing]);

  const pwdDraft = draft.passwordPolicy;
  const wmDraft = draft.previewPolicy.watermark;

  const checkedCount = [
    pwdDraft.requireUppercase,
    pwdDraft.requireLowercase,
    pwdDraft.requireDigit,
    pwdDraft.requireSpecial,
  ].filter(Boolean).length;

  const watermarkCheckedItems = [
    wmDraft.showAccount ? '账号' : null,
    wmDraft.showPreviewTime ? '预览时间' : null,
    wmDraft.showWorkCode ? '作品编号' : null,
  ].filter(Boolean) as string[];

  const sampleWatermarkParts = buildWatermarkPartsFromConfig({
    userAccount: 'expert_zhang',
    openedAt: '2026-12-29 10:00:00',
    workCode: 'WK-2026-001',
    watermark: wmDraft,
  });

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    onToast?.(msg, type);
  };

  const updatePasswordDraft = (
    updater: (prev: PasswordPolicyConfig) => PasswordPolicyConfig
  ) => {
    setDraft((prev) => ({
      ...prev,
      passwordPolicy: updater(prev.passwordPolicy),
    }));
  };

  const handleToggleCategory = (
    key: 'requireUppercase' | 'requireLowercase' | 'requireDigit' | 'requireSpecial'
  ) => {
    if (!isEditing) return;
    updatePasswordDraft((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const count = [
        next.requireUppercase,
        next.requireLowercase,
        next.requireDigit,
        next.requireSpecial,
      ].filter(Boolean).length;
      if (count > 0 && next.minCategoryCount > count) {
        next.minCategoryCount = count;
      }
      return next;
    });
    setErrorMsg(null);
  };

  const handleToggleWatermarkField = (key: keyof PreviewWatermarkConfig) => {
    if (!isEditing) return;
    setDraft((prev) => ({
      ...prev,
      previewPolicy: {
        ...prev.previewPolicy,
        watermark: {
          ...prev.previewPolicy.watermark,
          [key]: !prev.previewPolicy.watermark[key],
        },
      },
    }));
    setErrorMsg(null);
  };

  const handleSave = () => {
    if (
      !Number.isInteger(pwdDraft.minLength) ||
      pwdDraft.minLength < 4 ||
      pwdDraft.minLength > 128
    ) {
      setErrorMsg('密码最小长度须为 4 至 128 之间的整数。');
      return;
    }
    if (
      !Number.isInteger(pwdDraft.maxLength) ||
      pwdDraft.maxLength < pwdDraft.minLength ||
      pwdDraft.maxLength > 128
    ) {
      setErrorMsg('密码最大长度须为不小于最小长度且不超过 128 的整数。');
      return;
    }
    if (checkedCount === 0) {
      setErrorMsg('复杂度要求至少需要勾选 1 类字符。');
      return;
    }
    if (pwdDraft.minCategoryCount < 1 || pwdDraft.minCategoryCount > checkedCount) {
      setErrorMsg(`“至少满足几类”须在 1 至 ${checkedCount} 之间。`);
      return;
    }
    if (
      !Number.isInteger(pwdDraft.validityDays) ||
      pwdDraft.validityDays < 1 ||
      pwdDraft.validityDays > 3650
    ) {
      setErrorMsg('密码有效期须为 1 至 3650 天之间的整数。');
      return;
    }
    if (
      !Number.isInteger(pwdDraft.remindBeforeDays) ||
      pwdDraft.remindBeforeDays < 0 ||
      pwdDraft.remindBeforeDays >= pwdDraft.validityDays
    ) {
      setErrorMsg('到期前提醒天数须大于等于 0 且小于密码有效期天数。');
      return;
    }

    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const nowStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

    const nextPasswordPolicy: PasswordPolicyConfig = {
      ...pwdDraft,
      updatedAt: nowStr,
      updatedBy: adminName,
    };
    const nextPreviewPolicy: PreviewPolicyConfig = {
      watermark: { ...wmDraft },
      updatedAt: nowStr,
      updatedBy: adminName,
    };
    const nextSaved: SecurityPolicyConfig = {
      passwordPolicy: nextPasswordPolicy,
      previewPolicy: nextPreviewPolicy,
      updatedAt: nowStr,
      updatedBy: adminName,
    };

    setSavedPolicy(nextSaved);
    try {
      localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(nextSaved));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPasswordPolicy));
    } catch {
      // ignore
    }

    const categories: string[] = [];
    if (nextPasswordPolicy.requireUppercase) categories.push('大写字母');
    if (nextPasswordPolicy.requireLowercase) categories.push('小写字母');
    if (nextPasswordPolicy.requireDigit) categories.push('数字');
    if (nextPasswordPolicy.requireSpecial) categories.push('特殊字符');

    const wmFieldsDesc =
      watermarkCheckedItems.length > 0 ? watermarkCheckedItems.join('、') : '未勾选（隐藏水印）';

    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '更新安全策略（密码策略、预览策略）',
      behaviorType: '权限与配置变更',
      businessObject: '系统管理 / 安全策略',
      configModule: '系统管理 / 安全策略',
      result: '成功',
      detail: `密码策略：长度${nextPasswordPolicy.minLength}-${nextPasswordPolicy.maxLength}位，复杂度${categories.join('、')}（至少${nextPasswordPolicy.minCategoryCount}类），有效期${nextPasswordPolicy.validityDays}天（提前${nextPasswordPolicy.remindBeforeDays}天提醒），历史密码不可重复=${nextPasswordPolicy.disallowHistoryReuse ? '开启' : '关闭'}｜预览策略-水印管理：${wmFieldsDesc}`,
    });

    setIsEditing(false);
    setErrorMsg(null);
    notify('安全策略（密码策略、预览策略）已保存并生效！');
  };

  const handleCancel = () => {
    setDraft(savedPolicy);
    setErrorMsg(null);
    setIsEditing(false);
  };

  const handleRestoreDefault = () => {
    setDraft({
      passwordPolicy: { ...DEFAULT_PASSWORD_POLICY },
      previewPolicy: {
        watermark: { ...DEFAULT_PREVIEW_POLICY.watermark },
      },
    });
    setErrorMsg(null);
    notify('已回填全部默认安全策略（密码策略与预览水印规则），点击“保存”后生效');
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* 顶部标题与状态栏 */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0284C7]" />
              <span>安全策略</span>
            </h2>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                isEditing
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {isEditing ? '编辑中' : '只读查看'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            配置全平台账号密码安全规范与作品预览防泄密水印规则，保存后统一生效。
          </p>
        </div>
        {savedPolicy.updatedAt && (
          <div className="text-right text-[11px] text-slate-500 font-mono tabular-nums">
            <div>最近更新：{savedPolicy.updatedAt}</div>
            <div className="text-slate-400">操作人：{savedPolicy.updatedBy || '系统管理员'}</div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 第一栏：密码策略 */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0284C7]" />
            <h3 className="text-sm font-bold text-slate-900">密码策略</h3>
          </div>
          <span className="text-[11px] text-slate-500">
            覆盖账号注册、重置及密码修改校验
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {/* 行 1：密码长度范围 */}
          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-semibold text-slate-900">
                密码长度范围 <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                约束账号密码字符长度区间，支持配置 4 至 128 位整数。
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  密码最小长度 <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={4}
                    max={128}
                    disabled={!isEditing}
                    value={pwdDraft.minLength}
                    onChange={(e) => {
                      updatePasswordDraft((p) => ({ ...p, minLength: Number(e.target.value) }));
                      setErrorMsg(null);
                    }}
                    className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-600 font-mono tabular-nums font-semibold focus:border-[#0284C7] focus:outline-none"
                  />
                  <span className="text-slate-500">位（默认 8 位）</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  密码最大长度 <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={pwdDraft.minLength || 4}
                    max={128}
                    disabled={!isEditing}
                    value={pwdDraft.maxLength}
                    onChange={(e) => {
                      updatePasswordDraft((p) => ({ ...p, maxLength: Number(e.target.value) }));
                      setErrorMsg(null);
                    }}
                    className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-600 font-mono tabular-nums font-semibold focus:border-[#0284C7] focus:outline-none"
                  />
                  <span className="text-slate-500">位（默认 32 位）</span>
                </div>
              </div>
            </div>
          </div>

          {/* 行 2：复杂度要求 */}
          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-semibold text-slate-900">
                复杂度要求 <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                勾选允许并参与校验的字符类型，并设置至少需满足的种类数量。
              </p>
            </div>
            <div className="lg:col-span-8 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { key: 'requireUppercase' as const, label: '大写字母（A-Z）' },
                  { key: 'requireLowercase' as const, label: '小写字母（a-z）' },
                  { key: 'requireDigit' as const, label: '数字（0-9）' },
                  { key: 'requireSpecial' as const, label: '特殊字符（!@# 等）' },
                ].map((opt) => {
                  const checked = pwdDraft[opt.key];
                  return (
                    <label
                      key={opt.key}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                        !isEditing
                          ? checked
                            ? 'bg-slate-50 border-slate-200 text-slate-800 cursor-not-allowed'
                            : 'bg-slate-50/50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : checked
                          ? 'bg-sky-50 border-[#0284C7] text-[#0369A1] cursor-pointer'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!isEditing}
                        onChange={() => handleToggleCategory(opt.key)}
                        className="rounded border-slate-300 accent-[#0284C7] cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span className="font-medium truncate">{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-slate-600 font-medium">至少满足：</span>
                <select
                  disabled={!isEditing || checkedCount === 0}
                  value={Math.min(pwdDraft.minCategoryCount, Math.max(1, checkedCount))}
                  onChange={(e) => {
                    updatePasswordDraft((p) => ({
                      ...p,
                      minCategoryCount: Number(e.target.value),
                    }));
                    setErrorMsg(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-600 font-semibold text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                >
                  {[1, 2, 3, 4]
                    .filter((n) => n <= Math.max(1, checkedCount))
                    .map((n) => (
                      <option key={n} value={n}>
                        至少满足 {n} 类
                      </option>
                    ))}
                </select>
                <span className="text-slate-400">（默认至少 3 类）</span>
              </div>
            </div>
          </div>

          {/* 行 3：有效期与到期提醒 */}
          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-semibold text-slate-900">
                有效期与到期提醒 <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                配置密码周期性轮换天数及提前提醒窗口。
              </p>
            </div>
            <div className="lg:col-span-8 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    密码有效期 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      disabled={!isEditing}
                      value={pwdDraft.validityDays}
                      onChange={(e) => {
                        updatePasswordDraft((p) => ({
                          ...p,
                          validityDays: Number(e.target.value),
                        }));
                        setErrorMsg(null);
                      }}
                      className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-600 font-mono tabular-nums font-semibold focus:border-[#0284C7] focus:outline-none"
                    />
                    <span className="font-medium text-slate-700">天</span>
                    <span className="text-slate-400">（默认 90 天）</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    到期前提醒天数 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, pwdDraft.validityDays - 1)}
                      disabled={!isEditing}
                      value={pwdDraft.remindBeforeDays}
                      onChange={(e) => {
                        updatePasswordDraft((p) => ({
                          ...p,
                          remindBeforeDays: Number(e.target.value),
                        }));
                        setErrorMsg(null);
                      }}
                      className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-600 font-mono tabular-nums font-semibold focus:border-[#0284C7] focus:outline-none"
                    />
                    <span className="font-medium text-slate-700">天</span>
                    <span className="text-slate-400">（默认 7 天）</span>
                  </div>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-lg bg-sky-50/70 border border-sky-200/80 flex items-start gap-2 text-slate-700">
                <Info className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-semibold text-slate-900">到期处理规则：</span>
                  密码到期后持续提示用户修改密码；若用户一直未修改，每次登录及进入系统时将持续弹窗提醒，直至完成修改。
                </div>
              </div>
            </div>
          </div>

          {/* 行 4：历史密码不可重复 */}
          <div className="px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 space-y-0.5">
              <div className="font-semibold text-slate-900">历史密码不可重复</div>
              <p className="text-[11px] text-slate-500">
                开启后，用户修改密码时不得与历史使用过的密码相同。
              </p>
            </div>
            <div className="lg:col-span-8 flex items-center gap-3">
              <button
                type="button"
                disabled={!isEditing}
                onClick={() =>
                  updatePasswordDraft((p) => ({
                    ...p,
                    disallowHistoryReuse: !p.disallowHistoryReuse,
                  }))
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  pwdDraft.disallowHistoryReuse ? 'bg-emerald-500' : 'bg-slate-300'
                } ${isEditing ? 'cursor-pointer' : 'opacity-70 cursor-not-allowed'}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    pwdDraft.disallowHistoryReuse ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span
                className={`font-semibold text-xs ${
                  pwdDraft.disallowHistoryReuse ? 'text-emerald-600' : 'text-slate-500'
                }`}
              >
                {pwdDraft.disallowHistoryReuse ? '开启' : '关闭'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 第二栏：预览策略（含水印管理） */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#0284C7]" />
            <h3 className="text-sm font-bold text-slate-900">预览策略</h3>
          </div>
          <span className="text-[11px] text-slate-500">
            应用于评审工作台及后台作品附件在线预览动态防泄密水印
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {/* 行 1：水印管理规则配置 */}
          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Stamp className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>水印管理</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                配置专家及管理员在在线预览图片、PDF 等作品附件时展示的动态水印组成规则（默认全选：账号、预览时间、作品编号）。
              </p>
            </div>
            <div className="lg:col-span-8 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600">水印规则配置项</span>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  已选 {watermarkCheckedItems.length} / 3 项
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    key: 'showAccount' as const,
                    label: '账号',
                    hint: '展示当前预览用户的登录账号',
                  },
                  {
                    key: 'showPreviewTime' as const,
                    label: '预览时间',
                    hint: '展示打开在线预览的精确时间',
                  },
                  {
                    key: 'showWorkCode' as const,
                    label: '作品编号',
                    hint: '展示对应评审作品唯一编号',
                  },
                ].map((opt) => {
                  const checked = wmDraft[opt.key];
                  return (
                    <label
                      key={opt.key}
                      className={`flex items-start gap-2.5 px-3.5 py-3 rounded-lg border transition-colors ${
                        !isEditing
                          ? checked
                            ? 'bg-slate-50 border-slate-200 text-slate-800 cursor-not-allowed'
                            : 'bg-slate-50/50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : checked
                          ? 'bg-sky-50 border-[#0284C7] text-[#0369A1] cursor-pointer'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!isEditing}
                        onChange={() => handleToggleWatermarkField(opt.key)}
                        className="mt-0.5 rounded border-slate-300 accent-[#0284C7] cursor-pointer disabled:cursor-not-allowed"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold">{opt.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.hint}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 行 2：当前水印输出示例 */}
          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-semibold text-slate-900">当前水印输出示例</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                实时模拟动态平铺水印文本与防泄密提示栏显示效果。
              </p>
            </div>
            <div className="lg:col-span-8">
              {sampleWatermarkParts.length > 0 ? (
                <div className="relative rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                  <div className="px-4 py-5 flex items-center justify-around overflow-hidden select-none opacity-45 pointer-events-none">
                    <span className="-rotate-12 font-mono text-[11px] font-semibold text-slate-600 tracking-wide whitespace-nowrap">
                      {sampleWatermarkParts.map((p) => p.value).join(' · ')}
                    </span>
                    <span className="-rotate-12 font-mono text-[11px] font-semibold text-slate-600 tracking-wide whitespace-nowrap hidden sm:inline">
                      {sampleWatermarkParts.map((p) => p.value).join(' · ')}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">组合输出文本：</span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-800">
                      {sampleWatermarkParts.map((p) => p.value).join(' · ')}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                  当前未勾选任何水印字段，评审预览页将不叠加动态水印内容。
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 安全策略整页底部操作栏：默认【编辑】，点击编辑后变为【恢复默认】【取消】【保存】 */}
      <div className="bg-white rounded-xl border border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          {isEditing
            ? '当前处于整页编辑状态，可修改密码策略与预览策略全部配置项，点击【保存】后统一生效。'
            : '当前为只读查看模式，点击右侧【编辑】可对安全策略整页配置项进行修改。'}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setDraft(savedPolicy);
                setErrorMsg(null);
                setIsEditing(true);
              }}
              className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>编辑</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRestoreDefault}
                className="px-4 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复默认</span>
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>取消</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>保存</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

