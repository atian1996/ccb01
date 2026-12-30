import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileSpreadsheet,
  History,
  Info,
  Lock,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXCLUDED_CATEGORY_META,
  MISMATCH_DIFF_LABEL,
  MISMATCH_STATUS_META,
  MISSING_STATUS_META,
  ORPHAN_STATUS_META,
  REVIEW_CONCLUSION_LABEL,
  STORAGE_ACTION_META,
  deriveBatchStats,
  formatBytes,
  formatDuration,
  type ExcludedObjectCategory,
  type MissingObjectAnomaly,
  type ReconciliationBatchRecord,
  type ReconciliationReviewConclusion,
} from '../data/storageReconciliationData';
import {
  exportExcludedObjectsExcel,
  exportReconciliationBatchReportExcel,
} from '../utils/storageReconciliationExport';
import {
  CompleteBatchReviewModal,
  ReviewActionModal,
  type AnomalyKind,
} from './StorageReconciliationModals';

interface StorageReconciliationDetailModalProps {
  batch: ReconciliationBatchRecord;
  canWrite: boolean; // super_admin true; secretariat_admin false
  initialTab?: AnomalyKind;
  onClose: () => void;
  onApplyReviewAction: (
    batchId: string,
    kind: AnomalyKind,
    targetIds: string[],
    nextStatus: string,
    note: string,
    executeCleanup: boolean
  ) => void;
  onCompleteBatchReview: (
    batchId: string,
    conclusion: ReconciliationReviewConclusion,
    note: string
  ) => void;
  onExportAudit: (label: string, batchNo: string) => void;
}

export function StorageReconciliationDetailModal({
  batch,
  canWrite,
  initialTab = 'missing',
  onClose,
  onApplyReviewAction,
  onCompleteBatchReview,
  onExportAudit,
}: StorageReconciliationDetailModalProps) {
  const stats = useMemo(() => deriveBatchStats(batch), [batch]);

  const [excludedExpanded, setExcludedExpanded] = useState(false);
  const [excludedCatFilter, setExcludedCatFilter] = useState<'all' | ExcludedObjectCategory>('all');
  const [activeTab, setActiveTab] = useState<AnomalyKind>(initialTab);

  // Tab A filters
  const [missingCompFilter, setMissingCompFilter] = useState('all');
  const [missingBizTypeFilter, setMissingBizTypeFilter] = useState('all');
  const [missingStatusFilter, setMissingStatusFilter] = useState('all');

  // Row selection for batch review
  const [selectedMissingIds, setSelectedMissingIds] = useState<string[]>([]);
  const [selectedOrphanIds, setSelectedOrphanIds] = useState<string[]>([]);
  const [selectedMismatchIds, setSelectedMismatchIds] = useState<string[]>([]);

  // Sub-modals
  const [reviewModalState, setReviewModalState] = useState<{
    kind: AnomalyKind;
    targetIds: string[];
    summary: string;
    mode?: 'review' | 'cleanup_only';
  } | null>(null);
  const [viewingBizRecord, setViewingBizRecord] = useState<MissingObjectAnomaly | null>(null);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);

  // Category counts for excluded items
  const excludedCategoryCounts = useMemo(() => {
    const map: Record<ExcludedObjectCategory, number> = {
      chunk_uploading: 0,
      merging_verifying: 0,
      preview_transcoding: 0,
      migrating: 0,
      lifecycle_archiving: 0,
      async_cleanup: 0,
    };
    for (const item of batch.excludedItems) {
      map[item.category] += 1;
    }
    return map;
  }, [batch.excludedItems]);

  const filteredExcluded = useMemo(() => {
    if (excludedCatFilter === 'all') return batch.excludedItems;
    return batch.excludedItems.filter((i) => i.category === excludedCatFilter);
  }, [batch.excludedItems, excludedCatFilter]);

  const missingCompOptions = useMemo(
    () => Array.from(new Set(batch.missingItems.map((m) => m.competitionName))),
    [batch.missingItems]
  );

  const filteredMissing = useMemo(() => {
    return batch.missingItems.filter((m) => {
      if (missingCompFilter !== 'all' && m.competitionName !== missingCompFilter) return false;
      if (missingBizTypeFilter !== 'all' && m.bizType !== missingBizTypeFilter) return false;
      if (missingStatusFilter !== 'all' && m.status !== missingStatusFilter) return false;
      return true;
    });
  }, [batch.missingItems, missingCompFilter, missingBizTypeFilter, missingStatusFilter]);

  const canCompleteReview =
    canWrite &&
    batch.status === 'completed' &&
    stats.totalAnomalies > 0 &&
    stats.pendingAnomalies === 0 &&
    !batch.completedReviewAt;

  const toggleSelection = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExportFullReport = () => {
    exportReconciliationBatchReportExcel(batch);
    onExportAudit('导出对账批次7表问题报告', batch.batchNo);
  };

  const handleExportExcluded = () => {
    exportExcludedObjectsExcel(batch);
    onExportAudit('导出对账正常处理中排除清单', batch.batchNo);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-6xl xl:max-w-[1320px] w-full shadow-2xl overflow-hidden flex flex-col max-h-[93vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100">
              <span className="font-mono font-bold bg-white/15 px-2 py-0.5 rounded">
                {batch.batchNo}
              </span>
              <span>
                {batch.triggerType === 'scheduled' ? '定时对账' : '手动对账'}
              </span>
              <span>·</span>
              <span>触发：{batch.triggeredBy}</span>
              {!canWrite && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/25 border border-amber-300/40 text-amber-100 font-semibold">
                  <Lock className="w-3 h-3" />
                  只读查看
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold mt-1 truncate">
              对象存储对账批次详情与问题报告
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportFullReport}
              className="px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出问题报告</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="关闭"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1 bg-[#F8FAFC] text-xs">
          {/* 区块1：批次概览与口径 */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900">
                一、批次概览与口径
              </h3>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-bold ${
                    batch.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : batch.status === 'running'
                      ? 'bg-sky-50 text-[#0369A1] border-sky-200'
                      : batch.status === 'queued'
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {batch.status === 'completed'
                    ? '已完成'
                    : batch.status === 'running'
                    ? '执行中'
                    : batch.status === 'queued'
                    ? '排队中'
                    : '执行失败'}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-bold ${
                    stats.reviewStatus === 'reviewed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : stats.reviewStatus === 'reviewing'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  复核状态：
                  {stats.reviewStatus === 'reviewed'
                    ? '已复核'
                    : stats.reviewStatus === 'reviewing'
                    ? '复核中'
                    : '未复核'}
                </span>
              </div>
            </div>

            {batch.status === 'failed' && batch.failureReason && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">执行失败原因</div>
                  <div className="mt-0.5">{batch.failureReason}</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-slate-600">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-400">对账范围</div>
                <div className="font-bold text-slate-800 mt-0.5">{batch.scopeSummary}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-400">快照时间 / 分批大小</div>
                <div className="font-mono-num font-bold text-slate-800 mt-0.5">
                  {batch.snapshotTime} · {batch.batchSize}条/批
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-400">开始 / 结束时间</div>
                <div className="font-mono-num font-semibold text-slate-800 mt-0.5">
                  {batch.startTime} ~ {batch.endTime ? batch.endTime.slice(11) : '进行中'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-400">执行耗时</div>
                <div className="font-mono-num font-bold text-slate-800 mt-0.5">
                  {formatDuration(batch.durationSec)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] text-slate-500">业务索引数</div>
                <div className="text-base font-extrabold font-mono-num text-slate-900 mt-0.5">
                  {batch.indexTotalCount.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <div className="text-[11px] text-slate-500">存储对象数</div>
                <div className="text-base font-extrabold font-mono-num text-slate-900 mt-0.5">
                  {batch.storageTotalCount.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40">
                <div className="text-[11px] text-emerald-700">匹配一致数</div>
                <div className="text-base font-extrabold font-mono-num text-emerald-700 mt-0.5">
                  {batch.matchedCount.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-sky-200 bg-sky-50/40">
                <div className="text-[11px] text-[#0369A1]">正常排除数</div>
                <div className="text-base font-extrabold font-mono-num text-[#0369A1] mt-0.5">
                  {stats.excludedCount}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-red-200 bg-red-50/40">
                <div className="text-[11px] text-red-700">索引缺对象</div>
                <div className="text-base font-extrabold font-mono-num text-red-600 mt-0.5">
                  {stats.missingCount}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                <div className="text-[11px] text-amber-800">无引用待核实</div>
                <div className="text-base font-extrabold font-mono-num text-amber-700 mt-0.5">
                  {stats.orphanCount}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-red-200 bg-red-50/40">
                <div className="text-[11px] text-red-700">大小/版本差异</div>
                <div className="text-base font-extrabold font-mono-num text-red-600 mt-0.5">
                  {stats.mismatchCount}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-[11px] text-slate-600">人工清理数</div>
                <div className="text-base font-extrabold font-mono-num text-slate-900 mt-0.5">
                  {stats.cleanupCount}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 text-[#072A47] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span>
                口径说明：本批次仅做双向核对与报告，不自动删除任何无引用对象；正常处理中对象已排除；异常项需人工复核处置。
                {stats.migrationCount + stats.tieringCount + stats.backupCount > 0 && (
                  <strong className="ml-1">
                    同期存储流转：{stats.actionSummaryText}。
                  </strong>
                )}
              </span>
            </div>
          </section>

          {/* 区块2：正常处理中排除清单 */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setExcludedExpanded((v) => !v)}
                className="flex items-center gap-2 font-extrabold text-sm text-slate-900 cursor-pointer"
              >
                <span>二、正常处理中排除清单（{stats.excludedCount} 项，不计入异常）</span>
                {excludedExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>
              <div className="flex items-center gap-2">
                {batch.excludedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportExcluded}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>导出排除清单</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setExcludedCatFilter('all');
                    setExcludedExpanded(true);
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    excludedCatFilter === 'all'
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  全部排除（{stats.excludedCount}）
                </button>
                {(Object.keys(EXCLUDED_CATEGORY_META) as ExcludedObjectCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setExcludedCatFilter(cat);
                      setExcludedExpanded(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      excludedCatFilter === cat
                        ? 'bg-sky-50 text-[#0369A1] border-[#0284C7]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {EXCLUDED_CATEGORY_META[cat].label}（{excludedCategoryCounts[cat]}）
                  </button>
                ))}
              </div>

              {excludedExpanded && (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5">对象 Key</th>
                        <th className="px-3.5 py-2.5">业务对象</th>
                        <th className="px-3.5 py-2.5">处理中类型</th>
                        <th className="px-3.5 py-2.5">状态更新时间</th>
                        <th className="px-3.5 py-2.5">预计可完成 / 备注</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredExcluded.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                            该分类下无排除对象。
                          </td>
                        </tr>
                      ) : (
                        filteredExcluded.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-800 break-all">
                              {item.objectKey}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-700">{item.businessObject}</td>
                            <td className="px-3.5 py-2.5">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                  EXCLUDED_CATEGORY_META[item.category].badgeClass
                                }`}
                              >
                                {EXCLUDED_CATEGORY_META[item.category].label}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 font-mono-num text-slate-600 whitespace-nowrap">
                              {item.updatedAt}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-500">{item.etaNote}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* 区块3：异常问题报告（3 个 Tab） */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 pt-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('missing')}
                  className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'missing'
                      ? 'border-[#0284C7] text-[#0369A1] bg-sky-50/40'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tab A：索引存在但对象缺失
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded font-mono-num text-[11px] ${
                      stats.missingCount > 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {stats.missingCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orphan')}
                  className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'orphan'
                      ? 'border-[#0284C7] text-[#0369A1] bg-sky-50/40'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tab B：对象无有效业务引用（待核实）
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded font-mono-num text-[11px] ${
                      stats.orphanCount > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {stats.orphanCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('mismatch')}
                  className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'mismatch'
                      ? 'border-[#0284C7] text-[#0369A1] bg-sky-50/40'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tab C：大小或版本不一致
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded font-mono-num text-[11px] ${
                      stats.mismatchCount > 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {stats.mismatchCount}
                  </span>
                </button>
              </div>
              <span className="text-[11px] text-slate-400 pb-2">
                待核实剩余：<strong className="font-mono-num text-slate-700">{stats.pendingAnomalies}</strong> 项
              </span>
            </div>

            <div className="p-4 space-y-3">
              {/* Tab A */}
              {activeTab === 'missing' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={missingCompFilter}
                        onChange={(e) => setMissingCompFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="all">全部赛事</option>
                        {missingCompOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={missingBizTypeFilter}
                        onChange={(e) => setMissingBizTypeFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="all">全部业务类型</option>
                        <option value="作品附件">作品附件</option>
                        <option value="预览文件">预览文件</option>
                        <option value="归档文件">归档文件</option>
                        <option value="其他">其他</option>
                      </select>
                      <select
                        value={missingStatusFilter}
                        onChange={(e) => setMissingStatusFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="all">全部处理状态</option>
                        <option value="pending">待核实</option>
                        <option value="reuploaded">已补传</option>
                        <option value="index_fixed">已修正索引</option>
                        <option value="processed">已处理</option>
                        <option value="ignored">已忽略</option>
                      </select>
                    </div>
                    {canWrite && selectedMissingIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewModalState({
                            kind: 'missing',
                            targetIds: selectedMissingIds,
                            summary: `已勾选 ${selectedMissingIds.length} 条索引缺对象记录`,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                      >
                        批量复核处置（{selectedMissingIds.length}）
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          {canWrite && <th className="px-3 py-2.5 w-9" />}
                          <th className="px-3 py-2.5">异常 ID / 业务ID</th>
                          <th className="px-3 py-2.5">赛事 / 队伍 / 作品</th>
                          <th className="px-3 py-2.5">文件名 / 对象 Key</th>
                          <th className="px-3 py-2.5">索引大小 / 版本 / 摘要</th>
                          <th className="px-3 py-2.5">索引更新 / 发现时间</th>
                          <th className="px-3 py-2.5">核实状态</th>
                          <th className="px-3 py-2.5 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredMissing.length === 0 ? (
                          <tr>
                            <td
                              colSpan={canWrite ? 8 : 7}
                              className="px-4 py-8 text-center text-slate-400"
                            >
                              暂无索引缺对象异常记录。
                            </td>
                          </tr>
                        ) : (
                          filteredMissing.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                              {canWrite && (
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    checked={selectedMissingIds.includes(item.id)}
                                    onChange={() =>
                                      toggleSelection(
                                        selectedMissingIds,
                                        setSelectedMissingIds,
                                        item.id
                                      )
                                    }
                                    className="accent-[#0284C7]"
                                  />
                                </td>
                              )}
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <div className="font-mono font-bold text-slate-900">{item.id}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {item.bizType} · {item.bizId}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 min-w-[180px]">
                                <div className="font-semibold text-slate-800">{item.workName}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {item.teamName}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate max-w-[220px]">
                                  {item.competitionName}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 min-w-[210px]">
                                <div className="font-semibold text-slate-800">{item.fileName}</div>
                                <div className="font-mono text-[11px] text-slate-500 break-all mt-0.5">
                                  {item.objectKey}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono-num text-[11px] text-slate-600">
                                <div>
                                  {formatBytes(item.indexSize)} · {item.indexVersion}
                                </div>
                                <div className="text-slate-400 mt-0.5">{item.indexDigest}</div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono-num text-[11px] text-slate-600">
                                <div>索引：{item.indexUpdatedAt}</div>
                                <div className="text-slate-400 mt-0.5">发现：{item.foundAt}</div>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${
                                    MISSING_STATUS_META[item.status].badgeClass
                                  }`}
                                >
                                  {MISSING_STATUS_META[item.status].label}
                                </span>
                                {item.reviewNote && (
                                  <div className="text-[11px] text-slate-500 mt-1 max-w-[160px] line-clamp-2">
                                    {item.reviewNote}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingBizRecord(item)}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                                >
                                  查看业务记录
                                </button>
                                {canWrite && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewModalState({
                                        kind: 'missing',
                                        targetIds: [item.id],
                                        summary: `${item.id} · ${item.fileName}`,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold cursor-pointer"
                                  >
                                    复核处置
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* Tab B */}
              {activeTab === 'orphan' && (
                <>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>强规则声明：</strong>
                        无有效业务引用的对象仅列为待核实，对账任务绝不自动删除；仅在超级管理员人工核实并完成二次确认弹窗后，才可执行清理并写入清理流水与审计日志。
                      </span>
                    </div>
                    {canWrite && selectedOrphanIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewModalState({
                            kind: 'orphan',
                            targetIds: selectedOrphanIds,
                            summary: `已勾选 ${selectedOrphanIds.length} 条无引用对象记录`,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                      >
                        批量复核处置（{selectedOrphanIds.length}）
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          {canWrite && <th className="px-3 py-2.5 w-9" />}
                          <th className="px-3 py-2.5">异常 ID</th>
                          <th className="px-3 py-2.5">对象 Key / 所属前缀</th>
                          <th className="px-3 py-2.5">大小 / 修改时间</th>
                          <th className="px-3 py-2.5">存储层级 / 版本</th>
                          <th className="px-3 py-2.5">匹配情况</th>
                          <th className="px-3 py-2.5">核实状态 / 备注</th>
                          <th className="px-3 py-2.5 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {batch.orphanItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={canWrite ? 8 : 7}
                              className="px-4 py-8 text-center text-slate-400"
                            >
                              暂无无引用对象（孤儿对象）异常记录。
                            </td>
                          </tr>
                        ) : (
                          batch.orphanItems.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                              {canWrite && (
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    disabled={item.status === 'cleaned'}
                                    checked={selectedOrphanIds.includes(item.id)}
                                    onChange={() =>
                                      toggleSelection(
                                        selectedOrphanIds,
                                        setSelectedOrphanIds,
                                        item.id
                                      )
                                    }
                                    className="accent-[#0284C7]"
                                  />
                                </td>
                              )}
                              <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                                {item.id}
                              </td>
                              <td className="px-3 py-2.5 min-w-[230px]">
                                <div className="font-mono text-[11px] font-semibold text-slate-800 break-all">
                                  {item.objectKey}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  前缀：{item.prefix}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono-num text-[11px] text-slate-700">
                                <div className="font-bold">{formatBytes(item.fileSize)}</div>
                                <div className="text-slate-400 mt-0.5">{item.lastModifiedAt}</div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap text-[11px]">
                                <div className="font-semibold text-slate-700">
                                  {item.storageClass}
                                </div>
                                <div className="font-mono text-slate-400 mt-0.5">
                                  {item.versionId}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-amber-800 font-medium min-w-[140px]">
                                {item.matchResult}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${
                                    ORPHAN_STATUS_META[item.status].badgeClass
                                  }`}
                                >
                                  {ORPHAN_STATUS_META[item.status].label}
                                </span>
                                {item.cleanConfirmBatch && (
                                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                                    批次：{item.cleanConfirmBatch}
                                  </div>
                                )}
                                {item.reviewNote && (
                                  <div className="text-[11px] text-slate-500 mt-1 max-w-[180px] line-clamp-2">
                                    {item.reviewNote}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                                {canWrite && item.status !== 'cleaned' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewModalState({
                                        kind: 'orphan',
                                        targetIds: [item.id],
                                        summary: `${item.id} · ${item.objectKey}`,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold cursor-pointer"
                                  >
                                    复核处置
                                  </button>
                                )}
                                {canWrite && item.status === 'confirmed_cleanable' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewModalState({
                                        kind: 'orphan',
                                        targetIds: [item.id],
                                        summary: `${item.id} · ${item.objectKey}`,
                                        mode: 'cleanup_only',
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>确认清理</span>
                                  </button>
                                )}
                                {!canWrite && (
                                  <span className="text-[11px] text-slate-400">只读</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* Tab C */}
              {activeTab === 'mismatch' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      比对优先级：优先核对对象 Key + 版本/ETag/摘要，其次比对文件字节大小。
                    </span>
                    {canWrite && selectedMismatchIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewModalState({
                            kind: 'mismatch',
                            targetIds: selectedMismatchIds,
                            summary: `已勾选 ${selectedMismatchIds.length} 条大小/版本不一致记录`,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                      >
                        批量复核处置（{selectedMismatchIds.length}）
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          {canWrite && <th className="px-3 py-2.5 w-9" />}
                          <th className="px-3 py-2.5">异常 ID</th>
                          <th className="px-3 py-2.5">业务对象 / 队伍 / 作品</th>
                          <th className="px-3 py-2.5">对象 Key</th>
                          <th className="px-3 py-2.5">索引大小 vs 存储大小</th>
                          <th className="px-3 py-2.5">版本 / 摘要 vs ETag</th>
                          <th className="px-3 py-2.5">差异类型</th>
                          <th className="px-3 py-2.5">核实状态</th>
                          <th className="px-3 py-2.5 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {batch.mismatchItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={canWrite ? 9 : 8}
                              className="px-4 py-8 text-center text-slate-400"
                            >
                              暂无大小或版本不一致异常记录。
                            </td>
                          </tr>
                        ) : (
                          batch.mismatchItems.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                              {canWrite && (
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    checked={selectedMismatchIds.includes(item.id)}
                                    onChange={() =>
                                      toggleSelection(
                                        selectedMismatchIds,
                                        setSelectedMismatchIds,
                                        item.id
                                      )
                                    }
                                    className="accent-[#0284C7]"
                                  />
                                </td>
                              )}
                              <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                                {item.id}
                              </td>
                              <td className="px-3 py-2.5 min-w-[170px]">
                                <div className="font-semibold text-slate-800">{item.workName}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {item.teamName} · {item.bizId}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-slate-700 break-all min-w-[200px]">
                                {item.objectKey}
                              </td>
                              <td className="px-3 py-2.5 font-mono-num text-[11px] whitespace-nowrap">
                                <div>索引：{formatBytes(item.indexSize)}</div>
                                <div
                                  className={
                                    item.indexSize !== item.storageSize
                                      ? 'text-red-600 font-bold mt-0.5'
                                      : 'text-slate-500 mt-0.5'
                                  }
                                >
                                  存储：{formatBytes(item.storageSize)}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap">
                                <div>
                                  索引：{item.indexVersion} / {item.indexDigest}
                                </div>
                                <div className="text-red-600 mt-0.5">
                                  存储：{item.storageVersion} / {item.storageEtag}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <span className="inline-flex px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold">
                                  {MISMATCH_DIFF_LABEL[item.diffType]}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${
                                    MISMATCH_STATUS_META[item.status].badgeClass
                                  }`}
                                >
                                  {MISMATCH_STATUS_META[item.status].label}
                                </span>
                                {item.reviewNote && (
                                  <div className="text-[11px] text-slate-500 mt-1 max-w-[160px] line-clamp-2">
                                    {item.reviewNote}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                {canWrite ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewModalState({
                                        kind: 'mismatch',
                                        targetIds: [item.id],
                                        summary: `${item.id} · ${item.objectKey}`,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold cursor-pointer"
                                  >
                                    复核处置
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">只读</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* 区块4：迁移、备份、归档与清理动作流水 */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                四、迁移、备份、归档与清理动作流水
              </h3>
              <span className="text-[11px] text-slate-500">
                说明：对象自动生命周期分层/归档属于存储治理动作，不等同于删除。
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-200">
                <div className="text-[11px] text-[#0369A1]">存储迁移</div>
                <div className="text-lg font-extrabold font-mono-num text-[#0369A1]">
                  {stats.migrationCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/50 border border-violet-200">
                <div className="text-[11px] text-violet-700">分层 / 归档降级</div>
                <div className="text-lg font-extrabold font-mono-num text-violet-700">
                  {stats.tieringCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
                <div className="text-[11px] text-emerald-700">备份 / 冗余校验</div>
                <div className="text-lg font-extrabold font-mono-num text-emerald-700">
                  {stats.backupCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200">
                <div className="text-[11px] text-orange-800">人工确认清理</div>
                <div className="text-lg font-extrabold font-mono-num text-orange-800">
                  {stats.cleanupCount}
                </div>
              </div>
            </div>

            {batch.storageActions.length === 0 ? (
              <div className="py-6 text-center rounded-xl border border-dashed border-slate-200 text-slate-400">
                本批次无存储流转动作
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5">动作类型</th>
                      <th className="px-3.5 py-2.5">动作标题 / 源与目标</th>
                      <th className="px-3.5 py-2.5">数量（成功/失败）</th>
                      <th className="px-3.5 py-2.5">耗时</th>
                      <th className="px-3.5 py-2.5">操作人 / 时间</th>
                      <th className="px-3.5 py-2.5">摘要 / 清理明细</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batch.storageActions.map((act) => (
                      <tr key={act.id} className="hover:bg-slate-50/70 align-top">
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${
                              STORAGE_ACTION_META[act.actionType].badgeClass
                            }`}
                          >
                            {STORAGE_ACTION_META[act.actionType].label}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 min-w-[200px]">
                          <div className="font-bold text-slate-800">{act.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {act.sourceTarget}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-num">
                          <span className="font-bold text-slate-900">{act.totalCount}</span>
                          <span className="text-emerald-700 ml-1">({act.successCount}成功</span>
                          <span className="text-slate-400"> / </span>
                          <span className={act.failCount > 0 ? 'text-red-600 font-bold' : 'text-slate-500'}>
                            {act.failCount}失败)
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-num text-slate-600">
                          {formatDuration(act.durationSec)}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap text-[11px] text-slate-600">
                          <div>{act.operator}</div>
                          <div className="font-mono-num text-slate-400 mt-0.5">{act.time}</div>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600 min-w-[220px]">
                          <div>{act.summary}</div>
                          {act.objectKey && (
                            <div className="mt-1 text-[11px] font-mono text-orange-800 break-all">
                              对象：{act.objectKey}（批次 {act.confirmBatch}）
                            </div>
                          )}
                          {act.reason && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              原因：{act.reason}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 区块5：异常问题报告导出 */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#0284C7]" />
                <span>五、异常问题报告导出（7-Sheet 标准化 Excel）</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                包含：Sheet1 批次概览与口径、Sheet2 正常处理中排除清单、Sheet3 索引缺对象、Sheet4 对象无引用（待核实）、Sheet5 大小/版本不一致、Sheet6 存储流转/清理动作、Sheet7 复核记录。导出动作自动写入审计日志。
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportFullReport}
              className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>导出问题报告</span>
            </button>
          </section>

          {/* 区块6：复核记录（只读留痕，不可删除） */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-[#0284C7]" />
                <span>六、复核记录与处置流水（只读留痕，不可删除）</span>
              </h3>
              {batch.completedReviewAt && (
                <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-semibold">
                  已由 {batch.completedReviewBy} 于 {batch.completedReviewAt} 完成复核 · 结论：
                  {batch.reviewConclusion
                    ? REVIEW_CONCLUSION_LABEL[batch.reviewConclusion]
                    : '-'}
                </div>
              )}
            </div>

            {batch.reviewSummaryNote && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                <strong>复核总结备注：</strong>
                {batch.reviewSummaryNote}
              </div>
            )}

            <div className="space-y-2.5">
              {batch.reviewLogs.length === 0 ? (
                <div className="text-center text-slate-400 py-4">暂无复核流水</div>
              ) : (
                batch.reviewLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <Clock className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-slate-800">
                          {log.operator} ·{' '}
                          <span className="text-[#0369A1]">{log.action}</span>
                          {log.conclusion && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px]">
                              {REVIEW_CONCLUSION_LABEL[log.conclusion]}
                            </span>
                          )}
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-400">
                          {log.time}
                        </span>
                      </div>
                      <div className="text-slate-600 mt-1">
                        <span className="font-mono text-[11px] text-slate-500 mr-2">
                          [{log.targetId}]
                        </span>
                        {log.note}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <div className="text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
            {stats.pendingAnomalies > 0 ? (
              <span>
                尚有 <strong className="text-amber-700 font-mono-num">{stats.pendingAnomalies}</strong> 项待核实异常未处置，处理完毕后方可【完成批次复核】。
              </span>
            ) : batch.completedReviewAt ? (
              <span className="text-emerald-700 font-semibold">本批次已完成复核闭环。</span>
            ) : (
              <span>全部异常均已处置，可提交完成批次复核。</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              关闭
            </button>
            {canWrite && !batch.completedReviewAt && batch.status === 'completed' && (
              <button
                type="button"
                disabled={!canCompleteReview}
                onClick={() => setCompleteModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>完成批次复核</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 业务记录快捷查看小弹层 */}
      {viewingBizRecord && (
        <div className="fixed inset-0 z-[75] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden text-xs">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold">业务索引记录快照</span>
              <button
                type="button"
                onClick={() => setViewingBizRecord(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-slate-700">
              <div><strong>业务类型 / ID：</strong>{viewingBizRecord.bizType} · {viewingBizRecord.bizId}</div>
              <div><strong>所属赛事：</strong>{viewingBizRecord.competitionName}</div>
              <div><strong>参赛队伍：</strong>{viewingBizRecord.teamName}</div>
              <div><strong>作品名称：</strong>{viewingBizRecord.workName}</div>
              <div><strong>文件名称：</strong>{viewingBizRecord.fileName}</div>
              <div className="break-all font-mono text-[11px] bg-slate-50 border border-slate-200 p-2.5 rounded-lg">
                Key：{viewingBizRecord.objectKey}
                <br />
                大小：{formatBytes(viewingBizRecord.indexSize)}｜版本：{viewingBizRecord.indexVersion}
                <br />
                摘要：{viewingBizRecord.indexDigest}
              </div>
              <div><strong>最后更新时间：</strong><span className="font-mono-num">{viewingBizRecord.indexUpdatedAt}</span></div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingBizRecord(null)}
                  className="px-4 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold cursor-pointer"
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 复核处置弹窗 */}
      {reviewModalState && (
        <ReviewActionModal
          kind={reviewModalState.kind}
          targetIds={reviewModalState.targetIds}
          targetSummary={reviewModalState.summary}
          mode={reviewModalState.mode}
          onClose={() => setReviewModalState(null)}
          onSubmit={(nextStatus, note, executeCleanup) => {
            onApplyReviewAction(
              batch.id,
              reviewModalState.kind,
              reviewModalState.targetIds,
              nextStatus,
              note,
              executeCleanup
            );
            if (reviewModalState.kind === 'missing') setSelectedMissingIds([]);
            if (reviewModalState.kind === 'orphan') setSelectedOrphanIds([]);
            if (reviewModalState.kind === 'mismatch') setSelectedMismatchIds([]);
            setReviewModalState(null);
          }}
        />
      )}

      {/* 完成批次复核弹窗 */}
      {completeModalOpen && (
        <CompleteBatchReviewModal
          batchNo={batch.batchNo}
          onClose={() => setCompleteModalOpen(false)}
          onSubmit={(conclusion, note) => {
            onCompleteBatchReview(batch.id, conclusion, note);
            setCompleteModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
