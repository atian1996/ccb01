import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  FileCheck2,
  FolderDown,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import {
  BATCH_AGGREGATE_STATUS_LABEL,
  BATCH_TRANSFER_STATUS_LABEL,
  type BatchAggregateStatus,
  type BatchTransferStatus,
  type DownloadLedgerResult,
  type DownloadLedgerType,
  type PreviewBatchManifestDraftRow,
  type WorksBatchDownloadBatch,
  type WorksBatchDownloadItem,
  type WorksDownloadLedgerRecord,
} from '../data/worksReviewDownloadData';

// ============================================================================
// 共享样式辅助（明确状态文本 + 语义色彩 + 表格等宽数字）
// ============================================================================

function getAggregateStatusBadgeClass(status: BatchAggregateStatus): string {
  switch (status) {
    case 'generating':
      return 'bg-sky-50 text-[#0284C7] border-sky-200';
    case 'downloadable':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'partial_failed':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

function getTransferStatusBadgeClass(
  status: BatchTransferStatus,
  permissionRevoked?: boolean
): string {
  if (permissionRevoked) {
    return 'bg-slate-200 text-slate-600 border-slate-300';
  }
  switch (status) {
    case 'pending':
      return 'bg-sky-50 text-[#0284C7] border-sky-200';
    case 'downloadable':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'confirmed_saved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'failed':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'unconfirmed':
      return 'bg-amber-50 text-amber-800 border-amber-300';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function exportBatchManifestCsv(batch: WorksBatchDownloadBatch): void {
  const esc = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headers = [
    '批次号',
    '作品编号',
    '作品名称',
    '附件名称',
    '附件版本',
    '大小',
    '校验摘要(SHA256)',
    '压缩/分卷说明',
    '传输状态',
    '重试次数',
    '签名链接有效期',
    '备注/失败原因',
  ];
  const rows = batch.items.map((item) => [
    batch.batchId,
    item.workCode,
    item.workTitle,
    item.attachmentName,
    item.attachmentVersion,
    item.sizeLabel,
    `${item.sizeLabel} | ${item.checksumHash}`,
    item.packNote,
    item.permissionRevoked
      ? '权限已变化，不可重试'
      : BATCH_TRANSFER_STATUS_LABEL[item.transferStatus],
    item.retryCount,
    item.signedExpiresAt,
    item.revokedReason || item.failureReason || '正常',
  ]);
  const csvContent =
    '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${batch.batchId}_批量下载清单_${batch.fileCount}个文件.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// 弹窗 A：「生成批量下载清单」确认弹窗
// ============================================================================

interface WorksBatchCreateConfirmModalProps {
  open: boolean;
  competitionTitle: string;
  stageLabel: string;
  draft: {
    workCount: number;
    attachmentCount: number;
    totalSizeLabel: string;
    rows: PreviewBatchManifestDraftRow[];
  } | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const WorksBatchCreateConfirmModal: React.FC<WorksBatchCreateConfirmModalProps> = ({
  open,
  competitionTitle,
  stageLabel,
  draft,
  onCancel,
  onConfirm,
}) => {
  if (!open || !draft) return null;

  return (
    <div className="fixed inset-0 z-[55] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* 顶部标题 */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
              <FolderDown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 truncate">
                生成批量下载清单
              </h3>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {competitionTitle} · {stageLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 汇总 KPI 条 */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
          <div className="px-4 py-3 rounded-lg bg-slate-50/80 border border-slate-200">
            <div className="text-[11px] font-medium text-slate-500">已选作品数</div>
            <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {draft.workCount} <span className="text-xs font-semibold text-slate-500">件</span>
            </div>
          </div>
          <div className="px-4 py-3 rounded-lg bg-slate-50/80 border border-slate-200">
            <div className="text-[11px] font-medium text-slate-500">附件总数（含分卷共 {draft.rows.length} 项）</div>
            <div className="text-lg font-bold font-mono text-[#0284C7] tabular-nums mt-0.5">
              {draft.attachmentCount} <span className="text-xs font-semibold text-slate-500">个附件</span>
            </div>
          </div>
          <div className="px-4 py-3 rounded-lg bg-slate-50/80 border border-slate-200">
            <div className="text-[11px] font-medium text-slate-500">总大小</div>
            <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {draft.totalSizeLabel}
            </div>
          </div>
        </div>

        {/* 清单预览表 */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3.5 whitespace-nowrap">作品编号</th>
                  <th className="py-3 px-3.5">作品名称</th>
                  <th className="py-3 px-3.5">附件名称</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">附件版本</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">大小</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">校验摘要（SHA256）</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">压缩/分卷说明</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {draft.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      所选作品暂未上传可下载附件
                    </td>
                  </tr>
                ) : (
                  draft.rows.map((row) => (
                    <tr key={row.tempId} className="hover:bg-sky-50/35">
                      <td className="py-3 px-3.5 font-mono font-bold text-[#0369A1] whitespace-nowrap">
                        {row.workCode}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-slate-900 max-w-[200px]">
                        <div className="line-clamp-2">{row.workTitle}</div>
                      </td>
                      <td className="py-3 px-3.5 text-slate-800 font-semibold max-w-[210px]">
                        <div className="truncate" title={row.attachmentName}>
                          {row.attachmentName}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200 font-mono text-[11px] font-bold">
                          {row.attachmentVersion}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                        {row.sizeLabel}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        <span title={`SHA256: ${row.checksumHash}`}>{row.checksumSummary}</span>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${
                            row.packNote.startsWith('分卷')
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {row.packNote}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-[#0369A1] text-xs font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0" />
            <span>确认后生成批次清单，下载走短时效签名链接并记台账</span>
          </div>
        </div>

        {/* 底部操作按钮 */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={draft.rows.length === 0}
            onClick={onConfirm}
            className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>确认生成</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 弹窗 B：批次详情大弹窗（5 种传输状态 + 4 种批次状态 + 选择性重试重新鉴权）
// ============================================================================

interface WorksBatchDetailModalProps {
  batch: WorksBatchDownloadBatch | null;
  onClose: () => void;
  onDownloadItem: (batchId: string, item: WorksBatchDownloadItem) => void;
  onConfirmItemSaved: (batchId: string, itemId: string) => void;
  onMarkItemNotSaved: (batchId: string, itemId: string) => void;
  onDownloadAllDownloadable: (batchId: string) => void;
  onExecuteRetrySelected: (batchId: string, itemIds: string[]) => void;
}

export const WorksBatchDetailModal: React.FC<WorksBatchDetailModalProps> = ({
  batch,
  onClose,
  onDownloadItem,
  onConfirmItemSaved,
  onMarkItemNotSaved,
  onDownloadAllDownloadable,
  onExecuteRetrySelected,
}) => {
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [retryConfirmIds, setRetryConfirmIds] = useState<string[] | null>(null);

  useEffect(() => {
    setSelectedItemIds([]);
    setRetryConfirmIds(null);
  }, [batch?.batchId]);

  const retryableItems = useMemo(() => {
    if (!batch) return [];
    return batch.items.filter(
      (it) =>
        !it.permissionRevoked &&
        (it.transferStatus === 'failed' || it.transferStatus === 'unconfirmed')
    );
  }, [batch]);

  const downloadableCount = useMemo(() => {
    if (!batch) return 0;
    return batch.items.filter(
      (it) => !it.permissionRevoked && it.transferStatus === 'downloadable'
    ).length;
  }, [batch]);

  const selectedRetryableIds = useMemo(() => {
    if (!batch) return [];
    return selectedItemIds.filter((id) => {
      const target = batch.items.find((it) => it.id === id);
      return (
        target &&
        !target.permissionRevoked &&
        (target.transferStatus === 'failed' || target.transferStatus === 'unconfirmed')
      );
    });
  }, [batch, selectedItemIds]);

  if (!batch) return null;

  const selectableItems = batch.items.filter((it) => !it.permissionRevoked);
  const allSelected =
    selectableItems.length > 0 &&
    selectableItems.every((it) => selectedItemIds.includes(it.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(selectableItems.map((it) => it.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleTriggerBulkRetry = () => {
    const targets =
      selectedRetryableIds.length > 0
        ? selectedRetryableIds
        : retryableItems.map((it) => it.id);
    if (targets.length === 0) return;
    setRetryConfirmIds(targets);
  };

  return (
    <>
      <div className="fixed inset-0 z-[56] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[92vh]">
          {/* 顶部批次元数据 */}
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-slate-500">批次号</span>
                <span className="font-mono text-base font-extrabold text-[#0369A1] tabular-nums">
                  {batch.batchId}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-xs font-bold ${getAggregateStatusBadgeClass(
                    batch.status
                  )}`}
                >
                  {batch.status === 'generating' && <Loader2 className="w-3 h-3 animate-spin" />}
                  {BATCH_AGGREGATE_STATUS_LABEL[batch.status]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                <span>
                  创建时间：<strong className="font-mono text-slate-800">{batch.createdAt}</strong>
                </span>
                <span>
                  创建人：<strong className="text-slate-900">{batch.creatorName}</strong>
                </span>
                <span>
                  文件总数 / 总大小：
                  <strong className="font-mono text-slate-900 tabular-nums">
                    {batch.fileCount} 个 / {batch.totalSizeLabel}
                  </strong>
                </span>
                <span className="text-slate-500">
                  {batch.competitionTitle} · {batch.reviewStage === 'school' ? '校内评审' : '初赛评审'}
                </span>
              </div>
            </div>

            {/* 顶部操作按钮 */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={downloadableCount === 0 || batch.status === 'generating'}
                onClick={() => onDownloadAllDownloadable(batch.batchId)}
                className="px-3.5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载全部可下载项（{downloadableCount}）</span>
              </button>

              <button
                type="button"
                disabled={retryableItems.length === 0 || batch.status === 'generating'}
                onClick={handleTriggerBulkRetry}
                className="px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {selectedRetryableIds.length > 0
                    ? `仅重试失败/未完成项（已选 ${selectedRetryableIds.length}）`
                    : `仅重试失败/未完成项（${retryableItems.length}）`}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>

          {/* 批次生成中提示 */}
          {batch.status === 'generating' && (
            <div className="px-6 py-2.5 bg-sky-50 border-b border-sky-200 text-[#0369A1] text-xs font-bold flex items-center gap-2 shrink-0">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>正在为清单文件计算校验摘要并签发短时效下载链接（TTL 15分钟），请稍候...</span>
            </div>
          )}

          {/* 清单明细表 */}
          <div className="p-6 overflow-y-auto flex-1">
            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1160px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-3 w-10">
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        className="text-slate-500 hover:text-[#0284C7] cursor-pointer flex items-center"
                        title="全选 / 取消全选"
                      >
                        {allSelected ? (
                          <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">作品编号</th>
                    <th className="py-3 px-3">作品名称</th>
                    <th className="py-3 px-3">附件名称</th>
                    <th className="py-3 px-3 whitespace-nowrap">附件版本</th>
                    <th className="py-3 px-3 whitespace-nowrap">大小</th>
                    <th className="py-3 px-3 whitespace-nowrap">校验摘要</th>
                    <th className="py-3 px-3 whitespace-nowrap">压缩/分卷说明</th>
                    <th className="py-3 px-3 whitespace-nowrap">传输状态</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {batch.items.map((item) => {
                    const isChecked = selectedItemIds.includes(item.id);
                    const isRevoked = Boolean(item.permissionRevoked);
                    return (
                      <tr
                        key={item.id}
                        className={
                          isRevoked
                            ? 'bg-slate-100/80 text-slate-400'
                            : isChecked
                            ? 'bg-sky-50/45'
                            : 'hover:bg-sky-50/25'
                        }
                      >
                        <td className="py-3.5 px-3 align-top">
                          <button
                            type="button"
                            disabled={isRevoked}
                            onClick={() => toggleSelectOne(item.id)}
                            className="text-slate-400 hover:text-[#0284C7] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed mt-0.5"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold whitespace-nowrap align-top">
                          <span className={isRevoked ? 'text-slate-400' : 'text-[#0369A1]'}>
                            {item.workCode}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 max-w-[180px] align-top">
                          <div
                            className={`font-bold line-clamp-2 ${
                              isRevoked ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {item.workTitle}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 max-w-[200px] align-top">
                          <div
                            className={`font-semibold truncate ${
                              isRevoked ? 'text-slate-400' : 'text-slate-800'
                            }`}
                            title={item.attachmentName}
                          >
                            {item.attachmentName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            有效期至 {item.signedExpiresAt}
                            {item.retryCount > 0 && ` · 已重申 ${item.retryCount} 次`}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap align-top">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[11px] font-bold">
                            {item.attachmentVersion}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono whitespace-nowrap tabular-nums align-top">
                          {item.sizeLabel}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap align-top">
                          <span title={`SHA256: ${item.checksumHash}`}>{item.checksumSummary}</span>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap align-top">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${
                              item.packNote.startsWith('分卷')
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {item.packNote}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 align-top min-w-[210px]">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${getTransferStatusBadgeClass(
                              item.transferStatus,
                              isRevoked
                            )}`}
                          >
                            {isRevoked && <Lock className="w-3 h-3" />}
                            {isRevoked
                              ? '权限已变化，不可重试'
                              : BATCH_TRANSFER_STATUS_LABEL[item.transferStatus]}
                          </span>

                          {isRevoked && item.revokedReason && (
                            <div className="text-[11px] text-red-600 font-semibold mt-1 leading-snug">
                              {item.revokedReason}
                            </div>
                          )}

                          {!isRevoked && item.transferStatus === 'unconfirmed' && (
                            <div className="text-[11px] text-amber-800 font-semibold mt-1 leading-snug flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0 text-amber-600" />
                              <span>无法确认本地是否保存成功，请确认</span>
                            </div>
                          )}

                          {!isRevoked && item.transferStatus === 'failed' && item.failureReason && (
                            <div className="text-[11px] text-red-600 mt-1 leading-snug">
                              {item.failureReason}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap align-top">
                          {isRevoked ? (
                            <span className="text-[11px] font-bold text-slate-400">
                              权限已变化，不可重试
                            </span>
                          ) : item.transferStatus === 'pending' ? (
                            <span className="text-[11px] text-slate-400 font-semibold">
                              签名生成中...
                            </span>
                          ) : item.transferStatus === 'downloadable' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onDownloadItem(batch.batchId, item)}
                                className="px-2.5 py-1 rounded bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>下载</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onConfirmItemSaved(batch.batchId, item.id)}
                                className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                确认已保存
                              </button>
                              <button
                                type="button"
                                onClick={() => onMarkItemNotSaved(batch.batchId, item.id)}
                                className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 text-slate-600 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                标记未保存
                              </button>
                            </div>
                          ) : item.transferStatus === 'unconfirmed' ? (
                            <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onConfirmItemSaved(batch.batchId, item.id)}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                确认已保存
                              </button>
                              <button
                                type="button"
                                onClick={() => onMarkItemNotSaved(batch.batchId, item.id)}
                                className="px-2.5 py-1 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                标记未保存
                              </button>
                              <button
                                type="button"
                                onClick={() => setRetryConfirmIds([item.id])}
                                className="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                重新申请下载
                              </button>
                            </div>
                          ) : item.transferStatus === 'failed' ? (
                            <button
                              type="button"
                              onClick={() => setRetryConfirmIds([item.id])}
                              className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>重新申请下载</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>已完成本地保存</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 选择性重试二次确认弹窗 */}
      {retryConfirmIds && retryConfirmIds.length > 0 && (
        <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <h4 className="text-sm font-extrabold text-slate-900">重试鉴权与凭据更新确认</h4>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900 text-sm">
                重试将重新核对权限并更新访问凭据，是否继续？
              </p>
              <p className="text-slate-600">
                本次仅对选中的 <strong className="font-mono text-[#0284C7]">{retryConfirmIds.length}</strong> 项重新发起评审开关、截止时间、专家分配资格与附件版本核验：
                核验通过将签发新短时效链接；若权限或版本已发生变化，对应项将标记为“权限已变化，不可重试”。
              </p>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRetryConfirmIds(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const ids = [...retryConfirmIds];
                  setRetryConfirmIds(null);
                  onExecuteRetrySelected(batch.batchId, ids);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
              >
                确认继续重试
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ============================================================================
// 弹窗 C：【批量下载清单】批次历史入口列表弹窗
// ============================================================================

interface WorksBatchHistoryModalProps {
  open: boolean;
  batches: WorksBatchDownloadBatch[];
  stageLabel: string;
  onClose: () => void;
  onOpenBatchDetail: (batchId: string) => void;
  onContinueDownloadBatch: (batchId: string) => void;
  onRetryFailedInBatch: (batchId: string) => void;
  onOpenLedgerForBatch: (batchId: string) => void;
}

export const WorksBatchHistoryModal: React.FC<WorksBatchHistoryModalProps> = ({
  open,
  batches,
  stageLabel,
  onClose,
  onOpenBatchDetail,
  onContinueDownloadBatch,
  onRetryFailedInBatch,
  onOpenLedgerForBatch,
}) => {
  const [kw, setKw] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BatchAggregateStatus>('all');
  const [retryConfirmBatchId, setRetryConfirmBatchId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return batches.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (kw.trim()) {
        const lower = kw.trim().toLowerCase();
        if (
          !b.batchId.toLowerCase().includes(lower) &&
          !b.competitionTitle.toLowerCase().includes(lower)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [batches, kw, statusFilter]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-[54] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[88vh]">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  批量下载清单（{stageLabel}）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  查看已生成的批量下载批次，支持继续下载、仅重试失败/未完成项及导出清单（跨登录持久保留）
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-3.5 bg-white border-b border-slate-100 flex flex-wrap items-center gap-3 shrink-0">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder="搜索批次号（如 DL-20261229-001）或赛事名称..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BatchAggregateStatus)}
              className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部批次状态</option>
              <option value="generating">生成中</option>
              <option value="downloadable">可下载</option>
              <option value="partial_failed">部分失败</option>
              <option value="completed">已完成</option>
            </select>
          </div>

          <div className="p-6 overflow-y-auto flex-1">
            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[840px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 whitespace-nowrap">批次号</th>
                    <th className="py-3 px-4 whitespace-nowrap">创建时间</th>
                    <th className="py-3 px-4 whitespace-nowrap">作品数 / 文件数</th>
                    <th className="py-3 px-4 whitespace-nowrap">总大小</th>
                    <th className="py-3 px-4 whitespace-nowrap">批次状态</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        暂无符合条件的批量下载清单批次
                      </td>
                    </tr>
                  ) : (
                    filtered.map((batch) => {
                      const downloadableCnt = batch.items.filter(
                        (i) => !i.permissionRevoked && i.transferStatus === 'downloadable'
                      ).length;
                      const retryableCnt = batch.items.filter(
                        (i) =>
                          !i.permissionRevoked &&
                          (i.transferStatus === 'failed' || i.transferStatus === 'unconfirmed')
                      ).length;
                      return (
                        <tr key={batch.batchId} className="hover:bg-sky-50/30">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono font-extrabold text-[#0369A1]">
                              {batch.batchId}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                              {batch.competitionTitle}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                            {batch.createdAt}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800 whitespace-nowrap tabular-nums">
                            {batch.workCount} 件 / {batch.fileCount} 个
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                            {batch.totalSizeLabel}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${getAggregateStatusBadgeClass(
                                batch.status
                              )}`}
                            >
                              {BATCH_AGGREGATE_STATUS_LABEL[batch.status]}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenBatchDetail(batch.batchId)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                查看清单
                              </button>
                              <button
                                type="button"
                                disabled={downloadableCnt === 0}
                                onClick={() => onContinueDownloadBatch(batch.batchId)}
                                className="px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-[#0369A1] text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                              >
                                继续下载
                              </button>
                              <button
                                type="button"
                                disabled={retryableCnt === 0}
                                onClick={() => setRetryConfirmBatchId(batch.batchId)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                              >
                                仅重试失败项
                              </button>
                              <button
                                type="button"
                                onClick={() => exportBatchManifestCsv(batch)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                导出清单
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenLedgerForBatch(batch.batchId)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                              >
                                流水
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              关闭
            </button>
          </div>
        </div>
      </div>

      {retryConfirmBatchId && (
        <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <h4 className="text-sm font-extrabold text-slate-900">重试鉴权与凭据更新确认</h4>
            </div>
            <div className="p-5 space-y-2 text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900 text-sm">
                重试将重新核对权限并更新访问凭据，是否继续？
              </p>
              <p className="text-slate-600">
                仅对批次 <strong className="font-mono text-[#0369A1]">{retryConfirmBatchId}</strong>{' '}
                中的失败/未完成项重新核验权限与更新短时效签名链接。
              </p>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRetryConfirmBatchId(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const bid = retryConfirmBatchId;
                  setRetryConfirmBatchId(null);
                  onRetryFailedInBatch(bid);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
              >
                确认继续重试
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ============================================================================
// 弹窗 D：【下载记录】当前专家个人下载台账弹窗
// ============================================================================

interface WorksDownloadLedgerModalProps {
  open: boolean;
  records: WorksDownloadLedgerRecord[];
  userName: string;
  userAccount: string;
  initialBatchIdFilter?: string;
  onClose: () => void;
}

export const WorksDownloadLedgerModal: React.FC<WorksDownloadLedgerModalProps> = ({
  open,
  records,
  userName,
  userAccount,
  initialBatchIdFilter = '',
  onClose,
}) => {
  const [kw, setKw] = useState('');
  const [batchIdFilter, setBatchIdFilter] = useState(initialBatchIdFilter);
  const [resultFilter, setResultFilter] = useState<'all' | DownloadLedgerResult>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | DownloadLedgerType>('all');

  useEffect(() => {
    if (open) {
      setBatchIdFilter(initialBatchIdFilter);
    }
  }, [open, initialBatchIdFilter]);

  const filtered = useMemo(() => {
    return records.filter((rec) => {
      if (resultFilter !== 'all' && rec.result !== resultFilter) return false;
      if (typeFilter !== 'all' && rec.downloadType !== typeFilter) return false;
      if (batchIdFilter.trim()) {
        if (!(rec.batchId || '').toLowerCase().includes(batchIdFilter.trim().toLowerCase())) {
          return false;
        }
      }
      if (kw.trim()) {
        const lower = kw.trim().toLowerCase();
        const hay = `${rec.workCode} ${rec.workTitle} ${rec.attachmentName} ${rec.taskLabel} ${rec.detailMessage}`.toLowerCase();
        if (!hay.includes(lower)) return false;
      }
      return true;
    });
  }, [records, resultFilter, typeFilter, batchIdFilter, kw]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[62] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                我的下载记录（个人受控下载台账）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                当前评审人：<strong className="text-slate-800">{userName}</strong>（账号{' '}
                <span className="font-mono">{userAccount}</span>）· 记录单文件下载、打包下载、批量清单下载及异常拦截流水
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 搜索筛选区 */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center shrink-0">
          <div className="md:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="搜索作品编号、作品名称、附件名称..."
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              value={batchIdFilter}
              onChange={(e) => setBatchIdFilter(e.target.value)}
              placeholder="按批次号筛选（如 DL-20261229-001）"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value as 'all' | DownloadLedgerResult)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部结果</option>
              <option value="成功">成功</option>
              <option value="失败">失败</option>
              <option value="拦截">拦截</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | DownloadLedgerType)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部下载方式</option>
              <option value="单文件下载">单文件下载</option>
              <option value="单作品打包">单作品打包</option>
              <option value="批量清单下载">批量清单下载</option>
              <option value="重新申请凭据">重新申请凭据</option>
            </select>
          </div>
          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setKw('');
                setBatchIdFilter('');
                setResultFilter('all');
                setTypeFilter('all');
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              重置
            </button>
          </div>
        </div>

        {/* 流水表格 */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1060px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3.5 whitespace-nowrap">下载时间</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">操作人 / 账号</th>
                  <th className="py-3 px-3.5">任务（赛事 · 阶段）</th>
                  <th className="py-3 px-3.5">作品编号与名称</th>
                  <th className="py-3 px-3.5">附件名称与版本</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">下载结果 / 原因</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">IP</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">批次号</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      当前筛选条件下暂无下载流水记录
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => (
                    <tr key={rec.id} className="hover:bg-sky-50/25">
                      <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap align-top">
                        {rec.downloadedAt}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap align-top">
                        <div className="font-bold text-slate-900">{rec.operatorName}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {rec.operatorAccount}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 max-w-[190px] align-top">
                        <div className="font-semibold text-slate-800 line-clamp-2">
                          {rec.taskLabel}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{rec.downloadType}</div>
                      </td>
                      <td className="py-3 px-3.5 max-w-[200px] align-top">
                        <div className="font-mono font-bold text-[#0369A1]">{rec.workCode}</div>
                        <div className="text-slate-700 line-clamp-2 mt-0.5">{rec.workTitle}</div>
                      </td>
                      <td className="py-3 px-3.5 max-w-[190px] align-top">
                        <div className="font-semibold text-slate-800 truncate" title={rec.attachmentName}>
                          {rec.attachmentName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          版本 {rec.attachmentVersion}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 max-w-[230px] align-top">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${
                            rec.result === '成功'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : rec.result === '拦截'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {rec.result}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                          {rec.detailMessage}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap align-top">
                        {rec.clientIp}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[#0369A1] font-bold whitespace-nowrap align-top">
                        {rec.batchId || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500">
            共 <strong className="font-mono text-slate-800">{filtered.length}</strong> 条记录
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
