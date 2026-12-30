export type ReconciliationFrequency = 'daily' | 'weekly' | 'monthly' | 'custom_days';
export type ReconciliationScopeType =
  | 'all'
  | 'category'
  | 'competition'
  | 'date_range'
  | 'prefix';

export type ReconciliationRetentionMode = 'count' | 'days';

export interface ReconciliationScheduleConfig {
  enabled: boolean;
  frequency: ReconciliationFrequency;
  customIntervalDays: number;
  runTime: string; // HH:mm
  weeklyDay: number; // 1(周一) - 7(周日)
  monthlyDay: number; // 1 - 28
  defaultScopeType: Exclude<ReconciliationScopeType, 'prefix'>;
  defaultScopeCategories: string[];
  defaultScopeCompIds: string[];
  defaultScopeStartDate: string;
  defaultScopeEndDate: string;
  batchSize: number; // 100 ~ 20000
  retentionMode: ReconciliationRetentionMode;
  retentionCount: number;
  retentionDays: number;
  updatedBy: string;
  updatedAt: string;
}

export type ReconciliationTriggerType = 'scheduled' | 'manual';
export type ReconciliationBatchStatus = 'queued' | 'running' | 'completed' | 'failed';
export type ReconciliationReviewStatus = 'unreviewed' | 'reviewing' | 'reviewed';

export type ExcludedObjectCategory =
  | 'chunk_uploading'
  | 'merging_verifying'
  | 'preview_transcoding'
  | 'migrating'
  | 'lifecycle_archiving'
  | 'async_cleanup';

export interface ExcludedObjectItem {
  id: string;
  objectKey: string;
  businessObject: string;
  category: ExcludedObjectCategory;
  updatedAt: string;
  etaNote: string;
}

export type MissingAnomalyStatus =
  | 'pending'
  | 'reuploaded'
  | 'index_fixed'
  | 'ignored'
  | 'processed';

export interface MissingObjectAnomaly {
  id: string;
  bizType: '作品附件' | '预览文件' | '归档文件' | '其他';
  bizId: string;
  competitionName: string;
  teamName: string;
  workName: string;
  fileName: string;
  objectKey: string;
  indexSize: number;
  indexVersion: string;
  indexDigest: string;
  indexUpdatedAt: string;
  foundAt: string;
  status: MissingAnomalyStatus;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type OrphanAnomalyStatus =
  | 'pending'
  | 'confirmed_keep'
  | 'confirmed_cleanable'
  | 'cleaned'
  | 'ignored';

export interface OrphanObjectAnomaly {
  id: string;
  objectKey: string;
  fileSize: number;
  lastModifiedAt: string;
  storageClass: '标准存储(Hot)' | '低频访问(IA)' | '归档存储(Archive)';
  versionId: string;
  prefix: string;
  matchResult: string;
  status: OrphanAnomalyStatus;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  cleanedAt?: string;
  cleanConfirmBatch?: string;
}

export type MismatchDiffType = 'size' | 'version' | 'digest' | 'multiple';
export type MismatchAnomalyStatus =
  | 'pending'
  | 'reupload_fix_storage'
  | 'sync_fix_index'
  | 'ignored';

export interface MismatchObjectAnomaly {
  id: string;
  bizType: '作品附件' | '预览文件' | '归档文件' | '其他';
  bizId: string;
  competitionName: string;
  teamName: string;
  workName: string;
  objectKey: string;
  indexSize: number;
  storageSize: number;
  indexVersion: string;
  storageVersion: string;
  indexDigest: string;
  storageEtag: string;
  diffType: MismatchDiffType;
  status: MismatchAnomalyStatus;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type StorageActionType = 'migration' | 'tiering' | 'backup' | 'cleanup';

export interface StorageActionRecord {
  id: string;
  actionType: StorageActionType;
  title: string;
  sourceTarget: string;
  totalCount: number;
  successCount: number;
  failCount: number;
  durationSec: number;
  operator: string;
  time: string;
  summary: string;
  objectKey?: string;
  reason?: string;
  confirmBatch?: string;
}

export type ReconciliationReviewConclusion =
  | 'all_resolved'
  | 'partial_resolved'
  | 'false_positive';

export interface ReconciliationReviewLog {
  id: string;
  time: string;
  operator: string;
  targetType: 'missing' | 'orphan' | 'mismatch' | 'batch';
  targetId: string;
  action: string;
  conclusion?: ReconciliationReviewConclusion;
  note: string;
}

export interface ReconciliationBatchRecord {
  id: string;
  batchNo: string;
  triggerType: ReconciliationTriggerType;
  triggeredBy: string;
  scopeType: ReconciliationScopeType;
  scopeSummary: string;
  objectPrefix?: string;
  batchSize: number;
  startTime: string;
  endTime: string;
  durationSec: number;
  snapshotTime: string;
  status: ReconciliationBatchStatus;
  failureReason?: string;
  progressPercent?: number;
  processedBatches?: number;
  totalBatches?: number;
  remark?: string;
  indexTotalCount: number;
  storageTotalCount: number;
  matchedCount: number;
  excludedItems: ExcludedObjectItem[];
  missingItems: MissingObjectAnomaly[];
  orphanItems: OrphanObjectAnomaly[];
  mismatchItems: MismatchObjectAnomaly[];
  storageActions: StorageActionRecord[];
  reviewLogs: ReconciliationReviewLog[];
  reviewConclusion?: ReconciliationReviewConclusion;
  reviewSummaryNote?: string;
  completedReviewBy?: string;
  completedReviewAt?: string;
}

export const EXCLUDED_CATEGORY_META: Record<
  ExcludedObjectCategory,
  { label: string; badgeClass: string }
> = {
  chunk_uploading: {
    label: '分片上传中',
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
  },
  merging_verifying: {
    label: '合并/校验中',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  preview_transcoding: {
    label: '预览转码生成中',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  migrating: {
    label: '迁移中（本地→云/跨层）',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  lifecycle_archiving: {
    label: '生命周期分层/归档处理中',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  async_cleanup: {
    label: '异步清理/作废处理中',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export const MISSING_STATUS_META: Record<
  MissingAnomalyStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: '待核实', badgeClass: 'bg-red-50 text-red-700 border-red-200' },
  reuploaded: { label: '已补传', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  index_fixed: { label: '已修正索引', badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200' },
  ignored: { label: '已忽略', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
  processed: { label: '已处理', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export const ORPHAN_STATUS_META: Record<
  OrphanAnomalyStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: '待核实', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed_keep: { label: '已确认保留', badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200' },
  confirmed_cleanable: {
    label: '已确认可清理',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  cleaned: { label: '已人工清理', badgeClass: 'bg-slate-100 text-slate-700 border-slate-300' },
  ignored: { label: '已忽略', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const MISMATCH_STATUS_META: Record<
  MismatchAnomalyStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: '待核实', badgeClass: 'bg-red-50 text-red-700 border-red-200' },
  reupload_fix_storage: {
    label: '以索引为准修正存储（重传）',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  sync_fix_index: {
    label: '以存储为准修正索引',
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
  },
  ignored: { label: '已忽略', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const MISMATCH_DIFF_LABEL: Record<MismatchDiffType, string> = {
  size: '大小不一致',
  version: '版本不一致',
  digest: '摘要不一致',
  multiple: '多项不一致',
};

export const REVIEW_CONCLUSION_LABEL: Record<ReconciliationReviewConclusion, string> = {
  all_resolved: '问题已全部处理',
  partial_resolved: '部分处理',
  false_positive: '误报忽略',
};

export const STORAGE_ACTION_META: Record<
  StorageActionType,
  { label: string; badgeClass: string }
> = {
  migration: { label: '存储迁移', badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200' },
  tiering: { label: '分层/归档降级', badgeClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  backup: { label: '备份/冗余校验', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cleanup: { label: '人工确认清理', badgeClass: 'bg-orange-50 text-orange-800 border-orange-200' },
};

export const WEEKDAY_OPTIONS = [
  { value: 1, label: '每周一' },
  { value: 2, label: '每周二' },
  { value: 3, label: '每周三' },
  { value: 4, label: '每周四' },
  { value: 5, label: '每周五' },
  { value: 6, label: '每周六' },
  { value: 7, label: '每周日' },
];

export const DEFAULT_SCHEDULE_CONFIG: ReconciliationScheduleConfig = {
  enabled: true,
  frequency: 'weekly',
  customIntervalDays: 7,
  runTime: '02:00',
  weeklyDay: 7,
  monthlyDay: 1,
  defaultScopeType: 'all',
  defaultScopeCategories: ['作品赛', '防护赛'],
  defaultScopeCompIds: [],
  defaultScopeStartDate: '2026-10-01',
  defaultScopeEndDate: '2026-12-31',
  batchSize: 5000,
  retentionMode: 'days',
  retentionCount: 60,
  retentionDays: 180,
  updatedBy: '系统超级管理员',
  updatedAt: '2026-12-20 14:35:10',
};

export interface DerivedBatchStats {
  missingCount: number;
  orphanCount: number;
  mismatchCount: number;
  totalAnomalies: number;
  pendingMissing: number;
  pendingOrphan: number;
  pendingMismatch: number;
  pendingAnomalies: number;
  excludedCount: number;
  migrationCount: number;
  tieringCount: number;
  backupCount: number;
  cleanupCount: number;
  actionSummaryText: string;
  reviewStatus: ReconciliationReviewStatus;
}

/** 所有页面统计、列表列、报告卡片、Excel 导出统一复用此同源派生函数 */
export function deriveBatchStats(batch: ReconciliationBatchRecord): DerivedBatchStats {
  const missingCount = batch.missingItems.length;
  const orphanCount = batch.orphanItems.length;
  const mismatchCount = batch.mismatchItems.length;
  const totalAnomalies = missingCount + orphanCount + mismatchCount;

  const pendingMissing = batch.missingItems.filter((i) => i.status === 'pending').length;
  const pendingOrphan = batch.orphanItems.filter((i) => i.status === 'pending').length;
  const pendingMismatch = batch.mismatchItems.filter((i) => i.status === 'pending').length;
  const pendingAnomalies = pendingMissing + pendingOrphan + pendingMismatch;

  const excludedCount = batch.excludedItems.length;

  let migrationCount = 0;
  let tieringCount = 0;
  let backupCount = 0;
  let cleanupCount = 0;
  for (const act of batch.storageActions) {
    if (act.actionType === 'migration') migrationCount += act.totalCount;
    else if (act.actionType === 'tiering') tieringCount += act.totalCount;
    else if (act.actionType === 'backup') backupCount += act.totalCount;
    else if (act.actionType === 'cleanup') cleanupCount += act.totalCount;
  }

  const summaryParts: string[] = [];
  if (tieringCount > 0) summaryParts.push(`归档降级 ${tieringCount}`);
  if (migrationCount > 0) summaryParts.push(`迁移完成 ${migrationCount}`);
  if (backupCount > 0) summaryParts.push(`备份确认 ${backupCount}`);
  const actionSummaryText = summaryParts.length > 0 ? summaryParts.join('、') : '-';

  let reviewStatus: ReconciliationReviewStatus = 'unreviewed';
  if (batch.status !== 'completed') {
    reviewStatus = 'unreviewed';
  } else if (batch.completedReviewAt) {
    reviewStatus = 'reviewed';
  } else if (totalAnomalies === 0) {
    reviewStatus = 'reviewed';
  } else if (pendingAnomalies < totalAnomalies) {
    reviewStatus = 'reviewing';
  } else {
    reviewStatus = 'unreviewed';
  }

  return {
    missingCount,
    orphanCount,
    mismatchCount,
    totalAnomalies,
    pendingMissing,
    pendingOrphan,
    pendingMismatch,
    pendingAnomalies,
    excludedCount,
    migrationCount,
    tieringCount,
    backupCount,
    cleanupCount,
    actionSummaryText,
    reviewStatus,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '-';
  if (seconds < 60) return `${seconds}秒`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m}分` : `${m}分${s}秒`;
}

export function formatScheduleSummary(cfg: ReconciliationScheduleConfig): string {
  if (!cfg.enabled) return '自动对账已关闭，仅可手动对账，历史记录仍可查。';
  let cycle = '';
  if (cfg.frequency === 'daily') {
    cycle = `每日 ${cfg.runTime}`;
  } else if (cfg.frequency === 'weekly') {
    const dayLabel = WEEKDAY_OPTIONS.find((w) => w.value === cfg.weeklyDay)?.label || '每周日';
    cycle = `${dayLabel} ${cfg.runTime}`;
  } else if (cfg.frequency === 'monthly') {
    cycle = `每月${cfg.monthlyDay}日 ${cfg.runTime}`;
  } else {
    cycle = `每 ${cfg.customIntervalDays} 天 ${cfg.runTime}`;
  }
  const scopeLabel =
    cfg.defaultScopeType === 'all'
      ? '全部'
      : cfg.defaultScopeType === 'category'
      ? `按类别（${cfg.defaultScopeCategories.join('/') || '未选'}）`
      : cfg.defaultScopeType === 'competition'
      ? `指定赛事（${cfg.defaultScopeCompIds.length}项）`
      : `${cfg.defaultScopeStartDate}~${cfg.defaultScopeEndDate}`;
  return `周期：${cycle}｜分批大小：${cfg.batchSize}条/批｜默认范围：${scopeLabel}`;
}

export function getNowDateTimeSec(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function generateBatchNo(existing: ReconciliationBatchRecord[]): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dayTag = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const prefix = `REC-${dayTag}-`;
  let maxSeq = 0;
  for (const b of existing) {
    if (b.batchNo.startsWith(prefix)) {
      const seq = Number.parseInt(b.batchNo.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export const INITIAL_RECONCILIATION_BATCHES: ReconciliationBatchRecord[] = [
  {
    id: 'rec-20261228-001',
    batchNo: 'REC-20261228-001',
    triggerType: 'scheduled',
    triggeredBy: '系统定时任务',
    scopeType: 'all',
    scopeSummary: '全部业务文件索引与对象存储全桶',
    batchSize: 5000,
    startTime: '2026-12-28 02:00:00',
    endTime: '2026-12-28 02:04:38',
    durationSec: 278,
    snapshotTime: '2026-12-28 02:00:00',
    status: 'completed',
    indexTotalCount: 18426,
    storageTotalCount: 18427,
    matchedCount: 18418,
    excludedItems: [
      {
        id: 'exc-101',
        objectKey: 'works/2026/prelim/buaa-team09/v3/demo_video.mp4.part',
        businessObject: '作品 WK-2026-0192（星辰安全战队）',
        category: 'chunk_uploading',
        updatedAt: '2026-12-28 01:58:14',
        etaNote: '预计 15 分钟内完成分片上传',
      },
      {
        id: 'exc-102',
        objectKey: 'preview/2026/prelim/thu-04/arch_slides_preview.pdf',
        businessObject: '作品 WK-2026-0211（水木智盾队）',
        category: 'preview_transcoding',
        updatedAt: '2026-12-28 01:59:02',
        etaNote: '异步转码队列执行中（第 3/5 页）',
      },
      {
        id: 'exc-103',
        objectKey: 'archive/2025/defense/cert_bundle_2025_q4.tar.gz',
        businessObject: '2025 届防护赛归档包 ARCH-2025-08',
        category: 'lifecycle_archiving',
        updatedAt: '2026-12-28 01:52:41',
        etaNote: '低频转归档存储策略执行中',
      },
      {
        id: 'exc-104',
        objectKey: 'works/2026/legacy/local_mig_batch_12/report_v1.pdf',
        businessObject: '作品 WK-2026-0088（历史迁移批次 #12）',
        category: 'migrating',
        updatedAt: '2026-12-28 01:56:19',
        etaNote: '本地存储向云对象存储增量迁移中',
      },
    ],
    missingItems: [
      {
        id: 'MIS-20261228-001',
        bizType: '作品附件',
        bizId: 'WV-2026-0381-V2',
        competitionName: '2026年“长城杯”网数智安全大赛·作品赛',
        teamName: '北航深蓝安全战队',
        workName: '基于大模型的供应链漏洞智能审计系统',
        fileName: '系统架构设计与评测报告_v2.pdf',
        objectKey: 'works/2026/prelim/WK-2026-0381/v2/arch_report_v2.pdf',
        indexSize: 18452480,
        indexVersion: 'v2',
        indexDigest: 'sha256:9d4a2f...8c11e2',
        indexUpdatedAt: '2026-12-27 21:18:45',
        foundAt: '2026-12-28 02:02:11',
        status: 'pending',
      },
      {
        id: 'MIS-20261228-002',
        bizType: '预览文件',
        bizId: 'PV-2026-0149',
        competitionName: '2026年“长城杯”网数智安全大赛·作品赛',
        teamName: '国防科大铁盾队',
        workName: '跨域数据流通隐私计算网关',
        fileName: '演示视频封面与缩略预览.jpg',
        objectKey: 'preview/2026/prelim/WK-2026-0149/video_cover.jpg',
        indexSize: 421888,
        indexVersion: 'v1',
        indexDigest: 'md5:a71c09e2f4b831d0',
        indexUpdatedAt: '2026-12-27 16:40:12',
        foundAt: '2026-12-28 02:02:49',
        status: 'pending',
      },
    ],
    orphanItems: [
      {
        id: 'ORP-20261228-001',
        objectKey: 'works/2026/prelim/tmp_upload/uncommitted_98a12f.zip',
        fileSize: 94371840,
        lastModifiedAt: '2026-12-22 17:44:09',
        storageClass: '标准存储(Hot)',
        versionId: 'obj-ver-8821a',
        prefix: 'works/2026/prelim/tmp_upload/',
        matchResult: '未匹配到任何有效业务引用',
        status: 'pending',
      },
      {
        id: 'ORP-20261228-002',
        objectKey: 'preview/2026/prelim/legacy_test_03/sample_frame_02.png',
        fileSize: 2150400,
        lastModifiedAt: '2026-12-19 11:05:31',
        storageClass: '低频访问(IA)',
        versionId: 'obj-ver-7704c',
        prefix: 'preview/2026/prelim/legacy_test_03/',
        matchResult: '未匹配到任何有效业务引用',
        status: 'pending',
      },
      {
        id: 'ORP-20261228-003',
        objectKey: 'archive/2026/cert_draft/void_preview_old_009.pdf',
        fileSize: 1482752,
        lastModifiedAt: '2026-12-15 09:22:18',
        storageClass: '归档存储(Archive)',
        versionId: 'obj-ver-6192e',
        prefix: 'archive/2026/cert_draft/',
        matchResult: '未匹配到任何有效业务引用（疑似旧草稿）',
        status: 'pending',
      },
    ],
    mismatchItems: [
      {
        id: 'MIS-MT-20261228-001',
        bizType: '作品附件',
        bizId: 'WV-2026-0412-V1',
        competitionName: '2026年“长城杯”网数智安全大赛·作品赛',
        teamName: '上海交大磐石队',
        workName: '车联网零信任指令防篡改引擎',
        objectKey: 'works/2026/prelim/WK-2026-0412/v1/source_bundle.zip',
        indexSize: 52428800,
        storageSize: 52412416,
        indexVersion: 'v1',
        storageVersion: 'obj-ver-9410b',
        indexDigest: 'md5:c90e1a2b3d4f5a66',
        storageEtag: 'md5:7b21f0e8a1d3920c',
        diffType: 'multiple',
        status: 'pending',
      },
      {
        id: 'MIS-MT-20261228-002',
        bizType: '归档文件',
        bizId: 'ARC-CERT-2026-0052',
        competitionName: '2026年“长城杯”网数智安全大赛·防护赛',
        teamName: '西安电子科大追影队',
        workName: '获奖电子证书归档件',
        objectKey: 'archive/2026/certs/CERT-2026-0052_signed.pdf',
        indexSize: 1048576,
        storageSize: 1048576,
        indexVersion: 'v2',
        storageVersion: 'v1',
        indexDigest: 'sha256:4e11bc...a92001',
        storageEtag: 'sha256:4e11bc...a92001',
        diffType: 'version',
        status: 'pending',
      },
    ],
    storageActions: [
      {
        id: 'ACT-20261228-01',
        actionType: 'tiering',
        title: '历史初赛附件生命周期分层降级',
        sourceTarget: '标准存储(Hot) → 低频访问(IA) / 归档存储',
        totalCount: 42,
        successCount: 42,
        failCount: 0,
        durationSec: 64,
        operator: '存储生命周期策略',
        time: '2026-12-28 02:01:20',
        summary: '按保留策略自动将 30 天未访问的 42 个历史副本降级，未执行任何删除。',
      },
      {
        id: 'ACT-20261228-02',
        actionType: 'migration',
        title: '旧版作品附件增量迁移校验',
        sourceTarget: '本地存储卷(/data/nfs) → 云对象存储桶(gw-works-prod)',
        totalCount: 16,
        successCount: 16,
        failCount: 0,
        durationSec: 95,
        operator: '存储迁移任务 #MIG-20261228',
        time: '2026-12-28 02:03:05',
        summary: '同期完成 16 件历史附件双写切换与校验和比对，全部成功。',
      },
      {
        id: 'ACT-20261228-03',
        actionType: 'backup',
        title: '异地多副本冗余一致性核验',
        sourceTarget: '华北主桶 → 华东灾备桶',
        totalCount: 120,
        successCount: 120,
        failCount: 0,
        durationSec: 52,
        operator: '自动灾备巡检',
        time: '2026-12-28 02:04:10',
        summary: '抽样核验 120 份重点作品与签章证书异地备份副本，全部一致无损坏。',
      },
    ],
    reviewLogs: [
      {
        id: 'RLOG-20261228-01',
        time: '2026-12-28 02:04:38',
        operator: '系统定时任务',
        targetType: 'batch',
        targetId: 'REC-20261228-001',
        action: '生成对账批次报告',
        note: '本次分 4 批完成扫描，排除正常处理中对象 4 个，识别待核实异常 7 项；严格执行只读策略，未自动删除任何对象。',
      },
    ],
  },
  {
    id: 'rec-20261224-002',
    batchNo: 'REC-20261224-002',
    triggerType: 'manual',
    triggeredBy: '系统超级管理员',
    scopeType: 'competition',
    scopeSummary: '指定赛事：2026年“长城杯”网数智安全大赛·作品赛',
    batchSize: 2000,
    startTime: '2026-12-24 15:20:00',
    endTime: '2026-12-24 15:22:14',
    durationSec: 134,
    snapshotTime: '2026-12-24 15:20:00',
    status: 'completed',
    remark: '初赛晋级名单导出前专项核查作品附件完整性',
    indexTotalCount: 6320,
    storageTotalCount: 6321,
    matchedCount: 6317,
    excludedItems: [
      {
        id: 'exc-201',
        objectKey: 'preview/2026/prelim/WK-2026-0501/doc_preview.pdf',
        businessObject: '作品 WK-2026-0501（复旦云盾队）',
        category: 'preview_transcoding',
        updatedAt: '2026-12-24 15:19:40',
        etaNote: '正在生成带水印在线预览副本',
      },
      {
        id: 'exc-202',
        objectKey: 'works/2026/prelim/WK-2026-0499/v1/old_draft.zip',
        businessObject: '作品 WK-2026-0499（历史替换草稿）',
        category: 'async_cleanup',
        updatedAt: '2026-12-24 15:17:12',
        etaNote: '队内覆盖上传后进入异步清理队列',
      },
    ],
    missingItems: [
      {
        id: 'MIS-20261224-001',
        bizType: '作品附件',
        bizId: 'WV-2026-0302-V1',
        competitionName: '2026年“长城杯”网数智安全大赛·作品赛',
        teamName: '浙江大学求是安全队',
        workName: '联邦学习模型投毒检测平台',
        fileName: '实验数据集校验清单.xlsx',
        objectKey: 'works/2026/prelim/WK-2026-0302/v1/dataset_checksum.xlsx',
        indexSize: 812032,
        indexVersion: 'v1',
        indexDigest: 'md5:d8e1a904f2c710b3',
        indexUpdatedAt: '2026-12-22 18:05:30',
        foundAt: '2026-12-24 15:21:08',
        status: 'reuploaded',
        reviewNote: '已联系团队补传并通过 SHA-256 完整性校验',
        reviewedBy: '系统超级管理员',
        reviewedAt: '2026-12-24 16:42:15',
      },
    ],
    orphanItems: [
      {
        id: 'ORP-20261224-001',
        objectKey: 'works/2026/prelim/tmp_test/duplicate_demo_bak.mp4',
        fileSize: 128974848,
        lastModifiedAt: '2026-12-10 10:12:44',
        storageClass: '标准存储(Hot)',
        versionId: 'obj-ver-4410a',
        prefix: 'works/2026/prelim/tmp_test/',
        matchResult: '未匹配到任何有效业务引用',
        status: 'cleaned',
        reviewNote: '经核实为测试压测阶段遗留冗余副本，二次确认人工清理',
        reviewedBy: '系统超级管理员',
        reviewedAt: '2026-12-24 17:05:22',
        cleanedAt: '2026-12-24 17:06:10',
        cleanConfirmBatch: 'CLN-20261224-01',
      },
      {
        id: 'ORP-20261224-002',
        objectKey: 'works/2026/prelim/WK-2026-0190/backup_appendix.pdf',
        fileSize: 3891200,
        lastModifiedAt: '2026-12-18 14:28:05',
        storageClass: '低频访问(IA)',
        versionId: 'obj-ver-5518d',
        prefix: 'works/2026/prelim/WK-2026-0190/',
        matchResult: '未匹配到任何有效业务引用',
        status: 'pending',
      },
    ],
    mismatchItems: [],
    storageActions: [
      {
        id: 'ACT-20261224-01',
        actionType: 'cleanup',
        title: '经人工二次确认清理孤儿测试副本',
        sourceTarget: '对象存储桶(gw-works-prod) → 永久删除',
        totalCount: 1,
        successCount: 1,
        failCount: 0,
        durationSec: 2,
        operator: '系统超级管理员',
        time: '2026-12-24 17:06:10',
        summary: '人工核实无业务引用并完成二次确认弹窗审批后清理 1 个压测临时视频副本。',
        objectKey: 'works/2026/prelim/tmp_test/duplicate_demo_bak.mp4',
        reason: '压测阶段遗留冗余副本，确认无任何作品与审核引用',
        confirmBatch: 'CLN-20261224-01',
      },
    ],
    reviewLogs: [
      {
        id: 'RLOG-20261224-01',
        time: '2026-12-24 16:42:15',
        operator: '系统超级管理员',
        targetType: 'missing',
        targetId: 'MIS-20261224-001',
        action: '标记为【已补传】',
        note: '已联系团队补传并通过 SHA-256 完整性校验',
      },
      {
        id: 'RLOG-20261224-02',
        time: '2026-12-24 17:05:22',
        operator: '系统超级管理员',
        targetType: 'orphan',
        targetId: 'ORP-20261224-001',
        action: '标记为【已确认可清理】',
        note: '核实为测试压测阶段遗留冗余副本，无业务关联',
      },
      {
        id: 'RLOG-20261224-03',
        time: '2026-12-24 17:06:10',
        operator: '系统超级管理员',
        targetType: 'orphan',
        targetId: 'ORP-20261224-001',
        action: '执行人工二次确认清理（批次 CLN-20261224-01）',
        note: '已完成不可自动删除二次确认弹窗核验并永久留痕',
      },
    ],
  },
  {
    id: 'rec-20261221-001',
    batchNo: 'REC-20261221-001',
    triggerType: 'scheduled',
    triggeredBy: '系统定时任务',
    scopeType: 'all',
    scopeSummary: '全部业务文件索引与对象存储全桶',
    batchSize: 5000,
    startTime: '2026-12-21 02:00:00',
    endTime: '2026-12-21 02:04:12',
    durationSec: 252,
    snapshotTime: '2026-12-21 02:00:00',
    status: 'completed',
    indexTotalCount: 17910,
    storageTotalCount: 17910,
    matchedCount: 17908,
    excludedItems: [
      {
        id: 'exc-301',
        objectKey: 'works/2026/prelim/pku-12/v1/code.tar.gz.part',
        businessObject: '作品 WK-2026-0112（未名护航队）',
        category: 'chunk_uploading',
        updatedAt: '2026-12-21 01:57:40',
        etaNote: '分片 4/6 上传中',
      },
      {
        id: 'exc-302',
        objectKey: 'works/2026/prelim/hust-03/v2/merged_temp.zip',
        businessObject: '作品 WK-2026-0143（喻园卫士队）',
        category: 'merging_verifying',
        updatedAt: '2026-12-21 01:59:11',
        etaNote: '正在执行分片合并与 MD5 复核',
      },
    ],
    missingItems: [],
    orphanItems: [],
    mismatchItems: [],
    storageActions: [
      {
        id: 'ACT-20261221-01',
        actionType: 'tiering',
        title: '冷数据自动归档',
        sourceTarget: '低频访问(IA) → 归档存储(Archive)',
        totalCount: 28,
        successCount: 28,
        failCount: 0,
        durationSec: 41,
        operator: '存储生命周期策略',
        time: '2026-12-21 02:02:18',
        summary: '28 份往届已结赛归档副本按期转入归档层。',
      },
      {
        id: 'ACT-20261221-02',
        actionType: 'backup',
        title: '每周全量索引与元数据备份校验',
        sourceTarget: '主存储桶 → 灾备桶',
        totalCount: 85,
        successCount: 85,
        failCount: 0,
        durationSec: 39,
        operator: '自动灾备巡检',
        time: '2026-12-21 02:03:45',
        summary: '抽检 85 组归档元数据与签章文件备份均可用。',
      },
    ],
    reviewLogs: [
      {
        id: 'RLOG-20261221-01',
        time: '2026-12-21 02:04:12',
        operator: '系统定时任务',
        targetType: 'batch',
        targetId: 'REC-20261221-001',
        action: '对账完成（零异常）',
        conclusion: 'all_resolved',
        note: '双向核对全部一致，排除正常处理中对象 2 个，自动归档为已复核。',
      },
    ],
    reviewConclusion: 'all_resolved',
    reviewSummaryNote: '本批次无异常，业务索引与云对象存储完全一致。',
    completedReviewBy: '系统定时任务',
    completedReviewAt: '2026-12-21 02:04:12',
  },
  {
    id: 'rec-20261217-001',
    batchNo: 'REC-20261217-001',
    triggerType: 'manual',
    triggeredBy: '系统超级管理员',
    scopeType: 'date_range',
    scopeSummary: '创建时间：2026-12-01 ~ 2026-12-16',
    batchSize: 5000,
    startTime: '2026-12-17 10:15:00',
    endTime: '2026-12-17 10:17:06',
    durationSec: 126,
    snapshotTime: '2026-12-17 10:15:00',
    status: 'completed',
    indexTotalCount: 4120,
    storageTotalCount: 4121,
    matchedCount: 4118,
    excludedItems: [],
    missingItems: [
      {
        id: 'MIS-20261217-001',
        bizType: '归档文件',
        bizId: 'ARC-2026-0018',
        competitionName: '2026年“长城杯”网数智安全大赛·防护赛',
        teamName: '天津大学北洋极光队',
        workName: '已废弃旧版赛题证明材料索引',
        fileName: 'old_proof_202611.pdf',
        objectKey: 'archive/2026/defense/old_proof_202611.pdf',
        indexSize: 512000,
        indexVersion: 'v1',
        indexDigest: 'md5:91fa32c10e77aa21',
        indexUpdatedAt: '2026-12-03 14:20:00',
        foundAt: '2026-12-17 10:16:10',
        status: 'index_fixed',
        reviewNote: '确认为业务取消后遗留的失效索引，已在业务索引表中归档置为无效。',
        reviewedBy: '系统超级管理员',
        reviewedAt: '2026-12-17 11:02:18',
      },
    ],
    orphanItems: [
      {
        id: 'ORP-20261217-001',
        objectKey: 'archive/2025/certs/CERT-2025-1102_backup.pdf',
        fileSize: 983040,
        lastModifiedAt: '2026-12-04 08:30:11',
        storageClass: '归档存储(Archive)',
        versionId: 'obj-ver-3109a',
        prefix: 'archive/2025/certs/',
        matchResult: '未匹配到当前年度有效业务引用（经核实为法规保留备份）',
        status: 'confirmed_keep',
        reviewNote: '往届证书合规备查档案，按 5 年归档策略保留，不予清理。',
        reviewedBy: '系统超级管理员',
        reviewedAt: '2026-12-17 11:08:40',
      },
    ],
    mismatchItems: [],
    storageActions: [],
    reviewLogs: [
      {
        id: 'RLOG-20261217-01',
        time: '2026-12-17 11:02:18',
        operator: '系统超级管理员',
        targetType: 'missing',
        targetId: 'MIS-20261217-001',
        action: '标记为【已修正索引】',
        note: '确认为业务取消后遗留的失效索引，已在业务索引表中归档置为无效。',
      },
      {
        id: 'RLOG-20261217-02',
        time: '2026-12-17 11:08:40',
        operator: '系统超级管理员',
        targetType: 'orphan',
        targetId: 'ORP-20261217-001',
        action: '标记为【已确认保留】',
        note: '往届证书合规备查档案，按 5 年归档策略保留，不予清理。',
      },
      {
        id: 'RLOG-20261217-03',
        time: '2026-12-17 11:10:05',
        operator: '系统超级管理员',
        targetType: 'batch',
        targetId: 'REC-20261217-001',
        action: '完成批次复核',
        conclusion: 'all_resolved',
        note: '2 项异常全部人工闭环处理完毕。',
      },
    ],
    reviewConclusion: 'all_resolved',
    reviewSummaryNote: '2 项异常全部人工闭环处理完毕。',
    completedReviewBy: '系统超级管理员',
    completedReviewAt: '2026-12-17 11:10:05',
  },
  {
    id: 'rec-20261214-001',
    batchNo: 'REC-20261214-001',
    triggerType: 'scheduled',
    triggeredBy: '系统定时任务',
    scopeType: 'all',
    scopeSummary: '全部业务文件索引与对象存储全桶',
    batchSize: 3000,
    startTime: '2026-12-14 02:00:00',
    endTime: '2026-12-14 02:02:47',
    durationSec: 167,
    snapshotTime: '2026-12-14 02:00:00',
    status: 'failed',
    failureReason: '第 4/6 批（offset=9000）列举对象存储列表超时（OSS RequestTimeout 504），任务已中止并保留已产出前 3 批快照；请重新发起对账批次。',
    processedBatches: 3,
    totalBatches: 6,
    indexTotalCount: 9000,
    storageTotalCount: 8942,
    matchedCount: 8942,
    excludedItems: [],
    missingItems: [],
    orphanItems: [],
    mismatchItems: [],
    storageActions: [],
    reviewLogs: [
      {
        id: 'RLOG-20261214-01',
        time: '2026-12-14 02:02:47',
        operator: '系统定时任务',
        targetType: 'batch',
        targetId: 'REC-20261214-001',
        action: '批次执行失败中止',
        note: '第 4/6 批调用对象存储 ListObjectsV2 接口超时，未执行任何写操作或删除动作，建议重新发起新批次。',
      },
    ],
  },
  {
    id: 'rec-20261210-001',
    batchNo: 'REC-20261210-001',
    triggerType: 'manual',
    triggeredBy: '系统超级管理员',
    scopeType: 'category',
    scopeSummary: '赛事类别：防护赛',
    batchSize: 5000,
    startTime: '2026-12-10 18:30:00',
    endTime: '2026-12-10 18:31:22',
    durationSec: 82,
    snapshotTime: '2026-12-10 18:30:00',
    status: 'completed',
    indexTotalCount: 2850,
    storageTotalCount: 2850,
    matchedCount: 2850,
    excludedItems: [],
    missingItems: [],
    orphanItems: [],
    mismatchItems: [],
    storageActions: [
      {
        id: 'ACT-20261210-01',
        actionType: 'backup',
        title: '防护赛资质证明多副本核验',
        sourceTarget: '华北主桶 → 华东灾备桶',
        totalCount: 60,
        successCount: 60,
        failCount: 0,
        durationSec: 25,
        operator: '自动灾备巡检',
        time: '2026-12-10 18:31:10',
        summary: '抽样核验 60 份高校与队伍核验凭证备份完整。',
      },
    ],
    reviewLogs: [
      {
        id: 'RLOG-20261210-01',
        time: '2026-12-10 18:31:22',
        operator: '系统超级管理员',
        targetType: 'batch',
        targetId: 'REC-20261210-001',
        action: '对账完成（零异常）',
        conclusion: 'all_resolved',
        note: '防护赛范围双向对账一致。',
      },
    ],
    reviewConclusion: 'all_resolved',
    reviewSummaryNote: '防护赛范围双向对账一致。',
    completedReviewBy: '系统超级管理员',
    completedReviewAt: '2026-12-10 18:31:22',
  },
];

const SCHEDULE_STORAGE_KEY = 'greatwall_cup_storage_rec_schedule_v1';
const BATCHES_STORAGE_KEY = 'greatwall_cup_storage_rec_batches_v1';

export function loadScheduleConfig(): ReconciliationScheduleConfig {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReconciliationScheduleConfig>;
      return { ...DEFAULT_SCHEDULE_CONFIG, ...parsed };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SCHEDULE_CONFIG };
}

export function saveScheduleConfig(cfg: ReconciliationScheduleConfig): void {
  try {
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadReconciliationBatches(): ReconciliationBatchRecord[] {
  try {
    const raw = localStorage.getItem(BATCHES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReconciliationBatchRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_RECONCILIATION_BATCHES;
}

export function saveReconciliationBatches(batches: ReconciliationBatchRecord[]): void {
  try {
    localStorage.setItem(BATCHES_STORAGE_KEY, JSON.stringify(batches));
  } catch {
    // ignore storage errors
  }
}
