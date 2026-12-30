import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AuditBehaviorType, AuditLogEntry } from './AuthAndUserCenter';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { CompetitionCatalogItem } from '../data/competitionData';
import {
  MISSING_STATUS_META,
  ORPHAN_STATUS_META,
  MISMATCH_STATUS_META,
  REVIEW_CONCLUSION_LABEL,
  deriveBatchStats,
  formatDuration,
  formatScheduleSummary,
  generateBatchNo,
  getNowDateTimeSec,
  loadReconciliationBatches,
  loadScheduleConfig,
  saveReconciliationBatches,
  saveScheduleConfig,
  type ReconciliationBatchRecord,
  type ReconciliationBatchStatus,
  type ReconciliationReviewConclusion,
  type ReconciliationReviewStatus,
  type ReconciliationScheduleConfig,
  type ReconciliationScopeType,
  type ReconciliationTriggerType,
} from '../data/storageReconciliationData';
import {
  exportReconciliationBatchReportExcel,
  exportReconciliationSummaryExcel,
} from '../utils/storageReconciliationExport';
import {
  ManualReconcileModal,
  ScheduleConfigModal,
  type AnomalyKind,
  type ManualReconcilePayload,
} from './StorageReconciliationModals';
import { StorageReconciliationDetailModal } from './StorageReconciliationDetailModal';

interface AdminStorageReconciliationManagementProps {
  competitions: CompetitionCatalogItem[];
  adminRole: BackendAdminRoleType;
  adminName: string;
  adminUsername: string;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

interface BatchFilterState {
  batchNo: string;
  triggerType: 'all' | ReconciliationTriggerType;
  scopeType: 'all' | ReconciliationScopeType;
  status: 'all' | ReconciliationBatchStatus;
  anomalyState: 'all' | 'none' | 'has';
  reviewStatus: 'all' | ReconciliationReviewStatus;
  startDate: string;
  endDate: string;
}

const DEFAULT_FILTERS: BatchFilterState = {
  batchNo: '',
  triggerType: 'all',
  scopeType: 'all',
  status: 'all',
  anomalyState: 'all',
  reviewStatus: 'all',
  startDate: '',
  endDate: '',
};

export function AdminStorageReconciliationManagement({
  competitions,
  adminRole,
  adminName,
  adminUsername,
  onAddAuditLog,
  onToast,
}: AdminStorageReconciliationManagementProps) {
  // 权限：超级管理员全量可写；秘书处管理员默认只读（不开放周期设置、手动触发、复核处置与清理确认）
  const canWrite = adminRole === 'super_admin';
  const cleanAdminName = adminName.replace(/（.*?）/g, '');

  const [scheduleConfig, setScheduleConfig] = useState<ReconciliationScheduleConfig>(() =>
    loadScheduleConfig()
  );
  const [batches, setBatches] = useState<ReconciliationBatchRecord[]>(() =>
    loadReconciliationBatches()
  );

  // Filters (draft vs applied)
  const [draftFilters, setDraftFilters] = useState<BatchFilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<BatchFilterState>(DEFAULT_FILTERS);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [detailModalState, setDetailModalState] = useState<{
    batchId: string;
    initialTab?: AnomalyKind;
  } | null>(null);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    saveScheduleConfig(scheduleConfig);
  }, [scheduleConfig]);

  useEffect(() => {
    saveReconciliationBatches(batches);
  }, [batches]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const pushAudit = (
    behaviorType: AuditBehaviorType,
    action: string,
    businessObject: string,
    detail: string
  ) => {
    onAddAuditLog({
      operator: `${cleanAdminName} (${adminUsername})`,
      operatorName: cleanAdminName,
      operatorAccount: adminUsername,
      operatorRole: adminRole === 'super_admin' ? '超级管理员' : '秘书处',
      ip: '10.28.104.22',
      location: '北京市海淀区（管理后台）',
      device: 'Web 管理端 / 对象存储对账',
      behaviorType,
      action,
      businessObject,
      result: '成功',
      detail,
    });
  };

  const runningBatch = useMemo(
    () => batches.find((b) => b.status === 'running' || b.status === 'queued'),
    [batches]
  );

  // Sorted batches (newest first)
  const sortedBatches = useMemo(() => {
    return [...batches].sort((a, b) => (a.startTime < b.startTime ? 1 : -1));
  }, [batches]);

  const lastFinishedBatch = useMemo(
    () => sortedBatches.find((b) => b.status === 'completed' || b.status === 'failed'),
    [sortedBatches]
  );

  const lastFinishedStats = useMemo(
    () => (lastFinishedBatch ? deriveBatchStats(lastFinishedBatch) : null),
    [lastFinishedBatch]
  );

  // KPI overview across all completed batches
  const overviewStats = useMemo(() => {
    let totalBatches = batches.length;
    let pendingAnomalies = 0;
    let excludedTotal = 0;
    let cleanupTotal = 0;
    let flowTotal = 0;
    for (const b of batches) {
      const st = deriveBatchStats(b);
      pendingAnomalies += st.pendingAnomalies;
      excludedTotal += st.excludedCount;
      cleanupTotal += st.cleanupCount;
      flowTotal += st.migrationCount + st.tieringCount + st.backupCount;
    }
    return {
      totalBatches,
      pendingAnomalies,
      excludedTotal,
      cleanupTotal,
      flowTotal,
    };
  }, [batches]);

  // Filtered list
  const filteredBatches = useMemo(() => {
    return sortedBatches.filter((b) => {
      const st = deriveBatchStats(b);
      if (
        appliedFilters.batchNo.trim() &&
        !b.batchNo.toLowerCase().includes(appliedFilters.batchNo.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        appliedFilters.triggerType !== 'all' &&
        b.triggerType !== appliedFilters.triggerType
      ) {
        return false;
      }
      if (appliedFilters.scopeType !== 'all' && b.scopeType !== appliedFilters.scopeType) {
        return false;
      }
      if (appliedFilters.status !== 'all' && b.status !== appliedFilters.status) {
        return false;
      }
      if (appliedFilters.anomalyState === 'none' && st.totalAnomalies > 0) return false;
      if (appliedFilters.anomalyState === 'has' && st.totalAnomalies === 0) return false;
      if (
        appliedFilters.reviewStatus !== 'all' &&
        st.reviewStatus !== appliedFilters.reviewStatus
      ) {
        return false;
      }
      const datePart = b.startTime.slice(0, 10);
      if (appliedFilters.startDate && datePart < appliedFilters.startDate) return false;
      if (appliedFilters.endDate && datePart > appliedFilters.endDate) return false;
      return true;
    });
  }, [sortedBatches, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedBatches = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredBatches.slice(start, start + pageSize);
  }, [filteredBatches, safePage, pageSize]);

  const activeDetailBatch = useMemo(
    () =>
      detailModalState ? batches.find((b) => b.id === detailModalState.batchId) || null : null,
    [batches, detailModalState]
  );

  // Handlers
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const handleSaveSchedule = (next: ReconciliationScheduleConfig) => {
    const nowStr = getNowDateTimeSec();
    const updated: ReconciliationScheduleConfig = {
      ...next,
      updatedBy: cleanAdminName,
      updatedAt: nowStr,
    };
    setScheduleConfig(updated);
    setScheduleModalOpen(false);
    pushAudit(
      '权限与配置变更',
      '更新对象存储自动对账周期配置',
      '系统管理 / 存储对账周期配置',
      formatScheduleSummary(updated)
    );
    onToast?.('对账周期设置已保存并写入审计日志。', 'success');
  };

  const handleTriggerManualReconcile = (payload: ManualReconcilePayload) => {
    if (runningBatch) {
      onToast?.(
        `当前已有对账任务执行中，请等待完成或查看批次 #${runningBatch.batchNo}。`,
        'error'
      );
      return;
    }

    const nowStr = getNowDateTimeSec();
    const batchNo = generateBatchNo(batches);
    const newId = `rec-manual-${Date.now()}`;
    const totalBatches = payload.scopeType === 'all' ? 4 : 2;
    const baseIndexCount =
      payload.scopeType === 'all'
        ? 18512
        : payload.scopeType === 'category'
        ? 6840
        : payload.scopeType === 'competition'
        ? 4260
        : payload.scopeType === 'date_range'
        ? 2910
        : 1240;

    const queuedRecord: ReconciliationBatchRecord = {
      id: newId,
      batchNo,
      triggerType: 'manual',
      triggeredBy: cleanAdminName,
      scopeType: payload.scopeType,
      scopeSummary: payload.scopeSummary,
      objectPrefix: payload.objectPrefix,
      batchSize: payload.batchSize,
      startTime: nowStr,
      endTime: '',
      durationSec: 0,
      snapshotTime: nowStr,
      status: 'queued',
      progressPercent: 0,
      processedBatches: 0,
      totalBatches,
      remark: payload.remark,
      indexTotalCount: 0,
      storageTotalCount: 0,
      matchedCount: 0,
      excludedItems: [],
      missingItems: [],
      orphanItems: [],
      mismatchItems: [],
      storageActions: [],
      reviewLogs: [
        {
          id: `RLOG-${Date.now()}`,
          time: nowStr,
          operator: cleanAdminName,
          targetType: 'batch',
          targetId: batchNo,
          action: '手动发起对账任务（排队中）',
          note: `对账范围：${payload.scopeSummary}；分批大小：${payload.batchSize}条/批${
            payload.remark ? `；备注：${payload.remark}` : ''
          }。`,
        },
      ],
    };

    setBatches((prev) => [queuedRecord, ...prev]);
    setManualModalOpen(false);
    setPage(1);

    pushAudit(
      '权限与配置变更',
      `手动触发对象存储对账批次 ${batchNo}`,
      batchNo,
      `范围：${payload.scopeSummary}，分批大小：${payload.batchSize}条/批，严格只读执行。`
    );
    onToast?.(`已创建对账批次 ${batchNo}，正在异步分批执行...`, 'success');

    // Simulate async batched execution with live status polling updates
    const t1 = window.setTimeout(() => {
      setBatches((prev) =>
        prev.map((b) =>
          b.id === newId
            ? {
                ...b,
                status: 'running',
                progressPercent: 35,
                processedBatches: 1,
                indexTotalCount: Math.round(baseIndexCount * 0.35),
                storageTotalCount: Math.round(baseIndexCount * 0.35),
              }
            : b
        )
      );
    }, 900);

    const t2 = window.setTimeout(() => {
      setBatches((prev) =>
        prev.map((b) =>
          b.id === newId
            ? {
                ...b,
                status: 'running',
                progressPercent: 75,
                processedBatches: Math.max(1, totalBatches - 1),
                indexTotalCount: Math.round(baseIndexCount * 0.75),
                storageTotalCount: Math.round(baseIndexCount * 0.75),
              }
            : b
        )
      );
    }, 2200);

    const t3 = window.setTimeout(() => {
      const doneTime = getNowDateTimeSec();
      setBatches((prev) =>
        prev.map((b) => {
          if (b.id !== newId) return b;
          const orphanKey = `${payload.objectPrefix || 'works/2026/prelim/tmp_sync/'}manual_check_orphan.tmp`;
          return {
            ...b,
            status: 'completed',
            progressPercent: 100,
            processedBatches: totalBatches,
            endTime: doneTime,
            durationSec: 4,
            indexTotalCount: baseIndexCount,
            storageTotalCount: baseIndexCount + 1,
            matchedCount: baseIndexCount - 1,
            excludedItems: [
              {
                id: `exc-${Date.now()}-1`,
                objectKey: 'works/2026/prelim/live_upload/part_001.bin.part',
                businessObject: '实时分片上传中的作品附件',
                category: 'chunk_uploading',
                updatedAt: doneTime,
                etaNote: '上传进行中，已自动排除',
              },
            ],
            missingItems: [],
            orphanItems: [
              {
                id: `ORP-${Date.now().toString().slice(-6)}`,
                objectKey: orphanKey,
                fileSize: 3145728,
                lastModifiedAt: doneTime,
                storageClass: '标准存储(Hot)',
                versionId: 'obj-ver-new01',
                prefix: payload.objectPrefix || 'works/2026/prelim/tmp_sync/',
                matchResult: '未匹配到任何有效业务引用',
                status: 'pending',
              },
            ],
            mismatchItems: [],
            storageActions: [
              {
                id: `ACT-${Date.now()}`,
                actionType: 'backup',
                title: '本次对账同期冗余副本抽检',
                sourceTarget: '华北主桶 → 华东灾备桶',
                totalCount: 24,
                successCount: 24,
                failCount: 0,
                durationSec: 2,
                operator: '自动灾备巡检',
                time: doneTime,
                summary: '同期抽检 24 组对象灾备一致性正常，未执行任何自动删除。',
              },
            ],
            reviewLogs: [
              ...b.reviewLogs,
              {
                id: `RLOG-${Date.now()}-done`,
                time: doneTime,
                operator: '系统对账引擎',
                targetType: 'batch',
                targetId: b.batchNo,
                action: '分批对账执行完成',
                note: `共 ${totalBatches} 批扫描完毕，排除正常处理中对象 1 项，识别待核实无引用对象 1 项，未自动删除任何文件。`,
              },
            ],
          };
        })
      );
      onToast?.(`对账批次 ${batchNo} 执行完成，可点击【查看报告】查看详情。`, 'success');
    }, 3600);

    timersRef.current.push(t1, t2, t3);
  };

  const handleExportToolbar = () => {
    if (selectedBatchIds.length > 0) {
      const targets = filteredBatches.filter((b) => selectedBatchIds.includes(b.id));
      if (targets.length === 1) {
        exportReconciliationBatchReportExcel(targets[0]);
        pushAudit(
          '数据导入导出',
          `导出对账批次详细报告 ${targets[0].batchNo}`,
          targets[0].batchNo,
          '导出 7-Sheet 标准化 Excel 问题报告。'
        );
        onToast?.(`已导出批次 ${targets[0].batchNo} 的 7-Sheet 问题报告。`, 'success');
      } else {
        exportReconciliationSummaryExcel(targets);
        pushAudit(
          '数据导入导出',
          `批量导出已勾选对账批次汇总（${targets.length} 批）`,
          targets.map((t) => t.batchNo).join('、'),
          `共导出 ${targets.length} 条批次汇总记录。`
        );
        onToast?.(`已导出所选 ${targets.length} 个批次的汇总 Excel 报告。`, 'success');
      }
      return;
    }

    exportReconciliationSummaryExcel(filteredBatches);
    pushAudit(
      '数据导入导出',
      `导出当前筛选对账批次汇总（${filteredBatches.length} 批）`,
      '对象存储对账批次列表',
      `导出当前筛选条件下的 ${filteredBatches.length} 条批次汇总数据。`
    );
    onToast?.(`已导出当前筛选共 ${filteredBatches.length} 个批次的汇总报告。`, 'success');
  };

  const handleApplyReviewAction = (
    batchId: string,
    kind: AnomalyKind,
    targetIds: string[],
    nextStatus: string,
    note: string,
    executeCleanup: boolean
  ) => {
    if (!canWrite) {
      onToast?.('当前角色仅支持只读查看，无复核处置权限。', 'error');
      return;
    }
    const nowStr = getNowDateTimeSec();
    const confirmBatchCode = `CLN-${nowStr.slice(0, 10).replace(/-/g, '')}-${String(
      Math.floor(Math.random() * 89 + 10)
    )}`;
    let targetBatchNo = '';
    let affectedObjectKeys: string[] = [];

    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b;
        targetBatchNo = b.batchNo;

        const nextMissing =
          kind === 'missing'
            ? b.missingItems.map((item) =>
                targetIds.includes(item.id)
                  ? {
                      ...item,
                      status: nextStatus as typeof item.status,
                      reviewNote: note,
                      reviewedBy: cleanAdminName,
                      reviewedAt: nowStr,
                    }
                  : item
              )
            : b.missingItems;

        const nextOrphan =
          kind === 'orphan'
            ? b.orphanItems.map((item) => {
                if (!targetIds.includes(item.id)) return item;
                if (executeCleanup) affectedObjectKeys.push(item.objectKey);
                return {
                  ...item,
                  status: nextStatus as typeof item.status,
                  reviewNote: note,
                  reviewedBy: cleanAdminName,
                  reviewedAt: nowStr,
                  ...(executeCleanup
                    ? { cleanedAt: nowStr, cleanConfirmBatch: confirmBatchCode }
                    : {}),
                };
              })
            : b.orphanItems;

        const nextMismatch =
          kind === 'mismatch'
            ? b.mismatchItems.map((item) =>
                targetIds.includes(item.id)
                  ? {
                      ...item,
                      status: nextStatus as typeof item.status,
                      reviewNote: note,
                      reviewedBy: cleanAdminName,
                      reviewedAt: nowStr,
                    }
                  : item
              )
            : b.mismatchItems;

        const actionLabel = executeCleanup
          ? `执行人工二次确认清理（批次 ${confirmBatchCode}）`
          : kind === 'missing'
          ? `标记为【${MISSING_STATUS_META[nextStatus as keyof typeof MISSING_STATUS_META]?.label || nextStatus}】`
          : kind === 'orphan'
          ? `标记为【${ORPHAN_STATUS_META[nextStatus as keyof typeof ORPHAN_STATUS_META]?.label || nextStatus}】`
          : `标记为【${MISMATCH_STATUS_META[nextStatus as keyof typeof MISMATCH_STATUS_META]?.label || nextStatus}】`;

        const newActions = executeCleanup
          ? [
              ...b.storageActions,
              {
                id: `ACT-CLN-${Date.now()}`,
                actionType: 'cleanup' as const,
                title: `经人工二次确认清理无引用对象（${targetIds.length} 项）`,
                sourceTarget: '对象存储桶(gw-works-prod) → 永久删除',
                totalCount: targetIds.length,
                successCount: targetIds.length,
                failCount: 0,
                durationSec: 2,
                operator: cleanAdminName,
                time: nowStr,
                summary: `人工核实无业务引用并完成二次确认弹窗审批后清理 ${targetIds.length} 个对象。`,
                objectKey: affectedObjectKeys.join(', '),
                reason: note,
                confirmBatch: confirmBatchCode,
              },
            ]
          : b.storageActions;

        const newLogs = [
          ...b.reviewLogs,
          ...targetIds.map((tid, idx) => ({
            id: `RLOG-${Date.now()}-${idx}`,
            time: nowStr,
            operator: cleanAdminName,
            targetType: kind,
            targetId: tid,
            action: actionLabel,
            note,
          })),
        ];

        return {
          ...b,
          missingItems: nextMissing,
          orphanItems: nextOrphan,
          mismatchItems: nextMismatch,
          storageActions: newActions,
          reviewLogs: newLogs,
        };
      })
    );

    pushAudit(
      '权限与配置变更',
      executeCleanup
        ? `二次确认人工清理无引用对象（${targetIds.length} 项）`
        : `复核处置对账异常（${targetIds.length} 项）`,
      targetBatchNo || batchId,
      executeCleanup
        ? `清理批次：${confirmBatchCode}，对象：${affectedObjectKeys.join('、')}，原因：${note}`
        : `处置目标：${targetIds.join('、')}，状态变更：${nextStatus}，说明：${note}`
    );

    onToast?.(
      executeCleanup
        ? `已完成二次确认清理（批次 ${confirmBatchCode}），已写入清理流水与审计日志。`
        : `已保存 ${targetIds.length} 项异常的复核处置记录。`,
      'success'
    );
  };

  const handleCompleteBatchReview = (
    batchId: string,
    conclusion: ReconciliationReviewConclusion,
    note: string
  ) => {
    if (!canWrite) return;
    const nowStr = getNowDateTimeSec();
    let batchNo = '';
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b;
        batchNo = b.batchNo;
        return {
          ...b,
          reviewConclusion: conclusion,
          reviewSummaryNote: note,
          completedReviewBy: cleanAdminName,
          completedReviewAt: nowStr,
          reviewLogs: [
            ...b.reviewLogs,
            {
              id: `RLOG-END-${Date.now()}`,
              time: nowStr,
              operator: cleanAdminName,
              targetType: 'batch',
              targetId: b.batchNo,
              action: '完成批次复核',
              conclusion,
              note,
            },
          ],
        };
      })
    );

    pushAudit(
      '权限与配置变更',
      `完成对账批次复核 ${batchNo}`,
      batchNo,
      `复核结论：${REVIEW_CONCLUSION_LABEL[conclusion]}，备注：${note}`
    );
    onToast?.(`批次 ${batchNo} 已完成复核并标记为「已复核」。`, 'success');
  };

  const toggleSelectAllOnPage = () => {
    const pageIds = pagedBatches.map((b) => b.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedBatchIds.includes(id));
    if (allSelected) {
      setSelectedBatchIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedBatchIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allPageChecked =
    pagedBatches.length > 0 && pagedBatches.every((b) => selectedBatchIds.includes(b.id));

  return (
    <div className="space-y-5">
      {/* 1. 顶部操作栏 */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-[#0284C7]" />
              <span>对象存储对账</span>
            </h1>
            {!canWrite ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                <Lock className="w-3 h-3" />
                <span>只读权限（秘书处管理员）</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#0369A1] text-[11px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                <span>超级管理员全量权限</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            定期或手动分批双向核对数据库业务文件索引与云对象存储实际文件；自动排除正常处理中对象，无引用对象仅列待核实，绝不自动删除。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => setScheduleModalOpen(true)}
            title={canWrite ? '配置自动对账周期' : '仅超级管理员可修改对账周期'}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-[#0284C7]" />
            <span>对账周期设置</span>
          </button>

          <button
            type="button"
            disabled={!canWrite}
            onClick={() => {
              if (runningBatch) {
                onToast?.(
                  `当前已有对账任务执行中，请等待完成或查看批次 #${runningBatch.batchNo}。`,
                  'error'
                );
                return;
              }
              setManualModalOpen(true);
            }}
            title={canWrite ? '手动发起一次双向对账' : '仅超级管理员可发起手动对账'}
            className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            {runningBatch ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>立即对账</span>
          </button>

          <button
            type="button"
            onClick={handleExportToolbar}
            className="px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {selectedBatchIds.length > 0
                ? `导出报告（已选${selectedBatchIds.length}）`
                : '导出报告'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. 周期状态提示条 */}
      <div
        className={`px-4 py-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
          scheduleConfig.enabled
            ? 'bg-sky-50/80 border-sky-200 text-[#072A47]'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {scheduleConfig.enabled ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span className="font-bold">自动对账：已开启</span>
              <span className="text-slate-400">｜</span>
              <span>{formatScheduleSummary(scheduleConfig)}</span>
              {lastFinishedBatch && (
                <>
                  <span className="text-slate-400">｜</span>
                  <span className="font-mono-num">
                    上次执行：{lastFinishedBatch.startTime.slice(0, 16)}（
                    {lastFinishedBatch.status === 'failed'
                      ? '执行失败'
                      : lastFinishedStats && lastFinishedStats.totalAnomalies > 0
                      ? `存在异常 ${lastFinishedStats.totalAnomalies} 项`
                      : '无异常'}
                    ）
                  </span>
                </>
              )}
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-semibold">
                自动对账已关闭，仅可手动对账，历史记录仍可查。
              </span>
            </>
          )}
        </div>
        {runningBatch && (
          <button
            type="button"
            onClick={() => setDetailModalState({ batchId: runningBatch.id })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0284C7] text-white font-bold text-[11px] cursor-pointer"
          >
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>
              批次 {runningBatch.batchNo} 执行中（{runningBatch.progressPercent || 0}%）
            </span>
          </button>
        )}
      </div>

      {/* 3. 数据概览卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs text-slate-500">累计对账批次</div>
          <div className="text-2xl font-extrabold font-mono-num text-slate-900 mt-1">
            {overviewStats.totalBatches}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">保留策略：{scheduleConfig.retentionMode === 'days' ? `最近${scheduleConfig.retentionDays}天` : `最近${scheduleConfig.retentionCount}次`}</div>
        </div>
        <div className="bg-white rounded-xl border border-red-200/80 p-4 shadow-2xs">
          <div className="text-xs text-red-700 font-medium">待核实异常总数</div>
          <div className="text-2xl font-extrabold font-mono-num text-red-600 mt-1">
            {overviewStats.pendingAnomalies}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">需人工核实处置并留痕</div>
        </div>
        <div className="bg-white rounded-xl border border-sky-200/80 p-4 shadow-2xs">
          <div className="text-xs text-[#0369A1] font-medium">正常处理中已排除</div>
          <div className="text-2xl font-extrabold font-mono-num text-[#0284C7] mt-1">
            {overviewStats.excludedTotal}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">上传/转码/迁移/归档中不误报</div>
        </div>
        <div className="bg-white rounded-xl border border-violet-200/80 p-4 shadow-2xs">
          <div className="text-xs text-violet-700 font-medium">关联存储流转数</div>
          <div className="text-2xl font-extrabold font-mono-num text-violet-700 mt-1">
            {overviewStats.flowTotal}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">迁移 / 分层归档 / 备份校验</div>
        </div>
        <div className="bg-white rounded-xl border border-orange-200/80 p-4 shadow-2xs col-span-2 lg:col-span-1">
          <div className="text-xs text-orange-800 font-medium flex items-center gap-1">
            <Trash2 className="w-3.5 h-3.5" />
            <span>人工确认清理数</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-orange-700 mt-1">
            {overviewStats.cleanupTotal}
          </div>
          <div className="text-[11px] text-orange-700/80 font-semibold mt-1">绝不自动删除无引用对象</div>
        </div>
      </div>

      {/* 4. 筛选查询区 */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">批次号</label>
            <input
              type="text"
              value={draftFilters.batchNo}
              onChange={(e) => setDraftFilters((p) => ({ ...p, batchNo: e.target.value }))}
              placeholder="精确或模糊搜索，如 REC-20261228"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">执行方式</label>
            <select
              value={draftFilters.triggerType}
              onChange={(e) =>
                setDraftFilters((p) => ({
                  ...p,
                  triggerType: e.target.value as BatchFilterState['triggerType'],
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="all">全部</option>
              <option value="scheduled">定时</option>
              <option value="manual">手动</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">对账范围</label>
            <select
              value={draftFilters.scopeType}
              onChange={(e) =>
                setDraftFilters((p) => ({
                  ...p,
                  scopeType: e.target.value as BatchFilterState['scopeType'],
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="all">全部</option>
              <option value="competition">按指定赛事</option>
              <option value="category">按赛事类别</option>
              <option value="date_range">按时间范围</option>
              <option value="prefix">按对象前缀</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">执行状态</label>
            <select
              value={draftFilters.status}
              onChange={(e) =>
                setDraftFilters((p) => ({
                  ...p,
                  status: e.target.value as BatchFilterState['status'],
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="all">全部</option>
              <option value="queued">排队中</option>
              <option value="running">执行中</option>
              <option value="completed">已完成</option>
              <option value="failed">执行失败</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">异常情况</label>
            <select
              value={draftFilters.anomalyState}
              onChange={(e) =>
                setDraftFilters((p) => ({
                  ...p,
                  anomalyState: e.target.value as BatchFilterState['anomalyState'],
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="all">全部</option>
              <option value="none">无异常</option>
              <option value="has">有异常</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">复核状态</label>
            <select
              value={draftFilters.reviewStatus}
              onChange={(e) =>
                setDraftFilters((p) => ({
                  ...p,
                  reviewStatus: e.target.value as BatchFilterState['reviewStatus'],
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="all">全部</option>
              <option value="unreviewed">未复核</option>
              <option value="reviewing">复核中</option>
              <option value="reviewed">已复核</option>
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-slate-600 font-semibold block">执行时间范围</label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={draftFilters.startDate}
                onChange={(e) => setDraftFilters((p) => ({ ...p, startDate: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
              />
              <span className="text-slate-400">至</span>
              <input
                type="date"
                value={draftFilters.endDate}
                onChange={(e) => setDraftFilters((p) => ({ ...p, endDate: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono-num focus:outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>查询</span>
          </button>
        </div>
      </form>

      {/* 5. 对账批次列表 */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allPageChecked}
                    onChange={toggleSelectAllOnPage}
                    className="accent-[#0284C7]"
                    aria-label="全选当前页"
                  />
                </th>
                <th className="px-3 py-3 whitespace-nowrap">批次号</th>
                <th className="px-3 py-3 whitespace-nowrap">执行方式</th>
                <th className="px-3 py-3 min-w-[160px]">对账范围</th>
                <th className="px-3 py-3 whitespace-nowrap">开始 / 结束 / 耗时</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">业务索引数</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">存储对象数</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">正常排除</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">缺对象</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">无引用(待核实)</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">大小/版本差异</th>
                <th className="px-3 py-3 min-w-[160px]">迁移/备份/归档摘要</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">清理数</th>
                <th className="px-3 py-3 whitespace-nowrap">复核状态</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedBatches.length === 0 ? (
                <tr>
                  <td colSpan={15} className="px-4 py-12 text-center text-slate-400">
                    未查询到符合条件的对账批次记录。
                  </td>
                </tr>
              ) : (
                pagedBatches.map((batch) => {
                  const st = deriveBatchStats(batch);
                  const checked = selectedBatchIds.includes(batch.id);
                  return (
                    <tr
                      key={batch.id}
                      onClick={() => setDetailModalState({ batchId: batch.id })}
                      className="hover:bg-sky-50/40 transition-colors cursor-pointer align-middle"
                    >
                      <td
                        className="px-3 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectOne(batch.id)}
                          className="accent-[#0284C7]"
                          aria-label={`选择批次 ${batch.batchNo}`}
                        />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-[#0369A1]">
                          {batch.batchNo}
                        </div>
                        <div className="mt-1">
                          {batch.status === 'running' || batch.status === 'queued' ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284C7]">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                {batch.status === 'queued' ? '排队中' : `执行中 ${batch.progressPercent || 0}%`}
                              </span>
                              <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#0284C7] transition-all duration-300"
                                  style={{ width: `${batch.progressPercent || 8}%` }}
                                />
                              </div>
                            </div>
                          ) : batch.status === 'failed' ? (
                            <span className="inline-flex px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                              执行失败
                            </span>
                          ) : (
                            <span className="inline-flex px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                              已完成
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            batch.triggerType === 'scheduled'
                              ? 'bg-slate-100 text-slate-700 border-slate-200'
                              : 'bg-sky-50 text-[#0369A1] border-sky-200'
                          }`}
                        >
                          {batch.triggerType === 'scheduled' ? '定时' : '手动'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        <div className="line-clamp-2" title={batch.scopeSummary}>
                          {batch.scopeSummary}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-mono-num text-[11px] text-slate-600">
                        <div>始：{batch.startTime}</div>
                        <div className="text-slate-400">
                          终：{batch.endTime ? batch.endTime : '-'} · {formatDuration(batch.durationSec)}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num font-semibold text-slate-800 whitespace-nowrap">
                        {batch.indexTotalCount.toLocaleString()}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num font-semibold text-slate-800 whitespace-nowrap">
                        {batch.storageTotalCount.toLocaleString()}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num text-[#0369A1] whitespace-nowrap">
                        {st.excludedCount}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono-num font-bold whitespace-nowrap ${
                          st.missingCount > 0 ? 'text-red-600' : 'text-slate-400'
                        }`}
                      >
                        {st.missingCount}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono-num font-bold whitespace-nowrap ${
                          st.orphanCount > 0 ? 'text-amber-600' : 'text-slate-400'
                        }`}
                      >
                        {st.orphanCount}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono-num font-bold whitespace-nowrap ${
                          st.mismatchCount > 0 ? 'text-red-600' : 'text-slate-400'
                        }`}
                      >
                        {st.mismatchCount}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-slate-600">
                        {st.actionSummaryText}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-num whitespace-nowrap">
                        <span
                          className={
                            st.cleanupCount > 0
                              ? 'text-orange-700 font-bold'
                              : 'text-slate-500'
                          }
                          title="不自动删除，仅统计人工二次确认清理数量"
                        >
                          {st.cleanupCount}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {batch.status !== 'completed' ? (
                          <span className="text-[11px] text-slate-400">-</span>
                        ) : (
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-bold ${
                              st.reviewStatus === 'reviewed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : st.reviewStatus === 'reviewing'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {st.reviewStatus === 'reviewed'
                              ? '已复核'
                              : st.reviewStatus === 'reviewing'
                              ? '复核中'
                              : '未复核'}
                          </span>
                        )}
                      </td>
                      <td
                        className="px-3 py-3 text-right whitespace-nowrap space-x-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setDetailModalState({ batchId: batch.id })}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-[#0284C7]" />
                          <span>查看报告</span>
                        </button>
                        {canWrite &&
                          batch.status === 'completed' &&
                          st.totalAnomalies > 0 &&
                          !batch.completedReviewAt && (
                            <button
                              type="button"
                              onClick={() =>
                                setDetailModalState({
                                  batchId: batch.id,
                                  initialTab:
                                    st.pendingMissing > 0
                                      ? 'missing'
                                      : st.pendingOrphan > 0
                                      ? 'orphan'
                                      : 'mismatch',
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold cursor-pointer"
                            >
                              复核处置
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 6. 分页区 */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>
              共 <strong className="font-mono-num text-slate-900">{filteredBatches.length}</strong> 条批次记录
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono-num"
            >
              <option value={10}>10 条/页</option>
              <option value={20}>20 条/页</option>
              <option value={50}>50 条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono-num">
              第 <strong>{safePage}</strong> / {totalPages} 页
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 弹窗 */}
      {scheduleModalOpen && (
        <ScheduleConfigModal
          config={scheduleConfig}
          competitions={competitions}
          hasRunningBatch={Boolean(runningBatch)}
          onClose={() => setScheduleModalOpen(false)}
          onSave={handleSaveSchedule}
        />
      )}

      {manualModalOpen && (
        <ManualReconcileModal
          defaultBatchSize={scheduleConfig.batchSize}
          competitions={competitions}
          runningBatchNo={runningBatch?.batchNo}
          onClose={() => setManualModalOpen(false)}
          onConfirm={handleTriggerManualReconcile}
        />
      )}

      {activeDetailBatch && (
        <StorageReconciliationDetailModal
          batch={activeDetailBatch}
          canWrite={canWrite}
          initialTab={detailModalState?.initialTab}
          onClose={() => setDetailModalState(null)}
          onApplyReviewAction={handleApplyReviewAction}
          onCompleteBatchReview={handleCompleteBatchReview}
          onExportAudit={(label, batchNo) =>
            pushAudit('数据导入导出', label, batchNo, `从批次详情报告弹窗导出 ${batchNo} 相关 Excel 文件。`)
          }
        />
      )}
    </div>
  );
}
