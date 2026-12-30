import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Play,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import {
  WEEKDAY_OPTIONS,
  type MismatchAnomalyStatus,
  type MissingAnomalyStatus,
  type OrphanAnomalyStatus,
  type ReconciliationFrequency,
  type ReconciliationRetentionMode,
  type ReconciliationReviewConclusion,
  type ReconciliationScheduleConfig,
  type ReconciliationScopeType,
} from '../data/storageReconciliationData';

/* -------------------------------------------------------------------------- */
/*  1. 对账周期设置弹窗                                                        */
/* -------------------------------------------------------------------------- */

interface ScheduleConfigModalProps {
  config: ReconciliationScheduleConfig;
  competitions: CompetitionCatalogItem[];
  hasRunningBatch: boolean;
  onClose: () => void;
  onSave: (next: ReconciliationScheduleConfig) => void;
}

export function ScheduleConfigModal({
  config,
  competitions,
  hasRunningBatch,
  onClose,
  onSave,
}: ScheduleConfigModalProps) {
  const [draft, setDraft] = useState<ReconciliationScheduleConfig>({ ...config });
  const [error, setError] = useState<string | null>(null);

  const toggleCategory = (cat: string) => {
    setDraft((prev) => {
      const exists = prev.defaultScopeCategories.includes(cat);
      return {
        ...prev,
        defaultScopeCategories: exists
          ? prev.defaultScopeCategories.filter((c) => c !== cat)
          : [...prev.defaultScopeCategories, cat],
      };
    });
  };

  const toggleComp = (id: string) => {
    setDraft((prev) => {
      const exists = prev.defaultScopeCompIds.includes(id);
      return {
        ...prev,
        defaultScopeCompIds: exists
          ? prev.defaultScopeCompIds.filter((c) => c !== id)
          : [...prev.defaultScopeCompIds, id],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (draft.enabled) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.runTime)) {
        setError('请输入合法的执行时间点（HH:mm，如 02:00）。');
        return;
      }
      if (
        draft.frequency === 'custom_days' &&
        (!Number.isInteger(draft.customIntervalDays) ||
          draft.customIntervalDays < 1 ||
          draft.customIntervalDays > 365)
      ) {
        setError('自定义间隔天数需为 1 ~ 365 之间的整数。');
        return;
      }
    }

    if (
      !Number.isInteger(draft.batchSize) ||
      draft.batchSize < 100 ||
      draft.batchSize > 20000
    ) {
      setError('分批核对大小需为 100 ~ 20000 之间的整数（条/批）。');
      return;
    }

    if (
      draft.defaultScopeType === 'category' &&
      draft.defaultScopeCategories.length === 0
    ) {
      setError('请至少选择一个默认对账赛事类别。');
      return;
    }

    if (
      draft.defaultScopeType === 'competition' &&
      draft.defaultScopeCompIds.length === 0
    ) {
      setError('请至少选择一项指定赛事。');
      return;
    }

    if (draft.defaultScopeType === 'date_range') {
      if (!draft.defaultScopeStartDate || !draft.defaultScopeEndDate) {
        setError('请完整选择默认文件创建时间范围。');
        return;
      }
      if (draft.defaultScopeStartDate > draft.defaultScopeEndDate) {
        setError('开始日期不能晚于结束日期。');
        return;
      }
    }

    if (draft.retentionMode === 'count') {
      if (draft.retentionCount < 5 || draft.retentionCount > 500) {
        setError('保留报告次数需在 5 ~ 500 次之间。');
        return;
      }
    } else if (draft.retentionDays < 7 || draft.retentionDays > 1825) {
      setError('保留报告天数需在 7 ~ 1825 天之间。');
      return;
    }

    onSave(draft);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden my-6 flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="w-5 h-5 text-sky-200" />
            <div>
              <h3 className="text-base font-extrabold">对账周期设置</h3>
              <p className="text-[11px] text-sky-100/90">
                配置云对象存储与业务文件索引的定时双向对账策略
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto text-xs flex-1">
          {hasRunningBatch && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                当前已存在执行中的对账任务，允许保存周期配置，但新周期不会与当前执行中任务重叠触发。
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 自动对账开关 */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <div className="font-bold text-slate-900 text-sm">自动对账开关 *</div>
              <div className="text-slate-500 mt-0.5">
                关闭后仅可由超级管理员手动触发对账，历史报告仍可正常查询。
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, enabled: !p.enabled }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                draft.enabled ? 'bg-[#0284C7]' : 'bg-slate-300'
              }`}
              role="switch"
              aria-checked={draft.enabled}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  draft.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {draft.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-2">
                <label className="font-bold text-slate-800 block">执行周期 *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { value: 'daily', label: '每日' },
                      { value: 'weekly', label: '每周' },
                      { value: 'monthly', label: '每月' },
                      { value: 'custom_days', label: '自定义间隔' },
                    ] as { value: ReconciliationFrequency; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, frequency: opt.value }))}
                      className={`px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                        draft.frequency === opt.value
                          ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">执行时间点 *</label>
                <input
                  type="time"
                  value={draft.runTime}
                  onChange={(e) => setDraft((p) => ({ ...p, runTime: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
              </div>

              {draft.frequency === 'weekly' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">每周执行日 *</label>
                  <select
                    value={draft.weeklyDay}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, weeklyDay: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                  >
                    {WEEKDAY_OPTIONS.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {draft.frequency === 'monthly' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">每月执行日 *</label>
                  <select
                    value={draft.monthlyDay}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, monthlyDay: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                  >
                    {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        每月 {d} 日
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {draft.frequency === 'custom_days' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">间隔天数（天）*</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={draft.customIntervalDays}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        customIntervalDays: Number.parseInt(e.target.value || '0', 10),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              )}
            </div>
          )}

          {/* 默认对账范围 */}
          <div className="space-y-2.5">
            <label className="font-bold text-slate-800 block">默认对账范围 *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { value: 'all', label: '全部' },
                  { value: 'category', label: '按赛事类别' },
                  { value: 'competition', label: '按指定赛事' },
                  { value: 'date_range', label: '按文件创建时间' },
                ] as {
                  value: ReconciliationScheduleConfig['defaultScopeType'];
                  label: string;
                }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, defaultScopeType: opt.value }))}
                  className={`px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                    draft.defaultScopeType === opt.value
                      ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {draft.defaultScopeType === 'category' && (
              <div className="flex flex-wrap gap-3 pt-1">
                {['作品赛', '防护赛'].map((cat) => {
                  const checked = draft.defaultScopeCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer font-semibold text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat)}
                        className="accent-[#0284C7]"
                      />
                      <span>{cat}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {draft.defaultScopeType === 'competition' && (
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5 bg-slate-50/60">
                {competitions.map((comp) => {
                  const checked = draft.defaultScopeCompIds.includes(comp.id);
                  return (
                    <label
                      key={comp.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white cursor-pointer text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleComp(comp.id)}
                        className="accent-[#0284C7]"
                      />
                      <span className="truncate">{comp.title}</span>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-auto">
                        {comp.competitionType}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {draft.defaultScopeType === 'date_range' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <input
                  type="date"
                  value={draft.defaultScopeStartDate}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, defaultScopeStartDate: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
                <input
                  type="date"
                  value={draft.defaultScopeEndDate}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, defaultScopeEndDate: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            )}
          </div>

          {/* 分批大小 + 保留策略 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">
                分批核对大小（条/批）*
              </label>
              <input
                type="number"
                min={100}
                max={20000}
                step={100}
                value={draft.batchSize}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    batchSize: Number.parseInt(e.target.value || '0', 10),
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
              />
              <p className="text-[11px] text-slate-400">
                默认 5000 条/批，合法范围 100 ~ 20000
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">问题报告保留策略 *</label>
              <div className="flex items-center gap-2">
                <select
                  value={draft.retentionMode}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      retentionMode: e.target.value as ReconciliationRetentionMode,
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                >
                  <option value="days">保留最近 N 天</option>
                  <option value="count">保留最近 N 次</option>
                </select>
                {draft.retentionMode === 'days' ? (
                  <input
                    type="number"
                    min={7}
                    max={1825}
                    value={draft.retentionDays}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        retentionDays: Number.parseInt(e.target.value || '0', 10),
                      }))
                    }
                    className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                  />
                ) : (
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={draft.retentionCount}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        retentionCount: Number.parseInt(e.target.value || '0', 10),
                      }))
                    }
                    className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                  />
                )}
                <span className="text-slate-500">
                  {draft.retentionMode === 'days' ? '天' : '次'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">默认保留最近 180 天对账报告</p>
            </div>
          </div>

          {/* 只读状态 */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              最近保存人：<strong className="text-slate-700">{config.updatedBy}</strong>
            </span>
            <span className="font-mono-num">
              最近保存时间：<strong className="text-slate-700">{config.updatedAt}</strong>
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold shadow-xs cursor-pointer"
            >
              保存周期配置
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. 手动触发【立即对账】弹窗                                                */
/* -------------------------------------------------------------------------- */

export interface ManualReconcilePayload {
  scopeType: ReconciliationScopeType;
  scopeSummary: string;
  objectPrefix?: string;
  batchSize: number;
  remark?: string;
}

interface ManualReconcileModalProps {
  defaultBatchSize: number;
  competitions: CompetitionCatalogItem[];
  runningBatchNo?: string;
  onClose: () => void;
  onConfirm: (payload: ManualReconcilePayload) => void;
}

export function ManualReconcileModal({
  defaultBatchSize,
  competitions,
  runningBatchNo,
  onClose,
  onConfirm,
}: ManualReconcileModalProps) {
  const [scopeType, setScopeType] = useState<ReconciliationScopeType>('all');
  const [selectedCategory, setSelectedCategory] = useState<'作品赛' | '防护赛'>('作品赛');
  const [selectedCompId, setSelectedCompId] = useState<string>(competitions[0]?.id || '');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-30');
  const [objectPrefix, setObjectPrefix] = useState('works/2026/prelim/');
  const [batchSize, setBatchSize] = useState(defaultBatchSize);
  const [remark, setRemark] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (runningBatchNo) {
      setError(`当前已有对账任务执行中，请等待完成或查看批次 #${runningBatchNo}。`);
      return;
    }

    if (!Number.isInteger(batchSize) || batchSize < 100 || batchSize > 20000) {
      setError('分批大小需为 100 ~ 20000 之间的整数（条/批）。');
      return;
    }

    let scopeSummary = '全部业务文件索引与对象存储全桶';
    if (scopeType === 'category') {
      scopeSummary = `赛事类别：${selectedCategory}`;
    } else if (scopeType === 'competition') {
      const comp = competitions.find((c) => c.id === selectedCompId);
      if (!comp) {
        setError('请选择需要核对的赛事。');
        return;
      }
      scopeSummary = `指定赛事：${comp.title}`;
    } else if (scopeType === 'date_range') {
      if (!startDate || !endDate || startDate > endDate) {
        setError('请选择合法的文件创建时间范围。');
        return;
      }
      scopeSummary = `创建时间：${startDate} ~ ${endDate}`;
    } else if (scopeType === 'prefix') {
      if (!objectPrefix.trim()) {
        setError('请输入需要核对的对象前缀。');
        return;
      }
      scopeSummary = `对象前缀：${objectPrefix.trim()}`;
    }

    onConfirm({
      scopeType,
      scopeSummary,
      objectPrefix: scopeType === 'prefix' ? objectPrefix.trim() : undefined,
      batchSize,
      remark: remark.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Play className="w-5 h-5 text-sky-200" />
            <div>
              <h3 className="text-base font-extrabold">立即发起对账</h3>
              <p className="text-[11px] text-sky-100/90">
                本次对账严格只读，异步分批执行，绝不自动删除任何对象
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {runningBatchNo && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                当前已有对账任务执行中，请等待完成或查看批次 #{runningBatchNo}。
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="font-bold text-slate-800 block">对账范围 *</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { value: 'all', label: '全部' },
                  { value: 'category', label: '赛事类别' },
                  { value: 'competition', label: '指定赛事' },
                  { value: 'date_range', label: '创建时间' },
                  { value: 'prefix', label: '对象前缀' },
                ] as { value: ReconciliationScopeType; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setScopeType(opt.value)}
                  className={`px-2.5 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                    scopeType === opt.value
                      ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {scopeType === 'category' && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as '作品赛' | '防护赛')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
              >
                <option value="作品赛">作品赛</option>
                <option value="防护赛">防护赛</option>
              </select>
            )}

            {scopeType === 'competition' && (
              <select
                value={selectedCompId}
                onChange={(e) => setSelectedCompId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
              >
                {competitions.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.title}（{comp.competitionType}）
                  </option>
                ))}
              </select>
            )}

            {scopeType === 'date_range' && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            )}

            {scopeType === 'prefix' && (
              <input
                type="text"
                value={objectPrefix}
                onChange={(e) => setObjectPrefix(e.target.value)}
                placeholder="例如：works/2026/prelim/"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono focus:outline-none focus:border-[#0284C7]"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">本次分批大小（条/批）</label>
            <input
              type="number"
              min={100}
              max={20000}
              step={100}
              value={batchSize}
              onChange={(e) => setBatchSize(Number.parseInt(e.target.value || '0', 10))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
            />
            <p className="text-[11px] text-slate-400">
              默认继承周期配置（{defaultBatchSize} 条/批），可仅对本次任务覆盖。
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">说明备注（选填）</label>
            <textarea
              rows={2}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="例如：初赛晋级名单导出前专项完整性核验"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={Boolean(runningBatchNo)}
              className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold shadow-xs cursor-pointer"
            >
              确认发起对账
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. 单条/批量异常复核处置弹窗（含无引用对象二次确认清理步骤）                */
/* -------------------------------------------------------------------------- */

export type AnomalyKind = 'missing' | 'orphan' | 'mismatch';

interface ReviewActionModalProps {
  kind: AnomalyKind;
  targetIds: string[];
  targetSummary: string;
  mode?: 'review' | 'cleanup_only';
  onClose: () => void;
  onSubmit: (actionStatus: string, note: string, executeCleanup: boolean) => void;
}

const MISSING_ACTIONS: { value: MissingAnomalyStatus; label: string; desc: string }[] = [
  { value: 'reuploaded', label: '已补传/重新生成预览', desc: '已完成文件补传或重新转码生成' },
  { value: 'index_fixed', label: '已修正索引', desc: '业务已废弃误留索引，已置为无效' },
  { value: 'processed', label: '已处理', desc: '已通过其他方式核实处置闭环' },
  { value: 'ignored', label: '标记忽略', desc: '经核实属可接受偏差，保留留痕' },
];

const ORPHAN_ACTIONS: { value: OrphanAnomalyStatus; label: string; desc: string }[] = [
  { value: 'confirmed_keep', label: '已确认保留', desc: '法规备份或历史归档需继续保留' },
  {
    value: 'confirmed_cleanable',
    label: '已确认可清理',
    desc: '确认无业务引用（仅标记，不自动删除；可单独二次确认清理）',
  },
  { value: 'ignored', label: '标记忽略', desc: '暂不处置，保持只读观察' },
];

const MISMATCH_ACTIONS: { value: MismatchAnomalyStatus; label: string; desc: string }[] = [
  {
    value: 'reupload_fix_storage',
    label: '以索引为准修正存储（重传）',
    desc: '重新上传或覆盖云对象以匹配业务索引',
  },
  {
    value: 'sync_fix_index',
    label: '以存储为准修正索引',
    desc: '核实存储文件准确，已更新业务索引元数据',
  },
  { value: 'ignored', label: '标记忽略', desc: '经核实无需修正，记录备查' },
];

export function ReviewActionModal({
  kind,
  targetIds,
  targetSummary,
  mode = 'review',
  onClose,
  onSubmit,
}: ReviewActionModalProps) {
  const defaultAction =
    mode === 'cleanup_only'
      ? 'cleaned'
      : kind === 'missing'
      ? 'reuploaded'
      : kind === 'orphan'
      ? 'confirmed_keep'
      : 'reupload_fix_storage';

  const [selectedAction, setSelectedAction] = useState<string>(defaultAction);
  const [note, setNote] = useState('');
  const [confirmStep, setConfirmStep] = useState<boolean>(mode === 'cleanup_only');
  const [doubleChecked, setDoubleChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actionOptions =
    kind === 'missing'
      ? MISSING_ACTIONS
      : kind === 'orphan'
      ? ORPHAN_ACTIONS
      : MISMATCH_ACTIONS;

  const isCleanupAction = mode === 'cleanup_only' || selectedAction === 'cleaned';

  const handlePrimarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!note.trim()) {
      setError('请填写复核处置说明（必填留痕）。');
      return;
    }

    if (isCleanupAction) {
      if (!confirmStep) {
        setConfirmStep(true);
        return;
      }
      if (!doubleChecked) {
        setError('请先勾选二次确认声明，确认由人工发起清理且不可撤销。');
        return;
      }
      onSubmit('cleaned', note.trim(), true);
      return;
    }

    onSubmit(selectedAction, note.trim(), false);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden">
        <div
          className={`px-6 py-4 text-white flex items-center justify-between ${
            isCleanupAction
              ? 'bg-gradient-to-r from-orange-600 to-red-600'
              : 'bg-gradient-to-r from-[#072A47] to-[#0284C7]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isCleanupAction ? (
              <Trash2 className="w-5 h-5 text-orange-100" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-sky-200" />
            )}
            <h3 className="text-base font-extrabold">
              {isCleanupAction
                ? '人工二次确认清理无引用对象'
                : `异常复核处置（${targetIds.length} 项）`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePrimarySubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
            处置对象：<strong className="font-mono text-slate-900">{targetSummary}</strong>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isCleanupAction ? (
            <div className="space-y-2">
              <label className="font-bold text-slate-800 block">选择处置动作 *</label>
              <div className="space-y-2">
                {actionOptions.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                      selectedAction === opt.value
                        ? 'bg-sky-50 border-[#0284C7]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reviewAction"
                      checked={selectedAction === opt.value}
                      onChange={() => setSelectedAction(opt.value)}
                      className="mt-0.5 accent-[#0284C7]"
                    />
                    <div>
                      <div className="font-bold text-slate-900">{opt.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-2.5">
              <div className="font-extrabold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>强规则提醒：不可自动删除，需人工明确二次确认</span>
              </div>
              <p className="leading-relaxed text-red-800">
                对账任务绝不会自动删除任何无引用对象。本次清理仅在您显式确认后执行，并将完整写入清理批次号、操作人、对象 Key 与审计日志，操作后不可撤销。
              </p>
              <label className="flex items-start gap-2 pt-1 cursor-pointer font-semibold text-red-950">
                <input
                  type="checkbox"
                  checked={doubleChecked}
                  onChange={(e) => setDoubleChecked(e.target.checked)}
                  className="mt-0.5 accent-red-600"
                />
                <span>我已核实上述 {targetIds.length} 个对象无任何有效业务与归档引用，确认执行人工清理并记录留痕。</span>
              </label>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">
              {isCleanupAction ? '清理原因与说明 *' : '复核处置说明 *'}
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isCleanupAction
                  ? '请填写核实依据与清理原因（将同步记录至存储清理流水及审计日志）'
                  : '请填写核实过程、处理依据或相关单号（必填留痕）'
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-lg text-white font-bold shadow-xs cursor-pointer ${
                isCleanupAction
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#0284C7] hover:bg-[#0369A1]'
              }`}
            >
              {isCleanupAction ? '二次确认并执行清理' : '保存处置记录'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. 完成批次复核弹窗                                                        */
/* -------------------------------------------------------------------------- */

interface CompleteBatchReviewModalProps {
  batchNo: string;
  onClose: () => void;
  onSubmit: (conclusion: ReconciliationReviewConclusion, note: string) => void;
}

export function CompleteBatchReviewModal({
  batchNo,
  onClose,
  onSubmit,
}: CompleteBatchReviewModalProps) {
  const [conclusion, setConclusion] =
    useState<ReconciliationReviewConclusion>('all_resolved');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError('请填写批次复核总结备注。');
      return;
    }
    onSubmit(conclusion, note.trim());
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 to-emerald-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-100" />
            <h3 className="text-base font-extrabold">完成批次复核</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            批次 <strong className="font-mono">{batchNo}</strong> 全部异常项均已完成人工核实，提交后批次状态将变更为「已复核」且历史流水不可删除。
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">复核结论 *</label>
            <select
              value={conclusion}
              onChange={(e) =>
                setConclusion(e.target.value as ReconciliationReviewConclusion)
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="all_resolved">问题已全部处理</option>
              <option value="partial_resolved">部分处理</option>
              <option value="false_positive">误报忽略</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">复核备注 *</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="请填写本次对账复核结论与后续关注事项"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
            >
              确认完成复核
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
