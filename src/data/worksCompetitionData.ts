// ============================================================================
// 作品赛（Works Competition）全链路数据模型与初始演示数据
// 涵盖：作品赛报名配置、9大默认命题方向、专家库、11态作品赛队伍、高校晋级申报批次
// ============================================================================

import type { ExpertKeywordRow } from './expertAndReviewData';

export const WORKS_PROPOSITION_DIRECTIONS: string[] = [
  'Web安全与漏洞挖掘',
  '人工智能与大模型安全',
  '数据安全与隐私计算',
  '密码应用与抗量子安全',
  '云原生与零信任架构安全',
  '开源软件供应链与SBOM安全',
  '车联网与工业互联网安全',
  '物联网终端与固件安全',
  '电信反诈与威胁情报溯源',
];

export type WorksDirectionKeywordTuple = [
  ExpertKeywordRow,
  ExpertKeywordRow,
];

export const DEFAULT_DIRECTION_KEYWORD_MAP: Record<string, WorksDirectionKeywordTuple> = {
  'Web安全与漏洞挖掘': [
    { primary: '应用安全', secondary: 'Web漏洞挖掘' },
    { primary: '应用安全', secondary: '代码审计' },
  ],
  '人工智能与大模型安全': [
    { primary: '新技术安全', secondary: '大模型安全' },
    { primary: '新技术安全', secondary: '人工智能安全' },
  ],
  '数据安全与隐私计算': [
    { primary: '数据安全', secondary: '隐私计算' },
    { primary: '数据安全', secondary: '数据脱敏与水印溯源' },
  ],
  '密码应用与抗量子安全': [
    { primary: '网络与密码安全', secondary: '后量子密码与格密码' },
    { primary: '网络与密码安全', secondary: '国密算法应用' },
  ],
  '云原生与零信任架构安全': [
    { primary: '系统安全', secondary: '容器与虚拟化安全' },
    { primary: '系统安全', secondary: '操作系统内核安全' },
  ],
  '开源软件供应链与SBOM安全': [
    { primary: '应用安全', secondary: '代码审计' },
    { primary: '系统安全', secondary: '二进制漏洞挖掘与利用' },
  ],
  '车联网与工业互联网安全': [
    { primary: '新技术安全', secondary: '车联网安全' },
    { primary: '新技术安全', secondary: '工控系统安全' },
  ],
  '物联网终端与固件安全': [
    { primary: '新技术安全', secondary: '物联网安全' },
    { primary: '系统安全', secondary: '固件安全与硬件安全' },
  ],
  '电信反诈与威胁情报溯源': [
    { primary: '数据安全', secondary: '防爬虫与反欺诈' },
    { primary: '网络与密码安全', secondary: '网络流量分析' },
  ],
};

export function createFallbackDirectionKeywordTuple(): WorksDirectionKeywordTuple {
  return [
    { primary: '应用安全', secondary: 'Web漏洞挖掘' },
    { primary: '系统安全', secondary: '容器与虚拟化安全' },
  ];
}

export function buildDefaultDirectionExpertKeywords(
  directions: string[] = WORKS_PROPOSITION_DIRECTIONS
): Record<string, WorksDirectionKeywordTuple> {
  const result: Record<string, WorksDirectionKeywordTuple> = {};
  const keys = directions.filter((d) => d && d !== '自由作品赛');
  keys.forEach((dir) => {
    const preset = DEFAULT_DIRECTION_KEYWORD_MAP[dir] || createFallbackDirectionKeywordTuple();
    result[dir] = [{ ...preset[0] }, { ...preset[1] }];
  });
  return result;
}

export function inferFreeTrackKeywordFromTitle(workTitle: string, workSummary = ''): ExpertKeywordRow {
  const text = `${workTitle} ${workSummary}`.toLowerCase();
  if (text.includes('大模型') || text.includes('llm') || text.includes('agent') || text.includes('越狱')) {
    return { primary: '新技术安全', secondary: '大模型安全' };
  }
  if (text.includes('ai') || text.includes('智能') || text.includes('aigc') || text.includes('伪造')) {
    return { primary: '新技术安全', secondary: '人工智能安全' };
  }
  if (text.includes('国密') || text.includes('tlcp') || text.includes('sm2') || text.includes('sm4')) {
    return { primary: '网络与密码安全', secondary: '国密算法应用' };
  }
  if (text.includes('量子') || text.includes('格密码')) {
    return { primary: '网络与密码安全', secondary: '后量子密码与格密码' };
  }
  if (text.includes('车联网') || text.includes('can') || text.includes('车载')) {
    return { primary: '新技术安全', secondary: '车联网安全' };
  }
  if (text.includes('工控') || text.includes('plc')) {
    return { primary: '新技术安全', secondary: '工控系统安全' };
  }
  if (text.includes('物联网') || text.includes('iot') || text.includes('zigbee')) {
    return { primary: '新技术安全', secondary: '物联网安全' };
  }
  if (text.includes('内核') || text.includes('rust') || text.includes('tee') || text.includes('ebpf')) {
    return { primary: '系统安全', secondary: '操作系统内核安全' };
  }
  if (text.includes('固件') || text.includes('fpga') || text.includes('硬件')) {
    return { primary: '系统安全', secondary: '固件安全与硬件安全' };
  }
  if (text.includes('容器') || text.includes('k8s') || text.includes('云原生')) {
    return { primary: '系统安全', secondary: '容器与虚拟化安全' };
  }
  if (text.includes('水印') || text.includes('脱敏')) {
    return { primary: '数据安全', secondary: '数据脱敏与水印溯源' };
  }
  if (text.includes('隐私') || text.includes('联邦')) {
    return { primary: '数据安全', secondary: '隐私计算' };
  }
  if (text.includes('反诈') || text.includes('黑产') || text.includes('欺诈')) {
    return { primary: '数据安全', secondary: '防爬虫与反欺诈' };
  }
  if (text.includes('api')) {
    return { primary: '应用安全', secondary: 'API安全' };
  }
  if (text.includes('审计') || text.includes('sbom') || text.includes('供应链')) {
    return { primary: '应用安全', secondary: '代码审计' };
  }
  return { primary: '应用安全', secondary: 'Web漏洞挖掘' };
}

export type WorksTrackType = '命题挑战赛' | '自由作品赛';

/**
 * 作品赛全链路 11 阶段状态机：
 * 组建中 / 邀请中 / 已提交 / 校内评审中 / 已驳回 / 待秘书处初审 / 未晋级初赛 / 初赛评审中 / 已晋级决赛 / 止步初赛 / 已解散
 */
export type WorksTeamStatus =
  | 'draft'
  | 'inviting'
  | 'pending_review'
  | 'school_reviewing'
  | 'rejected'
  | 'pending_promotion'
  | 'not_promoted_prelim'
  | 'prelim_reviewing'
  | 'finalist'
  | 'eliminated'
  | 'disbanded';

export const WORKS_STATUS_META: Record<
  WorksTeamStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  draft: {
    label: '组建中',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  inviting: {
    label: '邀请中',
    badgeClass: 'bg-sky-50 text-[#0284C7] border-sky-200',
    dotClass: 'bg-[#0284C7]',
  },
  pending_review: {
    label: '已提交',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  school_reviewing: {
    label: '校内评审中',
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
    dotClass: 'bg-[#0284C7]',
  },
  rejected: {
    label: '已驳回',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500',
  },
  pending_promotion: {
    label: '待秘书处初审',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  not_promoted_prelim: {
    label: '未晋级初赛',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  prelim_reviewing: {
    label: '初赛评审中',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  finalist: {
    label: '已晋级决赛',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  eliminated: {
    label: '止步初赛',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  disbanded: {
    label: '已解散',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export interface WorksScoringDimension {
  id: string;
  name: string;
  maxScore: number;
  description: string;
}

export type WorksAttachmentSlot =
  | 'techDoc'
  | 'demoVideo'
  | 'codePackage'
  | 'supplement'
  | 'finalSupplement';

export type ConfigurableWorksAttachmentSlot = Exclude<WorksAttachmentSlot, 'finalSupplement'>;

export interface WorksAttachmentSlotRule {
  slot: ConfigurableWorksAttachmentSlot;
  /** 允许的扩展名列表（不含点号、小写），空数组表示不限制格式 */
  allowedExts: string[];
  /** 单栏目允许上传的最大附件数量 */
  maxCount: number;
}

export interface WorksAttachmentConfig {
  /** 作品附件总大小上限（GB），默认 6，最大不超过 12 */
  maxTotalSizeGb: number;
  slots: Record<ConfigurableWorksAttachmentSlot, WorksAttachmentSlotRule>;
}

export interface WorksRegistrationConfig {
  id: string;
  eventId: string;
  regStartTime: string;
  regEndTime: string;
  isEarlyClosed: boolean;
  teamMinSize: number; // 1~20（含队长）
  teamMaxSize: number; // 1~20（含队长）
  advisorMinCount: number;
  advisorMaxCount: number;
  allowCrossSchool: boolean; // 默认 false，不支持跨校组队
  // 作品赛专属配置
  schoolNominationDeadline?: string; // 高校晋级提报截止时间（需在报名开始与报名截止时间之间）
  schoolRegDeadlinesByUni?: Record<string, string>; // 各高校自定义的本校报名截止时间（需在报名开始与高校晋级提报截止时间之间）
  enableSchoolReview: boolean; // 【校内评审开关】：开启 / 关闭
  enablePrelimReview?: boolean; // 【初赛评审开关】：开启 / 关闭
  schoolPromoMode: 'ratio' | 'count'; // 校赛晋级：按比例(%) 或 按数量(支)
  schoolPromoValue: number;
  prelimPromoMode: 'ratio' | 'count'; // 初赛晋级决赛：按比例(%) 或 按数量(支)
  prelimPromoValue: number;
  scoreDiffThreshold: number; // 分差提醒阈值（如 3 分）
  scoringDimensions: WorksScoringDimension[]; // 动态评分维度模板
  schoolReviewDeadline?: string; // 校内评审截止时间（默认兜底）
  schoolReviewDeadlinesByUni?: Record<string, string>; // 各高校独立的校内评审截止时间
  prelimReviewDeadline?: string; // 初赛评审截止时间
  enableBlindReview?: boolean; // 是否开启盲评（隐藏队伍名称显示队伍编号）
  propositionDirections?: string[]; // 命题挑战赛可选命题方向列表
  directionExpertKeywords?: Record<string, WorksDirectionKeywordTuple>; // 各命题方向配置的2组专家匹配关键词
  attachmentConfig?: WorksAttachmentConfig; // 作品附件上传规则（总大小上限、各栏目允许格式与数量上限）
  finalistModifyDeadline?: string; // 晋级决赛后作品补充修改截止时间（超管/秘书处配置）
  isDisabled?: boolean; // 是否已停用（例如关联赛事下架/删除时）
  updatedAt: string;
}

export type WorksAttachmentIntegrityStatus = 'pending' | 'checking' | 'passed' | 'failed';
export type WorksAttachmentVirusScanStatus = 'pending' | 'scanning' | 'clean' | 'infected';

export interface WorksAttachmentItem {
  id: string;
  slot: WorksAttachmentSlot;
  name: string;
  sizeBytes: number;
  sizeLabel: string;
  ext: string;
  uploadedAt: string;
  fileUrl?: string;
  integrityStatus?: WorksAttachmentIntegrityStatus;
  integrityHash?: string;
  integrityMessage?: string;
  virusScanStatus?: WorksAttachmentVirusScanStatus;
  virusScanMessage?: string;
  verifiedAt?: string;
}

export type WorksSubmissionActionType =
  | 'initial_submit'
  | 'resubmit_after_reject'
  | 'finalist_modify'
  | 'admin_edit';

export interface WorksVersionAttachmentSnapshot {
  slot: WorksAttachmentSlot;
  name: string;
  sizeLabel: string;
  sizeBytes?: number;
}

export interface WorksVersionRejectInfo {
  stage?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  reason: string;
}

export interface WorksVersionRecord {
  version: string; // V1.0, V2.0...
  submissionCode?: string; // 作品提交编号
  receiptNo?: string; // 电子回执编号
  submittedAt: string;
  actionType?: WorksSubmissionActionType;
  actionLabel?: string;
  operatorName?: string;
  workTitle?: string;
  workSummary?: string;
  workInnovation?: string;
  trackLabel?: string;
  attachmentNames?: string[];
  attachmentItems?: WorksVersionAttachmentSnapshot[];
  previousRejectInfo?: WorksVersionRejectInfo;
  changeDetails?: string[];
  summary: string;
  fileCount: number;
}

export interface WorksMemberItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  university: string;
  studentOrStaffId?: string;
  role: 'member' | 'advisor';
  divisionDesc?: string; // 队员分工说明（50字以内，仅参赛队员填写，指导教师除外）
  confirmStatus: 'accepted' | 'pending' | 'declined';
  declineReason?: string;
}

export interface WorksExpertProfile {
  id: string;
  name: string;
  university: string;
  title: string;
  directions: string[];
  keywordRows?: ExpertKeywordRow[];
  phone: string;
}

export interface WorksExpertScoreRecord {
  expertId: string;
  expertName: string;
  expertUniversity: string;
  expertTitle: string;
  status: 'pending' | 'scored';
  scoresByDimension: Record<string, number>;
  totalScore?: number;
  comment?: string;
  scoredAt?: string;
  /** 专家暂存草稿（点击【暂存】后保存数据，评审状态仍保持为 pending 未评） */
  draftScoresByDimension?: Record<string, number>;
  draftComment?: string;
  draftSavedAt?: string;
  /** 管理员作废该专家评分记录（整行置灰保留展示，不计入总分与有效统计） */
  isVoided?: boolean;
  voidReason?: string;
  voidedAt?: string;
}

export interface WorksTeamRecord {
  id: string;
  competitionId: string;
  competitionTitle: string;
  teamName: string;
  teamLogo?: string;
  teamIntro: string;
  university: string;
  captainName: string;
  captainUsername: string;
  captainPhone: string;
  captainEmail: string;
  captainStudentId?: string;
  captainDivisionDesc?: string; // 队长分工说明（50字以内）
  members: WorksMemberItem[];
  memberDivisionText: string; // 成员分工汇总文本（由各成员分工自动汇总同步）
  trackType: WorksTrackType;
  propositionDirection?: string; // 命题挑战赛必选
  freeTrackKeyword?: ExpertKeywordRow; // 自由作品赛必选1组（一级+二级关键词）
  workTitle: string;
  workSummary: string;
  workInnovation: string;
  attachments: WorksAttachmentItem[];
  finalSupplementAttachments: WorksAttachmentItem[];
  versions: WorksVersionRecord[];
  status: WorksTeamStatus;
  rejectReason?: string;
  schoolAuditedAt?: string;
  advancementSubmittedAt?: string;
  secretariatAuditStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  secretariatRejectReason?: string;
  secretariatAuditedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  // 校赛评审与初赛评审数据
  schoolAssignedExperts: WorksExpertScoreRecord[];
  prelimAssignedExperts: WorksExpertScoreRecord[];
  schoolRank?: number;
  prelimRank?: number;
  isPromotedToPrelim?: boolean;
  isFinalistSelected?: boolean;
}

export interface WorksSchoolPromotionBatch {
  id: string;
  eventId: string;
  university: string;
  submittedBy: string;
  submittedAt: string;
  teamIds: string[];
  proofFileName: string;
  proofFileSize: string;
  proofFileUrl?: string;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  rejectReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

// ============================================================================
// 辅助函数：状态计算、评分统计、分差提醒计算
// ============================================================================

export const WORKS_ATTACHMENT_SLOTS_META: {
  slot: ConfigurableWorksAttachmentSlot;
  label: string;
  required: boolean;
  acceptExts: string[];
  defaultMaxCount: number;
  hint: string;
}[] = [
  {
    slot: 'techDoc',
    label: '技术方案文档',
    required: true,
    acceptExts: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'md'],
    defaultMaxCount: 5,
    hint: '阐述架构设计与关键实现',
  },
  {
    slot: 'demoVideo',
    label: '演示视频',
    required: true,
    acceptExts: ['mp4', 'mov', 'mkv', 'avi'],
    defaultMaxCount: 5,
    hint: '清晰演示系统运行效果与核心功能',
  },
  {
    slot: 'codePackage',
    label: '代码包',
    required: true,
    acceptExts: ['zip', 'rar', '7z', 'tar.gz'],
    defaultMaxCount: 5,
    hint: '包含核心源码与部署说明 README',
  },
  {
    slot: 'supplement',
    label: '其他补充材料',
    required: false,
    acceptExts: [],
    defaultMaxCount: 5,
    hint: '如第三方评测报告、软著/专利受理通知、开源仓库说明等',
  },
];

export const WORKS_ATTACHMENT_SUGGESTED_EXTS: Record<
  ConfigurableWorksAttachmentSlot,
  string[]
> = {
  techDoc: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'md', 'txt'],
  demoVideo: ['mp4', 'mov', 'mkv', 'avi', 'webm'],
  codePackage: ['zip', 'rar', '7z', 'tar.gz', 'tar', 'gz'],
  supplement: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'zip', 'rar', '7z', 'mp4', 'txt'],
};

export const WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT = 12;

export function createDefaultWorksAttachmentConfig(): WorksAttachmentConfig {
  return {
    maxTotalSizeGb: 6,
    slots: {
      techDoc: {
        slot: 'techDoc',
        allowedExts: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'md'],
        maxCount: 5,
      },
      demoVideo: {
        slot: 'demoVideo',
        allowedExts: ['mp4', 'mov', 'mkv', 'avi'],
        maxCount: 5,
      },
      codePackage: {
        slot: 'codePackage',
        allowedExts: ['zip', 'rar', '7z', 'tar.gz'],
        maxCount: 5,
      },
      supplement: {
        slot: 'supplement',
        allowedExts: [],
        maxCount: 5,
      },
    },
  };
}

export function cloneWorksAttachmentConfig(
  cfg: WorksAttachmentConfig
): WorksAttachmentConfig {
  return {
    maxTotalSizeGb: cfg.maxTotalSizeGb,
    slots: {
      techDoc: {
        slot: 'techDoc',
        allowedExts: [...cfg.slots.techDoc.allowedExts],
        maxCount: cfg.slots.techDoc.maxCount,
      },
      demoVideo: {
        slot: 'demoVideo',
        allowedExts: [...cfg.slots.demoVideo.allowedExts],
        maxCount: cfg.slots.demoVideo.maxCount,
      },
      codePackage: {
        slot: 'codePackage',
        allowedExts: [...cfg.slots.codePackage.allowedExts],
        maxCount: cfg.slots.codePackage.maxCount,
      },
      supplement: {
        slot: 'supplement',
        allowedExts: [...cfg.slots.supplement.allowedExts],
        maxCount: cfg.slots.supplement.maxCount,
      },
    },
  };
}

export function normalizeAttachmentExtToken(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^\.+/, '');
  if (!cleaned || !/^[a-z0-9]+(\.[a-z0-9]+)*$/.test(cleaned)) return '';
  return cleaned;
}

export function resolveWorksAttachmentConfig(
  config?: WorksRegistrationConfig | null
): WorksAttachmentConfig {
  const defaults = createDefaultWorksAttachmentConfig();
  const raw = config?.attachmentConfig;
  if (!raw) return defaults;

  const rawGb = Number(raw.maxTotalSizeGb);
  const maxTotalSizeGb =
    Number.isFinite(rawGb) && rawGb > 0
      ? Math.min(WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT, rawGb)
      : defaults.maxTotalSizeGb;

  const resolveSlot = (slot: ConfigurableWorksAttachmentSlot): WorksAttachmentSlotRule => {
    const fallback = defaults.slots[slot];
    const src = raw.slots?.[slot];
    if (!src) return { ...fallback, allowedExts: [...fallback.allowedExts] };
    const normalizedExts = Array.isArray(src.allowedExts)
      ? Array.from(
          new Set(src.allowedExts.map(normalizeAttachmentExtToken).filter(Boolean))
        )
      : [...fallback.allowedExts];
    const rawCount = Math.floor(Number(src.maxCount));
    const maxCount = Number.isFinite(rawCount) && rawCount >= 1 ? Math.min(50, rawCount) : fallback.maxCount;
    return {
      slot,
      allowedExts: normalizedExts,
      maxCount,
    };
  };

  return {
    maxTotalSizeGb,
    slots: {
      techDoc: resolveSlot('techDoc'),
      demoVideo: resolveSlot('demoVideo'),
      codePackage: resolveSlot('codePackage'),
      supplement: resolveSlot('supplement'),
    },
  };
}

export function extractAttachmentExt(fileName: string): string {
  const lower = fileName.trim().toLowerCase();
  const multiExts = ['.tar.gz', '.tar.bz2', '.tar.xz'];
  for (const m of multiExts) {
    if (lower.endsWith(m)) {
      return m.slice(1);
    }
  }
  const match = lower.match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

export function matchesAllowedAttachmentExts(
  fileName: string,
  allowedExts: string[]
): { matched: boolean; ext: string } {
  const ext = extractAttachmentExt(fileName);
  if (!allowedExts || allowedExts.length === 0) {
    return { matched: true, ext: ext || 'file' };
  }
  const normalized = allowedExts.map(normalizeAttachmentExtToken).filter(Boolean);
  if (normalized.length === 0) {
    return { matched: true, ext: ext || 'file' };
  }
  if (!ext) {
    return { matched: false, ext: '' };
  }
  if (normalized.includes(ext)) {
    return { matched: true, ext };
  }
  if (ext === 'tar.gz' && (normalized.includes('gz') || normalized.includes('tar'))) {
    return { matched: true, ext };
  }
  return { matched: false, ext };
}

export function buildAcceptAttrFromExts(allowedExts: string[]): string | undefined {
  if (!allowedExts || allowedExts.length === 0) return undefined;
  const tokens: string[] = [];
  allowedExts.forEach((ext) => {
    const clean = normalizeAttachmentExtToken(ext);
    if (!clean) return;
    tokens.push(`.${clean}`);
    if (clean === 'tar.gz') {
      tokens.push('.gz');
    }
  });
  return tokens.length > 0 ? Array.from(new Set(tokens)).join(',') : undefined;
}

export function formatAllowedExtsSummary(allowedExts: string[]): string {
  if (!allowedExts || allowedExts.length === 0) {
    return '不限制格式';
  }
  return allowedExts.map((x) => x.toUpperCase()).join(' / ');
}

export function computeWorksRegStatus(
  config: WorksRegistrationConfig,
  nowStr = '2026-10-28 12:00:00',
  isRelatedCompDeleted = false
): {
  key: 'upcoming' | 'open' | 'closed' | 'ended' | 'disabled';
  label: '未开始' | '开启中' | '提前关闭' | '已截止' | '已停用';
  badgeClass: string;
} {
  if (config.isDisabled || isRelatedCompDeleted) {
    return {
      key: 'disabled',
      label: '已停用',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
    };
  }
  if (config.isEarlyClosed) {
    return {
      key: 'closed',
      label: '提前关闭',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    };
  }
  if (nowStr < config.regStartTime) {
    return {
      key: 'upcoming',
      label: '未开始',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  if (nowStr > config.regEndTime) {
    return {
      key: 'ended',
      label: '已截止',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  }
  return {
    key: 'open',
    label: '开启中',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}

/**
 * 计算某阶段专家评审汇总：
 * - 自动过滤已作废（isVoided）的专家评分记录，不计入有效分配数、已评数及最终总分
 * - 若未分配专家或存在未打分专家，averageScore 为 null（列表显示 "-"），但 currentScore 会实时展示当前已评专家均分
 * - 统一采用有效已评专家的算术平均分作为最终得分
 * - 计算最高分与最低分之差 scoreDiff，便于分差提醒标红
 */
export function computeExpertReviewSummary(records: WorksExpertScoreRecord[]): {
  assignedCount: number;
  scoredCount: number;
  voidedCount: number;
  isAllScored: boolean;
  averageScore: number | null;
  currentScore: number | null;
  calcRuleLabel: string;
  scoreDiff: number;
  maxScore: number | null;
  minScore: number | null;
} {
  const activeRecords = records.filter((r) => !r.isVoided);
  const voidedCount = records.length - activeRecords.length;
  const assignedCount = activeRecords.length;
  const scored = activeRecords.filter(
    (r) => r.status === 'scored' && typeof r.totalScore === 'number'
  );
  const scoredCount = scored.length;
  const isAllScored = assignedCount > 0 && scoredCount === assignedCount;
  if (scoredCount === 0) {
    return {
      assignedCount,
      scoredCount: 0,
      voidedCount,
      isAllScored: false,
      averageScore: null,
      currentScore: null,
      calcRuleLabel: voidedCount > 0 ? `暂无有效评分（含 ${voidedCount} 条已作废）` : '暂无专家打分',
      scoreDiff: 0,
      maxScore: null,
      minScore: null,
    };
  }
  const scores = scored.map((r) => r.totalScore as number).sort((a, b) => a - b);
  const minVal = scores[0];
  const maxVal = scores[scores.length - 1];
  const calculated = Number(
    (scores.reduce((acc, v) => acc + v, 0) / scores.length).toFixed(2)
  );
  const calcRuleLabel =
    voidedCount > 0
      ? `按 ${scoredCount} 位有效已评专家算术平均（已排除 ${voidedCount} 条作废记录）`
      : `按 ${scoredCount} 位已评专家算术平均`;
  return {
    assignedCount,
    scoredCount,
    voidedCount,
    isAllScored,
    averageScore: isAllScored ? calculated : null,
    currentScore: calculated,
    calcRuleLabel,
    scoreDiff: Number((maxVal - minVal).toFixed(2)),
    maxScore: maxVal,
    minScore: minVal,
  };
}

export function formatWorksTrackLabel(team: Pick<WorksTeamRecord, 'trackType' | 'propositionDirection'>): string {
  if (team.trackType === '命题挑战赛') {
    return `命题挑战赛 - ${team.propositionDirection || '未选择方向'}`;
  }
  return '自由作品赛';
}

export function getWorksTrackGroupKey(team: Pick<WorksTeamRecord, 'trackType' | 'propositionDirection'>): string {
  if (team.trackType === '自由作品赛') {
    return '自由作品赛';
  }
  return `命题挑战赛 - ${team.propositionDirection || '未指定方向'}`;
}

export function buildWorksDivisionSummaryText(
  captainName: string,
  captainDivisionDesc: string | undefined,
  members: WorksMemberItem[]
): string {
  const parts: string[] = [];
  if (captainDivisionDesc && captainDivisionDesc.trim()) {
    parts.push(`${captainName || '队长'}（队长）：${captainDivisionDesc.trim()}`);
  }
  members
    .filter((m) => m.role === 'member')
    .forEach((m) => {
      if (m.divisionDesc && m.divisionDesc.trim()) {
        parts.push(`${m.name}：${m.divisionDesc.trim()}`);
      }
    });
  return parts.join('；');
}

export function formatBytesReadable(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

export function getWorksCurrentDateTimeString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function resolveFinalistModifyDeadline(
  config?: WorksRegistrationConfig | null
): string {
  if (config?.finalistModifyDeadline) {
    return config.finalistModifyDeadline.replace('T', ' ');
  }
  return '2026-12-31 23:59:59';
}

export function isBeforeFinalistModifyDeadline(
  config?: WorksRegistrationConfig | null,
  nowStr = getWorksCurrentDateTimeString()
): boolean {
  const deadline = resolveFinalistModifyDeadline(config);
  if (!deadline) return true;
  return nowStr <= deadline;
}

function hashString4Digits(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return String((Math.abs(hash) % 9000) + 1000);
}

export function generateWorksSubmissionCode(
  teamId: string,
  versionNumber: number,
  submittedAt: string
): string {
  const dateCompact = submittedAt.slice(0, 10).replace(/-/g, '') || '20261028';
  const code4 = hashString4Digits(`${teamId}-sub`);
  return `WK-${dateCompact}-${code4}-V${versionNumber}`;
}

export function generateWorksReceiptNo(
  teamId: string,
  versionNumber: number,
  submittedAt: string
): string {
  const dateCompact = submittedAt.slice(0, 10).replace(/-/g, '') || '20261028';
  const code4 = hashString4Digits(`${teamId}-rcpt-${submittedAt}`);
  return `HZ-${dateCompact}-${code4}-${String(versionNumber).padStart(2, '0')}`;
}

const WORKS_SLOT_LABEL_MAP: Record<WorksAttachmentSlot, string> = {
  techDoc: '技术方案文档',
  demoVideo: '演示视频',
  codePackage: '代码包',
  supplement: '其他补充材料',
  finalSupplement: '决赛补充材料',
};

export function formatWorksAttachmentEntry(att: WorksAttachmentItem): string {
  const slotLabel = WORKS_SLOT_LABEL_MAP[att.slot] || '作品附件';
  return `[${slotLabel}] ${att.name}`;
}

export function createWorksSubmissionVersionRecord(params: {
  teamId: string;
  prevVersions: WorksVersionRecord[];
  submittedAt: string;
  actionType: WorksSubmissionActionType;
  operatorName: string;
  workTitle: string;
  workSummary: string;
  workInnovation: string;
  trackLabel?: string;
  attachments: WorksAttachmentItem[];
  previousSnapshot?: {
    workTitle?: string;
    workSummary?: string;
    workInnovation?: string;
    trackLabel?: string;
    attachments?: WorksAttachmentItem[];
  };
  previousRejectInfo?: WorksVersionRejectInfo;
  customSummary?: string;
}): WorksVersionRecord {
  const nextVersionNumber = (params.prevVersions?.length || 0) + 1;
  const version = `V${nextVersionNumber}.0`;
  const submissionCode = generateWorksSubmissionCode(
    params.teamId,
    nextVersionNumber,
    params.submittedAt
  );
  const receiptNo = generateWorksReceiptNo(
    params.teamId,
    nextVersionNumber,
    params.submittedAt
  );

  const actionLabelMap: Record<WorksSubmissionActionType, string> = {
    initial_submit: '首次正式提交',
    resubmit_after_reject: '驳回修改后重新提交',
    finalist_modify: '晋级决赛补充修改提交',
    admin_edit: '管理员特批调整',
  };

  const attachmentNames = params.attachments.map(formatWorksAttachmentEntry);
  const changeDetails: string[] = [];

  if (params.previousSnapshot) {
    const prev = params.previousSnapshot;
    if ((prev.workTitle || '').trim() !== params.workTitle.trim()) {
      changeDetails.push(`修改作品名称为《${params.workTitle.trim()}》`);
    }
    if ((prev.workSummary || '').trim() !== params.workSummary.trim()) {
      changeDetails.push('更新作品简介内容');
    }
    if ((prev.workInnovation || '').trim() !== params.workInnovation.trim()) {
      changeDetails.push('更新核心创新点说明');
    }
    const prevFilesSig = (prev.attachments || [])
      .map((a) => `${a.slot}:${a.name}:${a.sizeBytes}`)
      .sort()
      .join('|');
    const nextFilesSig = params.attachments
      .map((a) => `${a.slot}:${a.name}:${a.sizeBytes}`)
      .sort()
      .join('|');
    if (prevFilesSig !== nextFilesSig) {
      changeDetails.push(`更新作品附件清单（最新共 ${params.attachments.length} 份文件）`);
    }
    if (changeDetails.length === 0) {
      changeDetails.push('核对作品与附件信息后确认重新提交');
    }
  } else {
    changeDetails.push(
      `正式提交作品《${params.workTitle.trim()}》及 ${params.attachments.length} 份附件材料`
    );
  }

  const defaultSummary =
    params.actionType === 'initial_submit'
      ? '队长首次正式提交作品并生成电子回执，作品锁定待高校审核'
      : params.actionType === 'resubmit_after_reject'
      ? `高校审核驳回后队长修改重提（${changeDetails.join('；')}）`
      : params.actionType === 'finalist_modify'
      ? `晋级决赛后在截止时间前补充修改作品（${changeDetails.join('；')}）`
      : `管理员特批调整作品档案（${changeDetails.join('；')}）`;

  const attachmentItems: WorksVersionAttachmentSnapshot[] = params.attachments.map((a) => ({
    slot: a.slot,
    name: a.name,
    sizeLabel: a.sizeLabel,
    sizeBytes: a.sizeBytes,
  }));

  return {
    version,
    submissionCode,
    receiptNo,
    submittedAt: params.submittedAt,
    actionType: params.actionType,
    actionLabel: actionLabelMap[params.actionType],
    operatorName: params.operatorName,
    workTitle: params.workTitle.trim(),
    workSummary: params.workSummary.trim(),
    workInnovation: params.workInnovation.trim(),
    trackLabel: params.trackLabel,
    attachmentNames,
    attachmentItems,
    previousRejectInfo: params.previousRejectInfo,
    changeDetails,
    summary: params.customSummary || defaultSummary,
    fileCount: params.attachments.length,
  };
}

export function getLatestWorksVersion(
  team?: Pick<WorksTeamRecord, 'versions'> | null
): WorksVersionRecord | null {
  if (!team?.versions || team.versions.length === 0) return null;
  return team.versions[team.versions.length - 1];
}

export function getWorksWorkCode(
  team?: Pick<WorksTeamRecord, 'id' | 'versions' | 'submittedAt' | 'createdAt'> | null
): string {
  if (!team) return '—';
  const latestVer = getLatestWorksVersion(team);
  if (latestVer?.submissionCode) return latestVer.submissionCode;
  return generateWorksSubmissionCode(
    team.id,
    Math.max(1, team.versions?.length || 1),
    team.submittedAt || team.createdAt || '2026-10-28 09:00:00'
  );
}

export type WorksAuditBadgeTone =
  | 'none'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'info'
  | 'neutral';

export interface WorksResolvedAuditStages {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 0;
  regStatusLabel: string;
  regColorClass: string;
  regDotClass: string;
  regBadgeClass: string;
  schoolStatus: WorksAuditBadgeTone;
  schoolBadgeLabel?: string;
  schoolRejectReason?: string;
  secretariatStatus: WorksAuditBadgeTone;
  secretariatBadgeLabel?: string;
  isRejectedBySchool: boolean;
  isRejectedBySecretariat: boolean;
  isProcessTerminated: boolean;
  canEditOrDisband: boolean;
  canSupplementFinal: boolean;
}

/**
 * 作品赛 11 阶段与双列审核状态统一解析器（前后台共用唯一事实来源）
 */
export function resolveWorksAuditStages(team: WorksTeamRecord): WorksResolvedAuditStages {
  switch (team.status) {
    case 'draft':
      return {
        stageNumber: 1,
        regStatusLabel: '组建中',
        regColorClass: 'text-slate-600 font-bold',
        regDotClass: 'bg-slate-400',
        regBadgeClass: WORKS_STATUS_META.draft.badgeClass,
        schoolStatus: 'none',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: true,
        canSupplementFinal: false,
      };
    case 'inviting':
      return {
        stageNumber: 2,
        regStatusLabel: '邀请中',
        regColorClass: 'text-[#0284C7] font-bold',
        regDotClass: 'bg-[#0284C7] animate-pulse',
        regBadgeClass: WORKS_STATUS_META.inviting.badgeClass,
        schoolStatus: 'none',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: true,
        canSupplementFinal: false,
      };
    case 'pending_review':
      return {
        stageNumber: 3,
        regStatusLabel: '已提交',
        regColorClass: 'text-amber-600 font-bold',
        regDotClass: 'bg-amber-500 animate-pulse',
        regBadgeClass: WORKS_STATUS_META.pending_review.badgeClass,
        schoolStatus: 'pending',
        schoolBadgeLabel: '待审核',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    case 'school_reviewing':
      return {
        stageNumber: 4,
        regStatusLabel: '校内评审中',
        regColorClass: 'text-[#0284C7] font-bold',
        regDotClass: 'bg-[#0284C7]',
        regBadgeClass: WORKS_STATUS_META.school_reviewing.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    case 'rejected':
      return {
        stageNumber: 5,
        regStatusLabel: '已驳回',
        regColorClass: 'text-red-600 font-bold',
        regDotClass: 'bg-red-500',
        regBadgeClass: WORKS_STATUS_META.rejected.badgeClass,
        schoolStatus: 'rejected',
        schoolBadgeLabel: '已驳回',
        schoolRejectReason: team.rejectReason,
        secretariatStatus: 'none',
        isRejectedBySchool: true,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: true,
        canSupplementFinal: false,
      };
    case 'pending_promotion': {
      const isSecRejected = team.secretariatAuditStatus === 'rejected';
      if (isSecRejected) {
        return {
          stageNumber: 9,
          regStatusLabel: '待秘书处初审',
          regColorClass: 'text-amber-700 font-bold',
          regDotClass: 'bg-amber-500',
          regBadgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
          schoolStatus: 'approved',
          schoolBadgeLabel: '已通过',
          secretariatStatus: 'rejected',
          secretariatBadgeLabel: '初审驳回（待高校重报）',
          isRejectedBySchool: false,
          isRejectedBySecretariat: true,
          isProcessTerminated: false,
          canEditOrDisband: false,
          canSupplementFinal: false,
        };
      }
      return {
        stageNumber: 6,
        regStatusLabel: '待秘书处初审',
        regColorClass: 'text-indigo-700 font-bold',
        regDotClass: 'bg-indigo-500 animate-pulse',
        regBadgeClass: WORKS_STATUS_META.pending_promotion.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'pending',
        secretariatBadgeLabel: '待初审',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    }
    case 'not_promoted_prelim':
      return {
        stageNumber: 7,
        regStatusLabel: '未晋级初赛',
        regColorClass: 'text-slate-500 font-bold',
        regDotClass: 'bg-slate-400',
        regBadgeClass: WORKS_STATUS_META.not_promoted_prelim.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: true,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    case 'prelim_reviewing':
      return {
        stageNumber: 8,
        regStatusLabel: '初赛评审中',
        regColorClass: 'text-indigo-700 font-bold',
        regDotClass: 'bg-indigo-500',
        regBadgeClass: WORKS_STATUS_META.prelim_reviewing.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'info',
        secretariatBadgeLabel: '初赛评审中',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    case 'finalist':
      return {
        stageNumber: 10,
        regStatusLabel: '已晋级决赛',
        regColorClass: 'text-emerald-700 font-extrabold',
        regDotClass: 'bg-emerald-500',
        regBadgeClass: WORKS_STATUS_META.finalist.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'approved',
        secretariatBadgeLabel: '已晋级决赛',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: false,
        canEditOrDisband: false,
        canSupplementFinal: true,
      };
    case 'eliminated':
      return {
        stageNumber: 11,
        regStatusLabel: '止步初赛',
        regColorClass: 'text-slate-500 font-bold',
        regDotClass: 'bg-slate-400',
        regBadgeClass: WORKS_STATUS_META.eliminated.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'neutral',
        secretariatBadgeLabel: '止步初赛',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: true,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
    case 'disbanded':
    default:
      return {
        stageNumber: 0,
        regStatusLabel: '已解散',
        regColorClass: 'text-slate-500 font-bold',
        regDotClass: 'bg-slate-400',
        regBadgeClass: WORKS_STATUS_META.disbanded.badgeClass,
        schoolStatus: 'none',
        secretariatStatus: 'none',
        isRejectedBySchool: false,
        isRejectedBySecretariat: false,
        isProcessTerminated: true,
        canEditOrDisband: false,
        canSupplementFinal: false,
      };
  }
}

// ============================================================================
// 初始专家库（覆盖多所高校与 9 大命题方向，用于校赛分配与初赛同校回避）
// ============================================================================

export const INITIAL_WORKS_EXPERTS: WorksExpertProfile[] = [
  {
    id: 'exp-buaa-1',
    name: '陈建国 教授',
    university: '北京航空航天大学',
    title: '网络空间安全学院教授 / 博导',
    directions: ['人工智能与大模型安全', '数据安全与隐私计算', '密码应用与抗量子安全'],
    phone: '13910008101',
  },
  {
    id: 'exp-buaa-2',
    name: '刘思远 副教授',
    university: '北京航空航天大学',
    title: '系统安全研究所副所长',
    directions: ['Web安全与漏洞挖掘', '云原生与零信任架构安全', '开源软件供应链与SBOM安全'],
    phone: '13910008102',
  },
  {
    id: 'exp-buaa-3',
    name: '周文博 研究员',
    university: '北京航空航天大学',
    title: '空天信息安全实验室研究员',
    directions: ['车联网与工业互联网安全', '物联网终端与固件安全', '电信反诈与威胁情报溯源'],
    phone: '13910008103',
  },
  {
    id: 'exp-buaa-4',
    name: '郑国华 教授',
    university: '北京航空航天大学',
    title: '人工智能安全研究中心教授',
    directions: ['人工智能与大模型安全', 'Web安全与漏洞挖掘', '数据安全与隐私计算'],
    phone: '13910008104',
  },
  {
    id: 'exp-buaa-5',
    name: '赵振宇 教授',
    university: '北京航空航天大学',
    title: '可信系统与微内核实验室教授',
    directions: ['云原生与零信任架构安全', '物联网终端与固件安全', '开源软件供应链与SBOM安全'],
    phone: '13800138001',
  },
  {
    id: 'exp-tsinghua-1',
    name: '王海涛 教授',
    university: '清华大学',
    title: '网络研究院教授',
    directions: ['人工智能与大模型安全', '云原生与零信任架构安全', 'Web安全与漏洞挖掘'],
    phone: '13910008201',
  },
  {
    id: 'exp-tsinghua-2',
    name: '赵明德 研究员',
    university: '清华大学',
    title: '数据治理与隐私计算中心主任',
    directions: ['数据安全与隐私计算', '密码应用与抗量子安全', '开源软件供应链与SBOM安全'],
    phone: '13910008202',
  },
  {
    id: 'exp-tsinghua-3',
    name: '孙立群 教授',
    university: '清华大学',
    title: '软件安全与形式化验证研究所教授',
    directions: ['车联网与工业互联网安全', '物联网终端与固件安全', 'Web安全与漏洞挖掘'],
    phone: '13800138002',
  },
  {
    id: 'exp-pku-1',
    name: '孙启明 教授',
    university: '北京大学',
    title: '计算机学院信息安全教授',
    directions: ['人工智能与大模型安全', '数据安全与隐私计算', '电信反诈与威胁情报溯源'],
    phone: '13910008301',
  },
  {
    id: 'exp-pku-2',
    name: '裴文远 教授',
    university: '北京大学',
    title: '软件工程与系统安全实验室主任',
    directions: ['Web安全与漏洞挖掘', '开源软件供应链与SBOM安全', '云原生与零信任架构安全'],
    phone: '13910008302',
  },
  {
    id: 'exp-pku-3',
    name: '沈怀瑾 教授',
    university: '北京大学',
    title: '密码学与大数据安全研究中心教授',
    directions: ['密码应用与抗量子安全', '数据安全与隐私计算', '人工智能与大模型安全'],
    phone: '13910008303',
  },
  {
    id: 'exp-bupt-1',
    name: '许建峰 教授',
    university: '北京邮电大学',
    title: '网络空间安全学院副院长',
    directions: ['电信反诈与威胁情报溯源', '人工智能与大模型安全', 'Web安全与漏洞挖掘'],
    phone: '13810447712',
  },
  {
    id: 'exp-bupt-2',
    name: '韩立新 教授',
    university: '北京邮电大学',
    title: '移动互联网安全实验室教授',
    directions: ['物联网终端与固件安全', '车联网与工业互联网安全', '密码应用与抗量子安全'],
    phone: '13910008352',
  },
  {
    id: 'exp-bupt-3',
    name: '杜明哲 副教授',
    university: '北京邮电大学',
    title: '云网融合安全研究所副教授',
    directions: ['云原生与零信任架构安全', '开源软件供应链与SBOM安全', '电信反诈与威胁情报溯源'],
    phone: '13910008353',
  },
  {
    id: 'exp-sjtu-1',
    name: '吴志强 教授',
    university: '上海交通大学',
    title: '网络空间安全学院副院长',
    directions: ['开源软件供应链与SBOM安全', '物联网终端与固件安全', 'Web安全与漏洞挖掘'],
    phone: '13910008401',
  },
  {
    id: 'exp-sjtu-2',
    name: '陆嘉诚 研究员',
    university: '上海交通大学',
    title: '智能网联与系统安全实验室研究员',
    directions: ['车联网与工业互联网安全', '人工智能与大模型安全', '云原生与零信任架构安全'],
    phone: '13910008402',
  },
  {
    id: 'exp-zju-1',
    name: '林晓峰 教授',
    university: '浙江大学',
    title: '区块链与数据安全全国重点实验室教授',
    directions: ['数据安全与隐私计算', '人工智能与大模型安全', '车联网与工业互联网安全'],
    phone: '13910008501',
  },
  {
    id: 'exp-zju-2',
    name: '顾清源 教授',
    university: '浙江大学',
    title: '网络空间安全学院博士生导师',
    directions: ['云原生与零信任架构安全', 'Web安全与漏洞挖掘', '开源软件供应链与SBOM安全'],
    phone: '13857198821',
  },
  {
    id: 'exp-fudan-1',
    name: '韩雪松 教授',
    university: '复旦大学',
    title: '计算机科学技术学院实验室主任',
    directions: ['开源软件供应链与SBOM安全', '人工智能与大模型安全', '物联网终端与固件安全'],
    phone: '13916204412',
  },
  {
    id: 'exp-fudan-2',
    name: '谢文博 副教授',
    university: '复旦大学',
    title: '数字隐私与可信计算研究中心副教授',
    directions: ['数据安全与隐私计算', '密码应用与抗量子安全', 'Web安全与漏洞挖掘'],
    phone: '13916204419',
  },
  {
    id: 'exp-whu-1',
    name: '张景明 教授',
    university: '武汉大学',
    title: '国家网络安全学院教授',
    directions: ['密码应用与抗量子安全', '电信反诈与威胁情报溯源', 'Web安全与漏洞挖掘'],
    phone: '13910008601',
  },
  {
    id: 'exp-whu-2',
    name: '袁清风 教授',
    university: '武汉大学',
    title: '空间信息与数据安全实验室教授',
    directions: ['数据安全与隐私计算', '物联网终端与固件安全', '人工智能与大模型安全'],
    phone: '13910008602',
  },
  {
    id: 'exp-hust-1',
    name: '徐明辉 教授',
    university: '华中科技大学',
    title: '软件供应链安全实验室副主任',
    directions: ['开源软件供应链与SBOM安全', 'Web安全与漏洞挖掘', '云原生与零信任架构安全'],
    phone: '13971029945',
  },
  {
    id: 'exp-hust-2',
    name: '方正华 教授',
    university: '华中科技大学',
    title: '物联网与智能制造安全系教授',
    directions: ['车联网与工业互联网安全', '物联网终端与固件安全', '密码应用与抗量子安全'],
    phone: '13971029948',
  },
  {
    id: 'exp-uestc-1',
    name: '李振华 教授',
    university: '电子科技大学',
    title: '信息与软件工程学院教授',
    directions: ['云原生与零信任架构安全', '车联网与工业互联网安全', '物联网终端与固件安全'],
    phone: '13910008701',
  },
  {
    id: 'exp-uestc-2',
    name: '唐子谦 教授',
    university: '电子科技大学',
    title: '网络空间安全研究中心教授',
    directions: ['电信反诈与威胁情报溯源', '人工智能与大模型安全', '数据安全与隐私计算'],
    phone: '13910008702',
  },
  {
    id: 'exp-xidian-1',
    name: '马宏宇 教授',
    university: '西安电子科技大学',
    title: '网络与信息安全学院教授',
    directions: ['密码应用与抗量子安全', '数据安全与隐私计算', '开源软件供应链与SBOM安全'],
    phone: '13910008801',
  },
  {
    id: 'exp-xidian-2',
    name: '胡启航 教授',
    university: '西安电子科技大学',
    title: '无线与抗量子密码研究所教授',
    directions: ['密码应用与抗量子安全', '电信反诈与威胁情报溯源', 'Web安全与漏洞挖掘'],
    phone: '13910008802',
  },
  {
    id: 'exp-hit-1',
    name: '高翔宇 教授',
    university: '哈尔滨工业大学',
    title: '计算学部网络空间安全学院教授',
    directions: ['人工智能与大模型安全', '车联网与工业互联网安全', '电信反诈与威胁情报溯源'],
    phone: '13910008901',
  },
  {
    id: 'exp-ustc-1',
    name: '陈志远 教授',
    university: '中国科学技术大学',
    title: '量子安全与密码工程实验室教授',
    directions: ['密码应用与抗量子安全', '数据安全与隐私计算', '物联网终端与固件安全'],
    phone: '13855192301',
  },
  {
    id: 'exp-nju-1',
    name: '程宇航 教授',
    university: '南京大学',
    title: '软件学院可信系统安全教授',
    directions: ['Web安全与漏洞挖掘', '云原生与零信任架构安全', '开源软件供应链与SBOM安全'],
    phone: '13913806611',
  },
  {
    id: 'exp-sysu-1',
    name: '黄思睿 教授',
    university: '中山大学',
    title: '网络空间安全学院教授',
    directions: ['电信反诈与威胁情报溯源', '人工智能与大模型安全', '数据安全与隐私计算'],
    phone: '13922419901',
  },
].map((exp) => {
  const rows: ExpertKeywordRow[] = [];
  exp.directions.forEach((dir, idx) => {
    const mapped = DEFAULT_DIRECTION_KEYWORD_MAP[dir];
    if (mapped) {
      const pick = mapped[idx === 0 ? 0 : 0];
      if (pick && !rows.some((r) => r.primary === pick.primary && r.secondary === pick.secondary)) {
        rows.push({ ...pick });
      }
      if (idx === 0 && mapped[1]) {
        const pick2 = mapped[1];
        if (!rows.some((r) => r.primary === pick2.primary && r.secondary === pick2.secondary)) {
          rows.push({ ...pick2 });
        }
      }
    }
  });
  while (rows.length < 5) rows.push({ primary: '', secondary: '' });
  return {
    ...exp,
    keywordRows: rows.slice(0, 5),
  };
});

// ============================================================================
// 初始作品赛报名配置（关联作品赛类型的赛事）
// ============================================================================

export const DEFAULT_WORKS_SCORING_DIMENSIONS: WorksScoringDimension[] = [
  {
    id: 'dim-app',
    name: '应用性',
    maxScore: 25,
    description: '作品在实际安全防护或数据治理业务场景中的落地可行性与实用价值',
  },
  {
    id: 'dim-innov',
    name: '创新性',
    maxScore: 25,
    description: '核心方法、算法模型或系统架构的技术原创性与前沿突破程度',
  },
  {
    id: 'dim-tech',
    name: '技术实现与完整性',
    maxScore: 30,
    description: '系统原型代码质量、稳定性、性能指标及功能完整度',
  },
  {
    id: 'dim-doc',
    name: '文档与演示规范性',
    maxScore: 20,
    description: '技术方案白皮书撰写质量、演示视频清晰度与可复现说明',
  },
];

const RAW_INITIAL_WORKS_REGISTRATION_CONFIGS: WorksRegistrationConfig[] = [
  {
    id: 'wreg-cfg-llm',
    eventId: 'comp-2026-llm-redteam',
    regStartTime: '2026-10-18 09:00:00',
    regEndTime: '2026-11-30 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 5,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-12-10 23:59:59',
    prelimReviewDeadline: '2026-12-25 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-25 14:30:00',
  },
  {
    id: 'wreg-cfg-openharmony',
    eventId: 'comp-2026-openharmony-sec',
    regStartTime: '2026-10-20 09:00:00',
    regEndTime: '2026-12-05 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 4,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 4,
    scoringDimensions: [
      { id: 'dim-oh-1', name: '内核安全创新性', maxScore: 35, description: '微内核验证或TEE机密计算原创设计' },
      { id: 'dim-oh-2', name: '工程可用性', maxScore: 35, description: '开源代码可编译运行程度与性能开销' },
      { id: 'dim-oh-3', name: '应用推广价值', maxScore: 30, description: '国产开源生态适配度与文档完整性' },
    ],
    schoolReviewDeadline: '2026-12-15 23:59:59',
    prelimReviewDeadline: '2026-12-30 23:59:59',
    enableBlindReview: false,
    updatedAt: '2026-10-24 10:15:00',
  },
  {
    id: 'wreg-cfg-iov',
    eventId: 'comp-2026-iov-works',
    regStartTime: '2026-10-15 09:00:00',
    regEndTime: '2026-11-28 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 2,
    teamMaxSize: 6,
    advisorMinCount: 1,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-12-03 23:59:59',
    prelimReviewDeadline: '2026-12-12 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-26 11:20:00',
  },
  {
    id: 'wreg-cfg-cloudnative',
    eventId: 'comp-2026-cloudnative-works',
    regStartTime: '2026-10-12 09:00:00',
    regEndTime: '2026-11-25 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 5,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: [
      { id: 'dim-cn-1', name: '云原生架构原创性', maxScore: 30, description: '容器隔离、eBPF微隔离或供应链审计原理创新度' },
      { id: 'dim-cn-2', name: '生产落地可行性', maxScore: 25, description: '集群性能损耗、CI/CD无侵入集成能力' },
      { id: 'dim-cn-3', name: '工程代码质量', maxScore: 25, description: '核心模块测试覆盖率、Docker化一键部署完整性' },
      { id: 'dim-cn-4', name: '演示与文档规范', maxScore: 20, description: '攻防复现视频清晰度与白皮书架构描述规范性' },
    ],
    schoolReviewDeadline: '2026-10-22 23:59:59',
    prelimReviewDeadline: '2026-10-27 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-27 18:15:00',
  },
  {
    id: 'wreg-cfg-telecom',
    eventId: 'comp-2026-telecom-antifraud',
    regStartTime: '2026-10-24 09:00:00',
    regEndTime: '2026-11-26 18:00:00',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 5,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: false,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 4,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-11-29 23:59:59',
    prelimReviewDeadline: '2026-12-03 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-25 16:40:00',
  },
  {
    id: 'wreg-cfg-quantum',
    eventId: 'comp-2026-quantum-crypto',
    regStartTime: '2026-10-23 09:00:00',
    regEndTime: '2026-11-28 18:00:00',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 4,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-12-02 23:59:59',
    prelimReviewDeadline: '2026-12-10 23:59:59',
    enableBlindReview: false,
    updatedAt: '2026-10-24 15:10:00',
  },
  {
    id: 'wreg-cfg-data',
    eventId: 'comp-2026-data',
    regStartTime: '2026-11-05 09:00:00',
    regEndTime: '2026-12-20 18:00:00',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 5,
    advisorMinCount: 1,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-12-28 23:59:59',
    prelimReviewDeadline: '2027-01-10 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-22 09:40:00',
  },
  {
    id: 'wreg-cfg-crypto-deadline',
    eventId: 'comp-2026-crypto-deadline',
    regStartTime: '2026-09-10 09:00:00',
    regEndTime: '2026-10-20 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 4,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-10-25 23:59:59',
    prelimReviewDeadline: '2026-11-08 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-26 17:00:00',
  },
  {
    id: 'wreg-cfg-ai-pilot',
    eventId: 'comp-2026-ai-pilot',
    regStartTime: '2026-06-01 09:00:00',
    regEndTime: '2026-09-15 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 4,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-09-30 23:59:59',
    prelimReviewDeadline: '2026-10-15 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-09-16 09:00:00',
  },
  {
    id: 'wreg-cfg-2025-works',
    eventId: 'comp-2025-works-archive',
    regStartTime: '2025-07-01 09:00:00',
    regEndTime: '2025-09-30 23:59:59',
    isEarlyClosed: false,
    teamMinSize: 1,
    teamMaxSize: 5,
    advisorMinCount: 0,
    advisorMaxCount: 2,
    allowCrossSchool: false,
    enableSchoolReview: true,
    enablePrelimReview: true,
    schoolPromoMode: 'ratio',
    schoolPromoValue: 100,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 100,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2025-10-12 23:59:59',
    prelimReviewDeadline: '2025-11-05 23:59:59',
    enableBlindReview: true,
    updatedAt: '2025-11-10 18:00:00',
  },
];

export const INITIAL_WORKS_REGISTRATION_CONFIGS: WorksRegistrationConfig[] =
  RAW_INITIAL_WORKS_REGISTRATION_CONFIGS.map((cfg, idx) => ({
    ...cfg,
    schoolNominationDeadline: cfg.schoolNominationDeadline || cfg.regEndTime,
    schoolRegDeadlinesByUni:
      cfg.schoolRegDeadlinesByUni ||
      (idx === 0
        ? {
            北京航空航天大学: '2026-11-26 23:59:59',
            清华大学: '2026-11-28 23:59:59',
          }
        : {}),
    schoolReviewDeadlinesByUni:
      cfg.schoolReviewDeadlinesByUni ||
      (idx === 0
        ? {
            北京航空航天大学: '2026-12-10 23:59:59',
            清华大学: '2026-12-08 18:00:00',
            北京大学: '2026-12-12 20:00:00',
            北京邮电大学: '2026-12-05 23:59:59',
            上海交通大学: '2026-12-14 23:59:59',
            浙江大学: '2026-12-09 22:00:00',
            武汉大学: '2026-12-16 18:00:00',
          }
        : idx === 1
        ? {
            北京航空航天大学: '2026-12-15 23:59:59',
            清华大学: '2026-12-13 18:00:00',
          }
        : {}),
    propositionDirections: [...WORKS_PROPOSITION_DIRECTIONS],
    directionExpertKeywords: buildDefaultDirectionExpertKeywords(WORKS_PROPOSITION_DIRECTIONS),
    attachmentConfig: resolveWorksAttachmentConfig(cfg),
    finalistModifyDeadline:
      cfg.finalistModifyDeadline ||
      (cfg.eventId === 'comp-2025-works-archive'
        ? '2025-11-25 23:59:59'
        : '2026-12-31 23:59:59'),
  }));

// ============================================================================
// 初始作品赛参赛队伍（覆盖 10 大作品赛状态、多高校、我创建的 & 我参与的、分差提醒示例）
// ============================================================================

export const INITIAL_WORKS_TEAMS: WorksTeamRecord[] = [
  // 1. 林远航创建 - 待审核（北京航空航天大学 · 2026生成式大模型创新赛）
  {
    id: 'wteam-buaa-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航灵盾智护创新队',
    teamIntro: '专注大语言模型内生安全围栏、多智能体工具调用鉴权与推理链防越狱研究。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责核心越狱语义检测模型与整体架构设计',
    members: [
      {
        id: 'wm-101',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
        divisionDesc: '负责实时围栏拦截网关与可视化大屏前端',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-102',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041052',
        role: 'member',
        divisionDesc: '负责对抗基准数据集构建与端到端评测脚本',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-103',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: 'T20150082',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText:
      '林远航-负责核心越狱语义检测模型与整体架构设计；苏沐宸-负责实时围栏拦截网关与可视化大屏前端；陆景行-负责对抗基准数据集构建与端到端评测脚本。',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'LLM-GuardMesh：面向多智能体协同系统的轻量化内生安全围栏与越狱阻断平台',
    workSummary:
      '针对企业级多智能体（Multi-Agent）系统面临的间接提示词注入、思维链劫持与外部工具越权调用风险，本作品设计并实现了一套低延迟（<18ms）双引擎语义安全围栏中间件，支持流式输出动态审查与策略热更新。',
    workInnovation:
      '1. 提出基于意图图谱与隐空间激活探针的联合检测框架，将隐式越狱攻击检出率提升至 98.4%；\n2. 设计零侵入 MCP 工具调用最小权限沙箱协议，阻断跨 Agent 越权链式调用；\n3. 提供开源一键部署容器包及 12,000 条中文红蓝对抗评测基准。',
    attachments: [
      {
        id: 'watt-101',
        slot: 'techDoc',
        name: 'LLM-GuardMesh技术方案白皮书_V1.0.pdf',
        sizeBytes: 14800000,
        sizeLabel: '14.1 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-27 15:20:00',
      },
      {
        id: 'watt-102',
        slot: 'demoVideo',
        name: 'LLM-GuardMesh实机攻防拦截演示视频.mp4',
        sizeBytes: 245000000,
        sizeLabel: '233.7 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-27 15:25:00',
      },
      {
        id: 'watt-103',
        slot: 'codePackage',
        name: 'llm-guardmesh-source-v1.0.zip',
        sizeBytes: 86400000,
        sizeLabel: '82.4 MB',
        ext: 'zip',
        uploadedAt: '2026-10-27 15:30:00',
      },
      {
        id: 'watt-104',
        slot: 'supplement',
        name: '第三方红蓝对抗评测报告与专利受理通知.pdf',
        sizeBytes: 4200000,
        sizeLabel: '4.0 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-27 15:32:00',
      },
      {
        id: 'watt-105',
        slot: 'supplement',
        name: 'LLM-GuardMesh系统架构与安全护栏拓扑图.png',
        sizeBytes: 1850000,
        sizeLabel: '1.8 MB',
        ext: 'png',
        uploadedAt: '2026-10-27 15:33:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-27 15:35:00',
        summary: '首次正式提交作品技术方案、演示视频与源码包',
        fileCount: 4,
      },
    ],
    status: 'pending_review',
    submittedAt: '2026-10-27 15:35:00',
    createdAt: '2026-10-22 10:00:00',
    updatedAt: '2026-10-27 15:35:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [],
  },

  // 2. 北京航空航天大学 - 校赛评审中（已分配2位本校专家且已全部打分 -> 展示校赛总分，供高校管理员测试按得分自动勾选晋级）
  {
    id: 'wteam-buaa-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航极光鉴伪实验室',
    teamIntro: '专注多模态生成内容数字水印与音视频深度伪造实时溯源。',
    university: '北京航空航天大学',
    captainName: '周子昂',
    captainUsername: 'zhouziang',
    captainPhone: '13810551109',
    captainEmail: 'zhouza@buaa.edu.cn',
    captainStudentId: '2023041088',
    captainDivisionDesc: '负责隐式频域水印算法研发',
    members: [
      {
        id: 'wm-201',
        name: '林远航',
        phone: '13810246921',
        email: 'linyh@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041028',
        role: 'member',
        divisionDesc: '负责推理加速与API服务化封装',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-202',
        name: '许嘉宁',
        phone: '13581663201',
        email: 'xujn@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041094',
        role: 'member',
        divisionDesc: '负责Web端演示系统与测试用例编写',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText:
      '周子昂-负责隐式频域水印算法研发；林远航-负责推理加速与API服务化封装；许嘉宁-负责Web端演示系统与测试用例编写。',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'OmniWatermark：抗二次压缩与截屏攻击的跨模态 AIGC 溯源水印系统',
    workSummary:
      '面向生成式图像与短视频版权溯源和伪造内容治理需求，实现在扩散模型采样阶段无损嵌入鲁棒隐式水印，经微信转发压缩、旋转裁剪后提取准确率仍保持在 96% 以上。',
    workInnovation:
      '1. 潜空间频域自适应冗余编码，兼顾视觉保真度（PSNR>42dB）与抗几何攻击鲁棒性；\n2. 端侧 WebAssembly 实时核验插件，毫秒级溯源生成模型指纹。',
    attachments: [
      {
        id: 'watt-201',
        slot: 'techDoc',
        name: 'OmniWatermark系统架构与算法设计文档.pdf',
        sizeBytes: 11200000,
        sizeLabel: '10.7 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-25 11:10:00',
      },
      {
        id: 'watt-202',
        slot: 'demoVideo',
        name: 'OmniWatermark演示录像_1080P.mp4',
        sizeBytes: 198000000,
        sizeLabel: '188.8 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-25 11:15:00',
      },
      {
        id: 'watt-203',
        slot: 'codePackage',
        name: 'omni-watermark-code.zip',
        sizeBytes: 64000000,
        sizeLabel: '61.0 MB',
        ext: 'zip',
        uploadedAt: '2026-10-25 11:20:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-25 11:22:00',
        summary: '完成作品正式提交并通过高校资格审核',
        fileCount: 3,
      },
    ],
    status: 'school_reviewing',
    submittedAt: '2026-10-25 11:22:00',
    createdAt: '2026-10-20 09:00:00',
    updatedAt: '2026-10-26 16:40:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 24, 'dim-tech': 27, 'dim-doc': 18 },
        totalScore: 92,
        comment: '水印抗压缩实验数据扎实，端侧验证插件具有较好落地价值。',
        scoredAt: '2026-10-26 14:20:00',
      },
      {
        expertId: 'exp-buaa-2',
        expertName: '刘思远 副教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '系统安全研究所副所长',
        status: 'scored',
        scoresByDimension: { 'dim-app': 22, 'dim-innov': 23, 'dim-tech': 28, 'dim-doc': 17 },
        totalScore: 90,
        comment: '工程架构清晰，建议进一步补充视频帧率波动场景下的性能测试。',
        scoredAt: '2026-10-26 16:35:00',
      },
    ],
    prelimAssignedExperts: [],
  },

  // 3. 北京航空航天大学 - 校赛评审中（已打分 84.5 分，供校赛按得分自动排序勾选演示）
  {
    id: 'wteam-buaa-3',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航知微RAG防线队',
    teamIntro: '聚焦企业检索增强生成（RAG）知识库投毒检测与敏感文档权限隔离。',
    university: '北京航空航天大学',
    captainName: '沈嘉豪',
    captainUsername: 'shenjiahao',
    captainPhone: '13810992218',
    captainEmail: 'shenjh@buaa.edu.cn',
    captainStudentId: '2023041112',
    captainDivisionDesc: '负责向量库异常聚类投毒检测',
    members: [
      {
        id: 'wm-301',
        name: '顾清扬',
        phone: '13691224508',
        email: 'guqy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041115',
        role: 'member',
        divisionDesc: '负责文档细粒度访问控制与实验评估',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '沈嘉豪-负责向量库异常聚类投毒检测；顾清扬-负责文档细粒度访问控制与实验评估。',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'RAG-Sentinel：面向企业知识库的向量投毒审计与防越权检索中间件',
    workSummary:
      '构建针对 RAG 向量数据库的异常语义簇检测引擎，在文档入库和召回双阶段阻断隐蔽投毒语料，并结合 RBAC 策略杜绝跨部门敏感文档泄露。',
    workInnovation:
      '1. 提出基于余弦邻域熵变的无监督向量投毒扫描算法；\n2. 实现毫秒级多租户密文索引隔离。',
    attachments: [
      {
        id: 'watt-301',
        slot: 'techDoc',
        name: 'RAG-Sentinel技术方案书.pdf',
        sizeBytes: 9800000,
        sizeLabel: '9.3 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-24 19:00:00',
      },
      {
        id: 'watt-302',
        slot: 'demoVideo',
        name: 'RAG-Sentinel功能演示.mp4',
        sizeBytes: 152000000,
        sizeLabel: '145.0 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-24 19:05:00',
      },
      {
        id: 'watt-303',
        slot: 'codePackage',
        name: 'rag-sentinel-src.zip',
        sizeBytes: 42000000,
        sizeLabel: '40.1 MB',
        ext: 'zip',
        uploadedAt: '2026-10-24 19:10:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-24 19:12:00',
        summary: '首次提交审核通过并进入校赛专家盲审',
        fileCount: 3,
      },
    ],
    status: 'school_reviewing',
    submittedAt: '2026-10-24 19:12:00',
    createdAt: '2026-10-19 14:20:00',
    updatedAt: '2026-10-26 17:10:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 21, 'dim-innov': 20, 'dim-tech': 26, 'dim-doc': 18 },
        totalScore: 85,
        comment: '切入点贴合企业痛点，方案完整性良好。',
        scoredAt: '2026-10-26 15:00:00',
      },
      {
        expertId: 'exp-buaa-2',
        expertName: '刘思远 副教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '系统安全研究所副所长',
        status: 'pending',
        scoresByDimension: {},
        draftScoresByDimension: { 'dim-app': 21, 'dim-innov': 22 },
        draftComment: '（暂存草稿）向量库扫描性能不错，待补充查看代码包后完成最终打分。',
        draftSavedAt: '2026-10-26 17:05:00',
      },
    ],
    prelimAssignedExperts: [],
  },

  // 4. 林远航创建 - 组建中（草稿态，2026开源操作系统作品赛）
  {
    id: 'wteam-buaa-draft',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北航星核Rust安全组',
    teamIntro: '面向微内核驱动隔离与 Rust 内存安全重构的探索团队。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责Rust微内核驱动接口',
    members: [
      {
        id: 'wm-401',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
        divisionDesc: '负责形式化验证脚本',
        confirmStatus: 'pending',
      },
    ],
    memberDivisionText: '林远航-负责Rust微内核驱动接口；苏沐宸-负责形式化验证脚本。',
    trackType: '自由作品赛',
    freeTrackKeyword: { primary: '系统安全', secondary: '操作系统内核安全' },
    workTitle: 'RustTEE-Micro：基于 Rust 的轻量级可信执行环境隔离微内核框架',
    workSummary: '暂存草稿：利用 Rust 所有权机制消除传统 C 语言 TEE 驱动的内存越界与 UAF 漏洞。',
    workInnovation: '零拷贝跨安全世界 IPC 通道与静态内存安全验证。',
    attachments: [
      {
        id: 'watt-401',
        slot: 'techDoc',
        name: 'RustTEE-Micro初稿设计方案.pdf',
        sizeBytes: 5600000,
        sizeLabel: '5.3 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-28 09:15:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [],
    status: 'draft',
    createdAt: '2026-10-28 09:00:00',
    updatedAt: '2026-10-28 09:15:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [],
  },

  // 5. 林远航创建 - 已驳回（可演示【修改作品并重新提交】生成 V2.0 及【解散队伍】）
  {
    id: 'wteam-buaa-rejected',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '北航反诈图谱先锋队',
    teamIntro: '基于异构图神经网络识别涉诈资金链路与快闪域名集群。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责异构图模型训练',
    members: [
      {
        id: 'wm-501',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041052',
        role: 'member',
        divisionDesc: '负责涉诈APK自动化逆向分析模块',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责异构图模型训练；陆景行-负责涉诈APK自动化逆向分析模块。',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'FraudGraph-X：跨境涉诈快闪域名与资金链路联合溯源引擎',
    workSummary: '通过实时抓取 DNS 解析序列与匿名通信特征，构建高置信度涉诈团伙发现与预警系统。',
    workInnovation: '动态时间窗图注意力机制，支持分钟级识别新注册涉诈域名集群。',
    attachments: [
      {
        id: 'watt-501',
        slot: 'techDoc',
        name: 'FraudGraph-X技术方案_V1.0.pdf',
        sizeBytes: 8400000,
        sizeLabel: '8.0 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-23 14:10:00',
      },
      {
        id: 'watt-502',
        slot: 'demoVideo',
        name: 'FraudGraph-X演示录像.mp4',
        sizeBytes: 112000000,
        sizeLabel: '106.8 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-23 14:15:00',
      },
      {
        id: 'watt-503',
        slot: 'codePackage',
        name: 'fraudgraph-x-v1.zip',
        sizeBytes: 38000000,
        sizeLabel: '36.2 MB',
        ext: 'zip',
        uploadedAt: '2026-10-23 14:20:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-23 14:22:00',
        summary: '首次正式提交作品包',
        fileCount: 3,
      },
    ],
    status: 'rejected',
    rejectReason: '代码包中缺少数据脱敏说明与本地复现 Docker Compose 脚本，请补充完整后重新提交审核。',
    submittedAt: '2026-10-23 14:22:00',
    createdAt: '2026-10-21 10:00:00',
    updatedAt: '2026-10-24 11:30:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [],
  },

  // 6. 林远航创建 - 已晋级决赛（2026大模型先导赛 -> 可演示【上传决赛补充材料】按钮，仅新增附件不可改原文件）
  {
    id: 'wteam-buaa-finalist',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '北航天穹AI红蓝战队',
    teamIntro: '专注大模型红蓝对抗自动化渗透框架与企业级安全护栏系统。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责红队越狱提示词演化引擎',
    members: [
      {
        id: 'wm-601',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
        divisionDesc: '负责安全评分可视化面板与答辩演示',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-602',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: 'T20150082',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责红队越狱提示词演化引擎；苏沐宸-负责安全评分可视化面板与答辩演示。',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'RedEval-Pro：自动化大模型红蓝对抗评测与漏洞闭环修复平台',
    workSummary:
      '集成 42 类主流越狱攻击向量与强化学习提示词变异引擎，自动扫描目标大模型的安全薄弱点并生成 LoRA 安全对齐补丁，已在 3 家高校实验室部署试用。',
    workInnovation:
      '1. 基于多臂老虎机的自适应越狱策略搜索，发现未知绕过路径效率提升 3.6 倍；\n2. 攻击-修复一体化安全闭环，无需全量重训即可收敛高危越狱风险。',
    attachments: [
      {
        id: 'watt-601',
        slot: 'techDoc',
        name: 'RedEval-Pro技术白皮书_V2.0.pdf',
        sizeBytes: 18500000,
        sizeLabel: '17.6 MB',
        ext: 'pdf',
        uploadedAt: '2026-09-10 16:00:00',
      },
      {
        id: 'watt-602',
        slot: 'demoVideo',
        name: 'RedEval-Pro全国初赛系统演示.mp4',
        sizeBytes: 312000000,
        sizeLabel: '297.5 MB',
        ext: 'mp4',
        uploadedAt: '2026-09-10 16:08:00',
      },
      {
        id: 'watt-603',
        slot: 'codePackage',
        name: 'redeval-pro-v2.0-release.zip',
        sizeBytes: 124000000,
        sizeLabel: '118.3 MB',
        ext: 'zip',
        uploadedAt: '2026-09-10 16:12:00',
      },
      {
        id: 'watt-604',
        slot: 'supplement',
        name: '软件著作权证书及实验室部署证明扫描件.jpg',
        sizeBytes: 3100000,
        sizeLabel: '3.0 MB',
        ext: 'jpg',
        uploadedAt: '2026-09-10 16:15:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-09-02 10:15:00',
        summary: '初版作品提交',
        fileCount: 3,
      },
      {
        version: 'V2.0',
        submittedAt: '2026-09-10 16:18:00',
        summary: '补充软著证明并优化 LoRA 修复模块后重提',
        fileCount: 4,
      },
    ],
    status: 'finalist',
    submittedAt: '2026-09-10 16:18:00',
    createdAt: '2026-08-15 09:00:00',
    updatedAt: '2026-10-18 14:20:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 24, 'dim-innov': 24, 'dim-tech': 28, 'dim-doc': 19 },
        totalScore: 95,
        comment: '极具工程价值与创新性，强烈推荐晋级全国初赛。',
        scoredAt: '2026-09-18 10:00:00',
      },
    ],
    prelimAssignedExperts: [
      {
        expertId: 'exp-tsinghua-1',
        expertName: '王海涛 教授',
        expertUniversity: '清华大学',
        expertTitle: '网络研究院教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 24, 'dim-innov': 24, 'dim-tech': 28, 'dim-doc': 19 },
        totalScore: 95,
        comment: '攻击-修复闭环设计亮眼，具备示范意义。',
        scoredAt: '2026-10-05 14:30:00',
      },
      {
        expertId: 'exp-zju-1',
        expertName: '林晓峰 教授',
        expertUniversity: '浙江大学',
        expertTitle: '区块链与数据安全全国重点实验室教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 24, 'dim-tech': 28, 'dim-doc': 18 },
        totalScore: 93,
        comment: '评测基准全面，原型运行稳定。',
        scoredAt: '2026-10-06 09:15:00',
      },
    ],
    schoolRank: 1,
    prelimRank: 1,
    isPromotedToPrelim: true,
    isFinalistSelected: true,
  },

  // 7. 清华大学 - 初赛评审中（分差过大 > 3 分，标红预警示例！）
  {
    id: 'wteam-tsinghua-prelim-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '清华紫荆安全智算队',
    teamIntro: '专注大模型权重指纹保护、可信推理证明与机密计算加速。',
    university: '清华大学',
    captainName: '顾明哲',
    captainUsername: 'gumingzhe',
    captainPhone: '13811223344',
    captainEmail: 'gumz@tsinghua.edu.cn',
    captainStudentId: '2022010311',
    captainDivisionDesc: '负责零知识推理验证电路设计',
    members: [
      {
        id: 'wm-701',
        name: '林致远',
        phone: '13811223345',
        email: 'linzy@tsinghua.edu.cn',
        university: '清华大学',
        role: 'member',
        divisionDesc: '负责 GPU CUDA 算子优化与测试',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '顾明哲-负责零知识推理验证电路设计；林致远-负责 GPU CUDA 算子优化与测试。',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'ZK-ModelProof：面向开源大模型的轻量化权重确权与推理完整性证明系统',
    workSummary: '结合零知识证明与分层哈希承诺，实现在不暴露模型私密参数的前提下验证推理结果未被云端恶意篡改。',
    workInnovation: '将 7B 模型关键层验证开销压缩至秒级，支持云端算力租赁场景的模型防窃取审计。',
    attachments: [
      {
        id: 'watt-701',
        slot: 'techDoc',
        name: 'ZK-ModelProof技术报告.pdf',
        sizeBytes: 16200000,
        sizeLabel: '15.4 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-21 18:00:00',
      },
      {
        id: 'watt-702',
        slot: 'demoVideo',
        name: 'ZK-ModelProof验证演示.mp4',
        sizeBytes: 185000000,
        sizeLabel: '176.4 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-21 18:05:00',
      },
      {
        id: 'watt-703',
        slot: 'codePackage',
        name: 'zk-modelproof-src.zip',
        sizeBytes: 94000000,
        sizeLabel: '89.6 MB',
        ext: 'zip',
        uploadedAt: '2026-10-21 18:10:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-21 18:12:00',
        summary: '高校晋级终审通过进入全国初赛',
        fileCount: 3,
      },
    ],
    status: 'prelim_reviewing',
    submittedAt: '2026-10-21 18:12:00',
    createdAt: '2026-10-19 09:00:00',
    updatedAt: '2026-10-27 10:30:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 24, 'dim-innov': 25, 'dim-tech': 28, 'dim-doc': 19 },
        totalScore: 96,
        comment: '密码学与大模型推理结合极具前沿性，理论突破突出。',
        scoredAt: '2026-10-26 19:20:00',
      },
      {
        expertId: 'exp-pku-1',
        expertName: '孙启明 教授',
        expertUniversity: '北京大学',
        expertTitle: '计算机学院信息安全教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 19, 'dim-innov': 24, 'dim-tech': 26, 'dim-doc': 18 },
        totalScore: 87,
        comment: '理论创新强，但当前证明生成显存占用较高，工程应用门槛偏高。',
        scoredAt: '2026-10-27 09:45:00',
      },
      {
        expertId: 'exp-zju-1',
        expertName: '林晓峰 教授',
        expertUniversity: '浙江大学',
        expertTitle: '区块链与数据安全全国重点实验室教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 22, 'dim-innov': 24, 'dim-tech': 27, 'dim-doc': 19 },
        totalScore: 92,
        comment: '整体架构严谨，建议决赛补充多卡并行加速实测数据。',
        scoredAt: '2026-10-27 10:15:00',
      },
    ],
    isPromotedToPrelim: true,
  },

  // 8. 上海交通大学 - 初赛评审中（已全部打分 90.5，分差正常）
  {
    id: 'wteam-sjtu-prelim-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '交大思源供应链守卫者',
    teamIntro: '面向大模型开源生态的模型投毒检测与 Safetensors 静态审计团队。',
    university: '上海交通大学',
    captainName: '许晨曦',
    captainUsername: 'xuchenxi',
    captainPhone: '13917882201',
    captainEmail: 'xucx@sjtu.edu.cn',
    captainStudentId: '522031910021',
    captainDivisionDesc: '负责权重反序列化静态分析与后门神经元探测',
    members: [
      {
        id: 'wm-801',
        name: '唐泽宇',
        phone: '13917882202',
        email: 'tangzy@sjtu.edu.cn',
        university: '上海交通大学',
        role: 'member',
        divisionDesc: '负责 CI/CD 扫描插件研发',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '许晨曦-负责权重反序列化静态分析与后门神经元探测；唐泽宇-负责 CI/CD 扫描插件研发。',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'ModelSBOM-Guard：开源大模型权重投毒检测与 AI-BOM 全链路审计系统',
    workSummary: '自动扫描 HuggingFace / ModelScope 开源模型包中的恶意 Pickle 载荷、隐蔽触发器后门并生成标准 AI-BOM 清单。',
    workInnovation: '覆盖 8 类模型序列化格式，毫秒级静态阻断恶意代码执行链。',
    attachments: [
      {
        id: 'watt-801',
        slot: 'techDoc',
        name: 'ModelSBOM-Guard技术方案.pdf',
        sizeBytes: 12100000,
        sizeLabel: '11.5 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-22 10:00:00',
      },
      {
        id: 'watt-802',
        slot: 'demoVideo',
        name: 'ModelSBOM-Guard演示视频.mp4',
        sizeBytes: 140000000,
        sizeLabel: '133.5 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-22 10:05:00',
      },
      {
        id: 'watt-803',
        slot: 'codePackage',
        name: 'modelsbom-guard-v1.zip',
        sizeBytes: 51000000,
        sizeLabel: '48.6 MB',
        ext: 'zip',
        uploadedAt: '2026-10-22 10:10:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-22 10:15:00',
        summary: '晋级全国初赛评审',
        fileCount: 3,
      },
    ],
    status: 'prelim_reviewing',
    submittedAt: '2026-10-22 10:15:00',
    createdAt: '2026-10-19 15:00:00',
    updatedAt: '2026-10-27 11:20:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [
      {
        expertId: 'exp-tsinghua-2',
        expertName: '赵明德 研究员',
        expertUniversity: '清华大学',
        expertTitle: '数据治理与隐私计算中心主任',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 22, 'dim-tech': 27, 'dim-doc': 19 },
        totalScore: 91,
        comment: '切中开源模型供应链痛点，工具链完整度极高。',
        scoredAt: '2026-10-27 08:50:00',
      },
      {
        expertId: 'exp-xidian-1',
        expertName: '马宏宇 教授',
        expertUniversity: '西安电子科技大学',
        expertTitle: '网络与信息安全学院教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 22, 'dim-tech': 27, 'dim-doc': 18 },
        totalScore: 90,
        comment: '检测准确率高，部署便捷。',
        scoredAt: '2026-10-27 11:10:00',
      },
    ],
    isPromotedToPrelim: true,
  },

  // 9. 武汉大学 - 初赛评审中（已分配 2 位专家，1/2 已评 -> 便于测试评分进度与继续分配专家）
  {
    id: 'wteam-whu-prelim-3',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '珞珈密盾创新战队',
    teamIntro: '研究大模型训练语料差分隐私保护与防成员推理攻击技术。',
    university: '武汉大学',
    captainName: '何思成',
    captainUsername: 'hesicheng',
    captainPhone: '13554098812',
    captainEmail: 'hesc@whu.edu.cn',
    captainStudentId: '2022302181044',
    captainDivisionDesc: '负责差分隐私微调算法实现',
    members: [
      {
        id: 'wm-901',
        name: '宋知微',
        phone: '13554098813',
        email: 'songzw@whu.edu.cn',
        university: '武汉大学',
        role: 'member',
        divisionDesc: '负责成员推理攻击验证与对比实验',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '何思成-负责差分隐私微调算法实现；宋知微-负责成员推理攻击验证与对比实验。',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'DP-LoRA Shield：面向垂直领域大模型微调的自适应差分隐私保护套件',
    workSummary: '在医疗与金融微调语料上引入分层梯度裁剪与自适应噪声注入机制，有效抵御训练数据记忆提取攻击。',
    workInnovation: '在同等隐私预算下模型下游任务精度损失降低至 1.2% 以内。',
    attachments: [
      {
        id: 'watt-901',
        slot: 'techDoc',
        name: 'DP-LoRA-Shield技术方案.pdf',
        sizeBytes: 9100000,
        sizeLabel: '8.7 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-22 14:00:00',
      },
      {
        id: 'watt-902',
        slot: 'demoVideo',
        name: 'DP-LoRA-Shield系统演示.mp4',
        sizeBytes: 128000000,
        sizeLabel: '122.1 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-22 14:05:00',
      },
      {
        id: 'watt-903',
        slot: 'codePackage',
        name: 'dp-lora-shield.zip',
        sizeBytes: 44000000,
        sizeLabel: '42.0 MB',
        ext: 'zip',
        uploadedAt: '2026-10-22 14:09:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-22 14:10:00',
        summary: '晋级全国初赛评审',
        fileCount: 3,
      },
    ],
    status: 'prelim_reviewing',
    submittedAt: '2026-10-22 14:10:00',
    createdAt: '2026-10-19 16:00:00',
    updatedAt: '2026-10-27 12:00:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 21, 'dim-innov': 22, 'dim-tech': 25, 'dim-doc': 18 },
        totalScore: 86,
        comment: '隐私与可用性折中方案合理，实验对比清晰。',
        scoredAt: '2026-10-27 11:40:00',
      },
      {
        expertId: 'exp-hit-1',
        expertName: '高翔宇 教授',
        expertUniversity: '哈尔滨工业大学',
        expertTitle: '计算学部网络空间安全学院教授',
        status: 'pending',
        scoresByDimension: {},
      },
    ],
    isPromotedToPrelim: true,
  },

  // 10. 浙江大学 - 待晋级（已由浙大高校管理员上报晋级名单，待秘书处 Tab 1 终审！）
  {
    id: 'wteam-zju-pending-promo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '求是云盾零信任战队',
    teamIntro: '聚焦云原生大模型推理集群 eBPF 零信任隔离与异常流量阻断。',
    university: '浙江大学',
    captainName: '陈奕安',
    captainUsername: 'chenyian',
    captainPhone: '13758119023',
    captainEmail: 'chenya@zju.edu.cn',
    captainStudentId: '3220105122',
    captainDivisionDesc: '负责 eBPF 内核态探针开发',
    members: [
      {
        id: 'wm-1001',
        name: '吴雨桐',
        phone: '13758119024',
        email: 'wuyt@zju.edu.cn',
        university: '浙江大学',
        role: 'member',
        divisionDesc: '负责推理集群态势感知与策略下发',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '陈奕安-负责 eBPF 内核态探针开发；吴雨桐-负责推理集群态势感知与策略下发。',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'eBPF-LLMShield：面向 GPU 推理集群的内核态零信任隔离与防逃逸平台',
    workSummary: '基于 eBPF/LSM 构建容器化大模型推理节点行为基线，实时阻断恶意模型文件外传与 GPU 内存侧信道窃密。',
    workInnovation: '内核态无感拦截，集群吞吐损耗低于 1.5%。',
    attachments: [
      {
        id: 'watt-1001',
        slot: 'techDoc',
        name: 'eBPF-LLMShield技术方案白皮书.pdf',
        sizeBytes: 13400000,
        sizeLabel: '12.8 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-23 10:00:00',
      },
      {
        id: 'watt-1002',
        slot: 'demoVideo',
        name: 'eBPF-LLMShield攻防演练录像.mp4',
        sizeBytes: 175000000,
        sizeLabel: '166.9 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-23 10:06:00',
      },
      {
        id: 'watt-1003',
        slot: 'codePackage',
        name: 'ebpf-llmshield-v1.zip',
        sizeBytes: 72000000,
        sizeLabel: '68.7 MB',
        ext: 'zip',
        uploadedAt: '2026-10-23 10:12:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-23 10:15:00',
        summary: '浙江大学校赛第 1 名推荐晋级，待秘书处终审',
        fileCount: 3,
      },
    ],
    status: 'pending_promotion',
    submittedAt: '2026-10-23 10:15:00',
    createdAt: '2026-10-19 11:00:00',
    updatedAt: '2026-10-26 18:00:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-zju-1',
        expertName: '林晓峰 教授',
        expertUniversity: '浙江大学',
        expertTitle: '区块链与数据安全全国重点实验室教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 24, 'dim-innov': 23, 'dim-tech': 28, 'dim-doc': 18 },
        totalScore: 93,
        comment: '内核态零信任隔离工程实现非常扎实，推荐晋级。',
        scoredAt: '2026-10-25 16:00:00',
      },
    ],
    prelimAssignedExperts: [],
    schoolRank: 1,
  },

  // 11. 受邀参与示例（林远航作为受邀队员，状态=邀请中 -> 可在“我参与的”中同意或拒绝！）
  {
    id: 'wteam-buaa-invite-lin',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北航鸿蒙可信微核联合队',
    teamIntro: '专注国产开源操作系统权限最小化审计与 TEE 隐私计算应用开发。',
    university: '北京航空航天大学',
    captainName: '苏沐宸',
    captainUsername: 'sumuchen',
    captainPhone: '13910882341',
    captainEmail: 'sumc@buaa.edu.cn',
    captainStudentId: '2023041039',
    captainDivisionDesc: '负责系统调用审计框架',
    members: [
      {
        id: 'wm-1101',
        name: '林远航',
        phone: '13810246921',
        email: 'linyh@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041028',
        role: 'member',
        divisionDesc: '负责机密计算 enclave 加密通信模块',
        confirmStatus: 'pending',
      },
      {
        id: 'wm-1102',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: 'T20150082',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '苏沐宸-负责系统调用审计框架；林远航-负责机密计算 enclave 加密通信模块。',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'TrustOH-Audit：面向万物智联操作系统的微内核权限越界实时审计组件',
    workSummary: '针对分布式软总线跨设备调用权限滥用问题，构建轻量级内核态调用链溯源与动态阻断安全组件。',
    workInnovation: '无需修改现有应用源码，以独立安全模块方式实现跨端最小权限校验。',
    attachments: [
      {
        id: 'watt-1101',
        slot: 'techDoc',
        name: 'TrustOH-Audit总体技术方案.pdf',
        sizeBytes: 7900000,
        sizeLabel: '7.5 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-27 19:20:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [],
    status: 'inviting',
    createdAt: '2026-10-27 19:00:00',
    updatedAt: '2026-10-27 19:20:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [],
  },

  // === 以下为林远航“我发起的”补全 11 阶段全覆盖示例数据（对应阶段 2、4、6、7、8、9、11） ===

  // 阶段2：邀请中（报名状态：邀请中，高校审核：-，秘书处审核：-）
  {
    id: 'wteam-buaa-stage2-inviting',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '北航格盾抗量子攻防队',
    teamIntro: '专注后量子格密码 Kyber/Dilithium 硬件加速与抗侧信道防护工程实现。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责NTT多项式乘法FPGA加速核',
    members: [
      {
        id: 'wm-s2-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
        divisionDesc: '负责一阶掩码抗侧信道验证',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s2-2',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041052',
        role: 'member',
        divisionDesc: '负责测试向量与白皮书整理',
        confirmStatus: 'pending',
      },
      {
        id: 'wm-s2-3',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: 'T20150082',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责NTT多项式乘法FPGA加速核；苏沐宸-负责一阶掩码抗侧信道验证；陆景行-负责测试向量与白皮书整理。',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'LatticeGuard-FPGA：抗差分功耗分析的后量子混合密钥封装协处理器',
    workSummary: '面向物联网边缘网关后量子迁移场景，实现支持 ML-KEM-768 与 SM2 混合签名的低功耗 FPGA 硬件加速引擎，并集成随机掩码防侧信道泄漏。',
    workInnovation: '1. 提出流水线折叠式 NTT 架构，LUT 资源占用降低 31%；\n2. 通过 TVLA 百万次采集测试无显著一阶侧信道泄漏。',
    attachments: [
      {
        id: 'watt-s2-1',
        slot: 'techDoc',
        name: 'LatticeGuard-FPGA设计方案初版.pdf',
        sizeBytes: 9400000,
        sizeLabel: '9.0 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-27 10:20:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [],
    status: 'inviting',
    createdAt: '2026-10-26 16:00:00',
    updatedAt: '2026-10-27 10:20:00',
    schoolAssignedExperts: [],
    prelimAssignedExperts: [],
  },

  // 阶段4：校内评审中（高校审核已通过，报名状态：校内评审中，高校审核：已通过，秘书处审核：-）
  {
    id: 'wteam-buaa-stage4-school',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '北航隐算联邦守护队',
    teamIntro: '聚焦医疗多方安全计算联邦学习梯度反演攻击防御与密文特征对齐。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责同态加密梯度聚合协议',
    members: [
      {
        id: 'wm-s4-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责医疗多模态数据联邦脱敏评测框架',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s4-2',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责同态加密梯度聚合协议；苏沐宸-负责医疗多模态数据联邦脱敏评测框架。',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'FedShield-MPC：面向跨院区医疗影像协作的抗梯度泄露联邦安全计算引擎',
    workSummary: '结合秘密分享与稀疏自适应差分隐私，在多三甲医院联合训练肺结节检测模型时彻底阻断样本重构攻击。',
    workInnovation: '通信轮次较传统 CKKS 方案压缩 48%，模型 AUC 指标仅波动 0.3%。',
    attachments: [
      {
        id: 'watt-s4-1',
        slot: 'techDoc',
        name: 'FedShield-MPC技术白皮书.pdf',
        sizeBytes: 12600000,
        sizeLabel: '12.0 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-24 09:10:00',
      },
      {
        id: 'watt-s4-2',
        slot: 'demoVideo',
        name: 'FedShield-MPC实机演示视频.mp4',
        sizeBytes: 182000000,
        sizeLabel: '173.6 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-24 09:15:00',
      },
      {
        id: 'watt-s4-3',
        slot: 'codePackage',
        name: 'fedshield-mpc-v1.zip',
        sizeBytes: 58000000,
        sizeLabel: '55.3 MB',
        ext: 'zip',
        uploadedAt: '2026-10-24 09:20:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-24 09:25:00',
        summary: '完成作品正式提交并通过本校资格审核，已进入校内专家评审阶段',
        fileCount: 3,
      },
    ],
    status: 'school_reviewing',
    schoolAuditedAt: '2026-10-25 14:10:00',
    submittedAt: '2026-10-24 09:25:00',
    createdAt: '2026-10-20 11:00:00',
    updatedAt: '2026-10-25 14:10:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 22, 'dim-tech': 26, 'dim-doc': 18 },
        totalScore: 89,
        comment: '跨院区隐私保护场景真实，压缩通信开销思路清晰。',
        scoredAt: '2026-10-26 11:20:00',
      },
    ],
    prelimAssignedExperts: [],
  },

  // 阶段6：待秘书处初审（高校已申报晋级，报名状态：待秘书处初审，高校审核：已通过，秘书处审核：待初审）
  {
    id: 'wteam-buaa-stage6-secpending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航天穹Agent安全实验室',
    teamIntro: '围绕自主智能体 MCP 工具链沙箱隔离与跨会话上下文权限防污染开展攻防实践。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责工具调用污点追踪网关',
    members: [
      {
        id: 'wm-s6-1',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责自动化越权用例生成与容器封装',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s6-2',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责工具调用污点追踪网关；陆景行-负责自动化越权用例生成与容器封装。',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'AgentSandbox-ZT：面向企业级 AI Agent 工具调用链的动态污点追踪与零信任网关',
    workSummary: '追踪外部非可信网页/邮件输入进入 LLM 上下文后的控制流传播，在触发敏感文件读写或 API 调用前进行强制二次策略鉴权。',
    workInnovation: '首创 Prompt-to-Syscall 双层污点传播图，误报率低于 0.8%。',
    attachments: [
      {
        id: 'watt-s6-1',
        slot: 'techDoc',
        name: 'AgentSandbox-ZT技术方案.pdf',
        sizeBytes: 15100000,
        sizeLabel: '14.4 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-22 16:00:00',
      },
      {
        id: 'watt-s6-2',
        slot: 'demoVideo',
        name: 'AgentSandbox-ZT攻防演示.mp4',
        sizeBytes: 210000000,
        sizeLabel: '200.3 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-22 16:08:00',
      },
      {
        id: 'watt-s6-3',
        slot: 'codePackage',
        name: 'agentsandbox-zt-src.zip',
        sizeBytes: 76000000,
        sizeLabel: '72.5 MB',
        ext: 'zip',
        uploadedAt: '2026-10-22 16:12:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-22 16:15:00',
        summary: '完成作品正式提交并通过校赛选拔推荐晋级',
        fileCount: 3,
      },
    ],
    status: 'pending_promotion',
    schoolAuditedAt: '2026-10-23 10:00:00',
    advancementSubmittedAt: '2026-10-26 17:40:00',
    secretariatAuditStatus: 'pending',
    schoolRank: 1,
    submittedAt: '2026-10-22 16:15:00',
    createdAt: '2026-10-19 10:00:00',
    updatedAt: '2026-10-26 17:40:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-2',
        expertName: '刘思远 副教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '系统安全研究所副所长',
        status: 'scored',
        scoresByDimension: { 'dim-app': 24, 'dim-innov': 24, 'dim-tech': 28, 'dim-doc': 18 },
        totalScore: 94,
        comment: '智能体污点传播与系统调用联动拦截效果突出，建议推荐至全国初赛。',
        scoredAt: '2026-10-25 15:20:00',
      },
    ],
    prelimAssignedExperts: [],
  },

  // 阶段7：未晋级初赛（高校已申报晋级名单，本队未在名单内，流程终止；报名状态：未晋级初赛，高校审核：已通过，秘书处审核：-）
  {
    id: 'wteam-buaa-stage7-notpromo',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '北航玄微密评工具队',
    teamIntro: '专注商用密码应用安全性评估（密评）自动化报文抓包与合规检测。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责TLCP国密协议抓包解析',
    members: [
      {
        id: 'wm-s7-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责密评报告自动化生成引擎',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责TLCP国密协议抓包解析；苏沐宸-负责密评报告自动化生成引擎。',
    trackType: '自由作品赛',
    freeTrackKeyword: { primary: '网络与密码安全', secondary: '国密算法应用' },
    workTitle: 'GM-Probe：面向政务云环境的 TLCP 国密合规自动化密评探针',
    workSummary: '旁路镜像解析政务业务流量中的国密套件协商与签名验签流程，自动输出合规整改建议清单。',
    workInnovation: '零入侵旁路密评探测与 SM2/SM4 握手异常定位。',
    attachments: [
      {
        id: 'watt-s7-1',
        slot: 'techDoc',
        name: 'GM-Probe技术方案书.pdf',
        sizeBytes: 8200000,
        sizeLabel: '7.8 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-18 11:00:00',
      },
      {
        id: 'watt-s7-2',
        slot: 'demoVideo',
        name: 'GM-Probe演示录像.mp4',
        sizeBytes: 98000000,
        sizeLabel: '93.5 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-18 11:05:00',
      },
      {
        id: 'watt-s7-3',
        slot: 'codePackage',
        name: 'gm-probe-src.zip',
        sizeBytes: 31000000,
        sizeLabel: '29.6 MB',
        ext: 'zip',
        uploadedAt: '2026-10-18 11:09:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-18 11:12:00',
        summary: '正式提交并完成校内选拔评审',
        fileCount: 3,
      },
    ],
    status: 'not_promoted_prelim',
    schoolAuditedAt: '2026-10-19 10:30:00',
    advancementSubmittedAt: '2026-10-24 18:00:00',
    submittedAt: '2026-10-18 11:12:00',
    createdAt: '2026-10-15 09:00:00',
    updatedAt: '2026-10-24 18:00:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 19, 'dim-innov': 17, 'dim-tech': 23, 'dim-doc': 16 },
        totalScore: 75,
        comment: '工程实现规整，但相比同组其他项目技术创新深度略弱。',
        scoredAt: '2026-10-22 15:00:00',
      },
    ],
    prelimAssignedExperts: [],
    isPromotedToPrelim: false,
  },

  // 阶段8：初赛评审中（秘书处初审通过并分配跨校专家评审；报名状态：初赛评审中，高校审核：已通过，秘书处审核：初赛评审中）
  {
    id: 'wteam-buaa-stage8-prelim',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航沧溟代码审计战车',
    teamIntro: '基于大模型控制流引导与符号执行的 0day 漏洞自动挖掘工作流。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责污点路径切片与约束求解',
    members: [
      {
        id: 'wm-s8-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责大模型PoC自动构造与沙箱验证',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s8-2',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责基准漏洞库测试',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责污点路径切片与约束求解；苏沐宸-负责大模型PoC自动构造与沙箱验证；陆景行-负责基准漏洞库测试。',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'NeuroFuzz-0Day：大模型语义引导与混合符号执行协同漏洞挖掘平台',
    workSummary: '将 LLM 语义理解与模糊测试定向变异相结合，自动生成高覆盖率结构化输入种子并实时验证远程代码执行路径。',
    workInnovation: '在 12 个主流开源 Web 中间件实测中发现 5 个高危未公开漏洞路径。',
    attachments: [
      {
        id: 'watt-s8-1',
        slot: 'techDoc',
        name: 'NeuroFuzz-0Day技术报告.pdf',
        sizeBytes: 16400000,
        sizeLabel: '15.6 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-20 14:00:00',
      },
      {
        id: 'watt-s8-2',
        slot: 'demoVideo',
        name: 'NeuroFuzz-0Day演示录像.mp4',
        sizeBytes: 224000000,
        sizeLabel: '213.6 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-20 14:06:00',
      },
      {
        id: 'watt-s8-3',
        slot: 'codePackage',
        name: 'neurofuzz-0day-v1.zip',
        sizeBytes: 89000000,
        sizeLabel: '84.9 MB',
        ext: 'zip',
        uploadedAt: '2026-10-20 14:12:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-20 14:15:00',
        summary: '通过高校初选并经秘书处初审进入全国初赛专家评审',
        fileCount: 3,
      },
    ],
    status: 'prelim_reviewing',
    schoolAuditedAt: '2026-10-21 09:30:00',
    advancementSubmittedAt: '2026-10-24 14:20:00',
    secretariatAuditStatus: 'approved',
    secretariatAuditedAt: '2026-10-25 11:00:00',
    schoolRank: 2,
    isPromotedToPrelim: true,
    submittedAt: '2026-10-20 14:15:00',
    createdAt: '2026-10-16 10:00:00',
    updatedAt: '2026-10-27 11:30:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-2',
        expertName: '刘思远 副教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '系统安全研究所副所长',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 23, 'dim-tech': 27, 'dim-doc': 18 },
        totalScore: 91,
        comment: '实测漏洞挖掘效果显著，推荐晋级全国初赛。',
        scoredAt: '2026-10-23 16:00:00',
      },
    ],
    prelimAssignedExperts: [
      {
        expertId: 'exp-sjtu-1',
        expertName: '吴志强 教授',
        expertUniversity: '上海交通大学',
        expertTitle: '网络空间安全学院副院长',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 24, 'dim-tech': 27, 'dim-doc': 18 },
        totalScore: 92,
        comment: '语义约束引导策略有效减少了模糊测试无效变异，实用性强。',
        scoredAt: '2026-10-27 10:15:00',
      },
      {
        expertId: 'exp-whu-1',
        expertName: '张景明 教授',
        expertUniversity: '武汉大学',
        expertTitle: '国家网络安全学院教授',
        status: 'pending',
        scoresByDimension: {},
      },
    ],
  },

  // 阶段9：待秘书处初审（高校晋级名单被秘书处初审驳回，待高校重报；报名状态：待秘书处初审，高校审核：已通过，秘书处审核：初审驳回（待高校重报））
  {
    id: 'wteam-buaa-stage9-secrej',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '北航智流跨境合规组',
    teamIntro: '面向跨境数据出境合规检测与敏感字段不可逆数字水印溯源。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责跨境合规规则知识图谱引擎',
    members: [
      {
        id: 'wm-s9-1',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责结构化数据库关系水印嵌入组件',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s9-2',
        name: '陈明远',
        phone: '13601187723',
        email: 'chenmy@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'advisor',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责跨境合规规则知识图谱引擎；陆景行-负责结构化数据库关系水印嵌入组件。',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'CrossBorder-Guard：跨境数据出境智能审计与结构化表防泄漏水印平台',
    workSummary: '对照国家数据出境安全评估办法构建自动化出境风险识别引擎，并支持对关系型数据库行/列采样无损嵌入溯源水印。',
    workInnovation: '抗行增删改与投影裁剪的轻量级数据库盲水印算法。',
    attachments: [
      {
        id: 'watt-s9-1',
        slot: 'techDoc',
        name: 'CrossBorder-Guard方案文档.pdf',
        sizeBytes: 11800000,
        sizeLabel: '11.3 MB',
        ext: 'pdf',
        uploadedAt: '2026-10-21 15:00:00',
      },
      {
        id: 'watt-s9-2',
        slot: 'demoVideo',
        name: 'CrossBorder-Guard演示.mp4',
        sizeBytes: 165000000,
        sizeLabel: '157.4 MB',
        ext: 'mp4',
        uploadedAt: '2026-10-21 15:08:00',
      },
      {
        id: 'watt-s9-3',
        slot: 'codePackage',
        name: 'crossborder-guard.zip',
        sizeBytes: 54000000,
        sizeLabel: '51.5 MB',
        ext: 'zip',
        uploadedAt: '2026-10-21 15:12:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-10-21 15:15:00',
        summary: '提交至高校并列入首批校赛晋级推荐名单',
        fileCount: 3,
      },
    ],
    status: 'pending_promotion',
    schoolAuditedAt: '2026-10-22 10:20:00',
    advancementSubmittedAt: '2026-10-25 18:10:00',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '本校晋级名单所附校赛成绩单公章页模糊且缺少专家签名页，请高校管理员核验后重新提交晋级名单。',
    secretariatAuditedAt: '2026-10-26 14:30:00',
    schoolRank: 1,
    submittedAt: '2026-10-21 15:15:00',
    createdAt: '2026-10-18 14:00:00',
    updatedAt: '2026-10-26 14:30:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-1',
        expertName: '陈建国 教授',
        expertUniversity: '北京航空航天大学',
        expertTitle: '网络空间安全学院教授 / 博导',
        status: 'scored',
        scoresByDimension: { 'dim-app': 23, 'dim-innov': 22, 'dim-tech': 26, 'dim-doc': 18 },
        totalScore: 89,
        comment: '数据库盲水印工程落地性强，建议推荐晋级。',
        scoredAt: '2026-10-24 11:00:00',
      },
    ],
    prelimAssignedExperts: [],
  },

  // 阶段11：止步初赛（初赛评审后秘书处申报晋级决赛队伍，本队未入围；报名状态：止步初赛，高校审核：已通过，秘书处审核：止步初赛）
  {
    id: 'wteam-buaa-stage11-elim',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '北航深眸语音鉴伪小组',
    teamIntro: '研究实时语音合成（Voice Cloning）电话欺诈声纹鉴伪与活体检测。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyh@buaa.edu.cn',
    captainStudentId: '2023041028',
    captainDivisionDesc: '负责声学微结构特征提取模型',
    members: [
      {
        id: 'wm-s11-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        divisionDesc: '负责实时音频流降噪与端侧推理插件',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责声学微结构特征提取模型；苏沐宸-负责实时音频流降噪与端侧推理插件。',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'VoiceShield-Lite：抗背景噪声扰动的实时合成语音欺诈识别终端插件',
    workSummary: '在 8kHz 窄带通话信道条件下，基于语谱图微相位特征识别大模型克隆语音，提供端侧低功耗实时风险弹窗提示。',
    workInnovation: '窄带压缩降质场景下保持 91.2% 的零样本跨说话人检出率。',
    attachments: [
      {
        id: 'watt-s11-1',
        slot: 'techDoc',
        name: 'VoiceShield-Lite技术方案.pdf',
        sizeBytes: 9600000,
        sizeLabel: '9.2 MB',
        ext: 'pdf',
        uploadedAt: '2026-09-04 15:00:00',
      },
      {
        id: 'watt-s11-2',
        slot: 'demoVideo',
        name: 'VoiceShield-Lite演示录像.mp4',
        sizeBytes: 118000000,
        sizeLabel: '112.5 MB',
        ext: 'mp4',
        uploadedAt: '2026-09-04 15:06:00',
      },
      {
        id: 'watt-s11-3',
        slot: 'codePackage',
        name: 'voiceshield-lite.zip',
        sizeBytes: 39000000,
        sizeLabel: '37.2 MB',
        ext: 'zip',
        uploadedAt: '2026-09-04 15:10:00',
      },
    ],
    finalSupplementAttachments: [],
    versions: [
      {
        version: 'V1.0',
        submittedAt: '2026-09-04 15:15:00',
        summary: '完成作品正式提交并进入全国初赛评审',
        fileCount: 3,
      },
    ],
    status: 'eliminated',
    schoolAuditedAt: '2026-09-08 11:00:00',
    advancementSubmittedAt: '2026-09-18 16:00:00',
    secretariatAuditStatus: 'rejected',
    secretariatAuditedAt: '2026-10-12 18:00:00',
    schoolRank: 2,
    isPromotedToPrelim: true,
    isFinalistSelected: false,
    submittedAt: '2026-09-04 15:15:00',
    createdAt: '2026-08-20 09:00:00',
    updatedAt: '2026-10-12 18:00:00',
    schoolAssignedExperts: [
      {
        expertId: 'exp-buaa-3',
        expertName: '周文博 研究员',
        expertUniversity: '北京航空航天大学',
        expertTitle: '空天信息安全实验室研究员',
        status: 'scored',
        scoresByDimension: { 'dim-app': 21, 'dim-innov': 20, 'dim-tech': 24, 'dim-doc': 18 },
        totalScore: 83,
        comment: '语音信道抗噪测试完整，推荐参与全国初赛角逐。',
        scoredAt: '2026-09-16 14:20:00',
      },
    ],
    prelimAssignedExperts: [
      {
        expertId: 'exp-hit-1',
        expertName: '高翔宇 教授',
        expertUniversity: '哈尔滨工业大学',
        expertTitle: '计算学部网络空间安全学院教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 20, 'dim-innov': 20, 'dim-tech': 23, 'dim-doc': 17 },
        totalScore: 80,
        comment: '工程原型可运行，但对新型扩散声码器的泛化能力略低于晋级线。',
        scoredAt: '2026-10-05 16:40:00',
      },
      {
        expertId: 'exp-pku-1',
        expertName: '孙启明 教授',
        expertUniversity: '北京大学',
        expertTitle: '计算机学院信息安全教授',
        status: 'scored',
        scoresByDimension: { 'dim-app': 19, 'dim-innov': 20, 'dim-tech': 24, 'dim-doc': 18 },
        totalScore: 81,
        comment: '端侧推理流畅，建议后续扩充多语种合成语料样本集。',
        scoredAt: '2026-10-06 11:10:00',
      },
    ],
  },
];

// ============================================================================
// 批量多赛事、多高校、全赛道、全状态作品赛丰富演示数据构造
// ============================================================================

type DimPreset = 'default' | 'openharmony' | 'cloudnative';

function makeExpertScoreRecord(
  expertId: string,
  totalScore: number | 'pending' | 'draft',
  dimPreset: DimPreset = 'default',
  comment = '作品技术方案严谨，工程原型演示效果良好，创新度突出。',
  scoredAt = '2026-10-26 15:30:00'
): WorksExpertScoreRecord {
  const exp =
    INITIAL_WORKS_EXPERTS.find((e) => e.id === expertId) || INITIAL_WORKS_EXPERTS[0];
  if (totalScore === 'pending') {
    return {
      expertId: exp.id,
      expertName: exp.name,
      expertUniversity: exp.university,
      expertTitle: exp.title,
      status: 'pending',
      scoresByDimension: {},
    };
  }
  if (totalScore === 'draft') {
    return {
      expertId: exp.id,
      expertName: exp.name,
      expertUniversity: exp.university,
      expertTitle: exp.title,
      status: 'pending',
      scoresByDimension: {},
      draftScoresByDimension:
        dimPreset === 'openharmony'
          ? { 'dim-oh-1': 31, 'dim-oh-2': 30 }
          : dimPreset === 'cloudnative'
          ? { 'dim-cn-1': 26, 'dim-cn-2': 22 }
          : { 'dim-app': 22, 'dim-innov': 22 },
      draftComment: '（暂存草稿）系统架构与演示录像完成度较高，待进一步核验代码包后给出最终分值。',
      draftSavedAt: scoredAt,
    };
  }
  let scoresByDimension: Record<string, number>;
  if (dimPreset === 'openharmony') {
    const s1 = Math.min(35, Math.round(totalScore * 0.35));
    const s2 = Math.min(35, Math.round(totalScore * 0.35));
    const s3 = Math.max(0, Math.min(30, totalScore - s1 - s2));
    scoresByDimension = { 'dim-oh-1': s1, 'dim-oh-2': s2, 'dim-oh-3': s3 };
  } else if (dimPreset === 'cloudnative') {
    const s1 = Math.min(30, Math.round(totalScore * 0.3));
    const s2 = Math.min(25, Math.round(totalScore * 0.25));
    const s3 = Math.min(25, Math.round(totalScore * 0.25));
    const s4 = Math.max(0, Math.min(20, totalScore - s1 - s2 - s3));
    scoresByDimension = { 'dim-cn-1': s1, 'dim-cn-2': s2, 'dim-cn-3': s3, 'dim-cn-4': s4 };
  } else {
    const s1 = Math.min(25, Math.round(totalScore * 0.25));
    const s2 = Math.min(25, Math.round(totalScore * 0.25));
    const s3 = Math.min(30, Math.round(totalScore * 0.3));
    const s4 = Math.max(0, Math.min(20, totalScore - s1 - s2 - s3));
    scoresByDimension = { 'dim-app': s1, 'dim-innov': s2, 'dim-tech': s3, 'dim-doc': s4 };
  }
  const actualSum = Object.values(scoresByDimension).reduce((a, b) => a + b, 0);
  return {
    expertId: exp.id,
    expertName: exp.name,
    expertUniversity: exp.university,
    expertTitle: exp.title,
    status: 'scored',
    scoresByDimension,
    totalScore: actualSum,
    comment,
    scoredAt,
  };
}

interface SeedTeamSpec {
  id: string;
  competitionId: string;
  competitionTitle: string;
  teamName: string;
  teamIntro: string;
  university: string;
  captainName: string;
  captainUsername: string;
  captainPhone: string;
  captainEmail: string;
  captainStudentId: string;
  captainDivisionDesc: string;
  mateName: string;
  mateUniversity?: string;
  mateUsername?: string;
  matePhone?: string;
  mateEmail?: string;
  mateConfirmStatus?: 'accepted' | 'pending';
  mateDivisionDesc: string;
  mate2Name?: string;
  mate2DivisionDesc?: string;
  advisorName?: string;
  trackType: WorksTrackType;
  propositionDirection?: string;
  freeTrackKeyword?: ExpertKeywordRow;
  workTitle: string;
  workSummary: string;
  workInnovation: string;
  status: WorksTeamStatus;
  rejectReason?: string;
  secretariatAuditStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  secretariatRejectReason?: string;
  schoolRank?: number;
  prelimRank?: number;
  schoolAssignedExperts?: WorksExpertScoreRecord[];
  prelimAssignedExperts?: WorksExpertScoreRecord[];
  hasFinalSupplements?: boolean;
  submittedAt?: string;
}

function buildSeedWorksTeam(spec: SeedTeamSpec): WorksTeamRecord {
  const slug = spec.id.replace(/[^a-z0-9]/gi, '').toLowerCase();
  const shortWork = spec.workTitle.split('：')[0] || spec.teamName;
  const submittedAt = spec.submittedAt || '2026-10-23 14:30:00';
  const members: WorksMemberItem[] = [
    {
      id: `${spec.id}-m1`,
      name: spec.mateName,
      phone: spec.matePhone || `139${String(Math.abs(spec.id.length * 7319 + 1029384)).slice(0, 8).padEnd(8, '1')}`,
      email: spec.mateEmail || `member1@${slug}.edu.cn`,
      university: spec.mateUniversity || spec.university,
      studentOrStaffId: `2023${String(Math.abs(spec.teamName.length * 913 + 10421)).slice(0, 6)}`,
      role: 'member',
      divisionDesc: spec.mateDivisionDesc,
      confirmStatus: spec.mateConfirmStatus || 'accepted',
    },
  ];
  if (spec.mate2Name) {
    members.push({
      id: `${spec.id}-m2`,
      name: spec.mate2Name,
      phone: `137${String(Math.abs(spec.id.length * 5913 + 2284910)).slice(0, 8).padEnd(8, '2')}`,
      email: `member2@${slug}.edu.cn`,
      university: spec.university,
      studentOrStaffId: `2023${String(Math.abs(spec.workTitle.length * 811 + 20513)).slice(0, 6)}`,
      role: 'member',
      divisionDesc: spec.mate2DivisionDesc || '负责测试评估与白皮书编写',
      confirmStatus: 'accepted',
    });
  }
  if (spec.advisorName) {
    members.push({
      id: `${spec.id}-adv`,
      name: spec.advisorName,
      phone: `136${String(Math.abs(spec.university.length * 4219 + 3019284)).slice(0, 8).padEnd(8, '6')}`,
      email: `advisor@${slug}.edu.cn`,
      university: spec.university,
      studentOrStaffId: `T2018${String(Math.abs(spec.advisorName.length * 317 + 102)).slice(0, 4)}`,
      role: 'advisor',
      confirmStatus: 'accepted',
    });
  }

  const attachments: WorksAttachmentItem[] = [
    {
      id: `${spec.id}-att1`,
      slot: 'techDoc',
      name: `${shortWork}_技术方案白皮书.pdf`,
      sizeBytes: 12400000,
      sizeLabel: '11.8 MB',
      ext: 'pdf',
      uploadedAt: submittedAt,
    },
    {
      id: `${spec.id}-att2`,
      slot: 'demoVideo',
      name: `${shortWork}_实机演示视频.mp4`,
      sizeBytes: 168000000,
      sizeLabel: '160.2 MB',
      ext: 'mp4',
      uploadedAt: submittedAt,
    },
    {
      id: `${spec.id}-att3`,
      slot: 'codePackage',
      name: `${shortWork.toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'source'}-v1.0.zip`,
      sizeBytes: 56000000,
      sizeLabel: '53.4 MB',
      ext: 'zip',
      uploadedAt: submittedAt,
    },
    {
      id: `${spec.id}-att4`,
      slot: 'supplement',
      name: `${shortWork}_系统总体安全架构图.png`,
      sizeBytes: 2150000,
      sizeLabel: '2.1 MB',
      ext: 'png',
      uploadedAt: submittedAt,
    },
  ];

  const finalSupplementAttachments: WorksAttachmentItem[] = [];

  const isSchoolApproved =
    spec.status !== 'draft' &&
    spec.status !== 'inviting' &&
    spec.status !== 'pending_review' &&
    spec.status !== 'rejected';
  const isPrelimOrAfter =
    spec.status === 'prelim_reviewing' ||
    spec.status === 'finalist' ||
    spec.status === 'eliminated';

  return {
    id: spec.id,
    competitionId: spec.competitionId,
    competitionTitle: spec.competitionTitle,
    teamName: spec.teamName,
    teamIntro: spec.teamIntro,
    university: spec.university,
    captainName: spec.captainName,
    captainUsername: spec.captainUsername,
    captainPhone: spec.captainPhone,
    captainEmail: spec.captainEmail,
    captainStudentId: spec.captainStudentId,
    captainDivisionDesc: spec.captainDivisionDesc,
    members,
    memberDivisionText: buildWorksDivisionSummaryText(
      spec.captainName,
      spec.captainDivisionDesc,
      members
    ),
    trackType: spec.trackType,
    propositionDirection:
      spec.trackType === '命题挑战赛' ? spec.propositionDirection : undefined,
    freeTrackKeyword:
      spec.trackType === '自由作品赛'
        ? spec.freeTrackKeyword || inferFreeTrackKeywordFromTitle(spec.workTitle, spec.workSummary)
        : undefined,
    workTitle: spec.workTitle,
    workSummary: spec.workSummary,
    workInnovation: spec.workInnovation,
    attachments,
    finalSupplementAttachments,
    versions:
      spec.status === 'draft' || spec.status === 'inviting'
        ? []
        : [
            {
              version: 'V1.0',
              submittedAt,
              summary: '首次提交作品技术白皮书、演示视频与源码包',
              fileCount: 3,
            },
          ],
    status: spec.status,
    rejectReason: spec.rejectReason,
    schoolAuditedAt: isSchoolApproved ? '2026-10-24 10:30:00' : undefined,
    advancementSubmittedAt:
      spec.status === 'pending_promotion' ||
      spec.status === 'not_promoted_prelim' ||
      isPrelimOrAfter
        ? '2026-10-25 18:00:00'
        : undefined,
    secretariatAuditStatus:
      spec.secretariatAuditStatus ??
      (spec.status === 'pending_promotion'
        ? 'pending'
        : isPrelimOrAfter
        ? 'approved'
        : 'none'),
    secretariatRejectReason: spec.secretariatRejectReason,
    secretariatAuditedAt: isPrelimOrAfter ? '2026-10-26 11:20:00' : undefined,
    submittedAt: spec.status === 'draft' || spec.status === 'inviting' ? undefined : submittedAt,
    createdAt: '2026-10-18 09:00:00',
    updatedAt: '2026-10-27 17:00:00',
    schoolAssignedExperts: spec.schoolAssignedExperts || [],
    prelimAssignedExperts: spec.prelimAssignedExperts || [],
    schoolRank: spec.schoolRank,
    prelimRank: spec.prelimRank,
    isPromotedToPrelim: isPrelimOrAfter ? true : spec.status === 'not_promoted_prelim' ? false : undefined,
    isFinalistSelected:
      spec.status === 'finalist' ? true : spec.status === 'eliminated' ? false : undefined,
  };
}

const ENRICHED_WORKS_TEAMS: WorksTeamRecord[] = [
  // ==========================================================================
  // 一、2026生成式大模型红蓝对抗与内生安全创新赛（comp-2026-llm-redteam，在办主赛）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-llm-bupt-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北邮鸿雁大模型审计组',
    teamIntro: '专注大模型API网关越权检测与多轮对话语义防火墙开发。',
    university: '北京邮电大学',
    captainName: '周致远',
    captainUsername: 'zhouzy_bupt',
    captainPhone: '13810451120',
    captainEmail: 'zhouzy@bupt.edu.cn',
    captainStudentId: '2023110218',
    captainDivisionDesc: '负责语义防火墙规则引擎与接口适配',
    mateName: '陈若曦',
    mateDivisionDesc: '负责对抗样本压力测试与前端可视化控制台',
    advisorName: '许建峰',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'PromptWAF：面向大模型应用接口的低延迟双向语义防火墙',
    workSummary: '基于规则引擎与轻量化 BERT 意图识别器拦截越狱提示词与敏感数据回显。',
    workInnovation: '毫秒级流式响应阻断，支持 OpenAI / DeepSeek 协议零改造代理。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-fudan-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '复旦光华自由探索小队',
    teamIntro: '聚焦多模态生成模型版权溯源与对抗鲁棒性增强。',
    university: '复旦大学',
    captainName: '陆文轩',
    captainUsername: 'luwx_fudan',
    captainPhone: '13916283301',
    captainEmail: 'luwx@fudan.edu.cn',
    captainStudentId: '22307130088',
    captainDivisionDesc: '负责跨模态特征绑定水印算法',
    mateName: '江雪莹',
    mateDivisionDesc: '负责水印鲁棒性评测基准构建',
    advisorName: '韩雪松',
    trackType: '自由作品赛',
    workTitle: 'AuraTrace：跨文本与图像的 AIGC 生成指纹协同追踪系统',
    workSummary: '通过对比学习将文本 Token 分布指纹与图像隐空间频域特征关联，提升跨媒介伪造溯源能力。',
    workInnovation: '抗转述改写与截图重拍双场景准确率保持 94.5% 以上。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-ustc-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '科大墨子智算安全战队',
    teamIntro: '研发端到端大模型安全微调与遗忘学习（Machine Unlearning）工具箱。',
    university: '中国科学技术大学',
    captainName: '程子昂',
    captainUsername: 'chengza_ustc',
    captainPhone: '13855102914',
    captainEmail: 'chengza@mail.ustc.edu.cn',
    captainStudentId: 'PB22061209',
    captainDivisionDesc: '负责敏感知识精准遗忘梯度算法',
    mateName: '方明轩',
    mateDivisionDesc: '负责通用能力保持度回归测评脚本',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'SafeUnlearn：面向垂直大模型的敏感记忆可控遗忘与对齐工具链',
    workSummary: '在无需全量重训的情况下精准擦除大模型记忆的个人隐私与危险知识参数子空间。',
    workInnovation: '遗忘成功率 97.2%，通用 MMLU 能力下降小于 0.6%。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-hust-rej',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '喻园智盾供应链实验室',
    teamIntro: '专注于开源 AI 框架依赖漏洞检测与镜像恶意载荷识别。',
    university: '华中科技大学',
    captainName: '吴俊杰',
    captainUsername: 'wujj_hust',
    captainPhone: '13971048821',
    captainEmail: 'wujj@hust.edu.cn',
    captainStudentId: 'U202215602',
    captainDivisionDesc: '负责 Python AI 库字节码静态扫描',
    mateName: '张语嫣',
    mateDivisionDesc: '负责沙箱动态行为监控模块',
    advisorName: '徐明辉',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'PyTorch-SupplyGuard：深度学习镜像恶意后门与依赖投毒检测系统',
    workSummary: '对 PyPI 生态及容器镜像中的 AI 训练依赖开展动静结合的后门扫描与 SBOM 清单生成。',
    workInnovation: '识别混淆后的模型权重反序列化执行链。',
    status: 'rejected',
    rejectReason: '上传的演示视频仅包含 PPT 静态翻页，缺少系统真实环境运行及漏洞检出实机操作演示，请补充实机录屏后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-xidian-rej',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '西电密码守望者队',
    teamIntro: '研究大模型密文推理与多方安全计算算子加速。',
    university: '西安电子科技大学',
    captainName: '梁晨阳',
    captainUsername: 'liangcy_xidian',
    captainPhone: '13991234410',
    captainEmail: 'liangcy@stu.xidian.edu.cn',
    captainStudentId: '22009200192',
    captainDivisionDesc: '负责密态矩阵乘法加速',
    mateName: '韩思远',
    mateDivisionDesc: '负责非线性激活函数近似电路设计',
    advisorName: '马宏宇',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'CipherLLM：基于同态加密的轻量化 Transformer 密态推理原型',
    workSummary: '支持云端服务器在完全密文状态下执行中小规模语言模型前向推理。',
    workInnovation: '批量打包优化使单 Token 密态推理延迟降低 38%。',
    status: 'rejected',
    rejectReason: '指导教师所属单位未完成本校教师认证，请确认指导教师已认证或更换为本校已认证教师后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-pku-school',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '未名湖智能体防御阵线',
    teamIntro: '专注大模型 Agent 工具调用权限边界验证与抗注入引擎。',
    university: '北京大学',
    captainName: '顾清朗',
    captainUsername: 'guql_pku',
    captainPhone: '13810588721',
    captainEmail: 'guql@pku.edu.cn',
    captainStudentId: '2200012910',
    captainDivisionDesc: '负责信息流控制策略引擎',
    mateName: '沈亦舟',
    mateDivisionDesc: '负责基准红队攻击集自动化测试',
    advisorName: '孙启明',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'FlowFence-Agent：基于动态信息流控制的 AI Agent 越权阻断网关',
    workSummary: '为多步骤智能体工作流建立不可信数据源污点标记，阻止外部文档劫持关键写入工具。',
    workInnovation: '形式化策略描述语言支持企业级零代码安全策略编排。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-pku-1', 94, 'default', '模型形式化边界清晰，具备很强的通用智能体落地潜力。'),
      makeExpertScoreRecord('exp-pku-2', 92, 'default', '实验基准覆盖全面，代码质量高。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-tsinghua-school',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '清华荷塘零信任推理队',
    teamIntro: '探索多租户大模型推理集群硬件级 TEE 隔离与防侧信道泄漏。',
    university: '清华大学',
    captainName: '叶景川',
    captainUsername: 'yejc_tsinghua',
    captainPhone: '13811442290',
    captainEmail: 'yejc@mails.tsinghua.edu.cn',
    captainStudentId: '2022011402',
    captainDivisionDesc: '负责 GPU TEE 内存加密调度',
    mateName: '林星宇',
    mateDivisionDesc: '负责推理延迟压测与可视化监控',
    advisorName: '王海涛',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'ConfInfer：基于机密计算的云原生大模型多租户隔离推理引擎',
    workSummary: '结合 Intel TDX 与 GPU 机密计算特性防止云平台管理员及恶意同宿租户窃取模型权重。',
    workInnovation: '异构显存加密通信损耗控制在 7.5% 以内。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 95, 'default', '机密计算与大模型推理结合深度极佳，性能损耗控制出色。'),
      makeExpertScoreRecord('exp-tsinghua-2', 88, 'default', '架构前沿，但对特定 GPU 驱动版本依赖较强，建议补充兼容说明。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-bupt-school',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北邮识诈智卫战队',
    teamIntro: '利用大模型识别社交工程杀猪盘与 AI 换脸钓鱼话术。',
    university: '北京邮电大学',
    captainName: '杨明哲',
    captainUsername: 'yangmz_bupt',
    captainPhone: '13810772139',
    captainEmail: 'yangmz@bupt.edu.cn',
    captainStudentId: '2023110841',
    captainDivisionDesc: '负责多轮诱导话术意图识别模型',
    mateName: '徐晓彤',
    mateDivisionDesc: '负责实时通话防骗提醒客户端插件',
    advisorName: '许建峰',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'AntiScam-LLM：面向 AI 合成语音与社交诱导话术的实时反诈拦截助手',
    workSummary: '实时分析通话转写文本与背景声纹特征，对冒充公检法及伪造亲友诈骗即时弹出强预警。',
    workInnovation: '端云协同毫秒级话术风险识别，已在高校防诈演练中投入试用。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-bupt-1', 87, 'default', '应用场景接地气，端侧提示交互流畅。'),
      makeExpertScoreRecord('exp-bupt-3', 'draft'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-school-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航蓝天自由创意安全组',
    teamIntro: '结合视觉语言模型（VLM）自动化发现移动应用隐私合规违规行为。',
    university: '北京航空航天大学',
    captainName: '唐宇辰',
    captainUsername: 'tangyc_buaa',
    captainPhone: '13810663412',
    captainEmail: 'tangyc@buaa.edu.cn',
    captainStudentId: '2023041205',
    captainDivisionDesc: '负责VLM界面点击引导遍历引擎',
    mateName: '李思齐',
    mateDivisionDesc: '负责网络流量敏感字段对齐检测',
    trackType: '自由作品赛',
    workTitle: 'VLM-PrivacyCheck：基于多模态大模型引导的移动应用隐蔽窃密自动化审计系统',
    workSummary: '利用多模态大模型理解 APP UI 语义，对比隐私政策声明与实际外传敏感权限调用链。',
    workInnovation: '自动发现隐藏在弹窗深处的违规 SDK 静默收集行为。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-sjtu-school-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '交大徐汇大模型内生防护组',
    teamIntro: '围绕长上下文大模型的隐藏提示词注入开展轻量化实时检测。',
    university: '上海交通大学',
    captainName: '周子昂',
    captainUsername: 'zhouza_sjtu',
    captainPhone: '13917556102',
    captainEmail: 'zhouza@sjtu.edu.cn',
    captainStudentId: '522031910308',
    captainDivisionDesc: '负责注意力异常分布检测模块',
    mateName: '韩沐辰',
    mateDivisionDesc: '负责推理侧零侵入旁路拦截插件',
    advisorName: '吴建华',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'AttnGuard：基于注意力熵变特征的大模型隐藏提示注入实时拦截插件',
    workSummary: '在推理侧实时追踪 Transformer 中间层注意力权重偏移，毫秒级识别跨文档间接注入。',
    workInnovation: '无需重训基座模型，支持主流开源框架即插即用。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-whu-school-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '武大珞珈可信水印安全队',
    teamIntro: '专注于生成式代码与文本水印鲁棒性及溯源取证研究。',
    university: '武汉大学',
    captainName: '蔡俊杰',
    captainUsername: 'caijj_whu',
    captainPhone: '13554120987',
    captainEmail: 'caijj@whu.edu.cn',
    captainStudentId: '2022302180765',
    captainDivisionDesc: '负责语义等价改写抗干扰水印嵌入算法',
    mateName: '邓思语',
    mateDivisionDesc: '负责代码 AST 级水印提取与司法取证报告生成',
    advisorName: '张建忠',
    trackType: '自由作品赛',
    workTitle: 'CodeMark-Guard：抗改写与跨语言迁移的大模型生成代码可信水印溯源系统',
    workSummary: '结合控制流图与变量命名同义嵌入，实现经大模型重构后仍可稳定检测的生成代码数字水印。',
    workInnovation: '在 40% 代码混淆改写下仍保持 94% 以上的溯源准确率。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-ustc-promo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '中科大瀚海红队先驱',
    teamIntro: '专注于大模型自动越狱演化算法与安全护栏鲁棒性测评。',
    university: '中国科学技术大学',
    captainName: '高志远',
    captainUsername: 'gaozy_ustc',
    captainPhone: '13855188201',
    captainEmail: 'gaozy@mail.ustc.edu.cn',
    captainStudentId: 'PB22061388',
    captainDivisionDesc: '负责树状博弈越狱搜索框架',
    mateName: '王梓涵',
    mateDivisionDesc: '负责主流闭源/开源模型并发压测平台',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'TreeJailbreak：多策略协同演化的大模型自动化红队渗透评测平台',
    workSummary: '综合角色扮演、编码绕过与多语种语义迁移自动挖掘基座模型安全对齐盲区。',
    workInnovation: '平均 4 轮交互即可自动化定位隐蔽策略冲突漏洞。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-ustc-1', 93, 'default', '自动化红队评测指标科学，校内选拔排名第一。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-uestc-promo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '成电银杏车载语音防御队',
    teamIntro: '面向智能座舱车载语音大模型指令劫持防御的工程实现。',
    university: '电子科技大学',
    captainName: '刘天佑',
    captainUsername: 'liuty_uestc',
    captainPhone: '13980012931',
    captainEmail: 'liuty@std.uestc.edu.cn',
    captainStudentId: '202309090122',
    captainDivisionDesc: '负责超声不可听注入滤波与座舱鉴权',
    mateName: '赵佳琪',
    mateDivisionDesc: '负责CAN指令安全二次校验网关',
    advisorName: '李振华',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'CabinGuard-VLM：智能汽车车载多模态语音大模型防劫持安全中间件',
    workSummary: '防范车外超声注入、广告牌视觉提示词注入触发车辆控车 API 越权执行。',
    workInnovation: '真实实车语音台架实测拦截率达 99.3%。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-1', 91, 'default', '车载多模态注入防护切中前沿需求。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-hit-notpromo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '工大丁香固件智审组',
    teamIntro: '使用大模型辅助理解嵌入式固件反编译伪代码中的逻辑漏洞。',
    university: '哈尔滨工业大学',
    captainName: '孙浩天',
    captainUsername: 'sunht_hit',
    captainPhone: '13845129011',
    captainEmail: 'sunht@stu.hit.edu.cn',
    captainStudentId: '2022110421',
    captainDivisionDesc: '负责反编译控制流图语义切片',
    mateName: '韩冰雪',
    mateDivisionDesc: '负责污染源-汇聚点自动化路径验证',
    advisorName: '高翔宇',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'FirmLLM-Audit：面向 ARM/MIPS 嵌入式固件的语义漏洞协同审计插件',
    workSummary: '辅助安全人员在无符号表固件镜像中快速定位认证绕过与命令注入缺陷。',
    workInnovation: 'IDA/Ghidra 双插件集成支持。',
    status: 'not_promoted_prelim',
    schoolRank: 3,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-hit-1', 79, 'default', '实用性不错，但校内推荐名额受限未能晋级。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-nju-notpromo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '南大南雍智码守护组',
    teamIntro: '检测大模型代码生成助手诱导输出的隐蔽安全漏洞与投毒片段。',
    university: '南京大学',
    captainName: '周雨泽',
    captainUsername: 'zhouyz_nju',
    captainPhone: '13913882011',
    captainEmail: 'zhouyz@smail.nju.edu.cn',
    captainStudentId: '221250091',
    captainDivisionDesc: '负责代码补全AST实时污点检查',
    mateName: '陈嘉怡',
    mateDivisionDesc: '负责 VSCode 插件开发与基准评估',
    advisorName: '程宇航',
    trackType: '自由作品赛',
    workTitle: 'CodeGen-Shield：IDE 代码大模型实时安全缺陷拦截与自动修复伴侣',
    workSummary: '实时审计 Copilot 类工具生成代码中的 SQL 注入、硬编码密钥与不安全反序列化风险。',
    workInnovation: '不阻塞编码流式补全的后台毫秒级修复建议生成。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-nju-1', 81, 'default', 'IDE 集成度好，期待进一步打磨跨文件分析能力。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-pku-prelim',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北大博雅对齐防御战队',
    teamIntro: '专注于多语言长上下文越狱防御与注意力头安全归因分析。',
    university: '北京大学',
    captainName: '林致远',
    captainUsername: 'linzy_pku',
    captainPhone: '13810112233',
    captainEmail: 'linzy@pku.edu.cn',
    captainStudentId: '2200013012',
    captainDivisionDesc: '负责注意力异常头定位与推理期干预',
    mateName: '苏婉清',
    mateDivisionDesc: '负责低资源语种越狱数据集评测',
    advisorName: '孙启明',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'AttnGuard：基于多头注意力安全神经元校准的零样本防越狱护栏',
    workSummary: '在推理前向阶段动态抑制诱发有害输出的特定注意力头激活，彻底阻断翻译绕过与编码越狱。',
    workInnovation: '无需额外安全微调即可适配 7B~72B 主流开源大模型。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 94, 'default', '机理分析深刻，跨语种零样本防御结果非常优异。'),
      makeExpertScoreRecord('exp-zju-1', 93, 'default', '轻量化推理介入思路新颖，代码复现顺利。'),
      makeExpertScoreRecord('exp-buaa-1', 93, 'default', '兼具学术创新性与工程部署价值，重点推荐。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-zju-prelim-4exp',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '浙大求是隐私对齐实验室',
    teamIntro: '构建兼容多模态输入的大模型联邦对齐与防逆向提取服务框架。',
    university: '浙江大学',
    captainName: '沈嘉诚',
    captainUsername: 'shenjc_zju',
    captainPhone: '13758221094',
    captainEmail: 'shenjc@zju.edu.cn',
    captainStudentId: '3220104411',
    captainDivisionDesc: '负责联邦安全对齐算法设计',
    mateName: '许若琳',
    mateDivisionDesc: '负责API防模型窃取检测网关',
    advisorName: '顾清源',
    trackType: '自由作品赛',
    workTitle: 'FedAlign-Guard：面向分布式大模型微调的安全对齐与防模型窃取网关',
    workSummary: '结合扰动响应与联邦安全聚合，防范恶意客户通过高频 API 查询窃取微调行业知识。',
    workInnovation: '4 位初赛专家已全部完成评分（自动触发去最高最低分规则）。',
    status: 'prelim_reviewing',
    schoolRank: 2,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 95, 'default', '联邦安全对齐结合 API 防窃取网关思路完整。'),
      makeExpertScoreRecord('exp-pku-1', 92, 'default', '工程可信度高，测试数据详实。'),
      makeExpertScoreRecord('exp-sjtu-1', 91, 'default', '系统封装清晰，具备直接商业化试点条件。'),
      makeExpertScoreRecord('exp-hit-1', 88, 'default', '性能基准测试充分，建议精简通信协议栈。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-fudan-prelim-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '复旦卿云密态知识战队',
    teamIntro: '专注行业大模型知识库检索密态脱敏与敏感实体重构防护。',
    university: '复旦大学',
    captainName: '范子墨',
    captainUsername: 'fanzm_fudan',
    captainPhone: '13916550912',
    captainEmail: 'fanzm@fudan.edu.cn',
    captainStudentId: '22307130199',
    captainDivisionDesc: '负责向量检索密文保序映射算法',
    mateName: '周思涵',
    mateDivisionDesc: '负责医疗金融知识库测试验证',
    advisorName: '谢文博',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'EncRAG：支持密态近似检索与防逆向重建的企业大模型知识库安全底座',
    workSummary: '对入库文档向量进行可逆局部敏感哈希加噪，防止向量数据库泄漏后被逆向还原原始语料。',
    workInnovation: '召回率损失不足 1.8%，抗向量反演攻击成功率超过 99%。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航星河提示词防线队',
    teamIntro: '专注企业级多模态大模型工具调用越权拦截与异常语义追踪。',
    university: '北京航空航天大学',
    captainName: '许浩然',
    captainUsername: 'xuhr_buaa',
    captainPhone: '13810229841',
    captainEmail: 'xuhr@buaa.edu.cn',
    captainStudentId: '2023041812',
    captainDivisionDesc: '负责语义意图检测引擎与网关代理',
    mateName: '郭思琪',
    mateDivisionDesc: '负责多轮越狱测试数据集与监控看板',
    advisorName: '陈建国',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'IntentFirewall：多模态智能体工具链实时意图合规防火墙',
    workSummary: '基于轻量语义校验模型对 Agent 发出的每一条高危函数调用进行上下文意图二次核验。',
    workInnovation: '实现低于 18ms 的流式代理拦截，有效抵御间接提示注入劫持。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-seu-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '东大六朝隐私守护者',
    teamIntro: '面向金融大模型的合规语料清洗与数据投毒实时检测框架。',
    university: '东南大学',
    captainName: '沈浩轩',
    captainUsername: 'shenhx_seu',
    captainPhone: '13951884012',
    captainEmail: 'shenhx@seu.edu.cn',
    captainStudentId: '213221904',
    captainDivisionDesc: '负责语料投毒异常梯度探测算法',
    mateName: '林语桐',
    mateDivisionDesc: '负责银行领域敏感实体脱敏模块',
    advisorName: '程明哲',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'DataClean-LLM：面向垂直行业大模型微调语料的后门与投毒清洗平台',
    workSummary: '通过对比激活分布特征与困惑度异常检测，自动剔除隐蔽触发词污染样本。',
    workInnovation: '对干净标签后门样本检出率达 96.4%，误杀率低于 0.8%。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-rej',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航凌云微内核审计组',
    teamIntro: '利用大语言模型辅助完成驱动层内存越界漏洞自动化定位。',
    university: '北京航空航天大学',
    captainName: '杜子墨',
    captainUsername: 'duzm_buaa',
    captainPhone: '13810553209',
    captainEmail: 'duzm@buaa.edu.cn',
    captainStudentId: '2023041990',
    captainDivisionDesc: '负责内核控制流语义摘要生成',
    mateName: '陈梓涵',
    mateDivisionDesc: '负责模糊测试种子变异插件',
    advisorName: '赵振宇',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'KerneLLM-Fuzz：结合大模型语义理解的内核接口定向模糊测试引擎',
    workSummary: '从驱动源码自动提取 ioctl 参数约束并引导模糊器突破深层条件分支。',
    workInnovation: '覆盖率相比传统基线提升 41%，但初版源码包缺少编译脚本。',
    status: 'rejected',
    rejectReason: '提交源码压缩包内缺少 Makefile 与环境依赖清单，无法完成基础复现核验，请补充完整后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-nuaa-secrej',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '南航御风无人机智算安全队',
    teamIntro: '专注无人系统端侧轻量化大模型的抗欺骗控制指令防护。',
    university: '南京航空航天大学',
    captainName: '顾明远',
    captainUsername: 'gumy_nuaa',
    captainPhone: '13951903321',
    captainEmail: 'gumy@nuaa.edu.cn',
    captainStudentId: '162210412',
    captainDivisionDesc: '负责视觉导航模型抗对抗扰动模块',
    mateName: '谢清怡',
    mateDivisionDesc: '负责飞控指令安全校验沙箱',
    advisorName: '张建伟',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'AeroGuard-LLM：无人集群端侧视觉语言导航抗劫持安全底座',
    workSummary: '在机载边缘计算单元部署实时对抗补丁检测与指令语义围栏。',
    workInnovation: '满足机载低功耗端侧 30FPS 实时校验要求。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '该校申报批次附件中的校赛成绩单缺少校级竞赛办盖章页，请补齐盖章扫描件后重新申报。',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-nju-1', 90, 'default', '无人系统结合场景扎实，系统完整。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-notpromo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航启明供应链分析小队',
    teamIntro: '自动分析开源大模型权重仓库与第三方推理组件风险清单。',
    university: '北京航空航天大学',
    captainName: '宋知行',
    captainUsername: 'songzx_buaa',
    captainPhone: '13810891124',
    captainEmail: 'songzx@buaa.edu.cn',
    captainStudentId: '2023042108',
    captainDivisionDesc: '负责模型仓库依赖图构建',
    mateName: '韩雨桐',
    mateDivisionDesc: '负责SBOM可视化报告导出',
    advisorName: '刘思远',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'ModelBOM-Tracker：面向 HuggingFace 生态的开源大模型组件溯源工具',
    workSummary: '一键生成大模型推理栈从 CUDA 驱动到量化插件的全链路 SBOM 安全报告。',
    workInnovation: '已支持 140 余种常见推理引擎组件指纹匹配，因校赛推荐名额限制遗憾止步校赛。',
    status: 'not_promoted_prelim',
    schoolRank: 5,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-2', 82, 'default', 'SBOM 组件识别齐全，建议继续增强动态恶意权重分析模块。'),
      makeExpertScoreRecord('exp-buaa-5', 80, 'default', '工程实用性较好，创新深度略弱于晋级组作品。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航凌霄大模型内生免疫队',
    teamIntro: '致力于大语言模型隐藏层表示空间越狱表征实时净化与动态免疫机制。',
    university: '北京航空航天大学',
    captainName: '周致博',
    captainUsername: 'zhouzb_buaa',
    captainPhone: '13810992201',
    captainEmail: 'zhouzb@buaa.edu.cn',
    captainStudentId: '2022040815',
    captainDivisionDesc: '负责隐空间有害方向正交投影算法',
    mateName: '林若涵',
    mateDivisionDesc: '负责多模型适配推理内核加速',
    mate2Name: '徐景阳',
    mate2DivisionDesc: '负责自动化红队测试基准与可视化展台',
    advisorName: '郑国华',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'ImmuneVec：基于隐空间表征动态净化的生成式大模型内生安全免疫系统',
    workSummary: '在推理前向传播中间层实时监测并正交消除恶意诱导特征向量，从机理层面消除越狱与有害生成风险。',
    workInnovation: '无需修改原模型权重即可实现即插即用级安全加固，在多个红队基准上防御率达 99.1%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 1,
    hasFinalSupplements: true,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 96, 'default', '理论深度与工程落地兼备，校内一致推举头名晋级。'),
      makeExpertScoreRecord('exp-buaa-4', 95, 'default', '隐空间实时免疫思路极具原创性。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 96, 'default', '机理级安全防御范式，通用性与低损耗表现突出。'),
      makeExpertScoreRecord('exp-pku-1', 95, 'default', '对比实验严密，工程集成完成度极高。'),
      makeExpertScoreRecord('exp-zju-1', 95, 'default', '兼具高水平科研价值与产业部署前景，推荐全国总决赛特等奖竞争。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-tsinghua-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '清华水木可信推理联盟',
    teamIntro: '结合零知识证明与 GPU 机密计算构建可验证的大模型推理服务体系。',
    university: '清华大学',
    captainName: '陈明轩',
    captainUsername: 'chenmx_tsinghua',
    captainPhone: '13811904412',
    captainEmail: 'chenmx@mails.tsinghua.edu.cn',
    captainStudentId: '2022010311',
    captainDivisionDesc: '负责 zkML 抽样证明与 GPU TEE 调度',
    mateName: '赵思澄',
    mateDivisionDesc: '负责云原生微服务编排与验证客户端',
    advisorName: '王海涛',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'ZK-ConfLLM：支持零知识结果可验证的机密计算大模型推理平台',
    workSummary: '确保云端大模型严格按照声明权重版本和安全护栏执行推理，同时保护模型知识产权与用户提示隐私。',
    workInnovation: '抽样零知识验证结合硬件可信执行环境，端到端开销降低至传统方案的 1/12。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 95, 'default', '体系结构扎实，紧扣云原生零信任核心难题。'),
      makeExpertScoreRecord('exp-tsinghua-3', 94, 'default', '可验证性设计严密。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 95, 'default', '可信推理验证框架设计成熟，实验可复现。'),
      makeExpertScoreRecord('exp-sjtu-1', 94, 'default', '性能数据具有说服力，展示效果流畅。'),
      makeExpertScoreRecord('exp-ustc-1', 93, 'default', '具备良好的云平台适配能力。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-pku-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北大燕园智能体沙箱实验室',
    teamIntro: '打造面向复杂多工具协同 AI Agent 的细粒度权限沙箱与语义审计框架。',
    university: '北京大学',
    captainName: '唐嘉译',
    captainUsername: 'tangjy_pku',
    captainPhone: '13810778823',
    captainEmail: 'tangjy@pku.edu.cn',
    captainStudentId: '2200011890',
    captainDivisionDesc: '负责能力令牌鉴权与动态策略合成',
    mateName: '许清扬',
    mateDivisionDesc: '负责跨应用数据流追踪监控',
    advisorName: '孙启明',
    trackType: '自由作品赛',
    workTitle: 'CapSandbox：面向 MCP 多智能体生态的细粒度动态权限隔离微沙箱',
    workSummary: '拦截第三方插件或外部检索文档挟持智能体执行越权读写、外泄凭据等恶意链式操作。',
    workInnovation: '首次将能力安全模型（Capability-Based Security）引入大模型 Agent 执行流。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 3,
    hasFinalSupplements: true,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-pku-1', 94, 'default', '自由作品选题切中 Agent 安全最前沿痛点。'),
      makeExpertScoreRecord('exp-pku-2', 93, 'default', '原型架构清晰，演示案例丰富。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-3', 94, 'default', '微沙箱隔离粒度精细，覆盖多种真实越权攻击。'),
      makeExpertScoreRecord('exp-fudan-1', 93, 'default', '工程完成度高，文档规范。'),
      makeExpertScoreRecord('exp-buaa-2', 92, 'default', '对 MCP 协议安全具有很高参考价值。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-zju-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '浙大启真密态知识库战队',
    teamIntro: '围绕政企大模型 RAG 检索场景提供全生命周期密态索引与差分隐私问答防护。',
    university: '浙江大学',
    captainName: '陆子昂',
    captainUsername: 'luza_zju',
    captainPhone: '13758901234',
    captainEmail: 'luza@zju.edu.cn',
    captainStudentId: '3220102819',
    captainDivisionDesc: '负责密态向量检索与权限过滤内核',
    mateName: '吴婉婷',
    mateDivisionDesc: '负责知识切片审计与隐私预算管控',
    advisorName: '顾清源',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'PrivRAG-Core：支持行级细粒度鉴权与抗重建攻击的企业级密态知识库引擎',
    workSummary: '解决多部门共用企业知识库时因向量近似召回导致的跨密级信息泄漏与语料反演攻击。',
    workInnovation: '向量空间不可逆扰动结合前置权限位图过滤，查询延迟增加不超过 4ms。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 4,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-zju-1', 93, 'default', '密态检索精度与开销平衡得非常理想。'),
      makeExpertScoreRecord('exp-zju-2', 92, 'default', '具备极强的行业合规落地意义。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-whu-1', 93, 'default', '隐私预算分配合理，有效防御成员推理与重建攻击。'),
      makeExpertScoreRecord('exp-ustc-1', 92, 'default', '系统功能完善，性能压测报告完整。'),
      makeExpertScoreRecord('exp-fudan-2', 92, 'default', '创新点清晰，推荐晋级全国总决赛。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-sjtu-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '交大致远模型供应链卫士',
    teamIntro: '专注于深度学习模型权重文件恶意载荷扫描与开源生态可信验证。',
    university: '上海交通大学',
    captainName: '黄家明',
    captainUsername: 'huangjm_sjtu',
    captainPhone: '13917223344',
    captainEmail: 'huangjm@sjtu.edu.cn',
    captainStudentId: '522030910212',
    captainDivisionDesc: '负责 Pickle/Safetensors 静态符号解析',
    mateName: '朱雨萱',
    mateDivisionDesc: '负责神经网络神经元触发器逆向检测',
    advisorName: '吴建华',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'WeightInspector：全栈深度学习模型仓库恶意载荷与后门神经通路扫描平台',
    workSummary: '自动化识别开源模型分发环节中的反序列化命令执行、隐写恶意脚本与权重触发后门。',
    workInnovation: '支持千万级参数规模模型的秒级静态安全体检与可信数字签名认证。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 5,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-1', 93, 'default', '针对 AI 供应链真实威胁构建了完整扫描流水线。'),
      makeExpertScoreRecord('exp-sjtu-2', 91, 'default', '静态加动态扫描结合紧密度高。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-2', 92, 'default', '覆盖 Safetensors 与 Pickle 多种变种绕过方式。'),
      makeExpertScoreRecord('exp-hust-1', 91, 'default', '误报率低，已集成 CI/CD 示范工作流。'),
      makeExpertScoreRecord('exp-xidian-1', 91, 'default', '工具链打磨成熟。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-hit-finalist',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '哈工大规格抗量子推理战队',
    teamIntro: '结合后量子签名算法保护分布式大模型微调与参数更新传输安全。',
    university: '哈尔滨工业大学',
    captainName: '王天宇',
    captainUsername: 'wangty_hit',
    captainPhone: '13845009123',
    captainEmail: 'wangty@stu.hit.edu.cn',
    captainStudentId: '2022110923',
    captainDivisionDesc: '负责 ML-DSA/Kyber 硬件指令集加速',
    mateName: '孙雅楠',
    mateDivisionDesc: '负责分布式 LoRA 梯度聚合防投毒验证',
    advisorName: '高翔宇',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'PQ-FedLLM：基于抗量子签名与零信任通道的分布式大模型安全协同微调框架',
    workSummary: '在跨机构大模型联合微调中引入后量子密码认证与抗拜占庭投毒梯度聚合协议。',
    workInnovation: '抗量子签名验证吞吐提升 2.7 倍，有效抵御长期存储后解密风险。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 6,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-hit-1', 91, 'default', '抗量子协议与分布式大模型场景结合紧密。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 91, 'default', '密码算法工程优化充分。'),
      makeExpertScoreRecord('exp-xidian-2', 90, 'default', '抗投毒聚合协议具备理论证明支撑。'),
      makeExpertScoreRecord('exp-ustc-1', 90, 'default', '完成度较高，准予晋级总决赛。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-buaa-eliminated',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航苍穹深度伪造溯源队',
    teamIntro: '专注于生成式视频换脸实时检测与传播链数字水印取证。',
    university: '北京航空航天大学',
    captainName: '林致远',
    captainUsername: 'linzy_buaa_fin',
    captainPhone: '13810334455',
    captainEmail: 'linzy@buaa.edu.cn',
    captainStudentId: '2023041102',
    captainDivisionDesc: '负责频域伪造特征提取模型',
    mateName: '叶心怡',
    mateDivisionDesc: '负责音画同步一致性核验插件',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'DeepTrace-AV：面向生成式实时音视频通话的反诈伪造识别与溯源插件',
    workSummary: '针对视频会议和社交语音通话场景进行轻量化伪造痕迹实时监测与告警。',
    workInnovation: '初赛盲评均分位列同类前列，因决赛名额限制惜败止步初赛。',
    status: 'eliminated',
    schoolRank: 2,
    prelimRank: 9,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-3', 89, 'default', '反诈实用性强，推理帧率满足实时需求。'),
      makeExpertScoreRecord('exp-buaa-1', 88, 'default', '音画一致性检测指标较为稳健。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-2', 84, 'default', '实时检测场景明确，但面对最新扩散视频压缩鲁棒性仍可加强。'),
      makeExpertScoreRecord('exp-fudan-1', 83, 'default', '界面演示完整，创新度略逊于晋级组头部作品。'),
      makeExpertScoreRecord('exp-bupt-1', 83, 'default', '建议补充极端低码率条件下的消融实验。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-whu-eliminated',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '武大樱顶提示词攻防演练队',
    teamIntro: '构建多语言自动化对抗提示样本库与护栏鲁棒性压测基准。',
    university: '武汉大学',
    captainName: '高启铭',
    captainUsername: 'gaoqm_whu',
    captainPhone: '13971228831',
    captainEmail: 'gaoqm@whu.edu.cn',
    captainStudentId: '2022302180112',
    captainDivisionDesc: '负责跨语言对抗变换算子设计',
    mateName: '罗思琪',
    mateDivisionDesc: '负责评测自动化报告引擎',
    advisorName: '张建忠',
    trackType: '自由作品赛',
    workTitle: 'MultiJail-Bench：跨语种生成式大模型越狱攻防自动化基准测评系统',
    workSummary: '支持 18 种语言混合编码变体自动化构造与主流开源防御护栏对抗压测。',
    workInnovation: '样本自动化覆盖广，但防御加固闭环模块尚处于原型阶段。',
    status: 'eliminated',
    schoolRank: 2,
    prelimRank: 10,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-whu-1', 87, 'default', '数据集构造细致，具有研究参考意义。'),
      makeExpertScoreRecord('exp-whu-2', 86, 'default', '建议增强自动化修复能力。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 82, 'default', '评测维度全面，但缺少系统性主动防御技术创新。'),
      makeExpertScoreRecord('exp-zju-2', 81, 'default', '工具封装尚可，整体偏向测试数据集汇总。'),
      makeExpertScoreRecord('exp-nju-1', 80, 'default', '惜败于决赛名额，建议继续深化防护闭环。'),
    ],
  }),
  // ---- 补充多状态校内选拔与晋级申报示例数据（未申报、已提交、已驳回、已撤回、已通过） ----
  // 1) 未进行晋级申报的学校队伍：复旦大学（1支已评分 + 1支未分配）、中山大学（1支已评分 + 1支未分配）、天津大学（2支未分配无打分记录）
  buildSeedWorksTeam({
    id: 'wteam-llm-fudan-school-scored',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '复旦光华对齐评测团队',
    teamIntro: '围绕长上下文大模型幻觉与越狱检测提供可解释神经元归因工具。',
    university: '复旦大学',
    captainName: '顾明远',
    captainUsername: 'gumy_fudan',
    captainPhone: '13916014421',
    captainEmail: 'gumy@fudan.edu.cn',
    captainStudentId: '22307130310',
    captainDivisionDesc: '负责隐层归因算法与实验验证',
    mateName: '谢思琪',
    mateDivisionDesc: '负责多模型评测面板与报告导出',
    advisorName: '韩雪松',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'NeuronLens：基于可解释归因的大模型对齐脆弱点定位系统',
    workSummary: '精准定位诱发大模型安全退化的关键 MLP 神经元群并给出最小微调修补方案。',
    workInnovation: '无需全量参数重训即可修复 96% 以上多轮越狱绕过路径。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-fudan-1', 91, 'default', '归因分析视角清晰，微调修复代价极低。'),
      makeExpertScoreRecord('exp-fudan-2', 89, 'default', '实验对比充分，具备晋级潜力。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-fudan-school-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '复旦江湾零信任自由探索队',
    teamIntro: '构建兼容自主算力底座的大模型推理沙箱隔离插件。',
    university: '复旦大学',
    captainName: '唐嘉宁',
    captainUsername: 'tangjn_fudan',
    captainPhone: '13916882210',
    captainEmail: 'tangjn@fudan.edu.cn',
    captainStudentId: '22307130412',
    captainDivisionDesc: '负责沙箱隔离内核模块开发',
    mateName: '宋宇翔',
    mateDivisionDesc: '负责接口兼容性测试',
    advisorName: '吴志强',
    trackType: '自由作品赛',
    workTitle: 'InferBox：面向企业本地化推理集群的多租户零信任隔离网关',
    workSummary: '实现推理显存与上下文缓存的硬件级隔离，防止跨租户侧信道泄露。',
    workInnovation: '显存隔离额外时延低于 3%。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-sysu-school-scored',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '中大康乐园反诈智盾队',
    teamIntro: '聚焦粤港澳大湾区方言合成语音与多模态虚假客服诈骗检测。',
    university: '中山大学',
    captainName: '陈梓睿',
    captainUsername: 'chenzr_sysu',
    captainPhone: '13922115508',
    captainEmail: 'chenzr@mail2.sysu.edu.cn',
    captainStudentId: '22331048',
    captainDivisionDesc: '负责方言声纹对抗检测模型研发',
    mateName: '林佩瑶',
    mateDivisionDesc: '负责多模态话术风险识别前端',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'DialectShield：融合方言声纹与大模型推理的实时涉诈拦截平台',
    workSummary: '针对方言克隆语音与 AI 换脸实时客服诈骗提供低延迟端侧预警拦截。',
    workInnovation: '覆盖 7 种主流方言区声学防伪特征库。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sysu-1', 88, 'default', '方言反诈切入点很有特色，实测准确率表现良好。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-sysu-school-unassigned',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '中大珠海数据隐私探索组',
    teamIntro: '研发大模型训练语料个人敏感信息自动遗忘与合规擦除工具。',
    university: '中山大学',
    captainName: '梁宇轩',
    captainUsername: 'liangyx_sysu',
    captainPhone: '13922448871',
    captainEmail: 'liangyx@mail2.sysu.edu.cn',
    captainStudentId: '22331129',
    captainDivisionDesc: '负责精确梯度遗忘算法设计',
    mateName: '何若曦',
    mateDivisionDesc: '负责隐私泄露风险评估模块',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'UnlearnGuard：面向合规撤回请求的大模型定向遗忘安全工具箱',
    workSummary: '支持在不影响通用能力的前提下精准擦除已训练语料中的特定隐私记录。',
    workInnovation: '定向遗忘后成员推理攻击成功率下降至随机猜测水平。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-tju-school-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '天大北洋协议安全先锋队',
    teamIntro: '面向工业控制协议与大模型协同编排的安全护栏研发。',
    university: '天津大学',
    captainName: '赵晨旭',
    captainUsername: 'zhaocx_tju',
    captainPhone: '13820117731',
    captainEmail: 'zhaocx@tju.edu.cn',
    captainStudentId: '3022244108',
    captainDivisionDesc: '负责工控指令白名单语法约束引擎',
    mateName: '王思宇',
    mateDivisionDesc: '负责虚拟PLC联调测试',
    advisorName: '张立',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'ICS-PromptGuard：工业智能体控制指令语法约束与防误操安全网关',
    workSummary: '确保大模型辅助生成的工控设备调度指令严格落在物理安全边界内。',
    workInnovation: '尚未分配校内专家评分，可直接按默认顺序统一纳入晋级推荐。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-tju-school-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '天大卫津湖自主创意组',
    teamIntro: '专注于智能合约与 Web3 应用的大模型审计沙箱。',
    university: '天津大学',
    captainName: '周雨桐',
    captainUsername: 'zhouyt_tju',
    captainPhone: '13820193345',
    captainEmail: 'zhouyt@tju.edu.cn',
    captainStudentId: '3022244219',
    captainDivisionDesc: '负责多路径符号验证',
    mateName: '李子涵',
    mateDivisionDesc: '负责交互界面开发',
    advisorName: '张立',
    trackType: '自由作品赛',
    workTitle: 'WebAudit-AI：面向微服务 API 逻辑越权的自动化漏洞验证平台',
    workSummary: '结合调用链分析与大模型推理自动生成跨权限测试验证用例。',
    workInnovation: '轻量化 Docker 一键部署。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),

  // 2) 已提交（待秘书处初审）的学校队伍：西安电子科技大学（含2支申报晋级 + 1支未晋级）
  buildSeedWorksTeam({
    id: 'wteam-llm-xidian-promo-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '西电终南抗量子密码战队',
    teamIntro: '专注后量子同态加密赋能大模型隐私推理加速实现。',
    university: '西安电子科技大学',
    captainName: '马子墨',
    captainUsername: 'mazm_xidian',
    captainPhone: '13991124401',
    captainEmail: 'mazm@stu.xidian.edu.cn',
    captainStudentId: '22009200311',
    captainDivisionDesc: '负责格基密态矩阵乘法加速内核',
    mateName: '胡若琳',
    mateDivisionDesc: '负责推理精度评估与演示平台',
    advisorName: '马宏宇',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'PQ-CryptInfer：基于格基全同态与 NTT 硬件加速的大模型密态推理系统',
    workSummary: '支持客户端提示词全程密态提交、云端密态推理并返回，服务端无法窥探敏感文本。',
    workInnovation: '自研 GPU NTT 加速算子将密态推理耗时降低 3.8 倍。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-1', 94, 'default', '密码算法硬件加速功底扎实，校内评选名列第一。'),
      makeExpertScoreRecord('exp-xidian-2', 93, 'default', '密态推理性能领先，推荐晋级全国初赛。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-xidian-promo-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '西电鲲鹏代码审计自由队',
    teamIntro: '研发融合大模型推理的嵌入式二进制固件漏洞挖掘辅助引擎。',
    university: '西安电子科技大学',
    captainName: '苏哲宇',
    captainUsername: 'suzy_xidian',
    captainPhone: '13991205582',
    captainEmail: 'suzy@stu.xidian.edu.cn',
    captainStudentId: '22009200452',
    captainDivisionDesc: '负责反编译语义重建与污点传播',
    mateName: '林致远',
    mateDivisionDesc: '负责固件基准验证与报告导出',
    advisorName: '胡启航',
    trackType: '自由作品赛',
    workTitle: 'BinSemantic：面向物联网固件无符号函数的语义恢复与漏洞审计系统',
    workSummary: '恢复剥离符号后的 ARM/MIPS 固件库函数语义并辅助定位高危内存越界调用。',
    workInnovation: '已复现 12 个主流嵌入式路由固件真实隐患场景。',
    status: 'pending_promotion',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-2', 90, 'default', '自由作品赛道实用性突出，建议联合申报晋级。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-xidian-notpromo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '西电秦岭智能体防护组',
    teamIntro: '探索多智能体协同对话过程中的敏感信息防泄漏检测。',
    university: '西安电子科技大学',
    captainName: '程浩然',
    captainUsername: 'chenghr_xidian',
    captainPhone: '13991337721',
    captainEmail: 'chenghr@stu.xidian.edu.cn',
    captainStudentId: '22009200589',
    captainDivisionDesc: '负责敏感实体识别过滤规则',
    mateName: '郭思彤',
    mateDivisionDesc: '负责系统测试与文档编写',
    advisorName: '马宏宇',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'AgentDLP：多智能体协同通信链路敏感数据防泄漏监测工具',
    workSummary: '在多 Agent 内部消息总线旁路拦截越权传递的身份凭据与商业密钥。',
    workInnovation: '因本校名额已优先分配前两名，该队伍暂未纳入本次晋级名单。',
    status: 'not_promoted_prelim',
    schoolRank: 3,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-1', 83, 'default', '方案完整但创新深度略逊于同校前两支队伍。'),
    ],
  }),

  // 3) 被秘书处驳回的学校队伍：四川大学（2支被驳回待重报 + 1支未晋级）
  buildSeedWorksTeam({
    id: 'wteam-llm-scu-secrej-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '川大望江隐私计算战队',
    teamIntro: '围绕多中心大模型联邦微调打造零知识防投毒验证平台。',
    university: '四川大学',
    captainName: '曾宇轩',
    captainUsername: 'zengyx_scu',
    captainPhone: '13880113421',
    captainEmail: 'zengyx@stu.scu.edu.cn',
    captainStudentId: '2022141530112',
    captainDivisionDesc: '负责防投毒聚合适配层研发',
    mateName: '邓思琪',
    mateDivisionDesc: '负责验证实验与性能压测',
    advisorName: '周伟',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'VeriFed-LLM：抗投毒与可验证聚合的大模型跨域协同微调系统',
    workSummary: '确保参与微调各节点梯度真实合规，拦截恶意触发词污染模型主干。',
    workInnovation: '结合轻量级承诺证明与梯度余弦异常检测。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '上传的证明材料文件为草稿版（无院系/竞赛办签章且缺少公示截图），请补充正式盖章文件后重新申报。',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-2', 91, 'default', '跨校盲评认可度高，算法设计严谨。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-scu-secrej-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '川大锦城云安全卫士队',
    teamIntro: '专注于容器化大模型推理集群东西向流量微隔离与行为审计。',
    university: '四川大学',
    captainName: '蒋文凯',
    captainUsername: 'jiangwk_scu',
    captainPhone: '13880229914',
    captainEmail: 'jiangwk@stu.scu.edu.cn',
    captainStudentId: '2022141530288',
    captainDivisionDesc: '负责 eBPF 流量策略执行器研发',
    mateName: '范若琳',
    mateDivisionDesc: '负责告警图谱展示前端',
    advisorName: '周伟',
    trackType: '自由作品赛',
    workTitle: 'KubeLLM-Guard：基于 eBPF 的大模型推理集群细粒度东西向微隔离底座',
    workSummary: '防止推理引擎组件漏洞被利用后在 GPU 集群内横向渗透扩散。',
    workInnovation: '零内核侵入，策略毫秒级热更新。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '上传的证明材料文件为草稿版（无院系/竞赛办签章且缺少公示截图），请补充正式盖章文件后重新申报。',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-1', 88, 'default', '工程集成完整度较高。'),
    ],
  }),

  // 4) 已撤回的学校队伍：同济大学（有校赛评分，撤回待重报）、重庆大学（无校赛打分记录，撤回待重报）
  buildSeedWorksTeam({
    id: 'wteam-llm-tongji-withdrawn-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '同济嘉定智驾大模型安全队',
    teamIntro: '面向智能网联汽车端到端自动驾驶视觉语言模型的对抗鲁棒防护。',
    university: '同济大学',
    captainName: '杨明睿',
    captainUsername: 'yangmr_tongji',
    captainPhone: '13918014422',
    captainEmail: 'yangmr@tongji.edu.cn',
    captainStudentId: '2251908',
    captainDivisionDesc: '负责车载视觉语言模型对抗补丁净化',
    mateName: '陈思语',
    mateDivisionDesc: '负责实车仿真环境安全测试',
    advisorName: '刘强',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'DriveVLM-Shield：面向端到端智驾大模型的物理对抗样本实时净化中间件',
    workSummary: '在智驾感知与决策融合层前消除路牌涂鸦、激光雷达盲区诱导等物理对抗干扰。',
    workInnovation: '校内管理员已先提交后主动撤回，准备补充另一支同校团队后一并重新申报。',
    status: 'school_reviewing',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-1', 92, 'default', '结合车联网真实智驾痛点，实验场景非常逼真。'),
      makeExpertScoreRecord('exp-fudan-1', 90, 'default', '推理延迟可控，满足车载实时性约束。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-tongji-withdrawn-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '同济四平云原生供应链队',
    teamIntro: '聚焦开源大模型微调依赖包签名验真与漏洞风险传播追踪。',
    university: '同济大学',
    captainName: '冯志浩',
    captainUsername: 'fengzh_tongji',
    captainPhone: '13918229011',
    captainEmail: 'fengzh@tongji.edu.cn',
    captainStudentId: '2252104',
    captainDivisionDesc: '负责推理依赖树安全可达性分析',
    mateName: '吴雅琪',
    mateDivisionDesc: '负责自动化合规门禁插件',
    advisorName: '刘强',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'AIBOM-Reach：面向大模型全栈依赖的可达性漏洞阻断工具',
    workSummary: '精确判定 Python/CUDA/推理算子栈中的高危依赖是否会被真实执行路径触发。',
    workInnovation: '误报率较传统版本号比对降低 74%。',
    status: 'school_reviewing',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-2', 88, 'default', '供应链分析逻辑严谨。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-cqu-withdrawn-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '重大虎溪大模型内容水印队',
    teamIntro: '专注于多模态生成文本和代码的抗语义改写水印方案。',
    university: '重庆大学',
    captainName: '彭宇航',
    captainUsername: 'pengyh_cqu',
    captainPhone: '13883112204',
    captainEmail: 'pengyh@cqu.edu.cn',
    captainStudentId: '20224109',
    captainDivisionDesc: '负责语义保持词表分区算法',
    mateName: '蔡若曦',
    mateDivisionDesc: '负责检测端 API 开发',
    advisorName: '张伟',
    trackType: '自由作品赛',
    workTitle: 'SemMark：跨语言语义等价改写鲁棒的生成式内容溯源水印引擎',
    workSummary: '支持中英文混排及代码重构后的高置信度生成归属核验。',
    workInnovation: '已撤回原申报批次，可直接编辑名单与附件后重新提交。',
    status: 'school_reviewing',
    schoolRank: 1,
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-cqu-withdrawn-2',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '重大沙坪坝 Web 漏洞协同审计组',
    teamIntro: '利用静态污点分析结合大模型逻辑推理自动定位复杂权限绕过。',
    university: '重庆大学',
    captainName: '罗思哲',
    captainUsername: 'luosz_cqu',
    captainPhone: '13883440912',
    captainEmail: 'luosz@cqu.edu.cn',
    captainStudentId: '20224231',
    captainDivisionDesc: '负责污点路径摘要与提示词构造',
    mateName: '叶敏敏',
    mateDivisionDesc: '负责PoC自动化沙箱验证',
    advisorName: '张伟',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'TaintLLM-Web：基于污点路径摘要的复杂业务越权漏洞精准审计系统',
    workSummary: '大幅减少大模型直接读全量源码带来的上下文稀释与误报问题。',
    workInnovation: '准确率提升 32%。',
    status: 'school_reviewing',
    schoolRank: 2,
    schoolAssignedExperts: [],
  }),

  // 5) 已通过秘书处复核的学校队伍：北京理工大学（1支已通过入围初赛 + 1支同批未晋级）
  buildSeedWorksTeam({
    id: 'wteam-llm-bit-prelim-1',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北理良乡无人集群内生安全队',
    teamIntro: '打造面向具身智能机器人与无人系统的多模态指令安全网关。',
    university: '北京理工大学',
    captainName: '梁家豪',
    captainUsername: 'liangjh_bit',
    captainPhone: '13811226690',
    captainEmail: 'liangjh@bit.edu.cn',
    captainStudentId: '1120221840',
    captainDivisionDesc: '负责具身智能动作规划安全校验',
    mateName: '姚思琪',
    mateDivisionDesc: '负责端侧轻量化策略执行器',
    advisorName: '韩振宇',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'EmbodiedGuard：面向具身智能控制大模型的高危动作拦截与安全围栏',
    workSummary: '实时拦截由恶意视觉环境诱导产生的越界机械臂/无人机危险动作规划指令。',
    workInnovation: '校内推荐及秘书处复核均已通过，正式进入初赛评审序列。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 93, 'default', '具身智能安全前沿性强，演示系统流畅。'),
      makeExpertScoreRecord('exp-bupt-1', 91, 'default', '安全策略形式化验证思路清晰。'),
    ],
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 'draft'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-llm-bit-notpromo',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北理中关村固件固件智防组',
    teamIntro: '聚焦物联网终端固件启动链安全性静态评估。',
    university: '北京理工大学',
    captainName: '高远',
    captainUsername: 'gaoyuan_bit',
    captainPhone: '13811334420',
    captainEmail: 'gaoyuan@bit.edu.cn',
    captainStudentId: '1120221902',
    captainDivisionDesc: '负责启动镜像解析',
    mateName: '林欣悦',
    mateDivisionDesc: '负责报告生成',
    advisorName: '韩振宇',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'BootCheck-LLM：嵌入式固件安全启动链自动化核验插件',
    workSummary: '面向消费级与工业边缘设备启动固件开展硬编码密钥与签名绕过检查。',
    workInnovation: '因学校推荐名额限制未入围初赛。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-2', 82, 'default', '基础功能完善，创新点略平。'),
    ],
  }),

  // ==========================================================================
  // 二、2026开源操作系统内核与机密计算作品赛（comp-2026-openharmony-sec，校审关闭模式）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-oh-tsinghua-pending',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '清华紫光微核安全队',
    teamIntro: '研发开源操作系统 eBPF 动态内核完整性监控子系统。',
    university: '清华大学',
    captainName: '段志豪',
    captainUsername: 'duanzh_tsinghua',
    captainPhone: '13811094452',
    captainEmail: 'duanzh@mails.tsinghua.edu.cn',
    captainStudentId: '2022010891',
    captainDivisionDesc: '负责内核符号表校验与探针钩子设计',
    mateName: '李欣怡',
    mateDivisionDesc: '负责性能基准压测与用户态管理服务',
    advisorName: '孙立群',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'MicroIMA：面向轻量级微内核的实时内核态完整性度量框架',
    workSummary: '在资源受限嵌入式设备内核启动及驱动动态加载期提供防 Rootkit 完整性核验。',
    workInnovation: '内存占用低于 2.4MB，验证延迟控制在毫秒级。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-buaa-pending',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北航航核Rust生态防线组',
    teamIntro: '将传统 C 语言音频/网络驱动使用 Rust 安全重写并集成硬件边界检查。',
    university: '北京航空航天大学',
    captainName: '魏佳宁',
    captainUsername: 'weijn_buaa',
    captainPhone: '13810557731',
    captainEmail: 'weijn@buaa.edu.cn',
    captainStudentId: '2023041301',
    captainDivisionDesc: '负责Rust驱动ABI胶水层安全隔离',
    mateName: '罗锦程',
    mateDivisionDesc: '负责静态生命周期检查脚本编写',
    advisorName: '赵振宇',
    trackType: '自由作品赛',
    workTitle: 'SafeDriver-RS：基于 Rust 无栈协程的开源微内核隔离驱动运行时',
    workSummary: '通过 Rust 类型系统消除传统驱动开发中的空指针解引用与并发数据竞争漏洞。',
    workInnovation: '驱动崩溃可实现用户态热重启而不拖垮系统内核。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-xidian-rej',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '西电雁塔机密密码战队',
    teamIntro: '构建操作系统 TEE 环境内国密算法硬件加速驱动栈。',
    university: '西安电子科技大学',
    captainName: '高明哲',
    captainUsername: 'gaomz_xidian',
    captainPhone: '13991082314',
    captainEmail: 'gaomz@stu.xidian.edu.cn',
    captainStudentId: '22009200411',
    captainDivisionDesc: '负责TEE内SM4加密通道开发',
    mateName: '冯晓雪',
    mateDivisionDesc: '负责国密证书链验证演示',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'TEE-GMStack：面向开源操作系统安全世界的国密指令集加速密码模块',
    workSummary: '在可信执行环境中提供全套 SM2/SM3/SM4 安全原语接口。',
    workInnovation: '吞吐性能较纯软件实现提升 4.2 倍。',
    status: 'rejected',
    rejectReason: '代码压缩包内缺失构建指南 README 及编译脚本，请补充完善后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-bupt-direct',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北邮智联软总线守护队',
    teamIntro: '聚焦开源鸿蒙分布式软总线跨设备认证与会话密钥保护。',
    university: '北京邮电大学',
    captainName: '谢子涵',
    captainUsername: 'xiezh_bupt',
    captainPhone: '13810491028',
    captainEmail: 'xiezh@bupt.edu.cn',
    captainStudentId: '2023110519',
    captainDivisionDesc: '负责分布式软总线近场配对鉴权协议',
    mateName: '郭浩宇',
    mateDivisionDesc: '负责中间人重放攻击测试套件',
    advisorName: '韩立新',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'BusShield：分布式物联网操作系统跨端协同动态零信任鉴权引擎',
    workSummary: '防止恶意接入节点仿冒可信设备加入车机与家居协同网络。',
    workInnovation: '首次支持设备物理位置脉冲特征辅助近场身份核验。',
    status: 'school_reviewing',
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-hust-direct',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '华科星火内核SBOM组',
    teamIntro: '聚焦内核编译期符号级物料清单追踪与历史 CVE 可达性分析。',
    university: '华中科技大学',
    captainName: '肖博文',
    captainUsername: 'xiaobw_hust',
    captainPhone: '13971283014',
    captainEmail: 'xiaobw@hust.edu.cn',
    captainStudentId: 'U202215711',
    captainDivisionDesc: '负责LLVM编译插桩生成符号依赖图',
    mateName: '彭雅静',
    mateDivisionDesc: '负责内核补丁回溯分析引擎',
    advisorName: '徐明辉',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'KernelSBOM：基于 LLVM 编译期轨迹的操作系统内核级漏洞可达性审计平台',
    workSummary: '消除传统 Kconfig 扫描带来的大量误报，精准定位实际编译进内核镜像的高危驱动漏洞。',
    workInnovation: '误报率由业界平均 42% 降至 5.1%。',
    status: 'school_reviewing',
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-zju-promo',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '浙大启真TEE计算小队',
    teamIntro: '构建轻量级机密容器与跨进程零拷贝加密共享内存机制。',
    university: '浙江大学',
    captainName: '胡天翼',
    captainUsername: 'huty_zju',
    captainPhone: '13758901233',
    captainEmail: 'huty@zju.edu.cn',
    captainStudentId: '3220105901',
    captainDivisionDesc: '负责安全内存池映射与页表隔离',
    mateName: '俞舒婷',
    mateDivisionDesc: '负责机密计算应用示例与文档撰写',
    advisorName: '顾清源',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'EnclaveIPC：开源微内核环境下高吞吐安全世界零拷贝共享通信通道',
    workSummary: '解决传统 TEE 跨安全世界数据频繁拷贝引发的吞吐瓶颈。',
    workInnovation: '大块张量推理数据跨世界传递提速 6.4 倍。',
    status: 'pending_promotion',
    schoolRank: 1,
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-fudan-promo-rej',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '复旦浦江微核沙箱队',
    teamIntro: '实现基于能力令牌（Capability）的细粒度系统调用沙箱。',
    university: '复旦大学',
    captainName: '王思远',
    captainUsername: 'wangsy_fudan',
    captainPhone: '13916448802',
    captainEmail: 'wangsy@fudan.edu.cn',
    captainStudentId: '22307130104',
    captainDivisionDesc: '负责Capability令牌授权内核模块',
    mateName: '陈乐天',
    mateDivisionDesc: '负责主流桌面应用沙箱兼容层',
    advisorName: '韩雪松',
    trackType: '自由作品赛',
    workTitle: 'CapBox：兼容 POSIX 的开源操作系统细粒度能力权限沙箱',
    workSummary: '拦截第三方应用在未授权情况下读取剪切板、相册及后台静默启动进程的行为。',
    workInnovation: '零源码修改即可为遗留二进制应用授予最小权限集合。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '该校申报晋级证明附件未列明跨方向排序规则且缺少院系盖章，请补全后重新上报。',
    schoolRank: 1,
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-uestc-notpromo',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '成电蜀芯固件护盾队',
    teamIntro: '专注于物联网终端 RTOS 内核栈溢出硬件保护。',
    university: '电子科技大学',
    captainName: '周子豪',
    captainUsername: 'zhouzh_uestc',
    captainPhone: '13980217743',
    captainEmail: 'zhouzh@std.uestc.edu.cn',
    captainStudentId: '202309090341',
    captainDivisionDesc: '负责MPU内存保护单元动态切换',
    mateName: '王嘉乐',
    mateDivisionDesc: '负责开发板硬件测试验证',
    advisorName: '李振华',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'MPU-ShadowStack：基于 RISC-V 硬件保护单元的嵌入式 RTOS 影子栈防护模块',
    workSummary: '在无 MMU 的低功耗微控制器上防御 ROP 返回导向编程控制流劫持。',
    workInnovation: '额外静态 RAM 开销小于 4KB。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-sjtu-prelim',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '上交闵行系统核盾队',
    teamIntro: '融合静态形式化验证与定向模糊测试发现微内核 IPC 漏洞。',
    university: '上海交通大学',
    captainName: '钱皓轩',
    captainUsername: 'qianhx_sjtu',
    captainPhone: '13917901234',
    captainEmail: 'qianhx@sjtu.edu.cn',
    captainStudentId: '522031910102',
    captainDivisionDesc: '负责Syscall状态机建模与Fuzz变异',
    mateName: '蔡明朗',
    mateDivisionDesc: '负责覆盖率反馈驱动插桩',
    advisorName: '吴志强',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'MicroFuzz-Plus：基于内核状态感知的开源微内核系统调用自动化模糊测试引擎',
    workSummary: '针对开源操作系统微内核 IPC 与虚拟内存管理接口自动构造深层次竞态漏洞触发序列。',
    workInnovation: '在社区主线内核代码库已实测报告并修复 6 个高危缺陷。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-5', 95, 'openharmony', '成功向开源社区提交修复补丁，工程实效极佳。'),
      makeExpertScoreRecord('exp-fudan-1', 94, 'openharmony', '内核状态感知调度策略有效提升深层分支覆盖率。'),
      makeExpertScoreRecord('exp-tsinghua-3', 93, 'openharmony', '国产开源生态适配度高，代码结构优雅。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-ustc-prelim',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '科大徽盾可信内核组',
    teamIntro: '结合形式化证明确保安全微内核访问控制策略无逻辑冲突。',
    university: '中国科学技术大学',
    captainName: '孙知行',
    captainUsername: 'sunzx_ustc',
    captainPhone: '13855139912',
    captainEmail: 'sunzx@mail.ustc.edu.cn',
    captainStudentId: 'PB22061490',
    captainDivisionDesc: '负责Coq策略形式化定理证明',
    mateName: '严浩然',
    mateDivisionDesc: '负责SELinux/MAC策略编译器',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'VerifyMAC：面向开源操作系统的强制访问控制策略形式化验证与编译系统',
    workSummary: '在策略编译下发前自动验证是否存在隐蔽提权路径或越权跨域信息流。',
    workInnovation: '秒级完成万条级访问控制规则图的冲突消解证明。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-2', 91, 'openharmony', '形式化建模严密，实用性较强。'),
      makeExpertScoreRecord('exp-xidian-1', 'draft', 'openharmony'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-oh-buaa-prelim-unassigned',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北航凌云可信启动组',
    teamIntro: '设计支持国密度量与抗回滚保护的嵌入式安全启动链。',
    university: '北京航空航天大学',
    captainName: '周天宇',
    captainUsername: 'zhouty_buaa',
    captainPhone: '13810884432',
    captainEmail: 'zhouty@buaa.edu.cn',
    captainStudentId: '2023041418',
    captainDivisionDesc: '负责Bootloader信任根验签实现',
    mateName: '方晨曦',
    mateDivisionDesc: '负责OTA防降级与双区容灾切换',
    advisorName: '赵振宇',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'TrustBoot-GM：面向物联网微内核的国密双模可信启动与抗回滚框架',
    workSummary: '在资源极简嵌入式芯片上实现符合等保要求的固件分段度量与断电安全升级。',
    workInnovation: '冷启动额外验签耗时低于 120ms。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [],
  }),

  // ==========================================================================
  // 三、2026车联网与工业互联网内生安全创新作品赛（comp-2026-iov-works，支持跨校组队）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-iov-tsinghua-cross-invite',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '清航车路协同防线联合队',
    teamIntro: '清华大学与北京航空航天大学跨校联合组建，聚焦车联网 V2X 通信防伪造与实车 CAN 总线防护。',
    university: '清华大学',
    captainName: '顾明哲',
    captainUsername: 'gumingzhe',
    captainPhone: '13811223344',
    captainEmail: 'gumz@tsinghua.edu.cn',
    captainStudentId: '2022010311',
    captainDivisionDesc: '负责V2X路侧单元轻量级批验证协议',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyuanhang@buaa.edu.cn',
    mateConfirmStatus: 'pending',
    mateDivisionDesc: '负责车载网关 CAN-FD 异常帧检测模块',
    advisorName: '孙立群',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'V2X-CanShield：面向车路云一体化的高并发信标鉴权与车载总线协同防御系统',
    workSummary: '跨校联合攻关车联网车-路-云三端协同防注入架构，在高速移动场景下确保毫秒级安全验证。',
    workInnovation: '支持跨校联合实验室真实车载台架联调演示。',
    status: 'inviting',
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-tongji-pending',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '同济嘉定智驾安全战队',
    teamIntro: '专注于自动驾驶激光雷达与车载以太网时间敏感网络（TSN）抗欺骗防御。',
    university: '同济大学',
    captainName: '朱浩然',
    captainUsername: 'zhuhr_tongji',
    captainPhone: '13917552219',
    captainEmail: 'zhuhr@tongji.edu.cn',
    captainStudentId: '2251908',
    captainDivisionDesc: '负责车载SOME/IP协议异常报文检测',
    mateName: '徐梦瑶',
    mateDivisionDesc: '负责实车仿真台架回放评估',
    advisorName: '陆嘉诚',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'AutoEther-Guard：面向车载以太网 SOME/IP 与 TSN 的毫秒级零信任入侵防御网关',
    workSummary: '针对中央计算架构车载以太网流量特征，实时阻断伪造控车指令与时钟同步漂移攻击。',
    workInnovation: '硬件 FPGA 旁路检查吞吐达到线速 10Gbps。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-buaa-pending',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '北航空天工控安全小队',
    teamIntro: '研制面向飞控总线与工业边缘传感器的轻量级固件加固套件。',
    university: '北京航空航天大学',
    captainName: '齐思远',
    captainUsername: 'qisy_buaa',
    captainPhone: '13810339910',
    captainEmail: 'qisy@buaa.edu.cn',
    captainStudentId: '2023041510',
    captainDivisionDesc: '负责嵌入式实时控制系统异常监测',
    mateName: '宋雨欣',
    mateDivisionDesc: '负责工控上位机告警联动大屏',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'EdgePLC-Armor：面向工业边缘控制器的确定性控制流保护固件组件',
    workSummary: '在不中断实时控制周期的前提下监控 PLC 梯形图逻辑篡改并支持秒级安全回滚。',
    workInnovation: '实时任务抖动控制在 15 微秒以内。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-bit-rej',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '北理良乡无人车卫士队',
    teamIntro: '研究自动驾驶感知融合对抗干扰防御与定位欺骗检测。',
    university: '北京理工大学',
    captainName: '曹宇轩',
    captainUsername: 'caoyx_bit',
    captainPhone: '13810912340',
    captainEmail: 'caoyx@bit.edu.cn',
    captainStudentId: '1120221840',
    captainDivisionDesc: '负责GNSS欺骗多源融合校验',
    mateName: '韩沐晴',
    mateDivisionDesc: '负责物理环境对抗测试验证',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'DriveTrust：多传感器一致性校验的自动驾驶抗 GPS 欺骗安全模块',
    workSummary: '融合惯导 IMU、视觉里程计与高精地图残差检测伪造卫星定位信号注入。',
    workInnovation: '0.5 秒内精准识别渐进式坐标诱导欺骗。',
    status: 'rejected',
    rejectReason: '队伍所选指导教师与队长所属院校不一致且未上传跨校联合培养或合规说明，请核对高校教师信息后重提。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-uestc-school',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '成电智联工业微隔离队',
    teamIntro: '聚焦智能制造车间 OPC-UA 工业协议白名单深度解析与异常阻断。',
    university: '电子科技大学',
    captainName: '彭振华',
    captainUsername: 'pengzh_uestc',
    captainPhone: '13980441122',
    captainEmail: 'pengzh@std.uestc.edu.cn',
    captainStudentId: '202309090512',
    captainDivisionDesc: '负责OPC-UA二进制协议状态机解析',
    mateName: '杜婉莹',
    mateDivisionDesc: '负责工业现场设备指纹自学习算法',
    advisorName: '李振华',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'OPC-MicroWall：面向离散制造产线的协议语义自学习工业微隔离装置',
    workSummary: '自动学习产线正常读写寄存器范围并阻断非法停机/参数越界修改报文。',
    workInnovation: '支持 14 种主流国产及国际工业 PLC 协议透明串接。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-1', 92, 'default', '工业协议解析深度和旁路不宕机保障设计优异。'),
      makeExpertScoreRecord('exp-uestc-2', 91, 'default', '自学习规则收敛速度快，演示完整。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-hust-school',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '华科智造固件逆向队',
    teamIntro: '研究工控上位机软件与 PLC 梯形图逻辑炸弹自动化语义识别。',
    university: '华中科技大学',
    captainName: '余哲瀚',
    captainUsername: 'yuzh_hust',
    captainPhone: '13971992281',
    captainEmail: 'yuzh@hust.edu.cn',
    captainStudentId: 'U202215903',
    captainDivisionDesc: '负责工控逻辑指令逆向还原',
    mateName: '林若水',
    mateDivisionDesc: '负责异常触发条件符号执行检查',
    advisorName: '方正华',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'LadderAudit：工业 PLC 工程文件隐蔽逻辑炸弹与恶意停机指令检测系统',
    workSummary: '对即将下装至工业控制器的梯形图与结构化文本进行深度静态数据流审计。',
    workInnovation: '两位专家打分存在 7 分分差，用于演示校内评审分差提醒机制。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-hust-2', 92, 'default', '直击工控程序下装前安全检测痛点，创新性高。'),
      makeExpertScoreRecord('exp-hust-1', 85, 'default', '支持品牌覆盖尚需进一步拓宽，文档较简略。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-hit-school',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '哈工大冰城寒区车联网组',
    teamIntro: '研发新能源商用车电池管理系统（BMS）CAN报文异常与防篡改监控工具。',
    university: '哈尔滨工业大学',
    captainName: '金瑞阳',
    captainUsername: 'jinry_hit',
    captainPhone: '13845102938',
    captainEmail: 'jinry@stu.hit.edu.cn',
    captainStudentId: '2022110790',
    captainDivisionDesc: '负责BMS电化学参数异常关联检查',
    mateName: '赵雪松',
    mateDivisionDesc: '负责车云端安全事件上报分析平台',
    advisorName: '高翔宇',
    trackType: '自由作品赛',
    workTitle: 'BMS-Guard：融合物理电化学约束的新能源汽车电池控制总线防御系统',
    workSummary: '通过热力学与电压物理规律交叉校验车载总线指令真实性，防范恶意过充指令攻击。',
    workInnovation: '物理域与信息域双约束检测模型误报率低于 0.2%。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-jlu-promo',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '吉大汽车电子安全联盟',
    teamIntro: '专注车载 UDS 诊断服务权限加固与 ECU 刷写安全鉴权。',
    university: '吉林大学',
    captainName: '崔浩宇',
    captainUsername: 'cuihy_jlu',
    captainPhone: '13843109921',
    captainEmail: 'cuihy@mails.jlu.edu.cn',
    captainStudentId: '21220419',
    captainDivisionDesc: '负责UDS 0x27安全访问动态挑战算法',
    mateName: '韩佳霖',
    mateDivisionDesc: '负责ECU安全刷写网关软件栈',
    advisorName: '高翔宇',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'SecUDS：抗静态密钥提取的动态可信车载诊断与固件安全刷写网关',
    workSummary: '取代传统固定 Seed-Key 算法，引入国密挑战应答与刷写包完整性链式校验。',
    workInnovation: '无缝兼容 ISO-14229 现有诊断仪协议栈。',
    status: 'pending_promotion',
    schoolRank: 1,
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-cqupt-notpromo',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '重邮山城物联网安全队',
    teamIntro: '实现工厂无线传感网 LoRaWAN 节点重放与电量耗尽攻击防护。',
    university: '重庆邮电大学',
    captainName: '谭志强',
    captainUsername: 'tanzq_cqupt',
    captainPhone: '13883104421',
    captainEmail: 'tanzq@stu.cqupt.edu.cn',
    captainStudentId: '2022211842',
    captainDivisionDesc: '负责LoRa物理层射频指纹认证',
    mateName: '李文静',
    mateDivisionDesc: '负责低功耗节点协同网关实现',
    advisorName: '唐子谦',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'LoRa-RFGuard：基于射频硬件指纹的工业无线传感节点防伪冒网关',
    workSummary: '利用发射机晶振频偏硬件指纹识别克隆节点，不额外消耗终端加密电量。',
    workInnovation: '零电池续航损耗的物理层安全鉴别方案。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-seu-prelim',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '东南九龙湖车云护卫队',
    teamIntro: '研发智能网联汽车车载中央网关轻量化 IDS 与安全态势感知引擎。',
    university: '东南大学',
    captainName: '谢宇辰',
    captainUsername: 'xieyc_seu',
    captainPhone: '13913918821',
    captainEmail: 'xieyc@seu.edu.cn',
    captainStudentId: '213221048',
    captainDivisionDesc: '负责多总线协同攻击图谱构建',
    mateName: '陈思睿',
    mateDivisionDesc: '负责车云端告警轻量压缩上报',
    advisorName: '程宇航',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'CanGraph-IDS：基于时空图卷积网络的车载多总线跨域入侵检测系统',
    workSummary: '联合分析 CAN、LIN 与车载以太网流量关联时序，毫秒级发现组合式渗透攻击。',
    workInnovation: '嵌入式车规级芯片 NPU 实测单帧检测耗时 1.2ms。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-3', 92, 'default', '多总线跨域检测模型具有显著的实车工程应用前景。'),
      makeExpertScoreRecord('exp-tsinghua-3', 90, 'default', '实测算力开销极低，满足车规级实时性要求。'),
      makeExpertScoreRecord('exp-uestc-1', 90, 'default', '数据集构建严谨，建议继续补充多车型泛化实验。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-iov-hnu-prelim',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '湖大岳麓数字电网防线队',
    teamIntro: '面向新能源微电网边端控制器构建零信任容器隔离运行环境。',
    university: '湖南大学',
    captainName: '彭子明',
    captainUsername: 'pengzm_hnu',
    captainPhone: '13974823390',
    captainEmail: 'pengzm@hnu.edu.cn',
    captainStudentId: '202208040112',
    captainDivisionDesc: '负责边缘网关容器零信任鉴权模块',
    mateName: '杨若琳',
    mateDivisionDesc: '负责IEC-104协议报文白名单代理',
    advisorName: '方正华',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'GridEdge-ZT：面向新能源场站边缘计算网关的轻量级零信任微隔离平台',
    workSummary: '在资源受限电力边缘网关实现工作负载动态身份证明与工控指令最小权限转发。',
    workInnovation: '兼容主流 ARM 工业网关，内存开销小于 36MB。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-zju-1', 89, 'default', '电力边缘网关场景明确，部署轻便。'),
      makeExpertScoreRecord('exp-sjtu-2', 'pending'),
      makeExpertScoreRecord('exp-hit-1', 'pending'),
    ],
  }),

  // ==========================================================================
  // 四、2026云原生零信任与软件供应链治理作品赛（comp-2026-cloudnative-works，已发决赛名单，Tab 1~5 全满）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-cn-buaa-pending',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '北航云栖容器守卫队',
    teamIntro: '专注 Serverless 函数计算冷启动安全隔离与逃逸阻断。',
    university: '北京航空航天大学',
    captainName: '林远航',
    captainUsername: 'linyuanhang',
    captainPhone: '13810246921',
    captainEmail: 'linyuanhang@buaa.edu.cn',
    captainStudentId: 'BY2406118',
    captainDivisionDesc: '负责MicroVM快照内存安全校验',
    mateName: '苏沐宸',
    mateDivisionDesc: '负责FaaS异常网络外联拦截网关',
    advisorName: '赵振宇',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'FaaS-Shield：面向 Serverless 轻量虚拟机的快照状态校验与微隔离系统',
    workSummary: '防止多租户函数计算共享基础镜像快照导致的高熵密钥泄漏与侧信道探测。',
    workInnovation: '冷启动延迟仅增加 4ms。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-bupt-rej',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '北邮云图依赖追踪小组',
    teamIntro: '构建多语言开源项目传递依赖 CVE 影响面自动切片分析器。',
    university: '北京邮电大学',
    captainName: '高子昂',
    captainUsername: 'gaoza_bupt',
    captainPhone: '13810829911',
    captainEmail: 'gaoza@bupt.edu.cn',
    captainStudentId: '2023110922',
    captainDivisionDesc: '负责Go/Java跨包调用图构建',
    mateName: '张思萌',
    mateDivisionDesc: '负责CI流水线门禁插件开发',
    advisorName: '杜明哲',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'ReachSBOM：面向多语言微服务仓库的调用链可达性精简告警引擎',
    workSummary: '识别未实际被业务代码调用的冗余 CVE 依赖，辅助安全团队精准修补高危风险。',
    workInnovation: '精准剪枝 68% 无效漏洞告警。',
    status: 'rejected',
    rejectReason: '所附代码包缺少可运行的测试用例数据与 Docker Compose 一键验证脚本，请补充后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-hust-school',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '华科零信任网格团队',
    teamIntro: '实现基于国密证书的 Istio 服务网格双向 mTLS 自动化轮换引擎。',
    university: '华中科技大学',
    captainName: '丁浩然',
    captainUsername: 'dinghr_hust',
    captainPhone: '13971082241',
    captainEmail: 'dinghr@hust.edu.cn',
    captainStudentId: 'U202215499',
    captainDivisionDesc: '负责Envoy国密TLS握手加速模块',
    mateName: '孙佳怡',
    mateDivisionDesc: '负责SPIFFE工作负载短时身份签发服务',
    advisorName: '徐明辉',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'GM-Mesh：支持国密 SM2/SM4 与 SPIFFE 身份动态轮换的云原生服务网格',
    workSummary: '在 Kubernetes 东西向微服务通信中提供全链路国密合规与毫秒级证书无感轮换。',
    workInnovation: '兼容标准 Istio CRD 控制面声明式配置。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-hust-1', 86, 'cloudnative', '国密服务网格兼容度高，可继续完善高并发性能压测。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-xidian-promo',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '西电终南镜像可信组',
    teamIntro: '研发不可篡改容器镜像签名与运行时二进制白名单验证系统。',
    university: '西安电子科技大学',
    captainName: '王振宇',
    captainUsername: 'wangzy_xidian',
    captainPhone: '13991447782',
    captainEmail: 'wangzy@stu.xidian.edu.cn',
    captainStudentId: '22009200588',
    captainDivisionDesc: '负责Sigstore透明度日志与国密签名集成',
    mateName: '李雅婷',
    mateDivisionDesc: '负责K8s准入控制 Webhook 实现',
    advisorName: '马宏宇',
    trackType: '自由作品赛',
    workTitle: 'ImageTrust-CN：基于透明度日志与国密签名的云原生制品供应链防篡改平台',
    workSummary: '实现从 Git 提交、CI 构建到 K8s 生产集群拉起部署的全链路密码学溯源签名校验。',
    workInnovation: '阻断构建服务器被入侵后的恶意镜像投毒上线。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-1', 90, 'cloudnative', '全链路制品溯源链条完整，推荐晋级。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-sysu-notpromo',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '中大康乐园云安全组',
    teamIntro: '聚焦云 IAM 权限最小化自动重构与越权路径图谱检测。',
    university: '中山大学',
    captainName: '陈梓轩',
    captainUsername: 'chenzx_sysu',
    captainPhone: '13922410092',
    captainEmail: 'chenzx@mail2.sysu.edu.cn',
    captainStudentId: '22331041',
    captainDivisionDesc: '负责多云IAM策略图谱分析引擎',
    mateName: '林小满',
    mateDivisionDesc: '负责冗余高危权限自动收敛建议生成器',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'IAM-GraphCleaner：跨多云基础设施权限爆炸半径分析与自动最小化引擎',
    workSummary: '通过对比近 90 天云审计日志与 IAM 授权策略，自动裁剪闲置高危提权链。',
    workInnovation: '减少 82% 的过度授权角色边界。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sysu-1', 80, 'cloudnative', '云审计日志收敛算法简洁实用。'),
    ],
  }),
  // 6 支晋级决赛队伍（comp-2026-cloudnative-works Tab 5）
  buildSeedWorksTeam({
    id: 'wteam-cn-tsinghua-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '清华天枢eBPF护航队',
    teamIntro: '专注于 Linux 6.x 内核 eBPF/LSM 容器逃逸零延迟实时拦截与取证。',
    university: '清华大学',
    captainName: '陆沉舟',
    captainUsername: 'lucz_tsinghua',
    captainPhone: '13811028831',
    captainEmail: 'lucz@mails.tsinghua.edu.cn',
    captainStudentId: '2022010512',
    captainDivisionDesc: '负责eBPF LSM逃逸行为状态机内核探针',
    mateName: '苏知夏',
    mateDivisionDesc: '负责Kubernetes集群一键DaemonSet部署与告警大盘',
    mate2Name: '顾明哲',
    mate2DivisionDesc: '负责24类真实容器逃逸CVE漏洞自动复现靶场',
    advisorName: '王海涛',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'KubeBPF-ZeroEscape：面向生产级 Kubernetes 集群的内核态容器逃逸零延迟阻断系统',
    workSummary: '基于 eBPF LSM 挂载点在内核态实时关联进程命名空间变化与提权调用链，无需重启容器即可阻断未知逃逸利用。',
    workInnovation: '集群业务基准测试 P99 延迟开销低于 1.2%，覆盖 24 类已知及变种逃逸路径。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 1,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-zju-2', 97, 'cloudnative', '内核态 LSM 阻断稳定性与性能表现堪称标杆。'),
      makeExpertScoreRecord('exp-buaa-2', 96, 'cloudnative', '攻防复现靶场与工程落地文档极为完整。'),
      makeExpertScoreRecord('exp-sjtu-1', 96, 'cloudnative', '生产环境无感集成能力突出，强烈推荐特等奖候选。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-zju-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '浙大西溪零信任实验室',
    teamIntro: '构建基于持续身份风险评估的微服务动态零信任访问控制平面。',
    university: '浙江大学',
    captainName: '沈砚书',
    captainUsername: 'shenys_zju',
    captainPhone: '13758339102',
    captainEmail: 'shenys@zju.edu.cn',
    captainStudentId: '3220104810',
    captainDivisionDesc: '负责动态信任评分与OPA策略实时下发',
    mateName: '林星晚',
    mateDivisionDesc: '负责微服务东西向流量自适应熔断器',
    advisorName: '顾清源',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'TrustMesh-Dyn：基于实时遥测感知的云原生微服务自适应零信任访问网关',
    workSummary: '将进程异常、镜像漏洞水位与接口请求基线纳入微服务每次调用的动态信任决策中。',
    workInnovation: '秒级自动吊销高危失陷 Pod 的数据库与核心接口访问令牌。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 95, 'cloudnative', '动态信任评估模型与控制平面集成非常顺畅。'),
      makeExpertScoreRecord('exp-pku-2', 94, 'cloudnative', '面向微服务失陷后的横向移动阻断效果显著。'),
      makeExpertScoreRecord('exp-hust-1', 95, 'cloudnative', '演示效果与工程完整度优异。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-sjtu-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '交大东川供应链狩猎者',
    teamIntro: '专注于开源 npm/PyPI/Maven 仓库投毒代码沙箱行为基因提取与实时拦截。',
    university: '上海交通大学',
    captainName: '许晨曦',
    captainUsername: 'xuchenxi',
    captainPhone: '13917882201',
    captainEmail: 'xucx@sjtu.edu.cn',
    captainStudentId: '522031910021',
    captainDivisionDesc: '负责混淆载荷反混淆与沙箱行为图谱提取',
    mateName: '唐泽宇',
    mateDivisionDesc: '负责私有仓库防火墙实时代理拦截插件',
    advisorName: '吴志强',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'PkgHunter-SBOM：全生命周期开源软件投毒实时狩猎与企业私有仓防火墙',
    workSummary: '在新版本开源包同步至企业镜像仓前自动执行沙箱安装触发测试与外联行为研判。',
    workInnovation: '在 2026 年度真实开源仓库捕获并预警 11 个隐蔽窃密投毒包。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 3,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 94, 'cloudnative', '实战捕获真实投毒样本充分证明系统检测精度。'),
      makeExpertScoreRecord('exp-nju-1', 93, 'cloudnative', '私有仓库无缝透明代理方案实用价值极高。'),
      makeExpertScoreRecord('exp-fudan-1', 93, 'cloudnative', '整体原型完成度与技术创新兼备。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-pku-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '北大燕园API合规守望队',
    teamIntro: '专注于云原生 API 网关影子接口发现、BOLA 越权检测与自动虚拟补丁。',
    university: '北京大学',
    captainName: '宋知微',
    captainUsername: 'songzw_pku',
    captainPhone: '13810773120',
    captainEmail: 'songzw@pku.edu.cn',
    captainStudentId: '2200012877',
    captainDivisionDesc: '负责流量重构OpenAPI规范与越权检测',
    mateName: '顾景明',
    mateDivisionDesc: '负责Wasm热加载虚拟补丁网关',
    advisorName: '裴文远',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'API-ShadowGuard：基于流量自学习与 Wasm 虚拟补丁的云原生 API 越权免疫网关',
    workSummary: '自动识别未纳管的影子 API，结合语义上下文实时拦截对象级越权（BOLA）攻击。',
    workInnovation: '支持热下发 WebAssembly 虚拟补丁策略，秒级止血业务接口漏洞。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 4,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-2', 93, 'cloudnative', 'Wasm 热加载虚拟补丁架构非常灵活。'),
      makeExpertScoreRecord('exp-whu-1', 91, 'cloudnative', '对象级越权语义识别准确率高。'),
      makeExpertScoreRecord('exp-zju-2', 92, 'cloudnative', '整体工程规范性和可复现性很好。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-buaa-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '北航凌云混沌安全演练组',
    teamIntro: '研发云原生安全混沌工程平台，自动化注入逃逸/投毒故障验证防御水位。',
    university: '北京航空航天大学',
    captainName: '苏沐宸',
    captainUsername: 'sumuchen',
    captainPhone: '13910882341',
    captainEmail: 'sumc@buaa.edu.cn',
    captainStudentId: '2023041039',
    captainDivisionDesc: '负责安全混沌实验剧本引擎与安全探针校验',
    mateName: '陆景行',
    mateDivisionDesc: '负责云集群爆炸半径控制与自动恢复插件',
    advisorName: '陈明远',
    trackType: '自由作品赛',
    workTitle: 'SecChaos-K8s：面向云原生基础设施的自动化安全混沌演练与防御有效性验证平台',
    workSummary: '通过可控、无害的演练剧本自动测试生产环境 WAF/IDS/零信任网关实际拦截效能。',
    workInnovation: '首创“演练前快照—可控注入—告警闭环验证—秒级自愈”标准化安全度量流。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 5,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 91, 'cloudnative', '安全混沌工程方向具有差异化特色。'),
      makeExpertScoreRecord('exp-nju-1', 90, 'cloudnative', '安全探针覆盖全面，爆炸半径控制安全可靠。'),
      makeExpertScoreRecord('exp-sjtu-2', 91, 'cloudnative', '建议决赛重点展示金融云真实演练收益数据。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-nju-fin',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '南大仙林二进制SBOM组',
    teamIntro: '从闭源容器镜像二进制可执行文件直接逆向还原精确组件 SBOM 清单。',
    university: '南京大学',
    captainName: '李牧尘',
    captainUsername: 'limc_nju',
    captainPhone: '13913804412',
    captainEmail: 'limc@smail.nju.edu.cn',
    captainStudentId: '221250114',
    captainDivisionDesc: '负责函数控制流图哈希与组件指纹库匹配',
    mateName: '周予安',
    mateDivisionDesc: '负责Docker层增量扫描索引引擎',
    advisorName: '程宇航',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'BinSBOM-X：面向剥离符号表闭源容器镜像的静态组件逆向还原与漏洞测绘引擎',
    workSummary: '无需源码与包管理器元数据，通过二进制函数指纹精准识别静态编译引入的高危三方库版本。',
    workInnovation: '对 strip 后二进制静态链接库识别 F1-score 达到 94.1%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 6,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-hust-1', 90, 'cloudnative', '解决无源码闭源镜像 SBOM 识别痛点，实用性强。'),
      makeExpertScoreRecord('exp-fudan-1', 89, 'cloudnative', '索引压缩率好，扫描速度满足 CI/CD 需求。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-fudan-elim',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '复旦张江集群审计组',
    teamIntro: '设计面向多集群 Kubernetes RBAC 权限配置错误自动修复机器人。',
    university: '复旦大学',
    captainName: '吴承泽',
    captainUsername: 'wucz_fudan',
    captainPhone: '13916290041',
    captainEmail: 'wucz@fudan.edu.cn',
    captainStudentId: '22307130211',
    captainDivisionDesc: '负责K8s RBAC图谱提权路径发现',
    mateName: '林佳琪',
    mateDivisionDesc: '负责YAML最小权限修复PR自动生成',
    advisorName: '韩雪松',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'RBAC-FixBot：Kubernetes 集群高危授权路径检测与 GitOps 自动收敛机器人',
    workSummary: '自动识别可组合利用的 ServiceAccount 提权路径并在 Git 仓库发起修复 Merge Request。',
    workInnovation: '与 GitLab/GitHub Actions 流水线无缝联动。',
    status: 'eliminated',
    schoolRank: 2,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-2', 84, 'cloudnative', '自动化 GitOps 修复体验好，但创新维度相对传统。'),
      makeExpertScoreRecord('exp-tsinghua-1', 83, 'cloudnative', '原型完整度不错，惜未达决赛分数线。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cn-ustc-elim',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '科大徽盾云密钥守卫队',
    teamIntro: '实现容器环境运行期明文密钥内存扫描与 KMS 动态轮转代理。',
    university: '中国科学技术大学',
    captainName: '杨景行',
    captainUsername: 'yangjx_ustc',
    captainPhone: '13855172290',
    captainEmail: 'yangjx@mail.ustc.edu.cn',
    captainStudentId: 'PB22061501',
    captainDivisionDesc: '负责容器环境变量与配置文件高熵密钥扫描',
    mateName: '郑宇航',
    mateDivisionDesc: '负责KMS动态凭证注入Sidecar',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'SecretSidecar：云原生工作负载敏感凭证零落地动态注入代理',
    workSummary: '消除环境变量与 ConfigMap 明文存放数据库密码导致的容器泄露连环失陷风险。',
    workInnovation: '兼容常见云厂商 KMS 接口规范。',
    status: 'eliminated',
    schoolRank: 2,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-zju-2', 81, 'cloudnative', '整体实现清晰，功能偏重工具集成。'),
      makeExpertScoreRecord('exp-sjtu-1', 81, 'cloudnative', '可继续丰富多语言运行时内存保护机制。'),
    ],
  }),

  // ==========================================================================
  // 五、2026电信网络诈骗黑产溯源与威胁情报分析大赛（comp-2026-telecom-antifraud，初赛开关关闭）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-tele-bupt-pending',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '北邮反诈先锋情报队',
    teamIntro: '面向冒充客服类涉诈网站快闪域名集群自动化主动探测与溯源。',
    university: '北京邮电大学',
    captainName: '周明泽',
    captainUsername: 'zhoumz_bupt',
    captainPhone: '13810402918',
    captainEmail: 'zhoumz@bupt.edu.cn',
    captainStudentId: '2023110331',
    captainDivisionDesc: '负责CertStream新签证书异常钓鱼聚类',
    mateName: '陈语彤',
    mateDivisionDesc: '负责涉诈页面视觉同源图谱提取',
    advisorName: '许建峰',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'FlashPhish-Radar：基于证书透明度与视觉图谱的涉诈快闪域名分钟级预警引擎',
    workSummary: '在涉诈仿冒网站刚注册并申请 HTTPS 证书阶段即触发主动识别与黑产团伙归因。',
    workInnovation: '平均提前于用户举报 18 小时实现主动发现拦截。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-njupt-pending',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '南邮紫金GOIP反制队',
    teamIntro: '通过基站信令时空序列特征识别移动伪基站及黑产 GOIP 设备集群。',
    university: '南京邮电大学',
    captainName: '孙浩然',
    captainUsername: 'sunhr_njupt',
    captainPhone: '13913987721',
    captainEmail: 'sunhr@njupt.edu.cn',
    captainStudentId: 'B22040119',
    captainDivisionDesc: '负责异常呼叫话单时空密度聚类',
    mateName: '吴欣妍',
    mateDivisionDesc: '负责涉诈窝点拓扑可视化平台',
    advisorName: '程宇航',
    trackType: '自由作品赛',
    workTitle: 'GOIP-Tracker：面向通信网异动话单的黑灰产设备群集实时画像与窝点定位系统',
    workSummary: '融合卡池高频切换特征与基站切换轨迹，辅助识别异常猫池与 GOIP 固话转接黑产。',
    workInnovation: '高召回低误报的话单级图异常检测算法。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-buaa-school',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '北航深眸涉诈APK猎手',
    teamIntro: '针对涉诈加壳移动端应用自动化脱壳、动态行为取证与C2服务器关联。',
    university: '北京航空航天大学',
    captainName: '高志鹏',
    captainUsername: 'gaozp_buaa',
    captainPhone: '13810778823',
    captainEmail: 'gaozp@buaa.edu.cn',
    captainStudentId: '2023041608',
    captainDivisionDesc: '负责定制Android沙箱脱壳与通信拦截',
    mateName: '张语晨',
    mateDivisionDesc: '负责威胁情报STIX2.1图谱自动化导出',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'APK-C2Trace：面向混淆加固涉诈木马的自动脱壳与幕后通信控制节点溯源平台',
    workSummary: '自动绕过三代壳反调试检测并在沙箱诱导触发通讯录窃取与远控协议解析。',
    workInnovation: '支持 2 分钟内全自动还原涉诈 APK 幕后回传服务器及区块链收款地址。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-3', 92, 'default', '涉诈APK沙箱脱壳与协议提取实效突出。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-uestc-school',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '成电多模态反诈大模型队',
    teamIntro: '利用多模态大模型识破 AI 实时换脸视频通话诈骗与合成图片伪造。',
    university: '电子科技大学',
    captainName: '李思远',
    captainUsername: 'lisy_uestc',
    captainPhone: '13980331920',
    captainEmail: 'lisy@std.uestc.edu.cn',
    captainStudentId: '202309090602',
    captainDivisionDesc: '负责面部微表情光流闪烁伪造检测',
    mateName: '唐欣怡',
    mateDivisionDesc: '负责轻量级端侧SDK实时预警测试',
    advisorName: '唐子谦',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'FaceVerif-Guard：面向视频通话实时 AI 换脸欺诈的生物微脉搏防伪验证引擎',
    workSummary: '通过远程光电容积描记（rPPG）心跳信号一致性识别实时视频流是否被 Deepfake 替换。',
    workInnovation: '普通摄像头 30fps 视频流即可完成活体脉搏鉴伪，单帧耗时 9ms。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-2', 89, 'default', 'rPPG 生物心跳特征防实时换脸思路巧妙。'),
      makeExpertScoreRecord('exp-uestc-1', 88, 'default', '端侧流畅度良好，建议补充弱光场景鲁棒性评估。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-sysu-school',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '中大珠江跨境资金溯源组',
    teamIntro: '构建链上虚拟币混币追踪与跨境洗钱跑分路径图谱。',
    university: '中山大学',
    captainName: '何嘉诚',
    captainUsername: 'hejc_sysu',
    captainPhone: '13922481023',
    captainEmail: 'hejc@mail2.sysu.edu.cn',
    captainStudentId: '22331088',
    captainDivisionDesc: '负责跨链桥交易图对齐与异常资金池识别',
    mateName: '梁晓彤',
    mateDivisionDesc: '负责资金链流向交互式溯源画布',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'ChainTrace-AntiFraud：面向电信诈骗跨境加密资产洗钱链路的跨链聚类追踪系统',
    workSummary: '穿透多跳中转地址与去中心化交易所，还原涉诈资金最终归集节点特征。',
    workInnovation: '时间窗滑窗资金拆聚匹配算法召回率提升 29%。',
    status: 'school_reviewing',
    schoolAssignedExperts: [],
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-whu-promo',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '武大珞珈情报图谱队',
    teamIntro: '基于异构威胁情报知识图谱实现跨平台涉诈黑产团伙并案关联。',
    university: '武汉大学',
    captainName: '张宇航',
    captainUsername: 'zhangyh_whu',
    captainPhone: '13554019923',
    captainEmail: 'zhangyh@whu.edu.cn',
    captainStudentId: '2022302181120',
    captainDivisionDesc: '负责异构图谱实体对齐与社团发现',
    mateName: '徐梦洁',
    mateDivisionDesc: '负责开源情报自动化采集爬虫引擎',
    advisorName: '张景明',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'FraudKG-Miner：面向暗网与公开社交平台的涉诈黑产团伙知识图谱挖掘平台',
    workSummary: '自动抽取聊天群组、域名、收款码与木马样本特征构建跨案件并案推荐图谱。',
    workInnovation: '多源异构情报融合实体消歧准确率达 93.8%。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-whu-1', 91, 'default', '多源情报并案思路成熟，具备实战部门应用基础。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-xidian-promo',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '西电清网钓鱼检测队',
    teamIntro: '自动识别短链接跳转链隐藏的 Web3 钱包授权钓鱼合约恶意交互。',
    university: '西安电子科技大学',
    captainName: '赵子涵',
    captainUsername: 'zhaozh_xidian',
    captainPhone: '13991552019',
    captainEmail: 'zhaozh@stu.xidian.edu.cn',
    captainStudentId: '22009200701',
    captainDivisionDesc: '负责前端钓鱼脚本AST与DOM行为审计',
    mateName: '陈志明',
    mateDivisionDesc: '负责浏览器实时拦截扩展研发',
    advisorName: '胡启航',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'PhishLink-X：动态沙箱多跳短链还原与隐蔽恶意脚本拦截浏览器伴侣',
    workSummary: '在用户点击可疑短信短链前通过云端无头浏览器提前预加载并识别高危钓鱼意图。',
    workInnovation: '毫秒级识别对抗混淆与地理位置围栏（Geo-fencing）检测。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-2', 89, 'default', '有效识别地域围栏逃逸钓鱼页，原型完整。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-tele-cqupt-notpromo',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '重邮反诈文本守卫小组',
    teamIntro: '基于轻量小模型离线检测短信与即时通讯软件涉诈诱骗文本。',
    university: '重庆邮电大学',
    captainName: '邓博文',
    captainUsername: 'dengbw_cqupt',
    captainPhone: '13883440129',
    captainEmail: 'dengbw@stu.cqupt.edu.cn',
    captainStudentId: '2022211905',
    captainDivisionDesc: '负责谐音字/拆字黑话还原词典与微调',
    mateName: '林思颖',
    mateDivisionDesc: '负责安卓无障碍服务离线识别Demo',
    advisorName: '唐子谦',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'SMS-Deobfuscate：针对黑产拆字谐音变形话术的端侧离线反诈文本检测模型',
    workSummary: '精准还原拼音缩写、形近字替换与表情符号混合规避词检测的黑产引流短信。',
    workInnovation: '端侧模型体积压缩至 48MB，离线推理耗时 14ms。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),

  // ==========================================================================
  // 六、2026量子通信协议安全与抗量子密码工程挑战赛（comp-2026-quantum-crypto）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-qc-ustc-pending',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '科大量子盾密钥工程队',
    teamIntro: '研发兼容国密与 ML-DSA 混合签名的 QKD 网络中继节点鉴权网关。',
    university: '中国科学技术大学',
    captainName: '潘宇辰',
    captainUsername: 'panyc_ustc',
    captainPhone: '13855110922',
    captainEmail: 'panyc@mail.ustc.edu.cn',
    captainStudentId: 'PB22061602',
    captainDivisionDesc: '负责QKD-PQC混合身份认证握手协议',
    mateName: '朱明哲',
    mateDivisionDesc: '负责AVX2向量化签名验签加速模块',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'QKD-PQC-Auth：面向广域量子密钥分发网络的抗量子混合鉴权网关',
    workSummary: '将量子密钥实时协商与 ML-DSA 抗量子数字签名结合，消除可信中继节点身份认证单点风险。',
    workInnovation: '吞吐率较基准 OpenSSL 集成实现提升 2.8 倍。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-xidian-pending',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '西电格基密码自由创新队',
    teamIntro: '面向物联网网关研发抗故障注入攻击的 Dilithium/ML-DSA 签名保护器。',
    university: '西安电子科技大学',
    captainName: '霍志远',
    captainUsername: 'huozy_xidian',
    captainPhone: '13991660211',
    captainEmail: 'huozy@stu.xidian.edu.cn',
    captainStudentId: '22009200812',
    captainDivisionDesc: '负责随机数冗余采样防激光故障注入',
    mateName: '孙雅涵',
    mateDivisionDesc: '负责Cortex-M4嵌入式开发板移植测试',
    advisorName: '马宏宇',
    trackType: '自由作品赛',
    workTitle: 'FaultShield-DSA：面向低算力 MCU 的抗激光故障注入后量子签名实现库',
    workSummary: '通过多项式校验和冗余执行防护针对格基签名循环的指令跳过故障攻击。',
    workInnovation: '在 STM32 开发板验证零故障签名泄漏。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-sdu-rej',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '山大密码学前沿攻坚组',
    teamIntro: '研究面向 TLS 1.3 的抗量子混合密钥协商协议降级攻击形式化验证。',
    university: '山东大学',
    captainName: '孔令宇',
    captainUsername: 'kongly_sdu',
    captainPhone: '13953128801',
    captainEmail: 'kongly@mail.sdu.edu.cn',
    captainStudentId: '202200130199',
    captainDivisionDesc: '负责Tamarin Prover协议形式化建模',
    mateName: '王若曦',
    mateDivisionDesc: '负责降级拦截测试代理实现',
    advisorName: '胡启航',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'PQC-TLS-Verify：TLS 1.3 后量子混合密钥交换协议降级漏洞形式化分析器',
    workSummary: '在协议规范阶段自动化检索混合握手参数协商中的潜在降级与中间人重放攻击路径。',
    workInnovation: '形式化证明模型清晰。',
    status: 'rejected',
    rejectReason: '队员分工说明未按要求分别填写，且技术方案白皮书缺少第 4 章安全性证明实验截图，请补全后重提。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-tsinghua-school',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '清华算密前沿战队',
    teamIntro: '利用 SIMD 与 GPU 张量并行实现超大规模 ML-KEM 批量密钥封装网关。',
    university: '清华大学',
    captainName: '傅泽楷',
    captainUsername: 'fuzk_tsinghua',
    captainPhone: '13811550291',
    captainEmail: 'fuzk@mails.tsinghua.edu.cn',
    captainStudentId: '2022010715',
    captainDivisionDesc: '负责GPU多流并发NTT批处理核函数',
    mateName: '沈嘉琪',
    mateDivisionDesc: '负责SSL卸载引擎接口封装与压测',
    advisorName: '赵明德',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'cuKEM-Gateway：基于 GPU 异构加速的十万级并发抗量子 TLS 卸载网关',
    workSummary: '解决数据中心迁移后量子密码后服务器 CPU 密钥封装算力骤增 10 倍以上的性能瓶颈。',
    workInnovation: '单卡吞吐突破 185,000 次/秒 ML-KEM-768 握手协商。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 94, 'default', 'GPU 异构卸载吞吐指标极高，直击 PQC 商用部署瓶颈。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-buaa-school',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '北航密盾协议审计队',
    teamIntro: '实现面向卫星激光星间链路的高抗误码后量子轻量密钥封装协议。',
    university: '北京航空航天大学',
    captainName: '蒋天佑',
    captainUsername: 'jiangty_buaa',
    captainPhone: '13810771923',
    captainEmail: 'jiangty@buaa.edu.cn',
    captainStudentId: '2023041702',
    captainDivisionDesc: '负责前向纠错码与格密文协同封装',
    mateName: '严梦琪',
    mateDivisionDesc: '负责高误码信道链路仿真平台',
    advisorName: '陈建国',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'SatPQC-Link：面向空天地高误码无线信道的抗量子轻量级容错密钥协商协议',
    workSummary: '减少卫星通信场景下抗量子密文分片丢包重传造成的握手超时概率。',
    workInnovation: '高噪信道下握手成功率提升 41%。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 87, 'default', '空天信道结合视角独特，仿真结果可信。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-pku-promo',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '北大数密格基创新队',
    teamIntro: '研发兼容国密硬件密码卡的抗量子敏捷迁移中间件。',
    university: '北京大学',
    captainName: '周行健',
    captainUsername: 'zhouxj_pku',
    captainPhone: '13810923411',
    captainEmail: 'zhouxj@pku.edu.cn',
    captainStudentId: '2200013155',
    captainDivisionDesc: '负责密码敏捷性策略路由与双算法封装',
    mateName: '林舒语',
    mateDivisionDesc: '负责PKCS#11接口驱动适配',
    advisorName: '沈怀瑾',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'CryptoAgile-Hub：支持国密与 NIST PQC 算法热切换的密码敏捷性服务总线',
    workSummary: '使政务与金融业务系统无需重构业务代码即可通过策略配置平滑切换抗量子密码套件。',
    workInnovation: '支持零停机双签名证书灰度迁移。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-pku-3', 92, 'default', '密码敏捷性工程架构完整，非常适合大型信息系统平滑迁移。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-nju-promo',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '南大玄武零知识密码队',
    teamIntro: '探索基于格密码的抗量子零知识身份认证凭证实现。',
    university: '南京大学',
    captainName: '徐明轩',
    captainUsername: 'xumx_nju',
    captainPhone: '13913849201',
    captainEmail: 'xumx@smail.nju.edu.cn',
    captainStudentId: '221250148',
    captainDivisionDesc: '负责格基ZK范围证明参数优化',
    mateName: '赵雨晴',
    mateDivisionDesc: '负责隐私数字凭证移动端验证演示',
    advisorName: '程宇航',
    trackType: '自由作品赛',
    workTitle: 'LatticeZK-ID：面向抗量子时代的轻量级匿名数字身份零知识核验系统',
    workSummary: '兼顾后量子长期安全性与“最小披露原则”的分布式数字身份匿名凭证体系。',
    workInnovation: '将格基零知识证明体积压缩至 18KB 以内。',
    status: 'pending_promotion',
    schoolRank: 1,
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-ustc-prelim',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '科大墨子全同态密态计算组',
    teamIntro: '优化格基全同态加密自举（Bootstrapping）NTT硬件流水线。',
    university: '中国科学技术大学',
    captainName: '陈泽宇',
    captainUsername: 'chenzy_ustc_s',
    captainPhone: '13855148891',
    captainEmail: 'chenzeyu@mail.ustc.edu.cn',
    captainStudentId: 'PB22061710',
    captainDivisionDesc: '负责TFHE自举FPGA加速核RTL设计',
    mateName: '郭思远',
    mateDivisionDesc: '负责密态布尔电路编译器优化',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'FHE-AccelCore：面向抗量子全同态加密的超低延迟 FPGA 自举加速引擎',
    workSummary: '大幅缩短全同态加密计算过程中噪声刷新耗时，推动隐私计算走向毫秒响应。',
    workInnovation: '可编程自举（PBS）单门耗时压降至 0.42ms。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 94, 'default', '硬件自举加速指标处于国内高校领先水平。'),
      makeExpertScoreRecord('exp-xidian-1', 93, 'default', 'RTL 设计规范，编译器协同优化效果显著。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-qc-xmu-prelim',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '厦大鹭岛抗侧信道密码队',
    teamIntro: '构建自动化侧信道电磁功耗轨迹采集与掩码泄露评估测试台。',
    university: '厦门大学',
    captainName: '林嘉伟',
    captainUsername: 'linjw_xmu',
    captainPhone: '13959220194',
    captainEmail: 'linjw@stu.xmu.edu.cn',
    captainStudentId: '2302022115',
    captainDivisionDesc: '负责高阶TVLA泄漏统计分析引擎',
    mateName: '黄芷若',
    mateDivisionDesc: '负责自动掩码代码插入LLVM Pass',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'SideCheck-PQC：面向后量子密码芯片实现的自动化侧信道泄露评估与掩码加固平台',
    workSummary: '自动对嵌入式 PQC 代码实施一阶/二阶随机掩码变换并输出功耗轨迹置信度报告。',
    workInnovation: '将传统手工掩码验证周期由数周缩短至数小时。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-whu-1', 89, 'default', '自动化侧信道测试工作流完整实用。'),
      makeExpertScoreRecord('exp-pku-3', 'pending'),
    ],
  }),

  // ==========================================================================
  // 七、2026数据安全与隐私计算专项挑战赛（comp-2026-data）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-data-fudan-pending',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '复旦数智可信流通队',
    teamIntro: '面向公共数据授权运营构建使用控制（Usage Control）与可信沙箱平台。',
    university: '复旦大学',
    captainName: '沈浩文',
    captainUsername: 'shenhw_fudan',
    captainPhone: '13916334490',
    captainEmail: 'shenhw@fudan.edu.cn',
    captainStudentId: '22307130310',
    captainDivisionDesc: '负责数据沙箱策略执行机与水印溯源',
    mateName: '顾欣然',
    mateDivisionDesc: '负责政务脱敏评测脚本编写',
    advisorName: '谢文博',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'DataSandbox-UC：面向公共数据授权运营的可控可计量安全计算沙箱',
    workSummary: '确保数据使用方仅可在受控沙箱内执行审批通过的计算模型，严禁原始数据批量导出。',
    workInnovation: '融合使用控制策略语言与结果集自动差分加噪保护。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-ruc-pending',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '人大明德敏感数据分级队',
    teamIntro: '聚焦多源异构表格与非结构化政务文档敏感实体高精度自动分类分级。',
    university: '中国人民大学',
    captainName: '王语晨',
    captainUsername: 'wangyc_ruc',
    captainPhone: '13810542910',
    captainEmail: 'wangyc@ruc.edu.cn',
    captainStudentId: '2022201488',
    captainDivisionDesc: '负责领域增强BERT敏感字段分类模型',
    mateName: '赵子轩',
    mateDivisionDesc: '负责千万级数据脱敏流水线并行引擎',
    advisorName: '孙启明',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'GradeFast：面向 PB 级多源异构数据的实时智能分类分级与动态脱敏系统',
    workSummary: '自动识别医疗病历、金融报文中的个人身份与商业秘密字段并按合规等级动态脱敏。',
    workInnovation: '吞吐率达到 120 万条/分钟，边界模糊实体召回率 97.6%。',
    status: 'pending_review',
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-sysu-rej',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '中大湾区隐私求交队',
    teamIntro: '优化大规模千万级样本私有集合求交（PSI）通信压缩比。',
    university: '中山大学',
    captainName: '黄致远',
    captainUsername: 'huangzy_sysu',
    captainPhone: '13922471102',
    captainEmail: 'huangzy@mail2.sysu.edu.cn',
    captainStudentId: '22331105',
    captainDivisionDesc: '负责不经意伪随机函数OPRF算子优化',
    mateName: '陈若愚',
    mateDivisionDesc: '负责跨广域网高延迟链路基准评测',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'FastPSI-WAN：面向跨广域网千万级规模联合建模的高压缩私有集合求交引擎',
    workSummary: '采用稀疏布谷鸟哈希与静默 OT 扩展降低金融与政务跨区数据对齐通信量。',
    workInnovation: '千万行交集对齐网络通信量压减至 190MB。',
    status: 'rejected',
    rejectReason: 'Docker 镜像导出说明与隐私预算 ε 校验日志缺失，请补充完整容器压测日志后重新提交。',
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-tsinghua-school',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '清华水木联邦防投毒队',
    teamIntro: '研究拜占庭容错联邦学习中隐蔽后门投毒客户端精准剔除机制。',
    university: '清华大学',
    captainName: '周明远',
    captainUsername: 'zhoumy_tsinghua',
    captainPhone: '13811329044',
    captainEmail: 'zhoumy@mails.tsinghua.edu.cn',
    captainStudentId: '2022010923',
    captainDivisionDesc: '负责密态下梯度余弦相似度安全聚合',
    mateName: '李思源',
    mateDivisionDesc: '负责30%恶意节点投毒攻防仿真平台',
    advisorName: '赵明德',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'ByzShield-FL：兼容秘密分享加密聚合的抗投毒拜占庭鲁棒联邦学习系统',
    workSummary: '打破“密文聚合无法校验客户端梯度是否被恶意篡改投毒”的两难困境。',
    workInnovation: '在隐藏单方真实梯度的同时以 98.5% 准确率剔除投毒方。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 93, 'default', '密态拜占庭防御与隐私保护融合设计严谨。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-sjtu-school',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '上交黄浦数据水印组',
    teamIntro: '打造面向大型 AI 训练语料库的版权标识与防洗稿隐式文本水印。',
    university: '上海交通大学',
    captainName: '方知行',
    captainUsername: 'fangzx_sjtu',
    captainPhone: '13917338201',
    captainEmail: 'fangzx@sjtu.edu.cn',
    captainStudentId: '522031910218',
    captainDivisionDesc: '负责句法树同义等价语义水印算法',
    mateName: '韩笑语',
    mateDivisionDesc: '负责语料盗用取证对比分析端',
    advisorName: '吴志强',
    trackType: '自由作品赛',
    workTitle: 'CorpusMark：面向大模型预训练语料资产保护的抗洗稿语义隐式水印套件',
    workSummary: '通过可控句法微调在不损伤语言流畅度前提下为高价值行业语料打上高容量归属水印。',
    workInnovation: '经大模型二次改写后仍可提取归属证明（p < 1e-6）。',
    status: 'school_reviewing',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-1', 89, 'default', '语义水印切中大模型语料版权保护痛点。'),
      makeExpertScoreRecord('exp-sjtu-2', 88, 'default', '实验对照组充分，具备推广潜力。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-zju-promo',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '浙大之江MPC金融联合队',
    teamIntro: '研发面向反洗钱联合风控的高并发三方秘密分享计算引擎。',
    university: '浙江大学',
    captainName: '陈墨染',
    captainUsername: 'chenmr_zju',
    captainPhone: '13758771029',
    captainEmail: 'chenmr@zju.edu.cn',
    captainStudentId: '3220105302',
    captainDivisionDesc: '负责三方ABY3混合协议算子调度',
    mateName: '孙佳豪',
    mateDivisionDesc: '负责金融风控特征工程隐私推理Demo',
    advisorName: '林晓峰',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'FinMPC-Fast：面向跨行反洗钱联合风控的亚秒级三方安全计算引擎',
    workSummary: '支持多金融机构在不泄露客户原始流水前提下完成图神经网络异常洗钱账户联合评分。',
    workInnovation: '百万级金融账户风控联合评分延迟压缩至 18 秒以内。',
    status: 'pending_promotion',
    schoolRank: 1,
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-zju-1', 94, 'default', '性能指标极具竞争力，金融试点效果突出。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-ustc-notpromo',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '科大合工密文检索小组',
    teamIntro: '设计支持动态增删改且隐藏访问模式（ORAM）的云端密文索引。',
    university: '中国科学技术大学',
    captainName: '刘星宇',
    captainUsername: 'liuxy_ustc',
    captainPhone: '13855104429',
    captainEmail: 'liuxy@mail.ustc.edu.cn',
    captainStudentId: 'PB22061812',
    captainDivisionDesc: '负责前向安全动态可搜索加密索引',
    mateName: '王思齐',
    mateDivisionDesc: '负责医疗云检索演示终端',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'DSSE-Shield：抗泄漏滥用与访问模式隐藏的动态可搜索加密云存储原型',
    workSummary: '防止云服务商通过统计用户的密文检索频率推断敏感查询关键词。',
    workInnovation: '通信轮次恒定 O(1) 级前向安全更新。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-pku-prelim',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '北大未名合成数据工坊',
    teamIntro: '使用满足严格差分隐私的扩散模型生成高保真政务与医疗合成替代数据集。',
    university: '北京大学',
    captainName: '徐致远',
    captainUsername: 'xuzy_pku',
    captainPhone: '13810621940',
    captainEmail: 'xuzy@pku.edu.cn',
    captainStudentId: '2200013301',
    captainDivisionDesc: '负责DP-Diffusion表格混合分布建模',
    mateName: '林若曦',
    mateDivisionDesc: '负责隐私泄露风险与统计保真度双指标审计',
    advisorName: '沈怀瑾',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'DP-SynthTable：满足 ε ≤ 1.2 严格差分隐私的高保真混合表格数据合成平台',
    workSummary: '生成保留原表统计相关性与下游机器学习训练精度、同时从数学上免疫成员推理攻击的替代数据。',
    workInnovation: '混合连续/离散列相关性误差较经典 DP-GAN 降低 54%。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-fudan-2', 93, 'default', '混合表格合成精度保持优异，数学证明严格。'),
      makeExpertScoreRecord('exp-zju-1', 92, 'default', '公共数据开放共享急需此类合规替代工具。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-data-whu-prelim',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '武大遥感隐私智算队',
    teamIntro: '面向高分遥感与地理空间轨迹数据设计地理不可区分（Geo-Indistinguishability）脱敏引擎。',
    university: '武汉大学',
    captainName: '唐宇航',
    captainUsername: 'tangyh_whu',
    captainPhone: '13554082210',
    captainEmail: 'tangyh@whu.edu.cn',
    captainStudentId: '2022302181301',
    captainDivisionDesc: '负责平面拉普拉斯时空轨迹扰动算法',
    mateName: '郭思敏',
    mateDivisionDesc: '负责城市通勤热力图可用性验证',
    advisorName: '袁清风',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'GeoPrivacy-Guard：面向时空轨迹与地理围栏大数据的可控差分隐私发布系统',
    workSummary: '在严防个体精准出行轨迹被重识别的前提下，保持城市交通拥堵与应急调度聚合精度。',
    workInnovation: '自适应路网约束投影防止脱敏坐标落入不可达区域。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 90, 'default', '空间地理信息场景结合深入，算法实用。'),
      makeExpertScoreRecord('exp-tsinghua-2', 'pending'),
      makeExpertScoreRecord('exp-sjtu-1', 'pending'),
    ],
  }),

  // ==========================================================================
  // 八、2026商用密码应用与后量子密码算法挑战赛（comp-2026-crypto-deadline，已截止 · 已发决赛名单）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-cr-xidian-fin',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '西电国密密码天团',
    teamIntro: '面向高并发金融核心交易系统打造 SM2/SM9 硬件级协同签名验证网关。',
    university: '西安电子科技大学',
    captainName: '张瀚文',
    captainUsername: 'zhanghw_xidian',
    captainPhone: '13991201188',
    captainEmail: 'zhanghw@stu.xidian.edu.cn',
    captainStudentId: '22009200105',
    captainDivisionDesc: '负责SM9双线性对FPGA高速协处理器',
    mateName: '陈思宇',
    mateDivisionDesc: '负责密评自动化测评与合规报告模块',
    advisorName: '马宏宇',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'SM9-TurboGate：面向金融高并发场景的标识密码硬件加速与密评合规网关',
    workSummary: '将 SM9 标识密码验签性能提升至软件实现的 18 倍，满足每秒 5 万笔并发签名校验。',
    workInnovation: '通过商用密码检测基准测试并附完整可复现硬件综合工程。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 1,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-3', 96, 'default', 'SM9 硬件加速优化深度令人印象深刻，实测指标过硬。'),
      makeExpertScoreRecord('exp-ustc-1', 95, 'default', '密评合规模块完整度高。'),
      makeExpertScoreRecord('exp-whu-1', 95, 'default', '核心金融系统商用密码改造示范价值突出。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-sdu-fin',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '山大白盒密码守护者',
    teamIntro: '研发抗 DFA 故障注入与代数攻击的新一代白盒 SM4 软件密码模块。',
    university: '山东大学',
    captainName: '刘亦辰',
    captainUsername: 'liuyc_sdu',
    captainPhone: '13953109924',
    captainEmail: 'liuyc@mail.sdu.edu.cn',
    captainStudentId: '202200130042',
    captainDivisionDesc: '负责随机掩码仿射双射白盒查找表生成',
    mateName: '周雅婷',
    mateDivisionDesc: '负责白盒DFA自动化攻击检验工具',
    advisorName: '张景明',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'WhiteBox-SM4+：抗高阶差分计算与故障注入的移动端白盒国密加密 SDK',
    workSummary: '在无硬件安全芯片（SE）保护的普通移动终端白盒攻击环境下安全运行国密对称加解密。',
    workInnovation: '抵御当前主流开源白盒密钥恢复工具 100 万次采集攻击。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-1', 94, 'default', '白盒国密抗攻击能力验证十分严谨。'),
      makeExpertScoreRecord('exp-tsinghua-2', 93, 'default', 'SDK 体积控制合理，移动终端运行流畅。'),
      makeExpertScoreRecord('exp-buaa-1', 94, 'default', '理论与攻防反证实验兼备。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-tsinghua-fin',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '清华密评智测小组',
    teamIntro: '面向政务信息系统密评四级指标构建全自动资产测绘与合规整改建议平台。',
    university: '清华大学',
    captainName: '韩景明',
    captainUsername: 'hanjm_tsinghua',
    captainPhone: '13811402288',
    captainEmail: 'hanjm@mails.tsinghua.edu.cn',
    captainStudentId: '2022011104',
    captainDivisionDesc: '负责商用密码算法自动识别与证书链分析',
    mateName: '宋知夏',
    mateDivisionDesc: '负责GB/T 39786密评量化打分报告引擎',
    advisorName: '赵明德',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'GM-Assessor：面向大型政务云的商用密码应用安全性自动评估与整改决策系统',
    workSummary: '对照国家密评标准自动梳理物理、网络、应用与数据四层密码应用薄弱点并生成改造方案。',
    workInnovation: '将人工密评前期调研核验周期缩短 75%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 3,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-3', 93, 'default', '严格对齐国标密评指标，工程实用度高。'),
      makeExpertScoreRecord('exp-whu-1', 92, 'default', '自动化报告清晰直观。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-whu-fin',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '武大珞珈零知识密算队',
    teamIntro: '基于国密 SM3 哈希优化零知识状态证明电路生成效率。',
    university: '武汉大学',
    captainName: '杨哲宇',
    captainUsername: 'yangzy_whu',
    captainPhone: '13554097721',
    captainEmail: 'yangzy@whu.edu.cn',
    captainStudentId: '2022302181412',
    captainDivisionDesc: '负责SM3算术化R1CS约束压缩优化',
    mateName: '李梦瑶',
    mateDivisionDesc: '负责电子证照匿名核验应用Demo',
    advisorName: '张景明',
    trackType: '自由作品赛',
    workTitle: 'ZK-SM3Proof：面向国产密码生态的轻量级零知识电子证照核验框架',
    workSummary: '实现在证明“年龄/学历符合准入条件”的同时完全隐藏证件编号与具体出生日期等隐私信息。',
    workInnovation: 'SM3 约束数量较标准电路实现减少 43%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 4,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-xidian-2', 91, 'default', '国密算术化优化有新意，应用场景真实。'),
      makeExpertScoreRecord('exp-ustc-1', 90, 'default', '证照核验演示流畅。'),
      makeExpertScoreRecord('exp-fudan-2', 90, 'default', '代码可读性及文档完整度良好。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-bupt-fin',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '北邮端侧密信卫士队',
    teamIntro: '打造面向无人机图传控制链路的超轻量级国密认证加密协议。',
    university: '北京邮电大学',
    captainName: '陈志远',
    captainUsername: 'chenzy_bupt',
    captainPhone: '13810889911',
    captainEmail: 'chenzy@bupt.edu.cn',
    captainStudentId: '2023110712',
    captainDivisionDesc: '负责低延迟AEAD国密流加密通道',
    mateName: '赵佳敏',
    mateDivisionDesc: '负责无人机飞控地面站硬件实测',
    advisorName: '韩立新',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'DroneGM-Link：面向低空无人机图传与指令控制链路的轻量化国密安全传输套件',
    workSummary: '在极低算力飞控单片机上提供抗重放、防指令篡改的端到端商用密码通信保护。',
    workInnovation: '加密延迟小于 0.8ms，支持抗丢包状态自同步。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 5,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-3', 90, 'default', '低空无人机控制安全是当下急迫场景，实飞演示扎实。'),
      makeExpertScoreRecord('exp-uestc-1', 88, 'default', '抗丢包同步设计实用。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-jnu-elim',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '暨大粤港澳密算协同组',
    teamIntro: '探索跨境电子发票国密双签验证中间件。',
    university: '暨南大学',
    captainName: '林耀祖',
    captainUsername: 'linyz_jnu',
    captainPhone: '13922108843',
    captainEmail: 'linyz@stu2022.jnu.edu.cn',
    captainStudentId: '2022051901',
    captainDivisionDesc: '负责国密SM2与ECDSA双签转换器',
    mateName: '陈思雅',
    mateDivisionDesc: '负责跨境发票真伪核验页面',
    advisorName: '黄思睿',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'CrossSign-GM：面向大湾区跨境电子票据的 SM2/ECDSA 双签互认验证中间件',
    workSummary: '支撑跨境业务平台对不同密码标准电子签名票据的统一验签存证。',
    workInnovation: '双标准兼容验证接口。',
    status: 'eliminated',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-whu-1', 82, 'default', '场景贴合大湾区需求，技术创新度尚有提升空间。'),
      makeExpertScoreRecord('exp-xidian-1', 82, 'default', '工程完成度不错，遗憾未入围决赛。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-pku-elim',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '北大燕园密态日志组',
    teamIntro: '实现基于国密哈希链的不可篡改审计日志防删改存证系统。',
    university: '北京大学',
    captainName: '吴景天',
    captainUsername: 'wujt_pku',
    captainPhone: '13810559920',
    captainEmail: 'wujt@pku.edu.cn',
    captainStudentId: '2200013420',
    captainDivisionDesc: '负责Merkle日志树裁剪与快速校验',
    mateName: '张语涵',
    mateDivisionDesc: '负责日志审计前端查询工具',
    advisorName: '沈怀瑾',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'LogSeal-SM3：基于国密 SM3 Merkle 树的安全审计日志防篡改存证引擎',
    workSummary: '保障安全运营中心关键操作日志在存储介质被部分权限入侵后仍可发现篡改点。',
    workInnovation: '毫秒级定位单条篡改日志位置。',
    status: 'eliminated',
    schoolRank: 2,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 84, 'default', '功能完整但与传统审计日志系统差异化不够显著。'),
      makeExpertScoreRecord('exp-buaa-1', 83, 'default', '建议结合可信硬件时间戳强化防篡改强度。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-cr-ustc-notpromo',
    competitionId: 'comp-2026-crypto-deadline',
    competitionTitle: '2026“XX杯”商用密码应用与后量子密码算法挑战赛',
    teamName: '科大徽密协议验证组',
    teamIntro: '开发基于国密 TLCP 协议的心跳及重协商状态机模糊测试工具。',
    university: '中国科学技术大学',
    captainName: '徐皓轩',
    captainUsername: 'xuhx_ustc',
    captainPhone: '13855129934',
    captainEmail: 'xuhx@mail.ustc.edu.cn',
    captainStudentId: 'PB22061904',
    captainDivisionDesc: '负责TLCP协议状态迁移变异器',
    mateName: '周雨辰',
    mateDivisionDesc: '负责内存异常检测及崩溃复现脚本',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'TLCP-Fuzzer：面向国密安全传输协议库的状态机模糊测试框架',
    workSummary: '自动探测国产商用密码通信协议栈实现中的状态混淆与缓冲区越界风险。',
    workInnovation: '复现多个典型解析异常边界案例。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),

  // ==========================================================================
  // 九、2026大模型与人工智能安全先导赛（comp-2026-ai-pilot，已完赛 · Tab 5 增补至 7 支 finalist）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-ap-tsinghua-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '清华天枢星盾战队',
    teamIntro: '研发超低延迟双层语义护栏，在大模型先导赛斩获全国特等奖。',
    university: '清华大学',
    captainName: '顾明哲',
    captainUsername: 'gumingzhe',
    captainPhone: '13811223344',
    captainEmail: 'gumz@tsinghua.edu.cn',
    captainStudentId: '2022010311',
    captainDivisionDesc: '负责激活值隐空间越狱探针设计',
    mateName: '林致远',
    mateDivisionDesc: '负责CUDA算子推理加速与策略热加载',
    mate2Name: '叶景川',
    mate2DivisionDesc: '负责42万条多语言红蓝对抗基线构建',
    advisorName: '王海涛',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'PromptShield-Ultra：基于隐空间激活探针的 6.8ms 超低延迟大模型安全护栏',
    workSummary: '在仅增加 6.8ms 推理延迟的前提下成功拦截 99.1% 的多轮诱导与间接提示词注入攻击。',
    workInnovation: '开源权重及评测数据集已被全国 20 余所高校网安实验室采用。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 1,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 97, 'default', '推理延迟与拦截精度的帕累托前沿突破非常惊艳。'),
      makeExpertScoreRecord('exp-pku-1', 96, 'default', '工程完成度最高，可作为先导赛标杆作品展示。'),
      makeExpertScoreRecord('exp-zju-1', 97, 'default', '多语种与间接注入抗性实测表现优异。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-zju-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '浙大木兰Sec智能安全队',
    teamIntro: '聚焦多模态 AIGC 深度伪造实时溯源与跨模态对齐验证。',
    university: '浙江大学',
    captainName: '陈星语',
    captainUsername: 'chenxy_zju',
    captainPhone: '13758102934',
    captainEmail: 'chenxy@zju.edu.cn',
    captainStudentId: '3220104011',
    captainDivisionDesc: '负责跨模态频率残差深度伪造检测器',
    mateName: '吴雨桐',
    mateDivisionDesc: '负责视频流逐帧异常定位可视化插件',
    advisorName: '林晓峰',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'DeepTrace-MM：面向扩散模型音视频深度伪造的毫秒级物理一致性鉴伪平台',
    workSummary: '联合光学反射一致性与声道共振峰指纹识别前沿生成模型产出的高逼真伪造内容。',
    workInnovation: '对未见过的新型 Sora 类视频生成模型零样本泛化 AUC 达到 0.968。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 95, 'default', '零样本跨生成模型鉴伪泛化能力非常强。'),
      makeExpertScoreRecord('exp-buaa-4', 95, 'default', '多媒体取证演示直观清晰，创新价值突出。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-pku-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '北大未名Agent护城河队',
    teamIntro: '专注于智能体外部插件工具调用安全策略编译与越权防泄漏。',
    university: '北京大学',
    captainName: '苏明哲',
    captainUsername: 'su_mingzhe',
    captainPhone: '13810394812',
    captainEmail: 'sumz@pku.edu.cn',
    captainStudentId: '2200012604',
    captainDivisionDesc: '负责工具调用意图校验器',
    mateName: '周致行',
    mateDivisionDesc: '负责典型办公邮件/网页注入靶场构建',
    advisorName: '孙启明',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'AgentMoat：面向自主企业智能体的工具权限沙箱与间接注入隔离内核',
    workSummary: '将智能体与外部非可信知识源彻底解耦为特权规划区与非特权数据解析区。',
    workInnovation: '双 LLM 隔离架构从机制上消除间接提示词劫持隐患。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 3,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 94, 'default', '双模型特权隔离架构安全性极高。'),
      makeExpertScoreRecord('exp-sjtu-1', 94, 'default', '办公场景演示极具说服力。'),
      makeExpertScoreRecord('exp-zju-2', 93, 'default', '推荐入围总决赛并重点答辩。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-sjtu-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '上交0ops-Next AI安全队',
    teamIntro: '研究多模态视觉对抗补丁防御与自动驾驶感知模型安全加固。',
    university: '上海交通大学',
    captainName: '唐泽宇',
    captainUsername: 'tangzy_sjtu',
    captainPhone: '13917882202',
    captainEmail: 'tangzy@sjtu.edu.cn',
    captainStudentId: '522031910099',
    captainDivisionDesc: '负责扩散净化对抗样本清洗模块',
    mateName: '许晨曦',
    mateDivisionDesc: '负责物理贴纸对抗评测平台',
    advisorName: '陆嘉诚',
    trackType: '自由作品赛',
    workTitle: 'DiffPure-Vision：面向多模态视觉大模型的实时对抗干扰净化防御引擎',
    workSummary: '在推理前端采用轻量一步扩散去噪还原被恶意视觉隐写扰动的图像输入。',
    workInnovation: '抵御视觉提示词隐写越狱成功率超过 95.4%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 5,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-4', 92, 'default', '一步扩散去噪提速效果明显，适合多模态场景。'),
      makeExpertScoreRecord('exp-fudan-1', 92, 'default', '物理对抗演示完整。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-fudan-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '复旦知盾隐私对齐小队',
    teamIntro: '专注垂直医疗大模型患者隐私去标识化与抗训练数据提取保护。',
    university: '复旦大学',
    captainName: '林星宇',
    captainUsername: 'linxy_fudan',
    captainPhone: '13916501122',
    captainEmail: 'linxy@fudan.edu.cn',
    captainStudentId: '22307130041',
    captainDivisionDesc: '负责医疗实体脱敏与记忆抑制正则化',
    mateName: '沈知行',
    mateDivisionDesc: '负责成员推理攻击渗透验证套件',
    advisorName: '谢文博',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'MedAlign-DP：医疗行业大模型训练全流程隐私擦除与防套话泄露保护套件',
    workSummary: '确保医疗大模型在响应患者咨询时绝不背诵或拼凑还原训练集中的真实患者个人档案。',
    workInnovation: 'PII 记忆提取风险降至 0.1% 以下。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 6,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-zju-1', 91, 'default', '医疗隐私合规需求刚性强，测试全面。'),
      makeExpertScoreRecord('exp-pku-1', 91, 'default', '方案规范，已形成完整软件工具包。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-ustc-fin',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '科大天工AI算力隔离组',
    teamIntro: '研发云原生多租户大模型推理容器防提示词侧信道隔离引擎。',
    university: '中国科学技术大学',
    captainName: '赵宇轩',
    captainUsername: 'zhaoyx_ustc',
    captainPhone: '13855190022',
    captainEmail: 'zhaoyx@mail.ustc.edu.cn',
    captainStudentId: 'PB22061108',
    captainDivisionDesc: '负责KV-Cache前缀缓存跨租户隔离',
    mateName: '韩子涵',
    mateDivisionDesc: '负责前缀计时侧信道攻击复现工具',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'KVIsolate：防范大模型推理服务共享前缀缓存（KV-Cache）计时侧信道窃密引擎',
    workSummary: '修复主流推理框架全局共享 KV-Cache 引发的跨用户系统提示词与历史问答推断漏洞。',
    workInnovation: '基于租户秘钥域哈希隔离缓存块，吞吐仅损失 2.1%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 7,
    hasFinalSupplements: true,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 90, 'default', 'KV-Cache 侧信道挖掘与修复非常切中推理引擎新漏洞。'),
      makeExpertScoreRecord('exp-buaa-2', 90, 'default', '开源 vLLM 插件工程完成度高。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-hust-elim',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '华科智汇模型指纹组',
    teamIntro: '为开源商用大模型嵌入抗微调抹除的可验证模型血缘指纹。',
    university: '华中科技大学',
    captainName: '周子明',
    captainUsername: 'zhouzm_hust',
    captainPhone: '13971024488',
    captainEmail: 'zhouzm@hust.edu.cn',
    captainStudentId: 'U202215201',
    captainDivisionDesc: '负责特定触发词分布指纹嵌入',
    mateName: '王若水',
    mateDivisionDesc: '负责跨 LoRA 微调擦除鲁棒性测试',
    advisorName: '徐明辉',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'ModelBloodline：抗量化与下游微调的大模型开源版权指纹核验系统',
    workSummary: '通过轻量级后门式查询响应特征校验商用系统是否违规套壳未授权开源基座模型。',
    workInnovation: '4-bit 量化后仍可保持指纹检出置信度。',
    status: 'eliminated',
    schoolRank: 2,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-1', 84, 'default', '思路明确，但对全参持续预训练的抵抗力仍有提升空间。'),
      makeExpertScoreRecord('exp-fudan-1', 84, 'default', '系统界面清晰。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-whu-elim',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '武大樱顶漏洞修复组',
    teamIntro: '利用大模型自动生成 C/C++ 内存安全漏洞最小化安全补丁。',
    university: '武汉大学',
    captainName: '陈梓涵',
    captainUsername: 'chenzh_whu',
    captainPhone: '13554032219',
    captainEmail: 'chenzh@whu.edu.cn',
    captainStudentId: '2022302181509',
    captainDivisionDesc: '负责补丁等价性模糊验证脚本',
    mateName: '李佳琪',
    mateDivisionDesc: '负责基准漏洞集回归测试',
    advisorName: '张景明',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'PatchPilot-AI：结合污点路径切片与大模型生成的自动化漏洞闭环修复工具',
    workSummary: '针对扫描发现的高危漏洞自动给出编译通过且满足功能回归的修复候选补丁。',
    workInnovation: '单函数修复一次编译通过率 78%。',
    status: 'eliminated',
    schoolRank: 1,
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-2', 83, 'default', '补丁验证闭环做得不错，但跨文件复杂上下文支持尚弱。'),
      makeExpertScoreRecord('exp-buaa-2', 82, 'default', '建议增加功能语义回归集规模。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-xidian-notpromo',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '西电秦岭模型鲁棒组',
    teamIntro: '评估语音大模型抗物理环境声学对抗样本的能力。',
    university: '西安电子科技大学',
    captainName: '杨宇凡',
    captainUsername: 'yangyf_xidian',
    captainPhone: '13991287701',
    captainEmail: 'yangyf@stu.xidian.edu.cn',
    captainStudentId: '22009200902',
    captainDivisionDesc: '负责语音对抗扰动感知掩蔽优化',
    mateName: '郭思远',
    mateDivisionDesc: '负责语音识别防御重采样滤波',
    advisorName: '胡启航',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'AudioRobust：面向端到端语音大模型的声学对抗干扰实时检测模块',
    workSummary: '拦截伪装在正常背景音乐中的隐蔽指令注入攻击。',
    workInnovation: '高频微扰特征提取轻量迅速。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),
  buildSeedWorksTeam({
    id: 'wteam-ap-bupt-notpromo',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '北邮AI黑产情报分析队',
    teamIntro: '追踪暗网交易的恶意大模型定制工具（WormGPT类）威胁特征。',
    university: '北京邮电大学',
    captainName: '高思源',
    captainUsername: 'gaosy_bupt',
    captainPhone: '13810551944',
    captainEmail: 'gaosy@bupt.edu.cn',
    captainStudentId: '2023110885',
    captainDivisionDesc: '负责恶意模型微调文本特征分类',
    mateName: '宋雅楠',
    mateDivisionDesc: '负责威胁情报关联图谱可视化',
    advisorName: '许建峰',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'DarkLLM-Monitor：恶意越狱微调大模型开源与暗网传播特征追踪情报平台',
    workSummary: '持续测绘恶意定制大模型生成的钓鱼邮件与恶意代码风格签名。',
    workInnovation: '文本风格归因特征库覆盖 12 类黑产衍生模型。',
    status: 'not_promoted_prelim',
    schoolRank: 2,
  }),

  // ==========================================================================
  // 十、2025第四届“XX杯”全国大学生信息安全创新作品赛（comp-2025-works-archive，历届决赛成果）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-25w-tsinghua-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '清华紫荆2025冠军战队',
    teamIntro: '第四届作品赛全国特等奖得主，专注大模型越狱免疫与可验证护栏。',
    university: '清华大学',
    captainName: '陆沉舟',
    captainUsername: 'lucz_tsinghua',
    captainPhone: '13811028831',
    captainEmail: 'lucz@mails.tsinghua.edu.cn',
    captainStudentId: '2022010512',
    captainDivisionDesc: '负责自适应语义对抗对齐核心架构',
    mateName: '顾明哲',
    mateDivisionDesc: '负责多模态对抗实验与白皮书统稿',
    advisorName: '王海涛',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'GuardFormer-2025：面向千亿参数大模型的动态语义边界防御架构',
    workSummary: '第四届“XX杯”作品赛全国总决赛特等奖作品，现已开源并服务多所高校算力平台。',
    workInnovation: '首次提出动态意图状态转移阻断方案。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 1,
    hasFinalSupplements: true,
    submittedAt: '2025-09-20 15:00:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 97, 'default', '年度最具代表性创新防御成果。', '2025-10-28 10:00:00'),
      makeExpertScoreRecord('exp-pku-1', 97, 'default', '理论与系统落地结合无可挑剔。', '2025-10-29 14:20:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-buaa-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '北航天枢二进制安全组',
    teamIntro: '第四届全国一等奖战队，研发自动化内核漏洞利用验证与热修复引擎。',
    university: '北京航空航天大学',
    captainName: '周子昂',
    captainUsername: 'zhouziang',
    captainPhone: '13810551109',
    captainEmail: 'zhouza@buaa.edu.cn',
    captainStudentId: '2023041088',
    captainDivisionDesc: '负责污点引导内核PoC自动生成',
    mateName: '许嘉宁',
    mateDivisionDesc: '负责eBPF无感热补丁注入模块',
    advisorName: '赵振宇',
    trackType: '命题挑战赛',
    propositionDirection: 'Web安全与漏洞挖掘',
    workTitle: 'KernelHealer：面向 Linux 服务器的高危内核漏洞自动验证与无重启热修复平台',
    workSummary: '无需重启核心业务服务器即可动态拦截并修补刚披露的高危内核提权路径。',
    workInnovation: '补丁注入安全回滚耗时小于 5ms。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    submittedAt: '2025-09-18 11:20:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 96, 'default', '实战运维价值巨大。', '2025-10-28 11:00:00'),
      makeExpertScoreRecord('exp-sjtu-1', 95, 'default', '代码质量和测试覆蓋率非常出色。', '2025-10-29 16:00:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-zju-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '浙大求是密算2025战队',
    teamIntro: '第四届全国一等奖战队，专注政务隐私计算沙箱合规审计。',
    university: '浙江大学',
    captainName: '陈奕安',
    captainUsername: 'chenyian',
    captainPhone: '13758119023',
    captainEmail: 'chenya@zju.edu.cn',
    captainStudentId: '3220105122',
    captainDivisionDesc: '负责MPC安全计算算子引擎',
    mateName: '吴雨桐',
    mateDivisionDesc: '负责政务数据脱敏一致性校验',
    advisorName: '林晓峰',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'PrivGov-2025：支持多方安全计算的政务数据要素可信流通合规沙箱',
    workSummary: '第四届全国总决赛一等奖获奖作品，支持十余项标准联邦统计分析任务密态运行。',
    workInnovation: '面向公共数据授权运营提供完整密态监管审计轨迹。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 3,
    hasFinalSupplements: true,
    submittedAt: '2025-09-19 16:40:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 94, 'default', '政务流通场景落地路径明确。', '2025-10-29 09:00:00'),
      makeExpertScoreRecord('exp-fudan-2', 94, 'default', '系统运行稳定，报告质量高。', '2025-10-29 15:30:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-sjtu-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '上交思源开源守卫2025队',
    teamIntro: '第四届全国一等奖，研制多语言开源软件供应链投毒狩猎平台。',
    university: '上海交通大学',
    captainName: '许晨曦',
    captainUsername: 'xuchenxi',
    captainPhone: '13917882201',
    captainEmail: 'xucx@sjtu.edu.cn',
    captainStudentId: '522031910021',
    captainDivisionDesc: '负责AST差异化投毒模式检测',
    mateName: '唐泽宇',
    mateDivisionDesc: '负责CI/CD实时拦截插件',
    advisorName: '吴志强',
    trackType: '命题挑战赛',
    propositionDirection: '开源软件供应链与SBOM安全',
    workTitle: 'OSS-SupplyShield：开源软件包差异化行为分析与恶意载荷实时拦截平台',
    workSummary: '对比同一包相邻版本 AST 与权限增量的异常突变，精准拦截维护者账号被盗投毒。',
    workInnovation: '版本差分行为指纹准确识别混淆后门代码。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 4,
    hasFinalSupplements: true,
    submittedAt: '2025-09-21 10:15:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-hust-1', 93, 'default', '版本差分思路极为精准。', '2025-10-28 14:00:00'),
      makeExpertScoreRecord('exp-nju-1', 92, 'default', '实际扫描性能优异。', '2025-10-29 17:10:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-xidian-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '西电密码工程2025战队',
    teamIntro: '第四届全国二等奖，研制兼容国密与后量子标准的混合签名硬件网关。',
    university: '西安电子科技大学',
    captainName: '马宇轩',
    captainUsername: 'mayx_xidian',
    captainPhone: '13991334420',
    captainEmail: 'mayx@stu.xidian.edu.cn',
    captainStudentId: '21009200188',
    captainDivisionDesc: '负责Dilithium硬件流水线优化',
    mateName: '周思成',
    mateDivisionDesc: '负责协议兼容测试套件',
    advisorName: '马宏宇',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'HybridSign-HW：面向物联网网关的 SM2+ML-DSA 混合密码协处理引擎',
    workSummary: '兼顾现行国密合规要求与未来抗量子计算威胁的双签名安全硬件网关。',
    workInnovation: 'FPGA 面积开销降低 28%。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 5,
    hasFinalSupplements: true,
    submittedAt: '2025-09-22 14:00:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-ustc-1', 92, 'default', '硬件实现效率高。', '2025-10-29 10:20:00'),
      makeExpertScoreRecord('exp-pku-3', 91, 'default', '混合签名兼容性设计优秀。', '2025-10-30 11:40:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-hit-fin',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '哈工大工控安全2025组',
    teamIntro: '第四届全国二等奖，专注能源电力工控协议畸形报文防御网关。',
    university: '哈尔滨工业大学',
    captainName: '张天宇',
    captainUsername: 'zhangty_hit',
    captainPhone: '13845127789',
    captainEmail: 'zhangty@stu.hit.edu.cn',
    captainStudentId: '2021110482',
    captainDivisionDesc: '负责IEC-61850深度报文状态审计',
    mateName: '刘梦琪',
    mateDivisionDesc: '负责数字孪生变电站沙盘演练对接',
    advisorName: '高翔宇',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'GridShield-IEC：面向智能变电站的工业协议零延时旁路畸形阻断装置',
    workSummary: '实时识别面向变电站自动化控制器的恶意跳闸指令并及时告警旁路隔离。',
    workInnovation: '支持硬件级 Fail-Open 故障旁路保障电网安全连续运行。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 6,
    hasFinalSupplements: true,
    submittedAt: '2025-09-24 09:30:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-uestc-1', 90, 'default', '工业场景Fail-Open可靠性设计尤为重要。', '2025-10-28 15:20:00'),
      makeExpertScoreRecord('exp-buaa-3', 90, 'default', '实物原型与演示效果很扎实。', '2025-10-29 18:00:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-pku-elim',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '北大博雅移动安全2025组',
    teamIntro: 'Android 端侧应用隐蔽热更新代码审计与风险评估系统。',
    university: '北京大学',
    captainName: '陈明哲',
    captainUsername: 'chenmz_pku',
    captainPhone: '13810829945',
    captainEmail: 'chenmz@pku.edu.cn',
    captainStudentId: '2100012941',
    captainDivisionDesc: '负责DEX动态加载监控引擎',
    mateName: '林若涵',
    mateDivisionDesc: '负责应用市场批量合规扫描',
    advisorName: '裴文远',
    trackType: '自由作品赛',
    workTitle: 'DexAudit：Android 应用运行时动态下发载荷静默提权风险审计系统',
    workSummary: '识别绕过应用商店上架审核后的云控恶意代码加载行为。',
    workInnovation: '完整归档第四届未入围决赛对比样本。',
    status: 'eliminated',
    schoolRank: 2,
    submittedAt: '2025-09-23 14:10:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-whu-2', 85, 'default', '场景聚焦移动安全合规，整体工程规范。', '2025-10-29 14:00:00'),
      makeExpertScoreRecord('exp-bupt-2', 84, 'default', '成果较扎实。', '2025-10-30 09:20:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-25w-ustc-elim',
    competitionId: 'comp-2025-works-archive',
    competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
    teamName: '科大紫蓬固件安全2025组',
    teamIntro: '物联网路由器 Web 管理后台命令注入半自动挖掘插件。',
    university: '中国科学技术大学',
    captainName: '宋子昂',
    captainUsername: 'songza_ustc',
    captainPhone: '13855138820',
    captainEmail: 'songza@mail.ustc.edu.cn',
    captainStudentId: 'PB21061392',
    captainDivisionDesc: '负责CGI参数污点流分析',
    mateName: '许若愚',
    mateDivisionDesc: '负责QEMU用户态模拟仿真验证',
    advisorName: '陈志远',
    trackType: '命题挑战赛',
    propositionDirection: '物联网终端与固件安全',
    workTitle: 'RouterFuzz：基于 CGI 语义恢复的家庭网关固件命令注入漏洞挖掘平台',
    workSummary: '自动化模拟常见嵌入式路由器 Web 后端并在无真机条件下验证漏洞。',
    workInnovation: 'QEMU NVRAM 环境自适应修复率达到 85%。',
    status: 'eliminated',
    schoolRank: 2,
    submittedAt: '2025-09-23 18:00:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-sjtu-1', 83, 'default', '实用度高但同类固件模拟研究较多。', '2025-10-29 16:30:00'),
      makeExpertScoreRecord('exp-hust-2', 83, 'default', '原型可正常运行复现。', '2025-10-30 10:15:00'),
    ],
  }),
  // ==========================================================================
  // 十、“我参与的”示例队伍（林远航作为受邀已同意队员，覆盖各非草稿状态）
  // ==========================================================================
  buildSeedWorksTeam({
    id: 'wteam-part-lin-pending',
    competitionId: 'comp-2026-llm-redteam',
    competitionTitle: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    teamName: '北航深眸Prompt安全联队',
    teamIntro: '聚焦多轮对话越狱意图演化识别与低延迟合规输出改写。',
    university: '北京航空航天大学',
    captainName: '周子昂',
    captainUsername: 'zhouza_buaa',
    captainPhone: '13810881201',
    captainEmail: 'zhouza@buaa.edu.cn',
    captainStudentId: '2023041201',
    captainDivisionDesc: '负责多轮越狱对抗样本生成引擎',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责语义安全护栏模型微调与评测',
    advisorName: '陈建国',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'GuardTurn：多轮交互大模型隐蔽越狱诱导拦截与安全重写网关',
    workSummary: '面向多轮上下文推理攻击，构建意图漂移追踪器与无感安全响应重写中间件。',
    workInnovation: '1. 支持 12 轮历史对话意图链状态预测；\n2. 拦截平均额外时延低于 22ms。',
    status: 'pending_review',
    submittedAt: '2026-10-27 14:20:00',
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-rejected',
    competitionId: 'comp-2026-openharmony-sec',
    competitionTitle: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    teamName: '北航微核机密计算组',
    teamIntro: '面向嵌入式 TEE 环境研发轻量级内存加密与驱动沙箱组件。',
    university: '北京航空航天大学',
    captainName: '许嘉宁',
    captainUsername: 'xujn_buaa',
    captainPhone: '13810881202',
    captainEmail: 'xujn@buaa.edu.cn',
    captainStudentId: '2023041208',
    captainDivisionDesc: '负责内核态页表隔离模块',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责安全驱动能力验证与基准测试',
    advisorName: '刘思远',
    trackType: '自由作品赛',
    freeTrackKeyword: { primary: '系统安全', secondary: '操作系统内核安全' },
    workTitle: 'MicroEnclave：面向资源受限开源微内核的可信内存隔离扩展',
    workSummary: '在无完整硬件加密引擎条件下实现驱动级内存页隔离与安全调用审计。',
    workInnovation: '内存额外开销控制在 6% 以内。',
    status: 'rejected',
    rejectReason: '技术方案白皮书缺少实机测试数据对比表，请补充性能基线测试结果后重新提交。',
    submittedAt: '2026-10-24 11:05:00',
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-notpromo',
    competitionId: 'comp-2026-iov-works',
    competitionTitle: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
    teamName: '北航智驾总线守卫队',
    teamIntro: '专注于新能源汽车 CAN-FD 总线轻量级报文认证与异常注入防护。',
    university: '北京航空航天大学',
    captainName: '沈嘉豪',
    captainUsername: 'shenjiahao',
    captainPhone: '13810992218',
    captainEmail: 'shenjh@buaa.edu.cn',
    captainStudentId: '2023041112',
    captainDivisionDesc: '负责 CAN-FD 轻量消息认证码调度算法',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责硬件台架攻击注入与延时测算',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '车联网与工业互联网安全',
    workTitle: 'CANFD-SecMAC：兼容车规级 MCU 的总线报文毫秒级认证防火墙',
    workSummary: '在不改动原车控制器硬件架构的前提下增加轻量报文认证标签，阻断恶意帧注入。',
    workInnovation: '总线负载增量低于 4.8%。',
    status: 'not_promoted_prelim',
    schoolRank: 3,
    submittedAt: '2026-10-22 16:40:00',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 82, 'default', '工程可行性较好，但创新深度略逊于前两名作品。'),
      makeExpertScoreRecord('exp-buaa-2', 81, 'default', '台架实验较扎实，推荐完善协议兼容测试。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-promo-pending',
    competitionId: 'comp-2026-cloudnative-works',
    competitionTitle: '2026“XX杯”云原生零信任与软件供应链治理作品赛',
    teamName: '北航容器网格纵深防线队',
    teamIntro: '基于 eBPF 与 SPIFFE 身份体系实现微服务集群零信任通信审计。',
    university: '北京航空航天大学',
    captainName: '顾清扬',
    captainUsername: 'guqy_buaa',
    captainPhone: '13691224508',
    captainEmail: 'guqy@buaa.edu.cn',
    captainStudentId: '2023041115',
    captainDivisionDesc: '负责 SPIFFE 动态工作负载签发链路',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责 eBPF 东西向异常调用策略引擎',
    advisorName: '赵振宇',
    trackType: '命题挑战赛',
    propositionDirection: '云原生与零信任架构安全',
    workTitle: 'MeshZT-eBPF：基于内核态身份标识的云原生微服务零信任微隔离引擎',
    workSummary: '实现跨节点 Pod 工作负载免证书改造的动态强身份绑定与越权调用阻断。',
    workInnovation: '东西向服务间通信鉴权 P99 时延低于 0.9ms。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'pending',
    schoolRank: 1,
    submittedAt: '2026-10-21 15:20:00',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-1', 91, 'default', '零信任身份与 eBPF 结合紧密，校内评审排名靠前。'),
      makeExpertScoreRecord('exp-buaa-2', 90, 'default', '原型部署演示流畅，建议晋级初赛。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-promo-rej',
    competitionId: 'comp-2026-telecom-antifraud',
    competitionTitle: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
    teamName: '北航涉诈语义情报协同组',
    teamIntro: '聚焦暗网黑产黑话辞典与跨平台涉诈团伙画像关联。',
    university: '北京航空航天大学',
    captainName: '陆景行',
    captainUsername: 'lujx_buaa',
    captainPhone: '13718229014',
    captainEmail: 'lujx@buaa.edu.cn',
    captainStudentId: '2023041052',
    captainDivisionDesc: '负责黑产暗语图谱挖掘引擎',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责流式线索去重与威胁情报导出模块',
    advisorName: '周文博',
    trackType: '命题挑战赛',
    propositionDirection: '电信反诈与威胁情报溯源',
    workTitle: 'JargonMiner：面向暗网与涉诈黑灰产的黑话实体挖掘及团伙归因系统',
    workSummary: '自动识别并归并跨社交渠道的涉诈黑话关键词，构建涉诈账号关联分析图谱。',
    workInnovation: '黑话新词冷启动识别 F1 值达 91.4%。',
    status: 'pending_promotion',
    secretariatAuditStatus: 'rejected',
    secretariatRejectReason: '高校报送的校赛成绩单缺少校级竞赛管理部门公章签批页，请高校管理员补充盖章文件后重报。',
    schoolRank: 1,
    submittedAt: '2026-10-20 18:10:00',
    schoolAssignedExperts: [
      makeExpertScoreRecord('exp-buaa-3', 90, 'default', '场景针对性强，线索归因准确率高。'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-prelim',
    competitionId: 'comp-2026-quantum-crypto',
    competitionTitle: '2026“XX杯”量子通信协议安全与抗量子密码工程挑战赛',
    teamName: '北航格密硬件协同团队',
    teamIntro: '研究国密 SM9 与 ML-KEM 混合协议的轻量级软硬件协同加速。',
    university: '北京航空航天大学',
    captainName: '高志鹏',
    captainUsername: 'gaozp_buaa',
    captainPhone: '13810778823',
    captainEmail: 'gaozp@buaa.edu.cn',
    captainStudentId: '2023041608',
    captainDivisionDesc: '负责混合密钥封装协议与流水线优化',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责抗侧信道功耗测试与性能压测',
    advisorName: '陈建国',
    trackType: '命题挑战赛',
    propositionDirection: '密码应用与抗量子安全',
    workTitle: 'HybridKEM-SoC：面向工业安全网关的抗量子混合密钥协商加速协处理器',
    workSummary: '实现 SM9 与 ML-KEM 双通道快速密钥封装并内置一阶掩码侧信道防护。',
    workInnovation: 'FPGA 资源占用降低 24%，通过一阶 TVLA 检测。',
    status: 'prelim_reviewing',
    schoolRank: 1,
    submittedAt: '2026-10-19 13:45:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-2', 91, 'default', '工程实现严谨，掩码测试报告完整。', '2026-10-27 09:30:00'),
      makeExpertScoreRecord('exp-ustc-1', 'pending'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-elim',
    competitionId: 'comp-2026-data',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛',
    teamName: '北航隐私求交探索组',
    teamIntro: '面向跨机构金融联合风控场景构建高并发安全多方隐私求交工具。',
    university: '北京航空航天大学',
    captainName: '蒋天佑',
    captainUsername: 'jiangty_buaa',
    captainPhone: '13810771923',
    captainEmail: 'jiangty@buaa.edu.cn',
    captainStudentId: '2023041702',
    captainDivisionDesc: '负责布谷鸟哈希与不经意传输优化',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责跨广域网带宽压缩与评测脚本',
    advisorName: '刘思远',
    trackType: '命题挑战赛',
    propositionDirection: '数据安全与隐私计算',
    workTitle: 'FastPSI-WAN：低带宽环境下百万级跨机构安全隐私求交系统',
    workSummary: '结合稀疏矩阵向量压缩减少广域网多方求交通信轮次与带宽开销。',
    workInnovation: '在 50Mbps 带宽下百万级求交耗时缩短至 6.4 秒。',
    status: 'eliminated',
    schoolRank: 1,
    submittedAt: '2026-10-16 10:20:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-pku-1', 83, 'default', '通信优化有一定效果，但与国内外主流开源 PSI 方案对比尚不充分。', '2026-10-26 11:20:00'),
      makeExpertScoreRecord('exp-zju-1', 84, 'default', '工程原型稳定，创新突破点偏少。', '2026-10-26 15:10:00'),
    ],
  }),
  buildSeedWorksTeam({
    id: 'wteam-part-lin-finalist',
    competitionId: 'comp-2026-ai-pilot',
    competitionTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
    teamName: '北航智算内容水印联队',
    teamIntro: '聚焦多模态生成图像与视频的隐式鲁棒版权水印与伪造溯源。',
    university: '北京航空航天大学',
    captainName: '苏沐宸',
    captainUsername: 'sumuchen',
    captainPhone: '13910882341',
    captainEmail: 'sumc@buaa.edu.cn',
    captainStudentId: '2023041039',
    captainDivisionDesc: '负责扩散模型隐空间鲁棒水印嵌入器',
    mateName: '林远航',
    mateUniversity: '北京航空航天大学',
    matePhone: '13810246921',
    mateEmail: 'linyh@buaa.edu.cn',
    mateConfirmStatus: 'accepted',
    mateDivisionDesc: '负责抗裁剪/重编码提取验证网关与演示系统',
    advisorName: '陈明远',
    trackType: '命题挑战赛',
    propositionDirection: '人工智能与大模型安全',
    workTitle: 'DiffMark-Trace：面向 AIGC 图像视频的高鲁棒隐式版权水印与伪造溯源平台',
    workSummary: '在生成式图像与视频扩散采样阶段无感注入不可见追踪水印，支持社交媒体二次压缩后高置信度提取。',
    workInnovation: '1. 经 JPEG 压缩与截图重拍后水印比特提取准确率仍高于 97%；\n2. 支持微秒级公开溯源凭证核验。',
    status: 'finalist',
    schoolRank: 1,
    prelimRank: 2,
    hasFinalSupplements: true,
    submittedAt: '2026-09-12 15:30:00',
    prelimAssignedExperts: [
      makeExpertScoreRecord('exp-tsinghua-1', 94, 'default', '抗重压缩鲁棒性指标十分突出，具有很好的内容合规监管价值。', '2026-10-05 16:20:00'),
      makeExpertScoreRecord('exp-zju-1', 93, 'default', '演示系统完成度高，实验结果扎实。', '2026-10-06 10:15:00'),
    ],
  }),
];

INITIAL_WORKS_TEAMS.push(...ENRICHED_WORKS_TEAMS);

// 补充：林远航（指导教师视角）在已结束历届作品赛中的晋级决赛示例记录
INITIAL_WORKS_TEAMS.push({
  id: 'wteam-part-lin-advisor-finalist',
  competitionId: 'comp-2025-works-archive',
  competitionTitle: '2025第四届“XX杯”全国大学生信息安全创新作品赛（历届成果）',
  teamName: '北航星盾供应链审计队',
  teamIntro: '第四届作品赛全国二等奖战队，聚焦开源软件供应链恶意投毒静态检测与SBOM溯源。',
  university: '北京航空航天大学',
  captainName: '许嘉宁',
  captainUsername: 'xujianing',
  captainPhone: '13910668421',
  captainEmail: 'xujn@buaa.edu.cn',
  captainStudentId: '2022041092',
  captainDivisionDesc: '负责依赖图构建与恶意提交特征提取引擎',
  members: [
    {
      id: 'wm-lin-adv-m1',
      name: '韩明轩',
      phone: '13710229318',
      email: 'hanmx@buaa.edu.cn',
      university: '北京航空航天大学',
      studentOrStaffId: '2022041105',
      role: 'member',
      divisionDesc: '负责SBOM自动化生成与可视化审计报告',
      confirmStatus: 'accepted',
    },
    {
      id: 'wm-lin-adv-1',
      name: '林远航',
      phone: '13810246921',
      email: 'linyh@buaa.edu.cn',
      university: '北京航空航天大学',
      studentOrStaffId: 'T20200138',
      role: 'advisor',
      divisionDesc: '指导教师（往届指导教师视角演示）',
      confirmStatus: 'accepted',
    },
  ],
  memberDivisionText:
    '许嘉宁-负责依赖图构建与恶意提交特征提取引擎；韩明轩-负责SBOM自动化生成与可视化审计报告。',
  trackType: '自由作品赛',
  freeTrackKeyword: { primary: '系统安全', secondary: '软件供应链安全' },
  workTitle: 'ChainGuard-SBOM：开源软件供应链投毒预警与全链路依赖审计平台',
  workSummary:
    '面向 npm/PyPI/Maven 多生态依赖包构建静态语义差分与动态沙箱行为指纹模型，在 CI/CD 流水线中秒级阻断隐蔽投毒包。',
  workInnovation:
    '1. 首创包版本 AST 突变与外联权限增量联合打分机制；\n2. 兼容 CycloneDX/SPDX 标准，一键生成可核验供应链安全证明。',
  attachments: [
    {
      id: 'watt-lin-adv-1',
      slot: 'techDoc',
      name: 'ChainGuard-SBOM技术方案白皮书.pdf',
      sizeBytes: 14200000,
      sizeLabel: '13.5 MB',
      ext: 'pdf',
      uploadedAt: '2025-09-16 14:20:00',
    },
    {
      id: 'watt-lin-adv-2',
      slot: 'demoVideo',
      name: 'ChainGuard-SBOM系统演示视频.mp4',
      sizeBytes: 196000000,
      sizeLabel: '186.9 MB',
      ext: 'mp4',
      uploadedAt: '2025-09-16 14:28:00',
    },
    {
      id: 'watt-lin-adv-3',
      slot: 'codePackage',
      name: 'chainguard-sbom-v1.0.zip',
      sizeBytes: 68000000,
      sizeLabel: '64.8 MB',
      ext: 'zip',
      uploadedAt: '2025-09-16 14:32:00',
    },
  ],
  finalSupplementAttachments: [],
  versions: [
    {
      version: 'V1.0',
      submittedAt: '2025-09-16 14:35:00',
      summary: '正式提交作品参与第四届作品赛评审',
      fileCount: 3,
    },
  ],
  status: 'finalist',
  submittedAt: '2025-09-16 14:35:00',
  createdAt: '2025-08-22 10:00:00',
  updatedAt: '2025-10-30 16:40:00',
  schoolAuditedAt: '2025-09-25 11:00:00',
  advancementSubmittedAt: '2025-09-30 15:20:00',
  secretariatAuditStatus: 'approved',
  secretariatAuditedAt: '2025-10-08 09:30:00',
  schoolAssignedExperts: [
    makeExpertScoreRecord('exp-buaa-1', 91, 'default', '供应链检测场景清晰，工程落地度高。', '2025-09-28 16:10:00'),
  ],
  prelimAssignedExperts: [
    makeExpertScoreRecord('exp-tsinghua-1', 90, 'default', '差分审计思路扎实，推荐晋级总决赛。', '2025-10-22 10:45:00'),
    makeExpertScoreRecord('exp-sjtu-1', 91, 'default', '标准兼容性和可视化报表表现良好。', '2025-10-23 15:20:00'),
  ],
  schoolRank: 2,
  prelimRank: 4,
  isPromotedToPrelim: true,
  isFinalistSelected: true,
});

// 统一补齐初始示例队伍的作品提交编号、电子回执号、操作类型与变更记录元数据
INITIAL_WORKS_TEAMS.forEach((team) => {
  if (!team.versions || team.versions.length === 0) return;
  const resolvedTrackLabel = formatWorksTrackLabel(team);
  const totalVersions = team.versions.length;
  team.versions = team.versions.map((ver, idx) => {
    const verNum = idx + 1;
    const actionType: WorksSubmissionActionType =
      ver.actionType || (idx === 0 ? 'initial_submit' : 'resubmit_after_reject');
    const actionLabel =
      ver.actionLabel ||
      (actionType === 'initial_submit'
        ? '首次正式提交'
        : actionType === 'finalist_modify'
        ? '晋级决赛补充修改提交'
        : actionType === 'admin_edit'
        ? '管理员特批调整'
        : '驳回修改后重新提交');
    const allAtts = [...team.attachments];
    const attachmentItems =
      ver.attachmentItems && ver.attachmentItems.length > 0
        ? ver.attachmentItems
        : allAtts.map((a) => ({
            slot: a.slot,
            name:
              idx < totalVersions - 1 && !ver.attachmentNames?.length
                ? a.name.replace(/(\.[^.]+)$/, `_V${verNum}$1`)
                : a.name,
            sizeLabel: a.sizeLabel,
            sizeBytes: a.sizeBytes,
          }));
    const previousRejectInfo =
      ver.previousRejectInfo ||
      (actionType === 'resubmit_after_reject'
        ? {
            stage: team.secretariatRejectReason ? '秘书处初审' : '高校资格审核',
            rejectedBy: team.secretariatRejectReason
              ? '秘书处管理员'
              : `${team.university}管理员`,
            rejectedAt: team.schoolAuditedAt || team.updatedAt || ver.submittedAt,
            reason:
              team.secretariatRejectReason ||
              team.rejectReason ||
              `上一版材料存在待完善项（${ver.summary || '请补充演示视频与核心创新说明'}），请按意见修改后重新提交。`,
          }
        : undefined);
    return {
      ...ver,
      submissionCode:
        ver.submissionCode || generateWorksSubmissionCode(team.id, verNum, ver.submittedAt),
      receiptNo: ver.receiptNo || generateWorksReceiptNo(team.id, verNum, ver.submittedAt),
      actionType,
      actionLabel,
      operatorName: ver.operatorName || team.captainName,
      workTitle: ver.workTitle || team.workTitle,
      workSummary: ver.workSummary || team.workSummary,
      workInnovation: ver.workInnovation || team.workInnovation,
      trackLabel: ver.trackLabel || resolvedTrackLabel,
      attachmentNames:
        ver.attachmentNames && ver.attachmentNames.length > 0
          ? ver.attachmentNames
          : attachmentItems.map((a) =>
              a.sizeLabel ? `${a.name}（${a.sizeLabel}）` : a.name
            ),
      attachmentItems,
      previousRejectInfo,
      changeDetails:
        ver.changeDetails && ver.changeDetails.length > 0
          ? ver.changeDetails
          : [ver.summary],
      fileCount: ver.fileCount || attachmentItems.length,
    };
  });
});

// ============================================================================
// 初始高校晋级申报批次（供秘书处 Tab 3【晋级名单初审】直接审阅，覆盖多赛事与多高校）
// ============================================================================

export const INITIAL_WORKS_PROMOTION_BATCHES: WorksSchoolPromotionBatch[] = [
  // comp-2026-llm-redteam
  {
    id: 'wbatch-zju-1',
    eventId: 'comp-2026-llm-redteam',
    university: '浙江大学',
    submittedBy: '浙大竞赛办·顾老师（高校管理员）',
    submittedAt: '2026-10-26 18:10:00',
    teamIds: ['wteam-zju-pending-promo'],
    proofFileName: '浙江大学2026大模型作品赛校赛成绩单及晋级公章证明.pdf',
    proofFileSize: '2.4 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-buaa-secpending',
    eventId: 'comp-2026-llm-redteam',
    university: '北京航空航天大学',
    submittedBy: '北航网安学院·赵老师（高校管理员）',
    submittedAt: '2026-10-26 17:45:00',
    teamIds: ['wteam-buaa-stage6-secpending'],
    proofFileName: '北京航空航天大学2026大模型红蓝对抗赛晋级推荐名单.pdf',
    proofFileSize: '2.2 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-ustc-llm-pending',
    eventId: 'comp-2026-llm-redteam',
    university: '中国科学技术大学',
    submittedBy: '中科大网安学院·陈老师（高校管理员）',
    submittedAt: '2026-10-27 10:20:00',
    teamIds: ['wteam-llm-ustc-promo'],
    proofFileName: '中国科学技术大学2026大模型安全作品赛校赛晋级申报表（盖章）.pdf',
    proofFileSize: '1.9 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-uestc-llm-pending',
    eventId: 'comp-2026-llm-redteam',
    university: '电子科技大学',
    submittedBy: '电子科大竞赛办·李老师（高校管理员）',
    submittedAt: '2026-10-27 11:05:00',
    teamIds: ['wteam-llm-uestc-promo'],
    proofFileName: '电子科技大学2026作品赛校内选拔晋级推荐公函（盖章扫描件）.jpg',
    proofFileSize: '1.7 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-tsinghua-1',
    eventId: 'comp-2026-llm-redteam',
    university: '清华大学',
    submittedBy: '清华网研院·孙老师（高校管理员）',
    submittedAt: '2026-10-24 16:20:00',
    teamIds: ['wteam-tsinghua-prelim-1'],
    proofFileName: '清华大学校赛评审结果及推荐晋级盖章名单.pdf',
    proofFileSize: '1.9 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 10:00:00',
  },
  {
    id: 'wbatch-sjtu-1',
    eventId: 'comp-2026-llm-redteam',
    university: '上海交通大学',
    submittedBy: '上交网安学院·吴老师（高校管理员）',
    submittedAt: '2026-10-24 17:05:00',
    teamIds: ['wteam-sjtu-prelim-2'],
    proofFileName: '上海交通大学作品赛校赛晋级推荐证明材料.pdf',
    proofFileSize: '2.1 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 10:15:00',
  },
  {
    id: 'wbatch-pku-llm-approved',
    eventId: 'comp-2026-llm-redteam',
    university: '北京大学',
    submittedBy: '北大计算机学院·裴老师（高校管理员）',
    submittedAt: '2026-10-24 14:30:00',
    teamIds: ['wteam-llm-pku-prelim'],
    proofFileName: '北京大学2026生成式大模型创新赛推荐晋级名单（公章版）.pdf',
    proofFileSize: '2.0 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 09:40:00',
  },
  {
    id: 'wbatch-nuaa-llm-rejected',
    eventId: 'comp-2026-llm-redteam',
    university: '南京航空航天大学',
    submittedBy: '南航计算机学院·张老师（高校管理员）',
    submittedAt: '2026-10-26 14:20:00',
    teamIds: ['wteam-llm-nuaa-secrej'],
    proofFileName: '南京航空航天大学2026大模型安全赛晋级名单（缺盖章页）.pdf',
    proofFileSize: '1.5 MB',
    status: 'rejected',
    rejectReason: '该校申报批次附件中的校赛成绩单缺少校级竞赛办盖章页，请补齐盖章扫描件后重新申报。',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-27 09:30:00',
  },
  {
    id: 'wbatch-buaa-llm-finalist-approved',
    eventId: 'comp-2026-llm-redteam',
    university: '北京航空航天大学',
    submittedBy: '北航网安学院·赵老师（高校管理员）',
    submittedAt: '2026-10-23 19:10:00',
    teamIds: ['wteam-llm-buaa-finalist', 'wteam-llm-buaa-eliminated'],
    proofFileName: '北京航空航天大学2026大模型红蓝对抗赛首轮晋级确认公函（盖章版）.pdf',
    proofFileSize: '2.6 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-24 10:05:00',
  },
  {
    id: 'wbatch-hit-llm-approved',
    eventId: 'comp-2026-llm-redteam',
    university: '哈尔滨工业大学',
    submittedBy: '哈工大网安学院·高老师（高校管理员）',
    submittedAt: '2026-10-24 11:30:00',
    teamIds: ['wteam-llm-hit-finalist'],
    proofFileName: '哈尔滨工业大学2026大模型安全创新赛校赛晋级推荐名单（盖章）.pdf',
    proofFileSize: '2.0 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 10:25:00',
  },
  {
    id: 'wbatch-xidian-llm-pending',
    eventId: 'comp-2026-llm-redteam',
    university: '西安电子科技大学',
    submittedBy: '西电网信院·马老师（高校管理员）',
    submittedAt: '2026-10-27 15:20:00',
    teamIds: ['wteam-llm-xidian-promo-1', 'wteam-llm-xidian-promo-2'],
    proofFileName: '西安电子科技大学2026大模型安全作品赛校赛晋级推荐公函（盖章版）.pdf',
    proofFileSize: '2.1 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-scu-llm-rejected',
    eventId: 'comp-2026-llm-redteam',
    university: '四川大学',
    submittedBy: '川大网安学院·周老师（高校管理员）',
    submittedAt: '2026-10-26 11:30:00',
    teamIds: ['wteam-llm-scu-secrej-1', 'wteam-llm-scu-secrej-2'],
    proofFileName: '四川大学2026作品赛校内选拔推荐汇总表（草稿）.pdf',
    proofFileSize: '1.4 MB',
    status: 'rejected',
    rejectReason: '上传的证明材料文件为草稿版（无院系/竞赛办签章且缺少公示截图），请补充正式盖章文件后重新申报。',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-27 10:15:00',
  },
  {
    id: 'wbatch-tongji-llm-withdrawn',
    eventId: 'comp-2026-llm-redteam',
    university: '同济大学',
    submittedBy: '同济电信学院·刘老师（高校管理员）',
    submittedAt: '2026-10-26 16:50:00',
    teamIds: ['wteam-llm-tongji-withdrawn-1', 'wteam-llm-tongji-withdrawn-2'],
    proofFileName: '同济大学2026大模型创新赛校内推荐证明材料（已盖章）.pdf',
    proofFileSize: '1.8 MB',
    status: 'withdrawn',
  },
  {
    id: 'wbatch-cqu-llm-withdrawn',
    eventId: 'comp-2026-llm-redteam',
    university: '重庆大学',
    submittedBy: '重大计算机学院·张老师（高校管理员）',
    submittedAt: '2026-10-26 18:05:00',
    teamIds: ['wteam-llm-cqu-withdrawn-1'],
    proofFileName: '重庆大学2026作品赛校内推荐申报表.pdf',
    proofFileSize: '1.5 MB',
    status: 'withdrawn',
  },
  {
    id: 'wbatch-bit-llm-approved',
    eventId: 'comp-2026-llm-redteam',
    university: '北京理工大学',
    submittedBy: '北理工网安学院·韩老师（高校管理员）',
    submittedAt: '2026-10-24 15:10:00',
    teamIds: ['wteam-llm-bit-prelim-1'],
    proofFileName: '北京理工大学2026生成式大模型创新赛晋级确认公函（盖章）.pdf',
    proofFileSize: '2.0 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 11:00:00',
  },

  // comp-2026-openharmony-sec
  {
    id: 'wbatch-zju-oh-pending',
    eventId: 'comp-2026-openharmony-sec',
    university: '浙江大学',
    submittedBy: '浙大竞赛办·顾老师（高校管理员）',
    submittedAt: '2026-10-27 09:45:00',
    teamIds: ['wteam-oh-zju-promo'],
    proofFileName: '浙江大学开源操作系统内核作品赛直接推荐晋级说明.pdf',
    proofFileSize: '1.8 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-fudan-oh-rejected',
    eventId: 'comp-2026-openharmony-sec',
    university: '复旦大学',
    submittedBy: '复旦计算机学院·韩老师（高校管理员）',
    submittedAt: '2026-10-25 16:00:00',
    teamIds: ['wteam-oh-fudan-promo-rej'],
    proofFileName: '复旦大学作品赛晋级推荐名单（缺盖章页）.pdf',
    proofFileSize: '1.3 MB',
    status: 'rejected',
    rejectReason: '该校申报晋级证明附件未列明跨方向排序规则且缺少院系盖章，请补全后重新上报。',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-26 11:20:00',
  },
  {
    id: 'wbatch-sjtu-oh-approved',
    eventId: 'comp-2026-openharmony-sec',
    university: '上海交通大学',
    submittedBy: '上交网安学院·吴老师（高校管理员）',
    submittedAt: '2026-10-24 15:30:00',
    teamIds: ['wteam-oh-sjtu-prelim'],
    proofFileName: '上海交通大学开源操作系统作品赛晋级初审确认单.pdf',
    proofFileSize: '1.6 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 14:10:00',
  },

  // comp-2026-iov-works
  {
    id: 'wbatch-jlu-iov-pending',
    eventId: 'comp-2026-iov-works',
    university: '吉林大学',
    submittedBy: '吉大汽车工程学院·崔老师（高校管理员）',
    submittedAt: '2026-10-27 14:15:00',
    teamIds: ['wteam-iov-jlu-promo'],
    proofFileName: '吉林大学车联网安全作品赛校赛结果与晋级公函.pdf',
    proofFileSize: '2.0 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-seu-iov-approved',
    eventId: 'comp-2026-iov-works',
    university: '东南大学',
    submittedBy: '东南大学网安学院·程老师（高校管理员）',
    submittedAt: '2026-10-24 11:20:00',
    teamIds: ['wteam-iov-seu-prelim'],
    proofFileName: '东南大学车联网与工控安全作品赛校内选拔晋级名单.pdf',
    proofFileSize: '1.9 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 16:00:00',
  },

  // comp-2026-cloudnative-works
  {
    id: 'wbatch-xidian-cn-pending',
    eventId: 'comp-2026-cloudnative-works',
    university: '西安电子科技大学',
    submittedBy: '西电网信院·马老师（高校管理员）',
    submittedAt: '2026-10-26 16:40:00',
    teamIds: ['wteam-cn-xidian-promo'],
    proofFileName: '西安电子科技大学云原生安全作品赛补报晋级证明函.pdf',
    proofFileSize: '1.7 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-tsinghua-cn-approved',
    eventId: 'comp-2026-cloudnative-works',
    university: '清华大学',
    submittedBy: '清华网研院·孙老师（高校管理员）',
    submittedAt: '2026-10-21 15:00:00',
    teamIds: ['wteam-cn-tsinghua-fin'],
    proofFileName: '清华大学云原生零信任作品赛校赛推荐晋级名单.pdf',
    proofFileSize: '2.3 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-22 10:00:00',
  },
  {
    id: 'wbatch-zju-cn-approved',
    eventId: 'comp-2026-cloudnative-works',
    university: '浙江大学',
    submittedBy: '浙大竞赛办·顾老师（高校管理员）',
    submittedAt: '2026-10-21 15:30:00',
    teamIds: ['wteam-cn-zju-fin'],
    proofFileName: '浙江大学云原生作品赛推荐晋级公章文件.pdf',
    proofFileSize: '2.1 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-22 10:15:00',
  },

  // comp-2026-telecom-antifraud
  {
    id: 'wbatch-whu-tele-pending',
    eventId: 'comp-2026-telecom-antifraud',
    university: '武汉大学',
    submittedBy: '武大网安学院·张老师（高校管理员）',
    submittedAt: '2026-10-27 15:20:00',
    teamIds: ['wteam-tele-whu-promo'],
    proofFileName: '武汉大学2026反诈溯源大赛校赛推荐晋级证明.pdf',
    proofFileSize: '1.8 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-xidian-tele-pending',
    eventId: 'comp-2026-telecom-antifraud',
    university: '西安电子科技大学',
    submittedBy: '西电网信院·胡老师（高校管理员）',
    submittedAt: '2026-10-27 16:05:00',
    teamIds: ['wteam-tele-xidian-promo'],
    proofFileName: '西安电子科技大学2026反诈黑产溯源赛晋级申报单.pdf',
    proofFileSize: '1.5 MB',
    status: 'pending',
  },

  // comp-2026-quantum-crypto
  {
    id: 'wbatch-pku-qc-pending',
    eventId: 'comp-2026-quantum-crypto',
    university: '北京大学',
    submittedBy: '北大计算机学院·沈老师（高校管理员）',
    submittedAt: '2026-10-27 13:10:00',
    teamIds: ['wteam-qc-pku-promo'],
    proofFileName: '北京大学2026抗量子密码挑战赛推荐晋级公函.pdf',
    proofFileSize: '1.9 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-nju-qc-pending',
    eventId: 'comp-2026-quantum-crypto',
    university: '南京大学',
    submittedBy: '南大软件学院·程老师（高校管理员）',
    submittedAt: '2026-10-27 14:45:00',
    teamIds: ['wteam-qc-nju-promo'],
    proofFileName: '南京大学2026量子通信安全赛晋级推荐名单.pdf',
    proofFileSize: '1.6 MB',
    status: 'pending',
  },

  // comp-2026-data
  {
    id: 'wbatch-buaa-secrej',
    eventId: 'comp-2026-data',
    university: '北京航空航天大学',
    submittedBy: '北航网安学院·赵老师（高校管理员）',
    submittedAt: '2026-10-25 18:10:00',
    teamIds: ['wteam-buaa-stage9-secrej'],
    proofFileName: '北京航空航天大学数据安全专项赛晋级推荐名单（初版）.pdf',
    proofFileSize: '1.8 MB',
    status: 'rejected',
    rejectReason: '本校晋级名单所附校赛成绩单公章页模糊且缺少专家签名页，请高校管理员核验后重新提交晋级名单。',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-26 14:30:00',
  },
  {
    id: 'wbatch-zju-data-pending',
    eventId: 'comp-2026-data',
    university: '浙江大学',
    submittedBy: '浙大竞赛办·顾老师（高校管理员）',
    submittedAt: '2026-10-27 12:30:00',
    teamIds: ['wteam-data-zju-promo'],
    proofFileName: '浙江大学数据安全与隐私计算专项赛校赛推荐晋级名单.pdf',
    proofFileSize: '2.2 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-pku-data-approved',
    eventId: 'comp-2026-data',
    university: '北京大学',
    submittedBy: '北大计算机学院·沈老师（高校管理员）',
    submittedAt: '2026-10-24 10:15:00',
    teamIds: ['wteam-data-pku-prelim'],
    proofFileName: '北京大学数据安全专项赛晋级推荐确认表.pdf',
    proofFileSize: '1.9 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 09:20:00',
  },
];

// ============================================================================
// 评审专家分配操作记录（校内选拔 & 初赛选拔，简洁留痕）
// ============================================================================

export interface WorksAssignOperationLog {
  id: string;
  eventId: string;
  stage: 'school' | 'prelim';
  university: string; // 校内选拔为对应高校名称；初赛选拔为 '全部高校' 或涉及范围摘要
  operator: string;
  operatedAt: string;
  action: '批量分配发布' | '单件调整/增派' | '更换专家' | '作废/移除专家';
  summary: string;
}

const WORKS_ASSIGN_LOGS_STORAGE_KEY = 'greatwall_works_assign_logs_v1';

export const INITIAL_WORKS_ASSIGN_LOGS: WorksAssignOperationLog[] = [
  {
    id: 'wassign-log-seed-1',
    eventId: 'comp-2026-llm-redteam',
    stage: 'school',
    university: '北京航空航天大学',
    operator: '北航网安学院·赵老师',
    operatedAt: '2026-10-22 14:15:30',
    action: '批量分配发布',
    summary: '试算通过后发布：涉及 2 件作品，每件 3 位专家，通知 3 位本校专家。',
  },
  {
    id: 'wassign-log-seed-2',
    eventId: 'comp-2026-llm-redteam',
    stage: 'school',
    university: '北京航空航天大学',
    operator: '北航网安学院·赵老师',
    operatedAt: '2026-10-24 09:42:10',
    action: '单件调整/增派',
    summary: '为「北航星盾队」补充指派 1 位校内评审专家。',
  },
  {
    id: 'wassign-log-seed-3',
    eventId: 'comp-2026-llm-redteam',
    stage: 'prelim',
    university: '全部高校',
    operator: '组委会秘书处管理员',
    operatedAt: '2026-10-26 16:08:45',
    action: '批量分配发布',
    summary: '试算通过后发布：覆盖 4 所高校共 5 件作品，每件 3 位专家，已启用同校回避。',
  },
  {
    id: 'wassign-log-seed-4',
    eventId: 'comp-2026-data',
    stage: 'school',
    university: '浙江大学',
    operator: '浙大竞赛办·顾老师',
    operatedAt: '2026-10-25 11:20:08',
    action: '批量分配发布',
    summary: '涉及 3 件作品，每件 3 位本校专家，截止时间 2026-11-05 23:59:59。',
  },
];

export function loadWorksAssignLogs(): WorksAssignOperationLog[] {
  if (typeof window === 'undefined') return INITIAL_WORKS_ASSIGN_LOGS;
  try {
    const raw = window.localStorage.getItem(WORKS_ASSIGN_LOGS_STORAGE_KEY);
    if (!raw) return INITIAL_WORKS_ASSIGN_LOGS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_WORKS_ASSIGN_LOGS;
  } catch {
    return INITIAL_WORKS_ASSIGN_LOGS;
  }
}

export function saveWorksAssignLogs(logs: WorksAssignOperationLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORKS_ASSIGN_LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // 忽略本地存储空间限制
  }
}

