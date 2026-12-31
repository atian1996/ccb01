import {
  getLatestWorksVersion,
  getWorksWorkCode,
  type WorksAttachmentItem,
  type WorksTeamRecord,
} from './worksCompetitionData';

// ============================================================================
// 1. 附件预览断点记忆（PDF 页码 / 视频秒数，按账号 + 作品 + 版本 + 附件持久化）
// ============================================================================

export interface ReviewAttachmentMediaProgress {
  key: string;
  userAccount: string;
  workId: string;
  workVersion: string;
  attachmentId: string;
  mediaKind: 'pdf' | 'video';
  lastPage?: number;
  totalPages?: number;
  lastSeconds?: number;
  durationSeconds?: number;
  updatedAt: string;
}

export const REVIEW_MEDIA_PROGRESS_STORAGE_KEY = 'greatwall_review_media_progress_v1';

export function buildReviewMediaProgressKey(
  userAccount: string,
  workId: string,
  workVersion: string,
  attachmentId: string
): string {
  const cleanAccount = (userAccount || 'guest').trim().toLowerCase();
  const cleanVer = (workVersion || 'V1.0').trim();
  return `${cleanAccount}::${workId}::${cleanVer}::${attachmentId}`;
}

export function loadAllReviewMediaProgress(): Record<string, ReviewAttachmentMediaProgress> {
  try {
    const raw = window.localStorage.getItem(REVIEW_MEDIA_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getReviewMediaProgress(
  userAccount: string,
  workId: string,
  workVersion: string,
  attachmentId: string
): ReviewAttachmentMediaProgress | null {
  const all = loadAllReviewMediaProgress();
  const key = buildReviewMediaProgressKey(userAccount, workId, workVersion, attachmentId);
  return all[key] || null;
}

export function saveReviewMediaProgress(
  record: Omit<ReviewAttachmentMediaProgress, 'key' | 'updatedAt'>
): ReviewAttachmentMediaProgress {
  const key = buildReviewMediaProgressKey(
    record.userAccount,
    record.workId,
    record.workVersion,
    record.attachmentId
  );
  const fullRecord: ReviewAttachmentMediaProgress = {
    ...record,
    key,
    updatedAt: formatDateTimeNow(),
  };
  try {
    const all = loadAllReviewMediaProgress();
    all[key] = fullRecord;
    window.localStorage.setItem(REVIEW_MEDIA_PROGRESS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // 忽略 localStorage 满容或受限异常
  }
  return fullRecord;
}

export function formatMediaClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTimeNow(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// ============================================================================
// 1.1 最近一次查看的图片附件记录（按账号 + 作品 + 版本持久化）
// ============================================================================

export interface ReviewLastViewedImageRecord {
  key: string;
  userAccount: string;
  workId: string;
  workVersion: string;
  attachmentId: string;
  attachmentName: string;
  viewedAt: string;
}

export const REVIEW_LAST_IMAGE_STORAGE_KEY = 'greatwall_review_last_viewed_image_v1';

export function buildReviewLastImageKey(
  userAccount: string,
  workId: string,
  workVersion: string
): string {
  const cleanAccount = (userAccount || 'guest').trim().toLowerCase();
  const cleanVer = (workVersion || 'V1.0').trim();
  return `${cleanAccount}::${workId}::${cleanVer}`;
}

export function loadAllReviewLastViewedImages(): Record<string, ReviewLastViewedImageRecord> {
  try {
    const raw = window.localStorage.getItem(REVIEW_LAST_IMAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getReviewLastViewedImage(
  userAccount: string,
  workId: string,
  workVersion: string
): ReviewLastViewedImageRecord | null {
  const all = loadAllReviewLastViewedImages();
  const key = buildReviewLastImageKey(userAccount, workId, workVersion);
  return all[key] || null;
}

export function saveReviewLastViewedImage(
  record: Omit<ReviewLastViewedImageRecord, 'key' | 'viewedAt'>
): ReviewLastViewedImageRecord {
  const key = buildReviewLastImageKey(record.userAccount, record.workId, record.workVersion);
  const fullRecord: ReviewLastViewedImageRecord = {
    ...record,
    key,
    viewedAt: formatDateTimeNow(),
  };
  try {
    const all = loadAllReviewLastViewedImages();
    all[key] = fullRecord;
    window.localStorage.setItem(REVIEW_LAST_IMAGE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // 忽略 localStorage 满容或受限异常
  }
  return fullRecord;
}

// ============================================================================
// 2. 批量下载清单（5种行级传输状态 + 4种批次聚合状态 + 短时效签名链接 + 鉴权校验）
// ============================================================================

/** 行级传输状态（严格限定 5 种） */
export type BatchTransferStatus =
  | 'pending' // 待处理
  | 'downloadable' // 可下载
  | 'confirmed_saved' // 已确认保存
  | 'failed' // 失败
  | 'unconfirmed'; // 未完成待确认

/** 批次聚合状态（4 种） */
export type BatchAggregateStatus =
  | 'generating' // 生成中
  | 'downloadable' // 可下载
  | 'partial_failed' // 部分失败
  | 'completed'; // 已完成

export const BATCH_TRANSFER_STATUS_LABEL: Record<BatchTransferStatus, string> = {
  pending: '待处理',
  downloadable: '可下载',
  confirmed_saved: '已确认保存',
  failed: '失败',
  unconfirmed: '未完成待确认',
};

export const BATCH_AGGREGATE_STATUS_LABEL: Record<BatchAggregateStatus, string> = {
  generating: '生成中',
  downloadable: '可下载',
  partial_failed: '部分失败',
  completed: '已完成',
};

export interface WorksBatchDownloadItem {
  id: string;
  teamId: string;
  workCode: string;
  workTitle: string;
  attachmentId: string;
  attachmentName: string;
  attachmentVersion: string;
  ext: string;
  sizeBytes: number;
  sizeLabel: string;
  checksumHash: string;
  checksumSummary: string;
  packNote: string;
  transferStatus: BatchTransferStatus;
  retryCount: number;
  signedUrl: string;
  signedExpiresAt: string;
  failureReason?: string;
  permissionRevoked?: boolean;
  revokedReason?: string;
  lastUpdatedAt: string;
}

export interface WorksBatchDownloadBatch {
  batchId: string;
  eventId: string;
  competitionTitle: string;
  reviewStage: 'school' | 'prelim';
  createdAt: string;
  creatorName: string;
  creatorAccount: string;
  workCount: number;
  fileCount: number;
  totalSizeBytes: number;
  totalSizeLabel: string;
  status: BatchAggregateStatus;
  items: WorksBatchDownloadItem[];
}

export type DownloadLedgerResult = '成功' | '失败' | '拦截';

export type DownloadLedgerType =
  | '单文件下载'
  | '单作品打包'
  | '批量清单下载'
  | '重新申请凭据';

export interface WorksDownloadLedgerRecord {
  id: string;
  downloadedAt: string;
  operatorName: string;
  operatorAccount: string;
  eventId: string;
  taskLabel: string;
  reviewStage: 'school' | 'prelim';
  workCode: string;
  workTitle: string;
  attachmentName: string;
  attachmentVersion: string;
  result: DownloadLedgerResult;
  detailMessage: string;
  clientIp: string;
  batchId?: string;
  downloadType: DownloadLedgerType;
}

export const BATCH_DOWNLOADS_STORAGE_KEY = 'greatwall_works_review_batch_downloads_v1';
export const DOWNLOAD_LEDGER_STORAGE_KEY = 'greatwall_works_review_download_ledger_v1';
const SEEDED_ACCOUNTS_KEY = 'greatwall_works_review_dl_seeded_accounts_v1';

export function formatReadableSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const kb = 1024;
  const mb = kb * 1024;
  const gb = mb * 1024;
  if (bytes >= gb) return `${(bytes / gb).toFixed(2)}GB`;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)}MB`;
  if (bytes >= kb) return `${Math.round(bytes / kb)}KB`;
  return `${bytes}B`;
}

export function computeDeterministicSha256(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 7), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (ch * 13), 0x27d4eb2f) >>> 0;
  }
  const seg = (n: number) => n.toString(16).padStart(8, '0');
  return `${seg(h1)}${seg(h2)}${seg(h3)}${seg(h4)}${seg(h1 ^ h3)}${seg(h2 ^ h4)}${seg(
    (h1 + h2) >>> 0
  )}${seg((h3 + h4) >>> 0)}`;
}

export function buildSignedDownloadLink(batchId: string, itemId: string, now: Date = new Date()): {
  signedUrl: string;
  signedExpiresAt: string;
} {
  const token = computeDeterministicSha256(`${batchId}:${itemId}:${now.getTime()}`).slice(0, 16);
  const expDate = new Date(now.getTime() + 15 * 60 * 1000);
  return {
    signedUrl: `https://dl-secure.greatwall-cup.edu.cn/v1/review-file/${batchId}/${itemId}?sig=${token}&ttl=900`,
    signedExpiresAt: formatDateTimeNow(expDate),
  };
}

export function computeBatchAggregateStatus(items: WorksBatchDownloadItem[]): BatchAggregateStatus {
  if (items.length === 0) return 'completed';
  if (items.some((item) => item.transferStatus === 'pending')) return 'generating';
  if (items.every((item) => item.transferStatus === 'confirmed_saved')) return 'completed';
  if (items.some((item) => item.transferStatus === 'failed')) return 'partial_failed';
  return 'downloadable';
}

export interface PreviewBatchManifestDraftRow {
  tempId: string;
  teamId: string;
  workCode: string;
  workTitle: string;
  attachmentId: string;
  attachmentName: string;
  attachmentVersion: string;
  ext: string;
  sizeBytes: number;
  sizeLabel: string;
  checksumHash: string;
  checksumSummary: string;
  packNote: string;
}

/**
 * 将所选作品附件拆解为批量下载清单预生成草稿行
 * 大附件（>= 150MB）按分卷1/2、分卷2/2拆分；常规附件展示单包压缩
 */
export function buildPreviewManifestRows(teams: WorksTeamRecord[]): {
  workCount: number;
  attachmentCount: number;
  totalSizeBytes: number;
  totalSizeLabel: string;
  rows: PreviewBatchManifestDraftRow[];
} {
  const rows: PreviewBatchManifestDraftRow[] = [];
  let attachmentCount = 0;
  let totalSizeBytes = 0;

  teams.forEach((team) => {
    const workCode = getWorksWorkCode(team);
    const latestVer = getLatestWorksVersion(team);
    const verLabel = latestVer?.version || 'V1.0';
    const attachments = team.attachments || [];

    attachments.forEach((att: WorksAttachmentItem) => {
      attachmentCount += 1;
      const bytes = Math.max(1024, att.sizeBytes || 1024 * 1024);
      totalSizeBytes += bytes;
      const isMultiVolume = bytes >= 150 * 1024 * 1024;

      if (isMultiVolume) {
        const part1Bytes = Math.round(bytes * 0.55);
        const part2Bytes = Math.max(1024, bytes - part1Bytes);
        const parts = [
          { idx: 1, partBytes: part1Bytes },
          { idx: 2, partBytes: part2Bytes },
        ];
        parts.forEach((p) => {
          const pLabel = formatReadableSize(p.partBytes);
          const hash = computeDeterministicSha256(
            `${team.id}:${att.id}:${verLabel}:part${p.idx}:${p.partBytes}`
          );
          rows.push({
            tempId: `${team.id}__${att.id}__p${p.idx}`,
            teamId: team.id,
            workCode,
            workTitle: team.workTitle,
            attachmentId: att.id,
            attachmentName: att.name,
            attachmentVersion: verLabel,
            ext: att.ext,
            sizeBytes: p.partBytes,
            sizeLabel: pLabel,
            checksumHash: hash,
            checksumSummary: `${pLabel} · SHA256:${hash.slice(0, 8)}...`,
            packNote: `分卷 ${p.idx}/2`,
          });
        });
      } else {
        const sLabel = att.sizeLabel || formatReadableSize(bytes);
        const hash = computeDeterministicSha256(`${team.id}:${att.id}:${verLabel}:${bytes}`);
        rows.push({
          tempId: `${team.id}__${att.id}`,
          teamId: team.id,
          workCode,
          workTitle: team.workTitle,
          attachmentId: att.id,
          attachmentName: att.name,
          attachmentVersion: verLabel,
          ext: att.ext,
          sizeBytes: bytes,
          sizeLabel: sLabel,
          checksumHash: hash,
          checksumSummary: `${sLabel} · SHA256:${hash.slice(0, 8)}...`,
          packNote: '单包压缩',
        });
      }
    });
  });

  return {
    workCount: teams.length,
    attachmentCount,
    totalSizeBytes,
    totalSizeLabel: formatReadableSize(totalSizeBytes),
    rows,
  };
}

export function generateNextBatchId(existingBatches: WorksBatchDownloadBatch[], now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const prefix = `DL-${datePart}-`;
  let maxSeq = 0;
  existingBatches.forEach((b) => {
    if (b.batchId.startsWith(prefix)) {
      const seqNum = parseInt(b.batchId.slice(prefix.length), 10);
      if (Number.isFinite(seqNum) && seqNum > maxSeq) maxSeq = seqNum;
    }
  });
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function verifyBatchItemRetryPermission(params: {
  item: WorksBatchDownloadItem;
  team?: WorksTeamRecord;
  reviewStage: 'school' | 'prelim';
  isStageReviewOpen: boolean;
  isDeadlinePassed: boolean;
  reviewerName: string;
  adminRole?: string;
}): { ok: boolean; reason?: string } {
  const { item, team, reviewStage, isStageReviewOpen, isDeadlinePassed, reviewerName, adminRole } =
    params;

  if (!isStageReviewOpen) {
    return { ok: false, reason: '权限已变化：当前阶段评审开关已关闭，不可重试' };
  }
  if (isDeadlinePassed) {
    return { ok: false, reason: '权限已变化：评审任务已过期（超过截止时间），不可重试' };
  }
  if (!team) {
    return { ok: false, reason: '权限已变化：对应参赛作品已失效或不在评审池内' };
  }

  // 检查是否仍在评委任务列表内（专家视角严格校验，超级/高校/秘书处管理员保留管理权限校验）
  const isExpertOnly = adminRole === 'school_expert' || adminRole === 'competition_expert';
  if (isExpertOnly) {
    const rawList =
      reviewStage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
    const cleanReviewer = reviewerName
      .replace(/（.*?）/g, '')
      .replace(/\s+(教授|副教授|研究员|高级工程师).*$/, '')
      .trim();
    const assigned = (rawList || []).some(
      (e) =>
        !e.isVoided &&
        (e.expertName === reviewerName ||
          (cleanReviewer.length > 0 && e.expertName.includes(cleanReviewer)))
    );
    if (!assigned) {
      return { ok: false, reason: '权限已变化：您已从该作品评审专家名单中移除或评分已作废' };
    }
  }

  const latestVer = getLatestWorksVersion(team);
  const currentVersion = latestVer?.version || 'V1.0';
  if (item.attachmentVersion && currentVersion && item.attachmentVersion !== currentVersion) {
    return {
      ok: false,
      reason: `权限已变化：附件已换版（原 ${item.attachmentVersion} → 现 ${currentVersion}），请重新生成批次`,
    };
  }

  const existsAtt = (team.attachments || []).some((a) => a.id === item.attachmentId);
  if (!existsAtt) {
    return { ok: false, reason: '权限已变化：原附件文件已变更或被移除' };
  }

  return { ok: true };
}

// ============================================================================
// 3. 本地持久化与按账号初始演示种子构建
// ============================================================================

function loadRawBatches(): WorksBatchDownloadBatch[] {
  try {
    const raw = window.localStorage.getItem(BATCH_DOWNLOADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllBatchDownloadBatches(batches: WorksBatchDownloadBatch[]): void {
  try {
    window.localStorage.setItem(BATCH_DOWNLOADS_STORAGE_KEY, JSON.stringify(batches));
  } catch {
    // 忽略异常
  }
}

function loadRawLedger(): WorksDownloadLedgerRecord[] {
  try {
    const raw = window.localStorage.getItem(DOWNLOAD_LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllDownloadLedgerRecords(records: WorksDownloadLedgerRecord[]): void {
  try {
    window.localStorage.setItem(DOWNLOAD_LEDGER_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // 忽略异常
  }
}

function getSeededAccounts(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEDED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markAccountSeeded(account: string): void {
  try {
    const existing = getSeededAccounts();
    if (!existing.includes(account)) {
      window.localStorage.setItem(SEEDED_ACCOUNTS_KEY, JSON.stringify([...existing, account]));
    }
  } catch {
    // 忽略异常
  }
}

/**
 * 为当前账号初始化默认可查验的示例批次与下载台账（仅首次访问该账号时初始化，确保重登后状态持续保留且账号间隔离）
 */
export function ensureAndLoadReviewDownloadsForAccount(params: {
  userAccount: string;
  userName: string;
  eventId: string;
  competitionTitle: string;
  reviewStage: 'school' | 'prelim';
  stageTeams: WorksTeamRecord[];
}): {
  batches: WorksBatchDownloadBatch[];
  ledger: WorksDownloadLedgerRecord[];
} {
  const cleanAccount = (params.userAccount || params.userName || 'expert').trim();
  const stageLabel = params.reviewStage === 'school' ? '校内评审' : '初赛评审';
  const existingBatches = loadRawBatches();
  const existingLedger = loadRawLedger();
  const seededAccounts = getSeededAccounts();
  const seedKey = `${cleanAccount}::${params.reviewStage}`;

  if (!seededAccounts.includes(seedKey)) {
    const firstTeam = params.stageTeams[0];
    const workId = firstTeam?.id || 'wrk-seed-1';
    const workCode = firstTeam ? getWorksWorkCode(firstTeam) : 'WK-2026-001';
    const workTitle = firstTeam?.workTitle || '基于大模型的智能固件漏洞挖掘与验证平台';
    const ver = firstTeam ? getLatestWorksVersion(firstTeam)?.version || 'V1.0' : 'V1.0';
    const attDoc = firstTeam?.attachments.find((a) => a.slot === 'techDoc') || firstTeam?.attachments[0];
    const attVideo = firstTeam?.attachments.find((a) => a.slot === 'demoVideo') || firstTeam?.attachments[1];
    const attCode = firstTeam?.attachments.find((a) => a.slot === 'codePackage') || firstTeam?.attachments[2];

    const seedBatchId =
      existingBatches.some((b) => b.batchId === 'DL-20261229-001')
        ? generateNextBatchId(existingBatches, new Date('2026-12-29T10:00:00'))
        : 'DL-20261229-001';

    const docSize = attDoc?.sizeBytes || Math.round(10.7 * 1024 * 1024);
    const vidSize = attVideo?.sizeBytes || Math.round(188.8 * 1024 * 1024);
    const codeSize = attCode?.sizeBytes || Math.round(61 * 1024 * 1024);
    const docHash = computeDeterministicSha256(`${workId}:doc:seed`);
    const vidHash = computeDeterministicSha256(`${workId}:video:seed`);
    const codeHash = computeDeterministicSha256(`${workId}:code:seed`);

    const seedItems: WorksBatchDownloadItem[] = [
      {
        id: `${seedBatchId}-item-1`,
        teamId: workId,
        workCode,
        workTitle,
        attachmentId: attDoc?.id || 'seed-att-doc',
        attachmentName: attDoc?.name || '方案技术说明书.pdf',
        attachmentVersion: ver,
        ext: attDoc?.ext || 'pdf',
        sizeBytes: docSize,
        sizeLabel: attDoc?.sizeLabel || '10.7MB',
        checksumHash: docHash,
        checksumSummary: `${attDoc?.sizeLabel || '10.7MB'} · ${docHash.slice(0, 8)}...`,
        packNote: '单包压缩',
        transferStatus: 'downloadable',
        retryCount: 0,
        ...buildSignedDownloadLink(seedBatchId, 'item-1', new Date('2026-12-29T10:00:00')),
        lastUpdatedAt: '2026-12-29 10:00:00',
      },
      {
        id: `${seedBatchId}-item-2`,
        teamId: workId,
        workCode,
        workTitle,
        attachmentId: attVideo?.id || 'seed-att-vid',
        attachmentName: attVideo?.name || '系统实机演示录像.mp4',
        attachmentVersion: ver,
        ext: attVideo?.ext || 'mp4',
        sizeBytes: vidSize,
        sizeLabel: attVideo?.sizeLabel || '188.8MB',
        checksumHash: vidHash,
        checksumSummary: `${attVideo?.sizeLabel || '188.8MB'} · ${vidHash.slice(0, 8)}...`,
        packNote: '分卷 1/2',
        transferStatus: 'unconfirmed',
        retryCount: 0,
        ...buildSignedDownloadLink(seedBatchId, 'item-2', new Date('2026-12-29T10:00:00')),
        failureReason: '无法确认本地是否保存成功，请确认',
        lastUpdatedAt: '2026-12-29 10:02:18',
      },
      {
        id: `${seedBatchId}-item-3`,
        teamId: workId,
        workCode,
        workTitle,
        attachmentId: attCode?.id || 'seed-att-code',
        attachmentName: attCode?.name || '核心源码与复现工程.zip',
        attachmentVersion: ver,
        ext: attCode?.ext || 'zip',
        sizeBytes: codeSize,
        sizeLabel: attCode?.sizeLabel || '61.0MB',
        checksumHash: codeHash,
        checksumSummary: `${attCode?.sizeLabel || '61.0MB'} · ${codeHash.slice(0, 8)}...`,
        packNote: '单包压缩',
        transferStatus: 'failed',
        retryCount: 0,
        ...buildSignedDownloadLink(seedBatchId, 'item-3', new Date('2026-12-29T10:00:00')),
        failureReason: '网络波动导致分片握手超时，请重新申请下载',
        lastUpdatedAt: '2026-12-29 10:03:05',
      },
    ];

    const seedTotalBytes = docSize + vidSize + codeSize;
    const seedBatch: WorksBatchDownloadBatch = {
      batchId: seedBatchId,
      eventId: params.eventId,
      competitionTitle: params.competitionTitle,
      reviewStage: params.reviewStage,
      createdAt: '2026-12-29 10:00:00',
      creatorName: params.userName,
      creatorAccount: cleanAccount,
      workCount: 1,
      fileCount: seedItems.length,
      totalSizeBytes: seedTotalBytes,
      totalSizeLabel: formatReadableSize(seedTotalBytes),
      status: computeBatchAggregateStatus(seedItems),
      items: seedItems,
    };

    const seedLedgerRows: WorksDownloadLedgerRecord[] = [
      {
        id: `dl-log-${seedBatchId}-1`,
        downloadedAt: '2026-12-29 10:03:05',
        operatorName: params.userName,
        operatorAccount: cleanAccount,
        eventId: params.eventId,
        taskLabel: `${params.competitionTitle} · ${stageLabel}`,
        reviewStage: params.reviewStage,
        workCode,
        workTitle,
        attachmentName: seedItems[2].attachmentName,
        attachmentVersion: ver,
        result: '失败',
        detailMessage: '网络波动导致短时效签名传输中断',
        clientIp: '114.247.50.18',
        batchId: seedBatchId,
        downloadType: '批量清单下载',
      },
      {
        id: `dl-log-${seedBatchId}-2`,
        downloadedAt: '2026-12-29 10:02:18',
        operatorName: params.userName,
        operatorAccount: cleanAccount,
        eventId: params.eventId,
        taskLabel: `${params.competitionTitle} · ${stageLabel}`,
        reviewStage: params.reviewStage,
        workCode,
        workTitle,
        attachmentName: seedItems[1].attachmentName,
        attachmentVersion: ver,
        result: '成功',
        detailMessage: '已签发短时效下载凭据并触发浏览器接收（待用户确认本地保存）',
        clientIp: '114.247.50.18',
        batchId: seedBatchId,
        downloadType: '批量清单下载',
      },
      {
        id: `dl-log-${seedBatchId}-3`,
        downloadedAt: '2026-12-28 16:40:12',
        operatorName: params.userName,
        operatorAccount: cleanAccount,
        eventId: params.eventId,
        taskLabel: `${params.competitionTitle} · ${stageLabel}`,
        reviewStage: params.reviewStage,
        workCode,
        workTitle,
        attachmentName: seedItems[0].attachmentName,
        attachmentVersion: ver,
        result: '成功',
        detailMessage: '详情页受控单文件下载成功（已写入水印与追溯流水）',
        clientIp: '114.247.50.18',
        downloadType: '单文件下载',
      },
    ];

    const nextBatches = [seedBatch, ...existingBatches];
    const nextLedger = [...seedLedgerRows, ...existingLedger];
    saveAllBatchDownloadBatches(nextBatches);
    saveAllDownloadLedgerRecords(nextLedger);
    markAccountSeeded(seedKey);

    return {
      batches: nextBatches.filter(
        (b) => b.creatorAccount === cleanAccount && b.reviewStage === params.reviewStage
      ),
      ledger: nextLedger.filter((l) => l.operatorAccount === cleanAccount),
    };
  }

  return {
    batches: existingBatches.filter(
      (b) => b.creatorAccount === cleanAccount && b.reviewStage === params.reviewStage
    ),
    ledger: existingLedger.filter((l) => l.operatorAccount === cleanAccount),
  };
}

export function upsertBatchDownloadBatch(batch: WorksBatchDownloadBatch): void {
  const existing = loadRawBatches();
  const idx = existing.findIndex((b) => b.batchId === batch.batchId);
  const next =
    idx === -1
      ? [batch, ...existing]
      : existing.map((b) => (b.batchId === batch.batchId ? batch : b));
  saveAllBatchDownloadBatches(next);
}

export function appendDownloadLedgerRecords(records: WorksDownloadLedgerRecord[]): void {
  if (records.length === 0) return;
  const existing = loadRawLedger();
  saveAllDownloadLedgerRecords([...records, ...existing]);
}

