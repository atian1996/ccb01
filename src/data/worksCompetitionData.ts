// ============================================================================
// 作品赛（Works Competition）全链路数据模型与初始演示数据
// 涵盖：作品赛报名配置、9大命题方向、专家库、10态作品赛队伍、高校晋级申报批次
// ============================================================================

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

export type WorksTrackType = '命题挑战赛' | '自由作品赛';

/**
 * 作品赛全链路 11 阶段状态机：
 * 组建中 / 邀请中 / 已提交 / 校内评审中 / 已驳回 / 待秘书处初审 / 未晋级初赛 / 初赛评审中 / 已晋级决赛 / 未晋级决赛 / 已解散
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
    label: '未晋级决赛',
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
  allowCrossSchool: boolean;
  // 作品赛专属配置
  enableSchoolReview: boolean; // 【校内评审开关】：开启 / 关闭
  schoolPromoMode: 'ratio' | 'count'; // 校赛晋级：按比例(%) 或 按数量(支)
  schoolPromoValue: number;
  prelimPromoMode: 'ratio' | 'count'; // 初赛晋级决赛：按比例(%) 或 按数量(支)
  prelimPromoValue: number;
  scoreDiffThreshold: number; // 分差预警阈值（如 3 分）
  scoringDimensions: WorksScoringDimension[]; // 动态评分维度模板
  schoolReviewDeadline?: string; // 校内评审截止时间
  prelimReviewDeadline?: string; // 初赛评审截止时间
  enableBlindReview?: boolean; // 是否开启盲评（隐藏队伍名称显示队伍编号）
  updatedAt: string;
}

export type WorksAttachmentSlot =
  | 'techDoc'
  | 'demoVideo'
  | 'codePackage'
  | 'supplement'
  | 'finalSupplement';

export interface WorksAttachmentItem {
  id: string;
  slot: WorksAttachmentSlot;
  name: string;
  sizeBytes: number;
  sizeLabel: string;
  ext: string;
  uploadedAt: string;
}

export interface WorksVersionRecord {
  version: string; // V1.0, V2.0...
  submittedAt: string;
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
  confirmStatus: 'accepted' | 'pending' | 'declined';
  declineReason?: string;
}

export interface WorksExpertProfile {
  id: string;
  name: string;
  university: string;
  title: string;
  directions: string[];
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
  members: WorksMemberItem[];
  memberDivisionText: string; // 成员分工（文本）
  trackType: WorksTrackType;
  propositionDirection?: string; // 命题挑战赛必选（9类方向）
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
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

// ============================================================================
// 辅助函数：状态计算、评分统计、分差预警计算
// ============================================================================

export const WORKS_ATTACHMENT_SLOTS_META: {
  slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>;
  label: string;
  required: boolean;
  acceptExts: string[];
  hint: string;
}[] = [
  {
    slot: 'techDoc',
    label: '技术方案文档',
    required: true,
    acceptExts: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'md'],
    hint: '必传 · 支持 PDF / DOC / DOCX / PPT / PPTX / MD，阐述架构设计与关键实现',
  },
  {
    slot: 'demoVideo',
    label: '演示视频',
    required: true,
    acceptExts: ['mp4', 'mov', 'mkv', 'avi', 'webm'],
    hint: '必传 · 支持 MP4 / MOV / MKV / AVI，清晰演示系统运行效果与核心功能',
  },
  {
    slot: 'codePackage',
    label: '代码包',
    required: true,
    acceptExts: ['zip', 'rar', '7z', 'gz', 'tar'],
    hint: '必传 · 支持 ZIP / RAR / 7Z / TAR.GZ，包含核心源码与部署说明 README',
  },
  {
    slot: 'supplement',
    label: '其他补充材料',
    required: false,
    acceptExts: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'zip', 'rar', '7z', 'mp4', 'txt'],
    hint: '选传 · 如第三方评测报告、软著/专利受理通知、开源仓库说明等',
  },
];

export function computeWorksRegStatus(
  config: WorksRegistrationConfig,
  nowStr = '2026-10-28 12:00:00'
): {
  key: 'upcoming' | 'open' | 'ended' | 'closed';
  label: '未开始' | '开启中' | '已截止' | '已关闭';
  badgeClass: string;
} {
  if (config.isEarlyClosed) {
    return {
      key: 'closed',
      label: '已关闭',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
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
 * - 若未分配专家或存在未打分专家，averageScore 为 null（列表显示 "-"），但 currentScore 会实时展示当前已评专家均分
 * - 增派仲裁专家计分规则：已评人数 >= 4 时自动去掉 1 个最高分与 1 个最低分取平均，否则取算术平均
 * - 计算最高分与最低分之差 scoreDiff，便于分差预警标红
 */
export function computeExpertReviewSummary(records: WorksExpertScoreRecord[]): {
  assignedCount: number;
  scoredCount: number;
  isAllScored: boolean;
  averageScore: number | null;
  currentScore: number | null;
  usedTrimmedMean: boolean;
  calcRuleLabel: string;
  scoreDiff: number;
  maxScore: number | null;
  minScore: number | null;
} {
  const assignedCount = records.length;
  const scored = records.filter(
    (r) => r.status === 'scored' && typeof r.totalScore === 'number'
  );
  const scoredCount = scored.length;
  const isAllScored = assignedCount > 0 && scoredCount === assignedCount;
  if (scoredCount === 0) {
    return {
      assignedCount,
      scoredCount: 0,
      isAllScored: false,
      averageScore: null,
      currentScore: null,
      usedTrimmedMean: false,
      calcRuleLabel: '暂无专家打分',
      scoreDiff: 0,
      maxScore: null,
      minScore: null,
    };
  }
  const scores = scored.map((r) => r.totalScore as number).sort((a, b) => a - b);
  const minVal = scores[0];
  const maxVal = scores[scores.length - 1];
  const usedTrimmedMean = scores.length >= 4;
  const effectiveScores = usedTrimmedMean ? scores.slice(1, -1) : scores;
  const calculated = Number(
    (effectiveScores.reduce((acc, v) => acc + v, 0) / effectiveScores.length).toFixed(2)
  );
  const calcRuleLabel = usedTrimmedMean
    ? `共 ${scoredCount} 人已评，已自动去掉 1 个最高分(${maxVal})与 1 个最低分(${minVal})取平均`
    : `${scoredCount} 人算术平均`;
  return {
    assignedCount,
    scoredCount,
    isAllScored,
    averageScore: isAllScored ? calculated : null,
    currentScore: calculated,
    usedTrimmedMean,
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
        regStatusLabel: '未晋级决赛',
        regColorClass: 'text-slate-500 font-bold',
        regDotClass: 'bg-slate-400',
        regBadgeClass: WORKS_STATUS_META.eliminated.badgeClass,
        schoolStatus: 'approved',
        schoolBadgeLabel: '已通过',
        secretariatStatus: 'neutral',
        secretariatBadgeLabel: '未晋级决赛',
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
    id: 'exp-pku-1',
    name: '孙启明 教授',
    university: '北京大学',
    title: '计算机学院信息安全教授',
    directions: ['人工智能与大模型安全', '数据安全与隐私计算', '电信反诈与威胁情报溯源'],
    phone: '13910008301',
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
    id: 'exp-zju-1',
    name: '林晓峰 教授',
    university: '浙江大学',
    title: '区块链与数据安全全国重点实验室教授',
    directions: ['数据安全与隐私计算', '人工智能与大模型安全', '车联网与工业互联网安全'],
    phone: '13910008501',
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
    id: 'exp-uestc-1',
    name: '李振华 教授',
    university: '电子科技大学',
    title: '信息与软件工程学院教授',
    directions: ['云原生与零信任架构安全', '车联网与工业互联网安全', '物联网终端与固件安全'],
    phone: '13910008701',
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
    id: 'exp-hit-1',
    name: '高翔宇 教授',
    university: '哈尔滨工业大学',
    title: '计算学部网络空间安全学院教授',
    directions: ['人工智能与大模型安全', '车联网与工业互联网安全', '电信反诈与威胁情报溯源'],
    phone: '13910008901',
  },
];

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

export const INITIAL_WORKS_REGISTRATION_CONFIGS: WorksRegistrationConfig[] = [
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
    schoolPromoMode: 'ratio',
    schoolPromoValue: 60,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 50,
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
    enableSchoolReview: false,
    schoolPromoMode: 'count',
    schoolPromoValue: 5,
    prelimPromoMode: 'count',
    prelimPromoValue: 20,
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
    schoolPromoMode: 'ratio',
    schoolPromoValue: 30,
    prelimPromoMode: 'count',
    prelimPromoValue: 30,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-12-28 23:59:59',
    prelimReviewDeadline: '2027-01-10 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-10-22 09:40:00',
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
    schoolPromoMode: 'ratio',
    schoolPromoValue: 40,
    prelimPromoMode: 'ratio',
    prelimPromoValue: 50,
    scoreDiffThreshold: 3,
    scoringDimensions: DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })),
    schoolReviewDeadline: '2026-09-30 23:59:59',
    prelimReviewDeadline: '2026-10-15 23:59:59',
    enableBlindReview: true,
    updatedAt: '2026-09-16 09:00:00',
  },
];

// ============================================================================
// 初始作品赛参赛队伍（覆盖 10 大作品赛状态、多高校、我创建的 & 我参与的、分差预警示例）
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
    members: [
      {
        id: 'wm-101',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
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
    members: [
      {
        id: 'wm-201',
        name: '林远航',
        phone: '13810246921',
        email: 'linyh@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041028',
        role: 'member',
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
    members: [
      {
        id: 'wm-301',
        name: '顾清扬',
        phone: '13691224508',
        email: 'guqy@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041115',
        role: 'member',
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
    members: [
      {
        id: 'wm-401',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
        confirmStatus: 'pending',
      },
    ],
    memberDivisionText: '林远航-负责Rust微内核驱动接口；苏沐宸-负责形式化验证脚本。',
    trackType: '自由作品赛',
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
    members: [
      {
        id: 'wm-501',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041052',
        role: 'member',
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
    members: [
      {
        id: 'wm-601',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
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
    memberDivisionText: '林远航-负责红队越狱提示词演化引擎；苏沐宸-负责安全评分可视化面板与答辩演示；陈明远-负责技术路线指导。',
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
        name: '软件著作权证书及实验室部署证明.pdf',
        sizeBytes: 6100000,
        sizeLabel: '5.8 MB',
        ext: 'pdf',
        uploadedAt: '2026-09-10 16:15:00',
      },
    ],
    finalSupplementAttachments: [
      {
        id: 'watt-605',
        slot: 'finalSupplement',
        name: '全国总决赛现场答辩PPT终版.pptx',
        sizeBytes: 28400000,
        sizeLabel: '27.1 MB',
        ext: 'pptx',
        uploadedAt: '2026-10-18 14:20:00',
      },
    ],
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
    members: [
      {
        id: 'wm-701',
        name: '林致远',
        phone: '13811223345',
        email: 'linzy@tsinghua.edu.cn',
        university: '清华大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-801',
        name: '唐泽宇',
        phone: '13917882202',
        email: 'tangzy@sjtu.edu.cn',
        university: '上海交通大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-901',
        name: '宋知微',
        phone: '13554098813',
        email: 'songzw@whu.edu.cn',
        university: '武汉大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-1001',
        name: '吴雨桐',
        phone: '13758119024',
        email: 'wuyt@zju.edu.cn',
        university: '浙江大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-1101',
        name: '林远航',
        phone: '13810246921',
        email: 'linyh@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041028',
        role: 'member',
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
    memberDivisionText: '苏沐宸-负责系统调用审计框架；林远航-负责机密计算 enclave 加密通信模块；陈明远-负责架构指导。',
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
    members: [
      {
        id: 'wm-s2-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        studentOrStaffId: '2023041039',
        role: 'member',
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
    members: [
      {
        id: 'wm-s4-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-s6-1',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-s7-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        confirmStatus: 'accepted',
      },
    ],
    memberDivisionText: '林远航-负责TLCP国密协议抓包解析；苏沐宸-负责密评报告自动化生成引擎。',
    trackType: '自由作品赛',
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
    members: [
      {
        id: 'wm-s8-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
        confirmStatus: 'accepted',
      },
      {
        id: 'wm-s8-2',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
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
    members: [
      {
        id: 'wm-s9-1',
        name: '陆景行',
        phone: '13718229014',
        email: 'lujx@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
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

  // 阶段11：未晋级决赛（初赛评审后秘书处申报晋级决赛队伍，本队未入围；报名状态：未晋级决赛，高校审核：已通过，秘书处审核：未晋级决赛）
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
    members: [
      {
        id: 'wm-s11-1',
        name: '苏沐宸',
        phone: '13910882341',
        email: 'sumc@buaa.edu.cn',
        university: '北京航空航天大学',
        role: 'member',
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
// 初始高校晋级申报批次（供秘书处 Tab 1【晋级名单终审】直接审阅）
// ============================================================================

export const INITIAL_WORKS_PROMOTION_BATCHES: WorksSchoolPromotionBatch[] = [
  {
    id: 'wbatch-zju-1',
    eventId: 'comp-2026-llm-redteam',
    university: '浙江大学',
    submittedBy: '浙大竞赛办·王老师（高校管理员）',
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
    submittedBy: '北航网安学院·刘老师（高校管理员）',
    submittedAt: '2026-10-26 17:45:00',
    teamIds: ['wteam-buaa-stage6-secpending'],
    proofFileName: '北京航空航天大学2026大模型红蓝对抗赛晋级推荐名单.pdf',
    proofFileSize: '2.2 MB',
    status: 'pending',
  },
  {
    id: 'wbatch-buaa-secrej',
    eventId: 'comp-2026-data',
    university: '北京航空航天大学',
    submittedBy: '北航网安学院·刘老师（高校管理员）',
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
    id: 'wbatch-tsinghua-1',
    eventId: 'comp-2026-llm-redteam',
    university: '清华大学',
    submittedBy: '清华网研院·李老师（高校管理员）',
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
    submittedBy: '上交网安学院·张老师（高校管理员）',
    submittedAt: '2026-10-24 17:05:00',
    teamIds: ['wteam-sjtu-prelim-2'],
    proofFileName: '上海交通大学作品赛校赛晋级推荐证明材料.pdf',
    proofFileSize: '2.1 MB',
    status: 'approved',
    reviewedBy: '组委会秘书处管理员',
    reviewedAt: '2026-10-25 10:15:00',
  },
];
