import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Settings,
  Eye,
  Plus,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Users,
  Award,
  Upload,
  FileText,
  Video,
  FileArchive,
  Paperclip,
  ShieldAlert,
  UserCheck,
  Send,
  X,
  CheckSquare,
  Square,
  Sliders,
  History,
  Download,
  Lock,
  Unlock,
  Trophy,
  Edit3,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  FileSpreadsheet,
  GripVertical,
  UserMinus,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Image as ImageIcon,
  CalendarClock,
  FileCheck2,
  BarChart3,
} from 'lucide-react';
import {
  INITIAL_DIVISIONS,
  resolveUniversityLocationAndDivision,
  type CompetitionCatalogItem,
  type DivisionRecord,
} from '../data/competitionData';
import {
  INITIAL_INSTITUTIONS,
  type InstitutionRecord,
} from './InstitutionAndContentManagement';
import {
  getFullIdCard,
  type BackendAdminRoleType,
} from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import {
  TeamLogoAvatar,
  AuditStageBadgeWithTooltip,
  maskPhone,
  maskEmail,
  PLATFORM_DIRECTORY_USERS,
  type PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import {
  INITIAL_EXPERT_CERT_RECORDS,
  EXPERT_KEYWORD_TAXONOMY,
  type ExpertCertApplicationRecord,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import {
  WORKS_STATUS_META,
  WORKS_ATTACHMENT_SLOTS_META,
  WORKS_ATTACHMENT_SUGGESTED_EXTS,
  WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT,
  WORKS_PROPOSITION_DIRECTIONS,
  DEFAULT_WORKS_SCORING_DIMENSIONS,
  DEFAULT_DIRECTION_KEYWORD_MAP,
  createDefaultWorksAttachmentConfig,
  cloneWorksAttachmentConfig,
  resolveWorksAttachmentConfig,
  normalizeAttachmentExtToken,
  formatAllowedExtsSummary,
  createFallbackDirectionKeywordTuple,
  buildDefaultDirectionExpertKeywords,
  computeWorksRegStatus,
  computeExpertReviewSummary,
  formatWorksTrackLabel,
  getWorksTrackGroupKey,
  buildWorksDivisionSummaryText,
  resolveWorksAuditStages,
  formatBytesReadable,
  getWorksCurrentDateTimeString,
  resolveFinalistModifyDeadline,
  isBeforeFinalistModifyDeadline,
  createWorksSubmissionVersionRecord,
  getLatestWorksVersion,
  type ConfigurableWorksAttachmentSlot,
  type WorksAttachmentConfig,
  type WorksDirectionKeywordTuple,
  type WorksRegistrationConfig,
  type WorksScoringDimension,
  type WorksTeamRecord,
  type WorksSchoolPromotionBatch,
  type WorksExpertScoreRecord,
  type WorksAttachmentItem,
  type WorksAttachmentSlot,
  type WorksMemberItem,
  type WorksTrackType,
} from '../data/worksCompetitionData';
import {
  WorksExpertAssignDrawer,
  type UnifiedPoolExpert,
} from './WorksExpertAssignDrawer';
import { WorksAssignmentDetailModal } from './WorksAssignmentDetailModal';
import { SearchableSchoolSelect } from './SearchableSchoolSelect';
import {
  getAttachmentPreviewCategory,
  isPreviewableAttachment,
  buildMockPreviewImageDataUrl,
  openDocumentPreviewInNewWindow,
  resolveAttachmentExt,
  type PreviewableAttachmentMeta,
} from '../utils/attachmentPreview';
import { RegistrationStatsPage } from './RegistrationStatsPage';

interface AdminWorksRegistrationManagementProps {
  competitions: CompetitionCatalogItem[];
  worksConfigs: WorksRegistrationConfig[];
  onUpdateWorksConfigs: (next: WorksRegistrationConfig[]) => void;
  worksTeams: WorksTeamRecord[];
  onUpdateWorksTeams: (next: WorksTeamRecord[]) => void;
  promotionBatches: WorksSchoolPromotionBatch[];
  onUpdatePromotionBatches: (next: WorksSchoolPromotionBatch[]) => void;
  adminRole: BackendAdminRoleType;
  adminName: string;
  adminInstitutionName: string;
  expertCertRecords?: ExpertCertApplicationRecord[];
  platformUsers?: PlatformDirectoryUser[];
  institutions?: InstitutionRecord[];
  divisions?: DivisionRecord[];
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification?: (title: string, desc: string) => void;
  onEnqueueReviewAssignEmails?: (params: {
    stage: 'school' | 'prelim';
    competitionTitle: string;
    experts: { id: string; name: string; university: string; workCount: number }[];
    deadline?: string;
    isExtraAdd?: boolean;
    extraTeamName?: string;
  }) => void;
  onToast?: (msg: string) => void;
}

export const AdminWorksRegistrationManagement: React.FC<AdminWorksRegistrationManagementProps> = ({
  competitions,
  worksConfigs,
  onUpdateWorksConfigs,
  worksTeams,
  onUpdateWorksTeams,
  promotionBatches,
  onUpdatePromotionBatches,
  adminRole,
  adminName,
  adminInstitutionName,
  expertCertRecords = INITIAL_EXPERT_CERT_RECORDS,
  platformUsers = PLATFORM_DIRECTORY_USERS,
  institutions = INITIAL_INSTITUTIONS,
  divisions = INITIAL_DIVISIONS,
  onAddAuditLog,
  onSendSystemNotification,
  onEnqueueReviewAssignEmails,
  onToast,
}) => {
  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  // 一级页面视图切换：list（一级列表） | config（报名配置页） | workbench（二级业务台）
  const [subView, setSubView] = useState<'list' | 'config' | 'workbench'>('list');
  const [activeConfigId, setActiveConfigId] = useState<string | null>(null);

  // 一级列表筛选与删除确认
  const [searchKeyword, setSearchKeyword] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<
    'all' | 'upcoming' | 'open' | 'closed' | 'ended' | 'disabled'
  >('all');
  const [deleteWorksConfigTarget, setDeleteWorksConfigTarget] =
    useState<WorksRegistrationConfig | null>(null);

  // --- 配置页表单状态 ---
  const [cfgEditingId, setCfgEditingId] = useState<string | null>(null);
  const [cfgEventId, setCfgEventId] = useState('');
  const [cfgStartTime, setCfgStartTime] = useState('2026-10-20 09:00:00');
  const [cfgSchoolNominationDeadline, setCfgSchoolNominationDeadline] =
    useState('2026-12-05 23:59:59');
  const [cfgEndTime, setCfgEndTime] = useState('2026-12-05 23:59:59');
  const [cfgEarlyClosed, setCfgEarlyClosed] = useState(false);
  const [cfgTeamMin, setCfgTeamMin] = useState(1);
  const [cfgTeamMax, setCfgTeamMax] = useState(5);
  const [cfgIncludeAdvisor, setCfgIncludeAdvisor] = useState(true);
  const [cfgAdvMin, setCfgAdvMin] = useState(0);
  const [cfgAdvMax, setCfgAdvMax] = useState(2);
  const [cfgDirections, setCfgDirections] = useState<string[]>([...WORKS_PROPOSITION_DIRECTIONS]);
  const [cfgNewDirectionInput, setCfgNewDirectionInput] = useState('');
  const [cfgDirectionKeywords, setCfgDirectionKeywords] = useState<
    Record<string, WorksDirectionKeywordTuple>
  >(() => buildDefaultDirectionExpertKeywords(WORKS_PROPOSITION_DIRECTIONS));
  const [cfgScoreDiffThreshold, setCfgScoreDiffThreshold] = useState(3);
  const [cfgDimensions, setCfgDimensions] = useState<WorksScoringDimension[]>([]);
  const [cfgAttachmentConfig, setCfgAttachmentConfig] = useState<WorksAttachmentConfig>(() =>
    createDefaultWorksAttachmentConfig()
  );
  const [cfgUnrestrictedSlots, setCfgUnrestrictedSlots] = useState<
    Record<ConfigurableWorksAttachmentSlot, boolean>
  >({
    techDoc: false,
    demoVideo: false,
    codePackage: false,
    supplement: true,
  });
  const [cfgExtInputs, setCfgExtInputs] = useState<
    Record<ConfigurableWorksAttachmentSlot, string>
  >({
    techDoc: '',
    demoVideo: '',
    codePackage: '',
    supplement: '',
  });
  const [cfgError, setCfgError] = useState<string | null>(null);

  const toDateTimeLocal = (val: string) => {
    if (!val) return '';
    return val.replace(' ', 'T').slice(0, 19);
  };

  const fromDateTimeLocal = (val: string) => {
    if (!val) return '';
    const normalized = val.replace('T', ' ');
    return normalized.length === 16 ? `${normalized}:00` : normalized.slice(0, 19);
  };

  // --- 二级业务台状态 ---
  type WorkbenchTabKey =
    | 'audit'
    | 'review_promote'
    | 'prelim_tracking'
    | 'promo_audit'
    | 'prelim_final'
    | 'final_roster';
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTabKey>('audit');

  // 各 Tab 筛选条件
  const [tab1Keyword, setTab1Keyword] = useState('');
  const [tab1SchoolFilter, setTab1SchoolFilter] = useState('all');
  const [tab1StatusFilter, setTab1StatusFilter] = useState('all');
  const [tab1DirectionFilter, setTab1DirectionFilter] = useState('all');

  const [tab2Keyword, setTab2Keyword] = useState('');
  const [tab2SchoolFilter, setTab2SchoolFilter] = useState('all');
  const [tab2StatusFilter, setTab2StatusFilter] = useState('all');
  const [tab2DirectionFilter, setTab2DirectionFilter] = useState('all');

  const [trackingKeyword, setTrackingKeyword] = useState('');
  const [trackingStatusFilter, setTrackingStatusFilter] = useState('all');
  const [trackingDirectionFilter, setTrackingDirectionFilter] = useState('all');

  const [tab3SchoolFilter, setTab3SchoolFilter] = useState('all');
  const [tab3StatusFilter, setTab3StatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const [tab4Keyword, setTab4Keyword] = useState('');
  const [tab4SchoolFilter, setTab4SchoolFilter] = useState('all');
  const [tab4StatusFilter, setTab4StatusFilter] = useState('all');
  const [tab4DirectionFilter, setTab4DirectionFilter] = useState('all');

  // 弹窗与多选状态
  const [viewingWorkTeam, setViewingWorkTeam] = useState<WorksTeamRecord | null>(null);
  const [viewingWorkTeamMode, setViewingWorkTeamMode] = useState<'standard' | 'tracking'>('standard');
  const [rejectModalTeam, setRejectModalTeam] = useState<WorksTeamRecord | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [selectedTab1TeamIds, setSelectedTab1TeamIds] = useState<string[]>([]);
  const [tab1BatchAuditModal, setTab1BatchAuditModal] = useState<{
    teamIds: string[];
    decision: 'approve' | 'reject';
  } | null>(null);
  const [tab1BatchRejectReason, setTab1BatchRejectReason] = useState('');
  const [tab1BatchAuditError, setTab1BatchAuditError] = useState<string | null>(null);

  // 统一【分配评审专家】居中大弹窗 & 【作品评审分配详情】弹窗
  const [assignDrawerStage, setAssignDrawerStage] = useState<'school' | 'prelim' | null>(null);
  const [detailModalState, setDetailModalState] = useState<{
    teamId: string;
    stage: 'school' | 'prelim';
  } | null>(null);

  // Tab 1 本校报名截止时间配置状态
  const [tab1DeadlineUniv, setTab1DeadlineUniv] = useState('');
  const [isEditingTab1Deadline, setIsEditingTab1Deadline] = useState(false);
  const [tab1DeadlineDraft, setTab1DeadlineDraft] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const [tab1DeadlineError, setTab1DeadlineError] = useState<string | null>(null);

  // 高校 Tab 2：多选队伍 & 申报晋级队伍（双栏穿梭）
  const [tab2DeclareSchool, setTab2DeclareSchool] = useState(() =>
    adminRole === 'school_admin' ? adminInstitutionName : ''
  );
  const [tab2DeclareSchoolHighlight, setTab2DeclareSchoolHighlight] = useState(false);
  const [promoDeclareUniv, setPromoDeclareUniv] = useState(() =>
    adminRole === 'school_admin' ? adminInstitutionName : ''
  );
  useEffect(() => {
    if (adminRole === 'school_admin') {
      setTab2DeclareSchool(adminInstitutionName);
      setPromoDeclareUniv(adminInstitutionName);
      setTab2DeclareSchoolHighlight(false);
    } else {
      setTab2DeclareSchool('');
      setPromoDeclareUniv('');
      setTab2DeclareSchoolHighlight(false);
      setTab2SchoolFilter('all');
    }
  }, [adminRole, adminInstitutionName]);
  const [selectedSchoolTeamIds, setSelectedSchoolTeamIds] = useState<string[]>([]);
  const [showPromoDeclareModal, setShowPromoDeclareModal] = useState(false);
  const [promoSelectMode, setPromoSelectMode] = useState<'auto' | 'manual'>('auto');
  const [promoCheckedIds, setPromoCheckedIds] = useState<string[]>([]);
  const [promoLeftCheckedIds, setPromoLeftCheckedIds] = useState<string[]>([]);
  const [promoLeftSearch, setPromoLeftSearch] = useState('');
  const [promoLeftDirFilter, setPromoLeftDirFilter] = useState('all');
  const [promoLeftPage, setPromoLeftPage] = useState(1);
  const [promoLeftPageSize, setPromoLeftPageSize] = useState<10 | 20 | 50>(10);
  const [promoProofFile, setPromoProofFile] = useState<{
    name: string;
    size: string;
    fileUrl?: string;
    ext?: string;
  } | null>(null);
  const promoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewModalState, setPreviewModalState] = useState<{
    kind: 'image' | 'video';
    mediaUrl?: string;
    meta: PreviewableAttachmentMeta;
  } | null>(null);
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125 | 150>(100);

  // 秘书处 Tab 3：晋级名单复核（对齐防护赛统一审核弹窗，支持多高校批量审核）
  const [selectedTab3BatchIds, setSelectedTab3BatchIds] = useState<string[]>([]);
  const [viewingBatchModal, setViewingBatchModal] = useState<WorksSchoolPromotionBatch | null>(
    null
  );
  const [secBatchAuditModal, setSecBatchAuditModal] = useState<{
    batches: WorksSchoolPromotionBatch[];
    decision: 'approve' | 'reject';
  } | null>(null);
  const [secBatchRejectReason, setSecBatchRejectReason] = useState('');
  const [secBatchAuditError, setSecBatchAuditError] = useState<string | null>(null);

  // 秘书处 Tab 4：多选初赛队伍 & 申报决赛名单（全国统一排位，双栏穿梭）
  const [selectedPrelimTeamIds, setSelectedPrelimTeamIds] = useState<string[]>([]);
  const [showFinalistGenModal, setShowFinalistGenModal] = useState(false);
  const [finalistCheckedIds, setFinalistCheckedIds] = useState<string[]>([]);
  const [finalistLeftCheckedIds, setFinalistLeftCheckedIds] = useState<string[]>([]);
  const [finalistLeftSearch, setFinalistLeftSearch] = useState('');
  const [finalistLeftDirFilter, setFinalistLeftDirFilter] = useState('all');
  const [finalistLeftPage, setFinalistLeftPage] = useState(1);
  const [finalistLeftPageSize, setFinalistLeftPageSize] = useState<10 | 20 | 50>(10);

  // Tab 1 & Tab 5 统一作品与队伍信息编辑弹窗 + 移除队长指定新队长
  const [finalRosterKeyword, setFinalRosterKeyword] = useState('');
  const [finalRosterSchoolFilter, setFinalRosterSchoolFilter] = useState<string>('all');
  const [selectedFinalistIds, setSelectedFinalistIds] = useState<string[]>([]);
  const [worksStatsWindowOpen, setWorksStatsWindowOpen] = useState(false);
  const [confirmRemoveFinalistsModal, setConfirmRemoveFinalistsModal] = useState(false);
  const [finalistExportPreview, setFinalistExportPreview] = useState<{
    teams: WorksTeamRecord[];
    sheetTab: 'sheet1' | 'sheet2';
  } | null>(null);
  const [editingWorkTeam, setEditingWorkTeam] = useState<WorksTeamRecord | null>(null);
  const [workEditError, setWorkEditError] = useState<string | null>(null);
  const [versionHistoryModalTeam, setVersionHistoryModalTeam] = useState<WorksTeamRecord | null>(
    null
  );
  const [isEditingTab5Deadline, setIsEditingTab5Deadline] = useState(false);
  const [tab5ModifyDeadlineDraft, setTab5ModifyDeadlineDraft] = useState<{
    configId: string;
    value: string;
  } | null>(null);
  const [tab5DeadlineError, setTab5DeadlineError] = useState<string | null>(null);
  const [editingSchoolPromoRule, setEditingSchoolPromoRule] = useState<{
    mode: 'ratio' | 'count';
    value: number;
  } | null>(null);
  const [editingPrelimPromoRule, setEditingPrelimPromoRule] = useState<{
    mode: 'ratio' | 'count';
    value: number;
  } | null>(null);
  const [newWorkMemberKw, setNewWorkMemberKw] = useState('');
  const [newWorkMemberRole, setNewWorkMemberRole] = useState<'member' | 'advisor'>('member');
  const [removeCaptainModalOpen, setRemoveCaptainModalOpen] = useState(false);
  const [newCaptainSearchQuery, setNewCaptainSearchQuery] = useState('');
  const [selectedNewCaptainMemberId, setSelectedNewCaptainMemberId] = useState('');
  const [newCaptainSearchError, setNewCaptainSearchError] = useState<string | null>(null);

  const worksCompetitions = useMemo(
    () => competitions.filter((c) => c.competitionType === '作品赛'),
    [competitions]
  );

  const activeConfig = useMemo(
    () => worksConfigs.find((c) => c.id === activeConfigId) || worksConfigs[0] || null,
    [worksConfigs, activeConfigId]
  );

  const activeWorkbenchTab: WorkbenchTabKey =
    adminRole === 'school_admin' &&
    (workbenchTab === 'promo_audit' ||
      workbenchTab === 'prelim_final' ||
      workbenchTab === 'final_roster')
      ? 'audit'
      : adminRole !== 'school_admin' && workbenchTab === 'prelim_tracking'
      ? 'audit'
      : workbenchTab;

  const activeCompetition = useMemo(
    () =>
      activeConfig
        ? competitions.find((c) => c.id === activeConfig.eventId) || null
        : null,
    [activeConfig, competitions]
  );

  // 过滤一级列表
  const filteredConfigs = useMemo(() => {
    return worksConfigs.filter((cfg) => {
      const comp = competitions.find((c) => c.id === cfg.eventId);
      const title = comp?.title || cfg.eventId;
      if (searchKeyword.trim() && !title.toLowerCase().includes(searchKeyword.trim().toLowerCase())) {
        return false;
      }
      const st = computeWorksRegStatus(cfg, '2026-10-28 12:00:00', !comp);
      if (regStatusFilter !== 'all' && st.key !== regStatusFilter) {
        return false;
      }
      return true;
    });
  }, [worksConfigs, competitions, searchKeyword, regStatusFilter]);

  const regStatusCounts = useMemo(() => {
    const counts = { all: worksConfigs.length, upcoming: 0, open: 0, closed: 0, ended: 0, disabled: 0 };
    worksConfigs.forEach((cfg) => {
      const comp = competitions.find((c) => c.id === cfg.eventId);
      const k = computeWorksRegStatus(cfg, '2026-10-28 12:00:00', !comp).key;
      counts[k] += 1;
    });
    return counts;
  }, [worksConfigs, competitions]);

  // 打开配置页（编辑 / 新增）
  const handleOpenEditConfig = (cfg: WorksRegistrationConfig) => {
    const dirs =
      cfg.propositionDirections && cfg.propositionDirections.length > 0
        ? [...cfg.propositionDirections]
        : [...WORKS_PROPOSITION_DIRECTIONS];
    const defaults = buildDefaultDirectionExpertKeywords(dirs);
    const mergedKw: Record<string, WorksDirectionKeywordTuple> = {};
    dirs.forEach((dir) => {
      const existingTuple = cfg.directionExpertKeywords?.[dir];
      const fallbackTuple = defaults[dir] || createFallbackDirectionKeywordTuple();
      mergedKw[dir] = existingTuple
        ? [{ ...existingTuple[0] }, { ...existingTuple[1] }]
        : [{ ...fallbackTuple[0] }, { ...fallbackTuple[1] }];
    });

    setCfgEditingId(cfg.id);
    setCfgEventId(cfg.eventId);
    setCfgStartTime(cfg.regStartTime);
    setCfgSchoolNominationDeadline(cfg.schoolNominationDeadline || cfg.regEndTime);
    setCfgEndTime(cfg.regEndTime);
    setCfgEarlyClosed(cfg.isEarlyClosed);
    setCfgTeamMin(cfg.teamMinSize);
    setCfgTeamMax(cfg.teamMaxSize);
    setCfgIncludeAdvisor(cfg.advisorMaxCount > 0);
    setCfgAdvMin(cfg.advisorMinCount);
    setCfgAdvMax(cfg.advisorMaxCount);
    setCfgDirections(dirs);
    setCfgNewDirectionInput('');
    setCfgDirectionKeywords(mergedKw);
    setCfgScoreDiffThreshold(cfg.scoreDiffThreshold);
    setCfgDimensions(cfg.scoringDimensions.map((d) => ({ ...d })));
    const resolvedAttCfg = resolveWorksAttachmentConfig(cfg);
    setCfgAttachmentConfig(resolvedAttCfg);
    setCfgUnrestrictedSlots({
      techDoc: resolvedAttCfg.slots.techDoc.allowedExts.length === 0,
      demoVideo: resolvedAttCfg.slots.demoVideo.allowedExts.length === 0,
      codePackage: resolvedAttCfg.slots.codePackage.allowedExts.length === 0,
      supplement: resolvedAttCfg.slots.supplement.allowedExts.length === 0,
    });
    setCfgExtInputs({ techDoc: '', demoVideo: '', codePackage: '', supplement: '' });
    setCfgError(null);
    setSubView('config');
  };

  const handleOpenCreateConfig = () => {
    const usedIds = new Set(worksConfigs.map((c) => c.eventId));
    const available = worksCompetitions.find((c) => !usedIds.has(c.id)) || worksCompetitions[0];
    setCfgEditingId(null);
    setCfgEventId(available?.id || '');
    setCfgStartTime('2026-10-25 09:00:00');
    setCfgSchoolNominationDeadline('2026-12-10 23:59:59');
    setCfgEndTime('2026-12-15 23:59:59');
    setCfgEarlyClosed(false);
    setCfgTeamMin(1);
    setCfgTeamMax(5);
    setCfgIncludeAdvisor(true);
    setCfgAdvMin(0);
    setCfgAdvMax(2);
    setCfgDirections([...WORKS_PROPOSITION_DIRECTIONS]);
    setCfgNewDirectionInput('');
    setCfgDirectionKeywords(buildDefaultDirectionExpertKeywords(WORKS_PROPOSITION_DIRECTIONS));
    setCfgScoreDiffThreshold(3);
    setCfgDimensions(DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })));
    const defaultAttCfg = createDefaultWorksAttachmentConfig();
    setCfgAttachmentConfig(defaultAttCfg);
    setCfgUnrestrictedSlots({
      techDoc: false,
      demoVideo: false,
      codePackage: false,
      supplement: true,
    });
    setCfgExtInputs({ techDoc: '', demoVideo: '', codePackage: '', supplement: '' });
    setCfgError(null);
    setSubView('config');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfgEventId) {
      setCfgError('请选择需要关联的作品赛赛事');
      return;
    }
    if (!cfgStartTime || !cfgEndTime || !cfgSchoolNominationDeadline) {
      setCfgError('请完整设置报名开始时间、高校晋级提报截止时间与报名截止时间');
      return;
    }
    if (cfgEndTime < cfgStartTime) {
      setCfgError('报名截止时间不能早于报名开始时间');
      return;
    }
    if (cfgSchoolNominationDeadline < cfgStartTime || cfgSchoolNominationDeadline > cfgEndTime) {
      setCfgError('高校晋级提报截止时间必须介于报名开始时间与报名截止时间之间');
      return;
    }
    if (cfgTeamMin < 1 || cfgTeamMax > 20 || cfgTeamMin > cfgTeamMax) {
      setCfgError('队伍人数限制须在 1~20 人范围内且最少人数不能超过最多人数');
      return;
    }
    const finalAdvMin = cfgIncludeAdvisor ? cfgAdvMin : 0;
    const finalAdvMax = cfgIncludeAdvisor ? cfgAdvMax : 0;
    if (cfgIncludeAdvisor && (finalAdvMin < 0 || finalAdvMax > 5 || finalAdvMin > finalAdvMax)) {
      setCfgError('指导教师人数须在 0~5 人范围内且最少人数不能超过最多人数');
      return;
    }
    if (cfgDirections.length === 0) {
      setCfgError('请至少配置 1 个命题方向');
      return;
    }
    const allDirKeys = [...cfgDirections];
    const incompleteDir = allDirKeys.find((dir) => {
      const tuple = cfgDirectionKeywords[dir];
      return !tuple || tuple.slice(0, 2).some((item) => !item.primary.trim() || !item.secondary.trim());
    });
    if (incompleteDir) {
      setCfgError(`请为命题方向【${incompleteDir}】完整配置 2 组专家匹配关键词（一级 + 二级）`);
      return;
    }
    if (cfgDimensions.length === 0) {
      setCfgError('请至少配置 1 个评分维度');
      return;
    }
    const invalidDim = cfgDimensions.find((d) => !d.name.trim() || !(Number(d.maxScore) > 0));
    if (invalidDim) {
      setCfgError('请完整填写每个评分维度的名称，并确保满分分值大于 0');
      return;
    }

    const totalSizeGb = Number(cfgAttachmentConfig.maxTotalSizeGb);
    if (
      !Number.isFinite(totalSizeGb) ||
      totalSizeGb <= 0 ||
      totalSizeGb > WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT
    ) {
      setCfgError(
        `作品附件总大小上限须大于 0 GB 且最大不超过 ${WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT} GB`
      );
      return;
    }

    for (const slotMeta of WORKS_ATTACHMENT_SLOTS_META) {
      const rule = cfgAttachmentConfig.slots[slotMeta.slot];
      const maxCount = Math.floor(Number(rule.maxCount));
      if (!Number.isFinite(maxCount) || maxCount < 1 || maxCount > 50) {
        setCfgError(`【${slotMeta.label}】附件数量上限须为 1~50 之间的整数`);
        return;
      }
      if (!cfgUnrestrictedSlots[slotMeta.slot] && rule.allowedExts.length === 0) {
        setCfgError(
          `【${slotMeta.label}】已设为限制指定格式，请至少保留或添加 1 种允许格式，或切换为“不限制格式”`
        );
        return;
      }
    }

    const normalizedAttachmentConfig = cloneWorksAttachmentConfig({
      maxTotalSizeGb: Number(totalSizeGb.toFixed(2)),
      slots: {
        techDoc: {
          slot: 'techDoc',
          allowedExts: cfgUnrestrictedSlots.techDoc
            ? []
            : [...cfgAttachmentConfig.slots.techDoc.allowedExts],
          maxCount: Math.floor(Number(cfgAttachmentConfig.slots.techDoc.maxCount)),
        },
        demoVideo: {
          slot: 'demoVideo',
          allowedExts: cfgUnrestrictedSlots.demoVideo
            ? []
            : [...cfgAttachmentConfig.slots.demoVideo.allowedExts],
          maxCount: Math.floor(Number(cfgAttachmentConfig.slots.demoVideo.maxCount)),
        },
        codePackage: {
          slot: 'codePackage',
          allowedExts: cfgUnrestrictedSlots.codePackage
            ? []
            : [...cfgAttachmentConfig.slots.codePackage.allowedExts],
          maxCount: Math.floor(Number(cfgAttachmentConfig.slots.codePackage.maxCount)),
        },
        supplement: {
          slot: 'supplement',
          allowedExts: cfgUnrestrictedSlots.supplement
            ? []
            : [...cfgAttachmentConfig.slots.supplement.allowedExts],
          maxCount: Math.floor(Number(cfgAttachmentConfig.slots.supplement.maxCount)),
        },
      },
    });

    const sanitizedKeywords: Record<string, WorksDirectionKeywordTuple> = {};
    allDirKeys.forEach((dir) => {
      const t = cfgDirectionKeywords[dir];
      sanitizedKeywords[dir] = [{ ...t[0] }, { ...t[1] }];
    });

    const nowTs = '2026-10-28 16:50:00';
    if (cfgEditingId) {
      onUpdateWorksConfigs(
        worksConfigs.map((c) =>
          c.id === cfgEditingId
            ? {
                ...c,
                eventId: cfgEventId,
                regStartTime: cfgStartTime,
                schoolNominationDeadline: cfgSchoolNominationDeadline,
                regEndTime: cfgEndTime,
                isEarlyClosed: cfgEarlyClosed,
                teamMinSize: cfgTeamMin,
                teamMaxSize: cfgTeamMax,
                advisorMinCount: finalAdvMin,
                advisorMaxCount: finalAdvMax,
                allowCrossSchool: false,
                enableSchoolReview: c.enableSchoolReview ?? true,
                enablePrelimReview: c.enablePrelimReview ?? true,
                propositionDirections: [...cfgDirections],
                directionExpertKeywords: sanitizedKeywords,
                scoreDiffThreshold: cfgScoreDiffThreshold,
                scoringDimensions: cfgDimensions,
                attachmentConfig: normalizedAttachmentConfig,
                updatedAt: nowTs,
              }
            : c
        )
      );
      notify('已保存作品赛报名配置（含提报截止时间、命题方向、评分维度及附件上传规则）！');
    } else {
      const newCfg: WorksRegistrationConfig = {
        id: `wreg-cfg-${Date.now()}`,
        eventId: cfgEventId,
        regStartTime: cfgStartTime,
        schoolNominationDeadline: cfgSchoolNominationDeadline,
        regEndTime: cfgEndTime,
        isEarlyClosed: cfgEarlyClosed,
        teamMinSize: cfgTeamMin,
        teamMaxSize: cfgTeamMax,
        advisorMinCount: finalAdvMin,
        advisorMaxCount: finalAdvMax,
        allowCrossSchool: false,
        enableSchoolReview: true,
        enablePrelimReview: true,
        schoolPromoMode: 'ratio',
        schoolPromoValue: 100,
        prelimPromoMode: 'ratio',
        prelimPromoValue: 100,
        propositionDirections: [...cfgDirections],
        directionExpertKeywords: sanitizedKeywords,
        scoreDiffThreshold: cfgScoreDiffThreshold,
        scoringDimensions: cfgDimensions,
        attachmentConfig: normalizedAttachmentConfig,
        finalistModifyDeadline: '2026-12-31 23:59:59',
        updatedAt: nowTs,
      };
      onUpdateWorksConfigs([newCfg, ...worksConfigs]);
      notify('已新增作品赛报名配置！');
    }
    setSubView('list');
  };

  // ============================================================================
  // 二级业务台数据计算
  // ============================================================================
  const eventTeams = useMemo(
    () =>
      activeConfig
        ? worksTeams.filter((t) => t.competitionId === activeConfig.eventId && t.status !== 'disbanded')
        : [],
    [worksTeams, activeConfig]
  );

  // 本赛事所有涉及高校（供超管/秘书处在校赛 TAB 中筛选）
  const availableSchoolsInEvent = useMemo(() => {
    const set = new Set<string>();
    eventTeams.forEach((t) => {
      if (t.status !== 'draft' && t.status !== 'inviting') set.add(t.university);
    });
    return Array.from(set);
  }, [eventTeams]);

  // 名单冻结状态：若本赛事已全部进入最终决赛/止步初赛且无进行中评审队伍，说明决赛名单已正式发布锁定
  const isFinalistListPublished = useMemo(
    () =>
      eventTeams.some((t) => t.status === 'finalist' || t.status === 'eliminated') &&
      !eventTeams.some(
        (t) => t.status === 'school_reviewing' || t.status === 'prelim_reviewing'
      ),
    [eventTeams]
  );

  // 资格与作品审核队伍列表：高校管理员仅看本校；超管/秘书处看全部
  const schoolTeams = useMemo(
    () =>
      eventTeams.filter((t) => {
        if (t.status === 'draft' || t.status === 'inviting') return false;
        if (adminRole === 'school_admin') return t.university === adminInstitutionName;
        return true;
      }),
    [eventTeams, adminRole, adminInstitutionName]
  );

  const filteredSchoolTeams = useMemo(() => {
    const kw = tab1Keyword.trim().toLowerCase();
    return schoolTeams.filter((t) => {
      if (adminRole !== 'school_admin' && tab1SchoolFilter !== 'all' && t.university !== tab1SchoolFilter) {
        return false;
      }
      if (tab1StatusFilter !== 'all' && t.status !== tab1StatusFilter) {
        return false;
      }
      if (tab1DirectionFilter !== 'all') {
        const dir = t.trackType === '自由作品赛' ? '自由作品赛' : t.propositionDirection || '';
        if (dir !== tab1DirectionFilter) return false;
      }
      if (kw) {
        const hit =
          t.teamName.toLowerCase().includes(kw) ||
          t.workTitle.toLowerCase().includes(kw) ||
          t.captainName.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [schoolTeams, adminRole, tab1Keyword, tab1SchoolFilter, tab1StatusFilter, tab1DirectionFilter]);

  // 校赛评审与晋级申报候选队伍（已通过资格审核的队伍）
  const schoolReviewCandidates = useMemo(
    () =>
      schoolTeams.filter(
        (t) =>
          t.status === 'school_reviewing' ||
          t.status === 'pending_promotion' ||
          t.status === 'not_promoted_prelim' ||
          t.status === 'prelim_reviewing' ||
          t.status === 'finalist' ||
          t.status === 'eliminated'
      ),
    [schoolTeams]
  );

  const filteredSchoolReviewCandidates = useMemo(() => {
    const kw = tab2Keyword.trim().toLowerCase();
    return schoolReviewCandidates.filter((t) => {
      if (adminRole !== 'school_admin' && tab2SchoolFilter !== 'all' && t.university !== tab2SchoolFilter) {
        return false;
      }
      if (tab2StatusFilter !== 'all' && t.status !== tab2StatusFilter) {
        return false;
      }
      if (tab2DirectionFilter !== 'all') {
        const dir = t.trackType === '自由作品赛' ? '自由作品赛' : t.propositionDirection || '';
        if (dir !== tab2DirectionFilter) return false;
      }
      if (kw) {
        const hit =
          t.teamName.toLowerCase().includes(kw) ||
          t.workTitle.toLowerCase().includes(kw) ||
          t.captainName.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    schoolReviewCandidates,
    adminRole,
    tab2Keyword,
    tab2SchoolFilter,
    tab2StatusFilter,
    tab2DirectionFilter,
  ]);

  const unassignedSchoolTeams = useMemo(
    () =>
      schoolReviewCandidates.filter(
        (t) =>
          t.status === 'school_reviewing' &&
          t.schoolAssignedExperts.filter((r) => !r.isVoided).length === 0
      ),
    [schoolReviewCandidates]
  );

  // Tab 2 当前选中的院校（高校管理员默认绑定本校；超管/秘书处须从上方筛选或右侧申报院校中选定）
  const selectedTab2Univ = useMemo(() => {
    if (adminRole === 'school_admin') return adminInstitutionName;
    return tab2DeclareSchool || (tab2SchoolFilter !== 'all' ? tab2SchoolFilter : '');
  }, [adminRole, adminInstitutionName, tab2DeclareSchool, tab2SchoolFilter]);

  // 晋级名单初审：本赛事各高校提交的晋级批次（保留全部状态供 Tab 2 回显；Tab 3 列表隐藏已撤回批次）
  const eventBatches = useMemo(
    () =>
      activeConfig ? promotionBatches.filter((b) => b.eventId === activeConfig.eventId) : [],
    [promotionBatches, activeConfig]
  );

  // Tab 2【当前申报院校】可选项：仅列出当前仍存在可申报队伍或未通过复核批次的高校
  const declarableSchoolsInEvent = useMemo(() => {
    const set = new Set<string>();
    schoolReviewCandidates.forEach((t) => {
      if (
        t.status === 'school_reviewing' ||
        t.status === 'pending_promotion' ||
        t.status === 'not_promoted_prelim'
      ) {
        set.add(t.university);
      }
    });
    eventBatches.forEach((b) => {
      if (b.status !== 'approved') set.add(b.university);
    });
    return Array.from(set);
  }, [schoolReviewCandidates, eventBatches]);

  const tab3VisibleBatches = useMemo(
    () => eventBatches.filter((b) => b.status !== 'withdrawn'),
    [eventBatches]
  );

  const availableSchoolsInBatches = useMemo(() => {
    const set = new Set<string>();
    tab3VisibleBatches.forEach((b) => set.add(b.university));
    return Array.from(set);
  }, [tab3VisibleBatches]);

  const filteredEventBatches = useMemo(() => {
    return tab3VisibleBatches.filter((b) => {
      if (tab3SchoolFilter !== 'all' && b.university !== tab3SchoolFilter) return false;
      if (tab3StatusFilter !== 'all' && b.status !== tab3StatusFilter) return false;
      return true;
    });
  }, [tab3VisibleBatches, tab3SchoolFilter, tab3StatusFilter]);

  // 初赛评审与决赛申报：已进入初赛评审及决赛/淘汰的全国队伍
  const prelimTeams = useMemo(
    () =>
      eventTeams.filter(
        (t) =>
          t.status === 'prelim_reviewing' || t.status === 'finalist' || t.status === 'eliminated'
      ),
    [eventTeams]
  );

  const unassignedPrelimTeams = useMemo(
    () =>
      prelimTeams.filter(
        (t) =>
          t.status === 'prelim_reviewing' &&
          t.prelimAssignedExperts.filter((r) => !r.isVoided).length === 0
      ),
    [prelimTeams]
  );

  const availablePrelimSchools = useMemo(() => {
    const set = new Set<string>();
    prelimTeams.forEach((t) => set.add(t.university));
    return Array.from(set);
  }, [prelimTeams]);

  const filteredPrelimTeams = useMemo(() => {
    const kw = tab4Keyword.trim().toLowerCase();
    return prelimTeams.filter((t) => {
      if (tab4SchoolFilter !== 'all' && t.university !== tab4SchoolFilter) return false;
      if (tab4StatusFilter !== 'all' && t.status !== tab4StatusFilter) return false;
      if (tab4DirectionFilter !== 'all') {
        const dir = t.trackType === '自由作品赛' ? '自由作品赛' : t.propositionDirection || '';
        if (dir !== tab4DirectionFilter) return false;
      }
      if (kw) {
        const hit =
          t.teamName.toLowerCase().includes(kw) ||
          t.workTitle.toLowerCase().includes(kw) ||
          t.captainName.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [prelimTeams, tab4Keyword, tab4SchoolFilter, tab4StatusFilter, tab4DirectionFilter]);

  // 晋级进决赛队伍清单（Tab 5）：仅展示最终晋级决赛的队伍
  const finalistTeams = useMemo(
    () =>
      eventTeams
        .filter((t) => t.status === 'finalist')
        .sort((a, b) => {
          const scoreB = computeExpertReviewSummary(b.prelimAssignedExperts).averageScore ?? -1;
          const scoreA = computeExpertReviewSummary(a.prelimAssignedExperts).averageScore ?? -1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return a.teamName.localeCompare(b.teamName, 'zh-CN');
        }),
    [eventTeams]
  );

  const availableFinalistSchools = useMemo(() => {
    const set = new Set<string>();
    finalistTeams.forEach((t) => set.add(t.university));
    return Array.from(set);
  }, [finalistTeams]);

  const filteredFinalistTeams = useMemo(() => {
    return finalistTeams.filter((team) => {
      if (finalRosterSchoolFilter !== 'all' && team.university !== finalRosterSchoolFilter) {
        return false;
      }
      if (finalRosterKeyword.trim()) {
        const kw = finalRosterKeyword.trim().toLowerCase();
        const hit =
          team.teamName.toLowerCase().includes(kw) ||
          team.workTitle.toLowerCase().includes(kw) ||
          team.captainName.toLowerCase().includes(kw) ||
          team.university.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [finalistTeams, finalRosterSchoolFilter, finalRosterKeyword]);

  // 高校管理员专属：初赛晋级队伍跟踪（本校已晋级申报及后续初赛/决赛阶段队伍）
  const prelimTrackingTeams = useMemo(
    () =>
      schoolTeams.filter(
        (t) =>
          t.status === 'pending_promotion' ||
          t.status === 'prelim_reviewing' ||
          t.status === 'finalist' ||
          t.status === 'eliminated'
      ),
    [schoolTeams]
  );

  const filteredPrelimTrackingTeams = useMemo(() => {
    const kw = trackingKeyword.trim().toLowerCase();
    return prelimTrackingTeams.filter((t) => {
      if (trackingStatusFilter !== 'all' && t.status !== trackingStatusFilter) {
        return false;
      }
      if (trackingDirectionFilter !== 'all') {
        const dir = t.trackType === '自由作品赛' ? '自由作品赛' : t.propositionDirection || '';
        if (dir !== trackingDirectionFilter) return false;
      }
      if (kw) {
        const hit =
          t.teamName.toLowerCase().includes(kw) ||
          t.workTitle.toLowerCase().includes(kw) ||
          t.captainName.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [prelimTrackingTeams, trackingKeyword, trackingStatusFilter, trackingDirectionFilter]);

  // 删除已失效作品赛报名配置
  const handleConfirmDeleteWorksConfig = () => {
    if (!deleteWorksConfigTarget) return;
    const compExists = competitions.some((c) => c.id === deleteWorksConfigTarget.eventId);
    if (compExists) {
      notify('关联的作品赛赛事尚未删除，暂不可删除此条报名配置。');
      setDeleteWorksConfigTarget(null);
      return;
    }
    onUpdateWorksConfigs(worksConfigs.filter((c) => c.id !== deleteWorksConfigTarget.id));
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: '删除作品赛报名配置',
      result: '成功',
      detail: `已删除关联赛事ID为 ${deleteWorksConfigTarget.eventId} 的作品赛报名配置记录`,
    });
    notify('已彻底删除该条报名配置记录！');
    setDeleteWorksConfigTarget(null);
  };

  // 单个作品附件下载与一键打包下载
  const handleDownloadPreviewMeta = (meta: PreviewableAttachmentMeta) => {
    if (meta.fileUrl) {
      const link = document.createElement('a');
      link.href = meta.fileUrl;
      link.download = meta.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify(`已开始下载附件：${meta.name}`);
      return;
    }
    const content = [
      `作品赛附件下载凭证`,
      meta.university ? `所属高校：${meta.university}` : '',
      meta.teamName ? `所属队伍：${meta.teamName}` : '',
      `文件名称：${meta.name}`,
      `文件大小：${meta.sizeLabel || '—'}`,
      `上传时间：${meta.uploadedAt || '—'}`,
    ]
      .filter(Boolean)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = meta.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`已开始下载附件：${meta.name}`);
  };

  const handleDownloadSingleAttachment = (file: WorksAttachmentItem, teamName: string) => {
    handleDownloadPreviewMeta({
      name: file.name,
      ext: file.ext,
      sizeLabel: file.sizeLabel,
      uploadedAt: file.uploadedAt,
      fileUrl: file.fileUrl,
      teamName,
    });
  };

  // 统一附件预览入口：图片弹窗预览 / PDF与文档新窗口预览 / 视频弹窗预览
  const handlePreviewAttachment = (meta: PreviewableAttachmentMeta) => {
    const category = getAttachmentPreviewCategory(meta.name, meta.ext);
    if (category === 'image') {
      setPreviewZoom(100);
      setPreviewModalState({
        kind: 'image',
        mediaUrl: meta.fileUrl || buildMockPreviewImageDataUrl(meta),
        meta,
      });
      return;
    }
    if (category === 'document') {
      openDocumentPreviewInNewWindow(meta);
      notify(`已在新窗口打开预览：${meta.name}`);
      return;
    }
    if (category === 'video') {
      setPreviewModalState({
        kind: 'video',
        mediaUrl: meta.fileUrl,
        meta,
      });
      return;
    }
    notify('当前附件格式（压缩包）暂不支持在线预览，请点击【下载】到本地查看。');
  };

  const handleBatchDownloadTeamAttachments = (team: WorksTeamRecord) => {
    const allFiles = [...team.attachments];
    if (allFiles.length === 0) {
      notify('当前队伍暂无已上传的作品附件。');
      return;
    }
    const content = [
      `作品赛作品附件打包清单`,
      `赛事名称：${team.competitionTitle}`,
      `队伍名称：${team.teamName}（${team.university}）`,
      `作品名称：${team.workTitle}`,
      `附件总计：${allFiles.length} 个`,
      '------------------------------------------------------------',
      ...allFiles.map((f, i) => `${i + 1}. ${f.name} (${f.sizeLabel}) · 上传于 ${f.uploadedAt}`),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${team.teamName}_${team.workTitle}_全部附件打包.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`已一键打包下载【${team.teamName}】全部 ${allFiles.length} 份作品附件！`);
  };

  // 统一编辑弹窗：可指定为新队长的候选人（本队现有队员 + 平台注册用户）
  const newCaptainCandidates = useMemo(() => {
    if (!editingWorkTeam) return [];
    const memberCandidates = editingWorkTeam.members
      .filter((m) => m.role === 'member')
      .map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phone,
        email: m.email,
        university: m.university,
        source: 'team_member' as const,
      }));
    const existingPhones = new Set(
      [editingWorkTeam.captainPhone, ...editingWorkTeam.members.map((m) => m.phone)].filter(Boolean)
    );
    const existingEmails = new Set(
      [
        editingWorkTeam.captainEmail?.toLowerCase(),
        ...editingWorkTeam.members.map((m) => m.email?.toLowerCase()),
      ].filter(Boolean)
    );
    const userPool = (platformUsers.length > 0 ? platformUsers : PLATFORM_DIRECTORY_USERS).filter(
      (u) => !u.isDeleted && u.identityType !== 'teacher'
    );
    const directoryCandidates = userPool
      .filter(
        (u) =>
          u.name !== editingWorkTeam.captainName &&
          u.realName !== editingWorkTeam.captainName &&
          !existingPhones.has(u.phone) &&
          !existingEmails.has(u.email.toLowerCase())
      )
      .map((u) => ({
        id: u.id,
        name: u.realName || u.name,
        phone: u.phone,
        email: u.email,
        university: u.university,
        source: 'platform_user' as const,
      }));
    return [...memberCandidates, ...directoryCandidates];
  }, [editingWorkTeam, platformUsers]);

  const filteredNewCaptainCandidates = useMemo(() => {
    const q = newCaptainSearchQuery.trim().toLowerCase();
    if (!q) return newCaptainCandidates;
    return newCaptainCandidates.filter(
      (c) =>
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q)
    );
  }, [newCaptainCandidates, newCaptainSearchQuery]);

  const handleConfirmReplaceCaptain = () => {
    if (!editingWorkTeam) return;
    setNewCaptainSearchError(null);
    const q = newCaptainSearchQuery.trim().toLowerCase();
    let chosen = newCaptainCandidates.find((c) => c.id === selectedNewCaptainMemberId);
    if (
      q &&
      (!chosen ||
        (!chosen.phone.toLowerCase().includes(q) &&
          !chosen.email.toLowerCase().includes(q) &&
          !chosen.name.toLowerCase().includes(q)))
    ) {
      chosen =
        newCaptainCandidates.find(
          (c) => c.phone.toLowerCase() === q || c.email.toLowerCase() === q
        ) || filteredNewCaptainCandidates[0];
    }
    if (!chosen) {
      setNewCaptainSearchError('未找到匹配的候选人，请核对输入的手机号、邮箱或姓名');
      return;
    }
    const oldCaptainName = editingWorkTeam.captainName;
    const prevMemberMatch = editingWorkTeam.members.find(
      (m) =>
        m.id === chosen!.id ||
        m.phone === chosen!.phone ||
        m.email.toLowerCase() === chosen!.email.toLowerCase()
    );
    const nextMembers = editingWorkTeam.members.filter(
      (m) =>
        m.id !== chosen!.id &&
        m.phone !== chosen!.phone &&
        m.email.toLowerCase() !== chosen!.email.toLowerCase()
    );
    setEditingWorkTeam({
      ...editingWorkTeam,
      captainName: chosen.name,
      captainPhone: chosen.phone,
      captainEmail: chosen.email,
      captainDivisionDesc: prevMemberMatch?.divisionDesc || editingWorkTeam.captainDivisionDesc || '',
      members: nextMembers,
    });
    setRemoveCaptainModalOpen(false);
    setNewCaptainSearchQuery('');
    setNewCaptainSearchError(null);
    notify(`已移除原队长「${oldCaptainName}」，并指定「${chosen.name}」为新任队长（保存后生效）。`);
  };

  // 按组内独立排序调整有序 ID 列表（仅交换/移动同赛道或同命题方向组内的相邻位置或指定组内名次 1..N）
  const moveOrderedIdWithinGroup = (
    allOrderedIds: string[],
    groupTeamIds: string[],
    teamId: string,
    targetGroupIndex: number
  ): string[] => {
    const currentGroupIds = allOrderedIds.filter((id) => groupTeamIds.includes(id));
    const oldPos = currentGroupIds.indexOf(teamId);
    if (oldPos === -1) return allOrderedIds;
    const clampedPos = Math.max(0, Math.min(currentGroupIds.length - 1, targetGroupIndex));
    if (clampedPos === oldPos) return allOrderedIds;
    const reorderedGroup = [...currentGroupIds];
    const [moved] = reorderedGroup.splice(oldPos, 1);
    reorderedGroup.splice(clampedPos, 0, moved);
    let cursor = 0;
    return allOrderedIds.map((id) => (groupTeamIds.includes(id) ? reorderedGroup[cursor++] : id));
  };

  // 超级管理员 / 秘书处切换【校内评审开关】或【初赛评审开关】
  const handleToggleWorksReviewSwitch = (which: 'school' | 'prelim') => {
    if (!activeConfig || (adminRole !== 'super_admin' && adminRole !== 'secretariat_admin')) return;
    const isSchoolSwitch = which === 'school';
    const currentOpen = isSchoolSwitch
      ? Boolean(activeConfig.enableSchoolReview)
      : activeConfig.enablePrelimReview ?? true;
    const nextOpen = !currentOpen;
    const switchLabel = isSchoolSwitch ? '校内评审开关' : '初赛评审开关';

    onUpdateWorksConfigs(
      worksConfigs.map((cfg) =>
        cfg.id === activeConfig.id
          ? isSchoolSwitch
            ? { ...cfg, enableSchoolReview: nextOpen, updatedAt: '2026-10-28 17:30:00' }
            : { ...cfg, enablePrelimReview: nextOpen, updatedAt: '2026-10-28 17:30:00' }
          : cfg
      )
    );
    if (!nextOpen) {
      if (isSchoolSwitch) {
        setShowPromoDeclareModal(false);
        setRejectModalTeam(null);
        setTab1BatchAuditModal(null);
        setEditingWorkTeam(null);
        if (assignDrawerStage === 'school') setAssignDrawerStage(null);
      } else {
        setSecBatchAuditModal(null);
        setShowFinalistGenModal(false);
        setConfirmRemoveFinalistsModal(false);
        if (assignDrawerStage === 'prelim') setAssignDrawerStage(null);
      }
    }
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `${nextOpen ? '开启' : '关闭'}作品赛${switchLabel}`,
      result: '成功',
      detail: `赛事：${activeCompetition?.title || activeConfig.eventId}｜${switchLabel}已变更为：${nextOpen ? '开启' : '关闭'}`,
    });
    notify(`已${nextOpen ? '开启' : '关闭'}当前赛事【${switchLabel}】！`);
  };

  // 解析队员/队长/指导教师完整导出信息（与防护赛导出清单字段保持统一）
  const resolveWorksPersonExportInfo = (params: {
    name: string;
    phone?: string;
    email?: string;
    university: string;
    roleType: 'captain' | 'member' | 'advisor';
    studentOrStaffId?: string;
  }) => {
    const matchedUser = platformUsers.find(
      (u) =>
        u.name === params.name ||
        (params.phone && u.phone === params.phone) ||
        (params.email && u.email.toLowerCase() === params.email.toLowerCase())
    );
    const fullPhone = params.phone || matchedUser?.phone || '13810246921';
    const fullEmail = params.email || matchedUser?.email || `${params.name}@edu.cn`;
    const fullIdCard = getFullIdCard(params.name + fullPhone, params.roleType);
    const educationLevel =
      params.roleType === 'advisor'
        ? '博士及以上'
        : params.name.includes('博')
        ? '博士及以上'
        : params.name.includes('硕')
        ? '硕士'
        : '本科';
    const locAndDiv = resolveUniversityLocationAndDivision(
      params.university,
      institutions,
      divisions
    );
    return {
      name: params.name,
      identityLabel:
        params.roleType === 'captain'
          ? '队长'
          : params.roleType === 'advisor'
          ? '指导教师'
          : '队员',
      educationLevel,
      phone: fullPhone,
      email: fullEmail,
      idCard: fullIdCard,
      studentOrStaffId: params.studentOrStaffId || '—',
      university: params.university,
      universityLocation: locAndDiv.locationText,
      divisionName: locAndDiv.divisionName,
    };
  };

  const escapeXmlCell = (val: string | number | undefined | null) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  // 生成包含 Sheet1（队伍汇总详情）与 Sheet2（队伍及队员全部详细信息）的 Excel XML 文件并下载
  const downloadWorksFinalistExcelFile = (teams: WorksTeamRecord[], filename: string) => {
    const sheet1Rows = teams
      .map((t) => {
        const capInfo = resolveWorksPersonExportInfo({
          name: t.captainName,
          phone: t.captainPhone,
          email: t.captainEmail,
          university: t.university,
          roleType: 'captain',
          studentOrStaffId: t.captainStudentId,
        });
        const contestantMembers = t.members.filter((m) => m.role === 'member');
        const advisorMembers = t.members.filter((m) => m.role === 'advisor');
        const totalContestants = 1 + contestantMembers.length;
        const schoolRev = computeExpertReviewSummary(t.schoolAssignedExperts);
        const prelimRev = computeExpertReviewSummary(t.prelimAssignedExperts);

        const memberSummary = [
          `${capInfo.name}(队长/${capInfo.educationLevel}/${capInfo.phone})`,
          ...contestantMembers.map((m) => {
            const mi = resolveWorksPersonExportInfo({
              name: m.name,
              phone: m.phone,
              email: m.email,
              university: m.university || t.university,
              roleType: 'member',
              studentOrStaffId: m.studentOrStaffId,
            });
            return `${mi.name}(队员/${mi.educationLevel}/${mi.phone})`;
          }),
        ].join('；');

        const advisorSummary =
          advisorMembers.length > 0
            ? advisorMembers.map((a) => `${a.name}(${a.phone})`).join('、')
            : '无';

        return `<Row>
          <Cell><Data ss:Type="String">${escapeXmlCell(t.teamName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(t.competitionTitle)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(t.university)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.universityLocation)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.divisionName)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(formatWorksTrackLabel(t))}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(t.workTitle)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(schoolRev.averageScore !== null ? `${schoolRev.averageScore}` : '—')}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(prelimRev.averageScore !== null ? `${prelimRev.averageScore}` : '—')}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.name)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.phone)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.email)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.idCard)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(capInfo.educationLevel)}</Data></Cell>
          <Cell><Data ss:Type="Number">${totalContestants}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(advisorSummary)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(memberSummary)}</Data></Cell>
          <Cell><Data ss:Type="String">${escapeXmlCell(t.secretariatAuditedAt || t.updatedAt)}</Data></Cell>
        </Row>`;
      })
      .join('');

    const sheet2Rows = teams
      .flatMap((t) => {
        const capInfo = resolveWorksPersonExportInfo({
          name: t.captainName,
          phone: t.captainPhone,
          email: t.captainEmail,
          university: t.university,
          roleType: 'captain',
          studentOrStaffId: t.captainStudentId,
        });
        const contestantInfos = t.members
          .filter((m) => m.role === 'member')
          .map((m) =>
            resolveWorksPersonExportInfo({
              name: m.name,
              phone: m.phone,
              email: m.email,
              university: m.university || t.university,
              roleType: 'member',
              studentOrStaffId: m.studentOrStaffId,
            })
          );
        const advisorInfos = t.members
          .filter((m) => m.role === 'advisor')
          .map((a) =>
            resolveWorksPersonExportInfo({
              name: a.name,
              phone: a.phone,
              email: a.email,
              university: a.university || t.university,
              roleType: 'advisor',
              studentOrStaffId: a.studentOrStaffId,
            })
          );

        return [capInfo, ...contestantInfos, ...advisorInfos].map(
          (p) => `<Row>
            <Cell><Data ss:Type="String">${escapeXmlCell(t.teamName)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(t.competitionTitle)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(t.workTitle)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(formatWorksTrackLabel(t))}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.university)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.universityLocation)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.divisionName)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.name)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.identityLabel)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.educationLevel)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.studentOrStaffId)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.phone)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.email)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(p.idCard)}</Data></Cell>
            <Cell><Data ss:Type="String">${escapeXmlCell(t.memberDivisionText || '')}</Data></Cell>
          </Row>`
        );
      })
      .join('');

    const xmlContent = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Sheet1-队伍汇总详情">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">队伍名称</Data></Cell>
    <Cell><Data ss:Type="String">参赛赛事</Data></Cell>
    <Cell><Data ss:Type="String">所属院校</Data></Cell>
    <Cell><Data ss:Type="String">院校所在地</Data></Cell>
    <Cell><Data ss:Type="String">所属赛区</Data></Cell>
    <Cell><Data ss:Type="String">赛道方向</Data></Cell>
    <Cell><Data ss:Type="String">作品名称</Data></Cell>
    <Cell><Data ss:Type="String">校赛得分</Data></Cell>
    <Cell><Data ss:Type="String">初赛得分</Data></Cell>
    <Cell><Data ss:Type="String">队长姓名</Data></Cell>
    <Cell><Data ss:Type="String">队长手机号</Data></Cell>
    <Cell><Data ss:Type="String">队长邮箱</Data></Cell>
    <Cell><Data ss:Type="String">队长身份证号</Data></Cell>
    <Cell><Data ss:Type="String">队长学历</Data></Cell>
    <Cell><Data ss:Type="String">参赛人数</Data></Cell>
    <Cell><Data ss:Type="String">指导教师</Data></Cell>
    <Cell><Data ss:Type="String">全队成员汇总</Data></Cell>
    <Cell><Data ss:Type="String">晋级时间</Data></Cell>
   </Row>
   ${sheet1Rows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Sheet2-队伍及队员全部详细信息">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">所属队伍</Data></Cell>
    <Cell><Data ss:Type="String">参赛赛事</Data></Cell>
    <Cell><Data ss:Type="String">作品名称</Data></Cell>
    <Cell><Data ss:Type="String">赛道方向</Data></Cell>
    <Cell><Data ss:Type="String">所属院校</Data></Cell>
    <Cell><Data ss:Type="String">院校所在地</Data></Cell>
    <Cell><Data ss:Type="String">所属赛区</Data></Cell>
    <Cell><Data ss:Type="String">姓名</Data></Cell>
    <Cell><Data ss:Type="String">队内身份</Data></Cell>
    <Cell><Data ss:Type="String">学历</Data></Cell>
    <Cell><Data ss:Type="String">学号/工号</Data></Cell>
    <Cell><Data ss:Type="String">手机号</Data></Cell>
    <Cell><Data ss:Type="String">邮箱</Data></Cell>
    <Cell><Data ss:Type="String">身份证号</Data></Cell>
    <Cell><Data ss:Type="String">成员分工</Data></Cell>
   </Row>
   ${sheet2Rows}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([xmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // 导出晋级决赛队伍清单 Excel（选中则导出所选，未选则导出当前筛选全部）
  const handleExportFinalistExcel = () => {
    const targets =
      selectedFinalistIds.length > 0
        ? filteredFinalistTeams.filter((t) => selectedFinalistIds.includes(t.id))
        : filteredFinalistTeams;
    if (targets.length === 0) {
      notify('当前暂无可导出的晋级决赛队伍。');
      return;
    }
    const fileName = `${activeCompetition?.title || '作品赛'}_最终决赛名单.xls`;
    downloadWorksFinalistExcelFile(targets, fileName);
    setFinalistExportPreview({ teams: targets, sheetTab: 'sheet1' });
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `导出晋级决赛队伍清单（${targets.length} 支队伍）`,
      result: '成功',
      detail: `文件：${fileName}，含 Sheet1（队伍维度）与 Sheet2（队员维度全部详细信息）`,
    });
    notify(`已导出晋级决赛队伍清单（共 ${targets.length} 支队伍，含队伍维度与队员维度明细）！`);
  };

  // Tab 5 批量移除决赛队伍：状态退回为初赛Tab【止步初赛】
  const handleRemoveSelectedFinalists = () => {
    if (!(activeConfig?.enablePrelimReview ?? true)) {
      notify('初赛评审开关处于关闭状态，无法移除晋级决赛队伍！');
      return;
    }
    if (selectedFinalistIds.length === 0) return;
    const targetSet = new Set(selectedFinalistIds);
    const removedNames = finalistTeams
      .filter((t) => targetSet.has(t.id))
      .map((t) => t.teamName);
    const nowTs = getWorksCurrentDateTimeString();

    onUpdateWorksTeams(
      worksTeams.map((t) =>
        targetSet.has(t.id)
          ? {
              ...t,
              status: 'eliminated',
              isFinalistSelected: false,
              prelimRank: undefined,
              secretariatAuditStatus: 'rejected',
              updatedAt: nowTs,
            }
          : t
      )
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `从最终决赛名单移除 ${removedNames.length} 支队伍`,
      result: '成功',
      detail: `移出队伍（已同步变更初赛状态为止步初赛）：${removedNames.join('、')}`,
    });
    notify(
      `已从【最终决赛名单】移除 ${removedNames.length} 支队伍，其在【初赛评审与选拔】中的状态已同步变更为「止步初赛」。`
    );
    setSelectedFinalistIds([]);
    setConfirmRemoveFinalistsModal(false);
  };

  // 保存超管/秘书处对队伍信息 + 作品信息的特批修改（仅 Tab 1 可编辑）
  const handleSaveWorkTeamEdit = () => {
    if (!editingWorkTeam) return;
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，暂不可编辑修改报名信息！');
      return;
    }
    if (!editingWorkTeam.teamName.trim()) {
      setWorkEditError('队伍名称不能为空！');
      return;
    }
    if (!editingWorkTeam.workTitle.trim()) {
      setWorkEditError('作品名称不能为空！');
      return;
    }
    if (
      editingWorkTeam.trackType === '命题挑战赛' &&
      !editingWorkTeam.propositionDirection
    ) {
      setWorkEditError('命题挑战赛必须选择一个命题方向！');
      return;
    }

    const nowTs = getWorksCurrentDateTimeString();
    const computedDivisionSummary = buildWorksDivisionSummaryText(
      editingWorkTeam.captainName.trim(),
      editingWorkTeam.captainDivisionDesc,
      editingWorkTeam.members
    );
    const origTeam = worksTeams.find((t) => t.id === editingWorkTeam.id);
    const prevWorkTitle = origTeam?.workTitle || '';
    const prevWorkSummary = origTeam?.workSummary || '';
    const prevWorkInnovation = origTeam?.workInnovation || '';
    const prevFilesSig = (origTeam?.attachments || [])
      .map((a) => `${a.slot}:${a.name}:${a.sizeBytes}`)
      .sort()
      .join('|');
    const nextFilesSig = editingWorkTeam.attachments
      .map((a) => `${a.slot}:${a.name}:${a.sizeBytes}`)
      .sort()
      .join('|');
    const workChanged =
      !origTeam ||
      prevWorkTitle.trim() !== editingWorkTeam.workTitle.trim() ||
      prevWorkSummary.trim() !== editingWorkTeam.workSummary.trim() ||
      prevWorkInnovation.trim() !== editingWorkTeam.workInnovation.trim() ||
      prevFilesSig !== nextFilesSig;

    const nextVersions =
      workChanged && (editingWorkTeam.versions?.length || 0) > 0
        ? [
            ...(editingWorkTeam.versions || []),
            createWorksSubmissionVersionRecord({
              teamId: editingWorkTeam.id,
              prevVersions: editingWorkTeam.versions || [],
              submittedAt: nowTs,
              actionType: 'admin_edit',
              operatorName: adminName,
              workTitle: editingWorkTeam.workTitle.trim(),
              workSummary: editingWorkTeam.workSummary.trim(),
              workInnovation: editingWorkTeam.workInnovation.trim(),
              attachments: editingWorkTeam.attachments,
              previousSnapshot: origTeam
                ? {
                    workTitle: origTeam.workTitle,
                    workSummary: origTeam.workSummary,
                    workInnovation: origTeam.workInnovation,
                    attachments: origTeam.attachments,
                  }
                : undefined,
            }),
          ]
        : editingWorkTeam.versions;

    const updatedTeam: WorksTeamRecord = {
      ...editingWorkTeam,
      teamName: editingWorkTeam.teamName.trim(),
      teamIntro: editingWorkTeam.teamIntro.trim(),
      workTitle: editingWorkTeam.workTitle.trim(),
      workSummary: editingWorkTeam.workSummary.trim(),
      workInnovation: editingWorkTeam.workInnovation.trim(),
      captainDivisionDesc: (editingWorkTeam.captainDivisionDesc || '').trim(),
      memberDivisionText: computedDivisionSummary || editingWorkTeam.memberDivisionText.trim(),
      propositionDirection:
        editingWorkTeam.trackType === '自由作品赛'
          ? undefined
          : editingWorkTeam.propositionDirection,
      freeTrackKeyword:
        editingWorkTeam.trackType === '自由作品赛'
          ? editingWorkTeam.freeTrackKeyword
          : undefined,
      versions: nextVersions,
      updatedAt: nowTs,
    };

    onUpdateWorksTeams(
      worksTeams.map((t) => (t.id === updatedTeam.id ? updatedTeam : t))
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `特批修改队伍及作品信息（${updatedTeam.teamName}）`,
      result: '成功',
      detail: `已更新队伍名称、队长与成员分工、作品名称《${updatedTeam.workTitle}》及附件信息`,
    });
    notify(`已保存对队伍【${updatedTeam.teamName}】及作品信息的修改！`);
    setEditingWorkTeam(null);
    setWorkEditError(null);
  };

  // 高校审核通过（流转至校内评审与选拔申报阶段）
  const handleSchoolApproveWork = (team: WorksTeamRecord) => {
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法执行审核通过操作！');
      return;
    }
    const nowTs = '2026-10-28 16:55:00';
    const nextStatus = 'school_reviewing';
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === team.id
          ? {
              ...t,
              status: nextStatus,
              rejectReason: undefined,
              schoolAuditedAt: nowTs,
              secretariatAuditStatus: 'none',
              updatedAt: nowTs,
            }
          : t
      )
    );
    notify(
      `队伍【${team.teamName}】高校审核已通过！已流转至「${WORKS_STATUS_META[nextStatus].label}」（可在【校内选拔与申报】分配校内专家评审或申报晋级）。`
    );
  };

  // 高校审核驳回
  const handleConfirmSchoolRejectWork = () => {
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法执行驳回操作！');
      return;
    }
    if (!rejectModalTeam || !rejectReasonInput.trim()) return;
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === rejectModalTeam.id
          ? {
              ...t,
              status: 'rejected',
              rejectReason: rejectReasonInput.trim(),
              updatedAt: '2026-10-28 16:56:00',
            }
          : t
      )
    );
    notify(`已驳回队伍【${rejectModalTeam.teamName}】，队长可在前台修改作品并重新提交。`);
    setRejectModalTeam(null);
    setRejectReasonInput('');
  };

  // Tab 1 高校报名资格批量审核（批量通过 / 批量驳回）
  const handleConfirmTab1BatchAudit = () => {
    if (!tab1BatchAuditModal) return;
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法执行批量审核操作！');
      return;
    }
    setTab1BatchAuditError(null);
    const { teamIds, decision } = tab1BatchAuditModal;
    const isApprove = decision === 'approve';
    const reason = tab1BatchRejectReason.trim();
    if (!isApprove && !reason) {
      setTab1BatchAuditError('强校验拦截：批量驳回队伍时必须填写具体驳回修改意见！');
      return;
    }
    const targetSet = new Set(teamIds);
    const affectedTeams = worksTeams.filter(
      (t) => targetSet.has(t.id) && t.status === 'pending_review'
    );
    if (affectedTeams.length === 0) {
      setTab1BatchAuditModal(null);
      return;
    }
    const nowTs = getWorksCurrentDateTimeString();
    const affectedIdSet = new Set(affectedTeams.map((t) => t.id));

    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (!affectedIdSet.has(t.id)) return t;
        return isApprove
          ? {
              ...t,
              status: 'school_reviewing',
              rejectReason: undefined,
              schoolAuditedAt: nowTs,
              secretariatAuditStatus: 'none',
              updatedAt: nowTs,
            }
          : {
              ...t,
              status: 'rejected',
              rejectReason: reason,
              updatedAt: nowTs,
            };
      })
    );

    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `批量${isApprove ? '通过' : '驳回'}作品赛报名资格（${affectedTeams.length} 支队伍）`,
      result: '成功',
      detail: `涉及队伍：${affectedTeams.map((t) => t.teamName).join('、')}${
        !isApprove ? `｜驳回原因：${reason}` : ''
      }`,
    });

    notify(
      isApprove
        ? `已批量通过 ${affectedTeams.length} 支队伍的报名资格审核，已流转至「校内评审中」！`
        : `已批量驳回 ${affectedTeams.length} 支队伍，队长可在前台修改作品并重新提交。`
    );
    setSelectedTab1TeamIds((prev) => prev.filter((id) => !affectedIdSet.has(id)));
    setTab1BatchAuditModal(null);
    setTab1BatchRejectReason('');
    setTab1BatchAuditError(null);
  };

  // 统一处理 3步走【分配评审专家】抽屉的最终确认发布
  const handleCommitSmartAssignments = (payload: {
    assignmentsByTeamId: Record<string, UnifiedPoolExpert[]>;
    deadline?: string;
    avoidSameSchool: boolean;
    expertsPerWork: number;
  }) => {
    if (!assignDrawerStage || !activeConfig) return;
    const stage = assignDrawerStage;
    const stageOpen =
      stage === 'school'
        ? Boolean(activeConfig.enableSchoolReview)
        : activeConfig.enablePrelimReview ?? true;
    if (!stageOpen) {
      notify(
        `${stage === 'school' ? '校内评审开关' : '初赛评审开关'}处于关闭状态，无法分配评审专家！`
      );
      return;
    }
    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';
    const assignedTeamCount = Object.keys(payload.assignmentsByTeamId).length;
    const notifiedExpertNames = new Set<string>();
    const newlyAssignedByExpert = new Map<
      string,
      { id: string; name: string; university: string; workCount: number }
    >();

    onUpdateWorksTeams(
      worksTeams.map((t) => {
        const chosenList = payload.assignmentsByTeamId[t.id];
        if (!chosenList) return t;
        const existingList =
          stage === 'school' ? t.schoolAssignedExperts : t.prelimAssignedExperts;
        const existingMap = new Map(existingList.map((r) => [r.expertId, r]));

        const nextList: WorksExpertScoreRecord[] = chosenList.map((exp) => {
          const prev = existingMap.get(exp.id);
          if (prev) return prev;
          notifiedExpertNames.add(exp.name);
          const agg = newlyAssignedByExpert.get(exp.id);
          if (agg) {
            agg.workCount += 1;
          } else {
            newlyAssignedByExpert.set(exp.id, {
              id: exp.id,
              name: exp.name,
              university: exp.university,
              workCount: 1,
            });
          }
          return {
            expertId: exp.id,
            expertName: exp.name,
            expertUniversity: exp.university,
            expertTitle: exp.title,
            status: 'pending',
            scoresByDimension: {},
          };
        });

        return stage === 'school'
          ? {
              ...t,
              schoolAssignedExperts: nextList,
              status: t.status === 'pending_promotion' ? 'school_reviewing' : t.status,
            }
          : {
              ...t,
              prelimAssignedExperts: nextList,
            };
      })
    );

    // 同步保存评审截止时间至赛事报名配置（校内阶段同步写入对应院校的独立截止时间）
    const targetSchoolName =
      stage === 'school'
        ? adminRole === 'school_admin'
          ? adminInstitutionName
          : selectedTab2Univ || assignDrawerTargetTeams[0]?.university || ''
        : '';
    onUpdateWorksConfigs(
      worksConfigs.map((cfg) =>
        cfg.id === activeConfig.id
          ? stage === 'school'
            ? {
                ...cfg,
                schoolReviewDeadline: payload.deadline || cfg.schoolReviewDeadline,
                schoolReviewDeadlinesByUni:
                  targetSchoolName && payload.deadline
                    ? {
                        ...(cfg.schoolReviewDeadlinesByUni || {}),
                        [targetSchoolName]: payload.deadline,
                      }
                    : cfg.schoolReviewDeadlinesByUni,
              }
            : { ...cfg, prelimReviewDeadline: payload.deadline || cfg.prelimReviewDeadline }
          : cfg
      )
    );

    // 发送系统通知给相关专家
    onSendSystemNotification?.(
      '您有新的作品评审任务，请及时处理',
      `【${activeCompetition?.title || activeConfig.eventId}】${stageLabel}已完成智能专家分配（涉及 ${assignedTeamCount} 件作品，每件目标 ${payload.expertsPerWork} 位专家，截止时间：${payload.deadline || '不限时'}），请相关专家尽快登录后台【作品评审】处理。`
    );

    // 同批次按专家聚合生成 1 封评审提醒汇总邮件（无邮箱专家自动归类为“发送失败”）
    if (newlyAssignedByExpert.size > 0) {
      onEnqueueReviewAssignEmails?.({
        stage,
        competitionTitle: activeCompetition?.title || activeConfig.eventId,
        experts: Array.from(newlyAssignedByExpert.values()),
        deadline: payload.deadline,
        isExtraAdd: false,
      });
    }

    // 记录操作审计日志
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `作品赛-${stageLabel}智能分配专家`,
      result: '成功',
      detail: `赛事：${activeCompetition?.title || activeConfig.eventId}｜作品数：${assignedTeamCount}｜每作品目标专家数：${payload.expertsPerWork}｜同校回避：${payload.avoidSameSchool ? '开启' : '关闭'}｜截止时间：${payload.deadline || '不限时'}｜新通知专家数：${notifiedExpertNames.size}`,
    });

    notify(
      `${stageLabel}分配已发布并通知专家（涉及 ${assignedTeamCount} 件作品，已推送站内通知“您有新的作品评审任务，请及时处理”）！`
    );
    setAssignDrawerStage(null);
    if (stage === 'school') setSelectedSchoolTeamIds([]);
    else setSelectedPrelimTeamIds([]);
  };

  // 【作品评审分配详情】弹窗内专家变更（更换 / 作废 / 移除 / 增派）同步写回 worksTeams
  const handleUpdateSingleTeamExperts = (
    teamId: string,
    stage: 'school' | 'prelim',
    nextRecords: WorksExpertScoreRecord[],
    toastMessage: string
  ) => {
    const stageOpen =
      stage === 'school'
        ? Boolean(activeConfig?.enableSchoolReview)
        : activeConfig?.enablePrelimReview ?? true;
    if (!stageOpen) {
      notify(
        `${stage === 'school' ? '校内评审开关' : '初赛评审开关'}处于关闭状态，无法修改分配详情！`
      );
      return;
    }
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.id !== teamId) return t;
        return stage === 'school'
          ? { ...t, schoolAssignedExperts: nextRecords }
          : { ...t, prelimAssignedExperts: nextRecords };
      })
    );
    notify(toastMessage);
  };

  // 演示辅助：模拟专家完成打分（支持校赛和初赛）
  const handleSimulateExpertScoring = (teamId: string, stage: 'school' | 'prelim') => {
    const stageOpen =
      stage === 'school'
        ? Boolean(activeConfig?.enableSchoolReview)
        : activeConfig?.enablePrelimReview ?? true;
    if (!stageOpen) {
      notify(
        `${stage === 'school' ? '校内评审开关' : '初赛评审开关'}处于关闭状态，无法执行评分操作！`
      );
      return;
    }
    const dims = activeConfig?.scoringDimensions || DEFAULT_WORKS_SCORING_DIMENSIONS;
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.id !== teamId) return t;
        const list = stage === 'school' ? t.schoolAssignedExperts : t.prelimAssignedExperts;
        const updatedList: WorksExpertScoreRecord[] = list.map((rec, idx) => {
          if (rec.status === 'scored') return rec;
          const scoresByDimension: Record<string, number> = {};
          let sum = 0;
          dims.forEach((d) => {
            const val = Math.max(
              Math.round(d.maxScore * (0.82 + ((idx % 3) * 0.05))),
              Math.round(d.maxScore * 0.72)
            );
            const capped = Math.min(d.maxScore, val);
            scoresByDimension[d.id] = capped;
            sum += capped;
          });
          return {
            ...rec,
            status: 'scored',
            scoresByDimension,
            totalScore: sum,
            comment: '作品技术路线完整、演示效果良好，具备较强实践应用价值。',
            scoredAt: '2026-10-28 17:00:00',
          };
        });
        return stage === 'school'
          ? { ...t, schoolAssignedExperts: updatedList }
          : { ...t, prelimAssignedExperts: updatedList };
      })
    );
    notify('已模拟完成该队伍未评专家的维度打分并自动汇总总分！');
  };

  // 校赛与初赛分组排序、未评完/未分配沉底及向上取整自动选入工具
  const getSchoolStagePoolKey = (t: WorksTeamRecord): string =>
    t.trackType === '自由作品赛' ? '自由作品赛' : '命题挑战赛';

  const getTeamSelectionSortTuple = (
    team: WorksTeamRecord,
    stage: 'school' | 'prelim'
  ): { tier: number; avg: number } => {
    const recs = stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
    const sum = computeExpertReviewSummary(recs);
    if (sum.assignedCount === 0) {
      return { tier: 0, avg: -1 };
    }
    if (!sum.isAllScored || sum.averageScore === null) {
      return { tier: sum.averageScore !== null ? 1 : 0.5, avg: sum.averageScore ?? -1 };
    }
    return { tier: 2, avg: sum.averageScore };
  };

  const sortWorksTeamsForSelection = (
    teams: WorksTeamRecord[],
    stage: 'school' | 'prelim'
  ): WorksTeamRecord[] => {
    return [...teams].sort((a, b) => {
      const ka = getTeamSelectionSortTuple(a, stage);
      const kb = getTeamSelectionSortTuple(b, stage);
      if (kb.tier !== ka.tier) return kb.tier - ka.tier;
      if (kb.avg !== ka.avg) return kb.avg - ka.avg;
      return a.teamName.localeCompare(b.teamName, 'zh-CN');
    });
  };

  const computeGroupedAutoSelectedIds = (
    pool: WorksTeamRecord[],
    stage: 'school' | 'prelim',
    getGroupKey: (t: WorksTeamRecord) => string,
    groupOrder: string[],
    mode: 'ratio' | 'count',
    value: number
  ): string[] => {
    if (pool.length === 0) return [];
    const groupsMap = new Map<string, WorksTeamRecord[]>();
    pool.forEach((t) => {
      const k = getGroupKey(t);
      const list = groupsMap.get(k) || [];
      list.push(t);
      groupsMap.set(k, list);
    });
    const orderedKeys = [
      ...groupOrder.filter((k) => groupsMap.has(k)),
      ...Array.from(groupsMap.keys()).filter((k) => !groupOrder.includes(k)),
    ];
    const sortedByGroup = new Map<string, WorksTeamRecord[]>();
    orderedKeys.forEach((k) => {
      sortedByGroup.set(k, sortWorksTeamsForSelection(groupsMap.get(k)!, stage));
    });

    if (mode === 'ratio') {
      const result: string[] = [];
      orderedKeys.forEach((k) => {
        const grp = sortedByGroup.get(k)!;
        const quota = Math.min(grp.length, Math.max(1, Math.ceil((grp.length * value) / 100)));
        result.push(...grp.slice(0, quota).map((t) => t.id));
      });
      return result;
    }

    // 按数量模式：至少保证每个非空组有 1 支队伍，剩余名额按全局排序依次补足
    const selectedSet = new Set<string>();
    orderedKeys.forEach((k) => {
      const grp = sortedByGroup.get(k)!;
      if (grp.length > 0) selectedSet.add(grp[0].id);
    });
    const targetTotal = Math.min(pool.length, Math.max(selectedSet.size, value));
    if (selectedSet.size < targetTotal) {
      const globalSorted = sortWorksTeamsForSelection(pool, stage);
      for (const t of globalSorted) {
        if (selectedSet.size >= targetTotal) break;
        selectedSet.add(t.id);
      }
    }
    const result: string[] = [];
    orderedKeys.forEach((k) => {
      const grp = sortedByGroup.get(k)!;
      grp.forEach((t) => {
        if (selectedSet.has(t.id)) result.push(t.id);
      });
    });
    return result;
  };

  // 打开【申报晋级队伍】弹窗：超管/秘书处必先选院校（可自动承接上方院校筛选）；无论队伍是否已分配校内专家或是否已评分，均允许参与申报
  const handleOpenPromoDeclareModal = (overrideUniv?: string) => {
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法申报晋级队伍！');
      return;
    }
    const targetUniv =
      adminRole === 'school_admin'
        ? adminInstitutionName
        : overrideUniv || tab2DeclareSchool || (tab2SchoolFilter !== 'all' ? tab2SchoolFilter : '');
    if (!targetUniv) {
      setTab2DeclareSchoolHighlight(true);
      notify('请先在【当前申报院校】选择要申报的高校，再点击【申报晋级队伍】！');
      return;
    }
    setTab2DeclareSchoolHighlight(false);
    if (adminRole !== 'school_admin' && targetUniv !== tab2DeclareSchool) {
      setTab2DeclareSchool(targetUniv);
    }
    const existingEditableBatch =
      eventBatches.find((b) => b.university === targetUniv && b.status !== 'approved') || null;

    const eligible = schoolReviewCandidates.filter(
      (t) =>
        t.university === targetUniv &&
        (t.status === 'school_reviewing' ||
          t.status === 'pending_promotion' ||
          t.status === 'not_promoted_prelim')
    );
    if (eligible.length === 0) {
      const hasApprovedBatch = eventBatches.some(
        (b) => b.university === targetUniv && b.status === 'approved'
      );
      notify(
        hasApprovedBatch
          ? `【${targetUniv}】全部队伍已通过秘书处晋级复核（均已进入初赛/决赛阶段），暂无新的待申报队伍。`
          : `【${targetUniv}】当前暂无处于「校内评审中 / 待秘书处初审 / 未晋级初赛」的待申报队伍（已有队伍均已进入初赛或尚待资格审核）。`
      );
      return;
    }
    const eligibleIdsSet = new Set(eligible.map((t) => t.id));
    const scoredList = eligible.filter(
      (t) => computeExpertReviewSummary(t.schoolAssignedExperts).averageScore !== null
    );
    const hasAnyScores = Boolean(activeConfig?.enableSchoolReview) && scoredList.length > 0;

    setPromoDeclareUniv(targetUniv);
    if (
      existingEditableBatch &&
      (existingEditableBatch.status === 'pending' ||
        existingEditableBatch.status === 'rejected' ||
        existingEditableBatch.status === 'withdrawn') &&
      existingEditableBatch.teamIds.length > 0
    ) {
      setPromoSelectMode('manual');
      setPromoCheckedIds(existingEditableBatch.teamIds.filter((id) => eligibleIdsSet.has(id)));
      setPromoProofFile({
        name: existingEditableBatch.proofFileName,
        size: existingEditableBatch.proofFileSize,
        fileUrl: existingEditableBatch.proofFileUrl,
        ext: resolveAttachmentExt(existingEditableBatch.proofFileName),
      });
    } else if (activeConfig) {
      setPromoSelectMode('auto');
      setPromoCheckedIds(
        hasAnyScores
          ? computeGroupedAutoSelectedIds(
              eligible,
              'school',
              getSchoolStagePoolKey,
              ['自由作品赛', '命题挑战赛'],
              activeConfig.schoolPromoMode,
              activeConfig.schoolPromoValue
            )
          : sortWorksTeamsForSelection(eligible, 'school').map((t) => t.id)
      );
      setPromoProofFile(null);
    } else {
      setPromoSelectMode('auto');
      setPromoCheckedIds(sortWorksTeamsForSelection(eligible, 'school').map((t) => t.id));
      setPromoProofFile(null);
    }

    setPromoLeftCheckedIds([]);
    setPromoLeftSearch('');
    setPromoLeftDirFilter('all');
    setPromoLeftPage(1);
    setShowPromoDeclareModal(true);
  };

  // 【撤回提报】（秘书处复核通过前，支持高校/代报管理员撤回并保留队伍排序与附件供二次编辑）
  const handleWithdrawWorksPromotionSubmission = (universityName?: string) => {
    if (!activeConfig) return;
    if (!activeConfig.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法撤回或修改晋级提报！');
      return;
    }
    const univ =
      adminRole === 'school_admin'
        ? adminInstitutionName
        : universityName || tab2DeclareSchool || (tab2SchoolFilter !== 'all' ? tab2SchoolFilter : '');
    if (!univ) return;
    const targetBatch =
      eventBatches.find((b) => b.university === univ && b.status === 'pending') || null;
    if (!targetBatch) {
      notify('当前仅支持撤回“待秘书处初审”状态的晋级申报批次。');
      return;
    }
    const nowTs = getWorksCurrentDateTimeString();
    onUpdatePromotionBatches(
      promotionBatches.map((b) =>
        b.id === targetBatch.id ? { ...b, status: 'withdrawn' } : b
      )
    );
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.competitionId !== activeConfig.eventId || t.university !== univ) return t;
        if (t.status === 'pending_promotion' || t.status === 'not_promoted_prelim') {
          return {
            ...t,
            status: 'school_reviewing',
            isPromotedToPrelim: false,
            secretariatAuditStatus: 'none',
            secretariatRejectReason: undefined,
            updatedAt: nowTs,
          };
        }
        return t;
      })
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `撤回作品赛晋级名单提报（${univ}）`,
      result: '成功',
      detail: `已撤回【${univ}】的晋级申报批次，原勾选队伍、校内排名与证明材料已保留供重新编辑提交`,
    });
    notify(`已撤回【${univ}】的晋级申报！点击【申报晋级队伍】将自动回显原勾选名单与证明材料。`);
  };

  // 提交高校晋级申报至秘书处（校内选拔阶段：自由作品赛 & 命题挑战赛两赛道分别生成 1, 2, 3... 独立校内排名）
  const handleSubmitSchoolPromotion = () => {
    if (!activeConfig?.enableSchoolReview) {
      notify('校内评审开关处于关闭状态，无法提交晋级队伍申报！');
      return;
    }
    if (!activeConfig || promoCheckedIds.length === 0 || !promoProofFile || !promoDeclareUniv) return;
    const nowTs = getWorksCurrentDateTimeString();
    const targetUniv = promoDeclareUniv;

    // 校内阶段：自由作品赛与命题挑战赛分开单独生成组内独立名次 (1, 2, 3...)
    const groupRankMap = new Map<string, number>();
    const groupCounter = new Map<string, number>();
    promoCheckedIds.forEach((id) => {
      const team = worksTeams.find((t) => t.id === id);
      if (!team) return;
      const gKey = getSchoolStagePoolKey(team);
      const nextRank = (groupCounter.get(gKey) || 0) + 1;
      groupCounter.set(gKey, nextRank);
      groupRankMap.set(id, nextRank);
    });

    const existingEditableBatch = promotionBatches.find(
      (b) =>
        b.eventId === activeConfig.eventId &&
        b.university === targetUniv &&
        b.status !== 'approved'
    );
    if (existingEditableBatch) {
      onUpdatePromotionBatches(
        promotionBatches.map((b) =>
          b.id === existingEditableBatch.id
            ? {
                ...b,
                submittedBy: adminName,
                submittedAt: nowTs,
                teamIds: [...promoCheckedIds],
                proofFileName: promoProofFile.name,
                proofFileSize: promoProofFile.size,
                proofFileUrl: promoProofFile.fileUrl,
                status: 'pending',
                rejectReason: undefined,
                reviewedBy: undefined,
                reviewedAt: undefined,
              }
            : b
        )
      );
    } else {
      const newBatch: WorksSchoolPromotionBatch = {
        id: `wbatch-${Date.now()}`,
        eventId: activeConfig.eventId,
        university: targetUniv,
        submittedBy: adminName,
        submittedAt: nowTs,
        teamIds: [...promoCheckedIds],
        proofFileName: promoProofFile.name,
        proofFileSize: promoProofFile.size,
        proofFileUrl: promoProofFile.fileUrl,
        status: 'pending',
      };
      onUpdatePromotionBatches([newBatch, ...promotionBatches]);
    }

    const promoSet = new Set(promoCheckedIds);
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.competitionId !== activeConfig.eventId || t.university !== targetUniv) {
          return t;
        }
        if (promoSet.has(t.id)) {
          return {
            ...t,
            status: 'pending_promotion',
            schoolRank: groupRankMap.get(t.id) || t.schoolRank || 1,
            advancementSubmittedAt: nowTs,
            secretariatAuditStatus: 'pending',
            secretariatRejectReason: undefined,
            updatedAt: nowTs,
          };
        }
        if (
          t.status === 'school_reviewing' ||
          t.status === 'pending_promotion' ||
          t.status === 'not_promoted_prelim'
        ) {
          return {
            ...t,
            status: 'not_promoted_prelim',
            isPromotedToPrelim: false,
            schoolRank: undefined,
            secretariatAuditStatus: 'none',
            secretariatRejectReason: undefined,
            updatedAt: nowTs,
          };
        }
        return t;
      })
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `申报高校晋级队伍（${targetUniv} · ${promoCheckedIds.length} 支）`,
      result: '成功',
      detail: `已按自由作品赛与命题挑战赛两赛道生成校内排名并提交秘书处复核`,
    });
    notify(
      `已向秘书处申报【${targetUniv}】 ${promoCheckedIds.length} 支晋级队伍（已按自由作品赛与命题挑战赛分开计算独立校内排名），其余未入选队伍已标记为「未晋级初赛」。`
    );
    setShowPromoDeclareModal(false);
  };

  // 秘书处 Tab 3：统一处理高校晋级名单复核（支持单批与多高校批量通过 / 驳回）
  const handleConfirmSecretariatWorksBatchAudit = () => {
    if (!(activeConfig?.enablePrelimReview ?? true)) {
      notify('初赛评审开关处于关闭状态，无法执行通过或驳回操作！');
      return;
    }
    if (!secBatchAuditModal) return;
    setSecBatchAuditError(null);
    const { batches, decision } = secBatchAuditModal;
    if (batches.length === 0) return;
    const isApprove = decision === 'approve';
    const reason = secBatchRejectReason.trim();
    if (!isApprove && !reason) {
      setSecBatchAuditError('强校验拦截：驳回高校晋级名单时必须填写具体驳回原因！');
      return;
    }
    const nowTs = getWorksCurrentDateTimeString();
    const batchIdSet = new Set(batches.map((b) => b.id));
    const batchTeamSet = new Set(batches.flatMap((b) => b.teamIds));

    onUpdatePromotionBatches(
      promotionBatches.map((b) =>
        batchIdSet.has(b.id)
          ? {
              ...b,
              status: isApprove ? 'approved' : 'rejected',
              rejectReason: isApprove ? undefined : reason,
              reviewedBy: adminName,
              reviewedAt: nowTs,
            }
          : b
      )
    );

    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (!batchTeamSet.has(t.id)) return t;
        return isApprove
          ? {
              ...t,
              status: 'prelim_reviewing',
              isPromotedToPrelim: true,
              secretariatAuditStatus: 'approved',
              secretariatRejectReason: undefined,
              secretariatAuditedAt: nowTs,
              updatedAt: nowTs,
            }
          : {
              ...t,
              status: 'pending_promotion',
              secretariatAuditStatus: 'rejected',
              secretariatRejectReason: reason,
              secretariatAuditedAt: nowTs,
              updatedAt: nowTs,
            };
      })
    );

    const univNames = batches.map((b) => b.university).join('、');
    const totalTeams = batchTeamSet.size;

    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: `秘书处${batches.length > 1 ? '批量' : ''}${isApprove ? '通过' : '驳回'}高校晋级名单（${univNames}）`,
      result: '成功',
      detail: isApprove
        ? `涉及 ${batches.length} 个批次共 ${totalTeams} 支队伍正式进入初赛评审`
        : `涉及 ${batches.length} 个批次｜驳回原因：${reason}`,
    });

    notify(
      isApprove
        ? batches.length === 1
          ? `已通过【${batches[0].university}】晋级名单复核，名单内 ${totalTeams} 支队伍正式进入「初赛评审中」！`
          : `已批量通过 ${batches.length} 所高校的晋级名单复核，共 ${totalTeams} 支队伍正式进入「初赛评审中」！`
        : batches.length === 1
        ? `已驳回【${batches[0].university}】晋级申报批次，已通知相关高校管理员重新调整并提报。`
        : `已批量驳回 ${batches.length} 所高校的晋级申报批次，已通知相关高校管理员重新调整并提报。`
    );
    setSelectedTab3BatchIds((prev) => prev.filter((id) => !batchIdSet.has(id)));
    setSecBatchAuditModal(null);
    setSecBatchRejectReason('');
    setSecBatchAuditError(null);
  };

  // 供【分配评审专家】弹窗计算待分配目标作品清单（严格仅包含对应阶段状态为“未分配”的队伍；校赛阶段按已选院校隔离）
  const assignDrawerTargetTeams = useMemo(() => {
    if (assignDrawerStage === 'school') {
      const univScoped = selectedTab2Univ
        ? unassignedSchoolTeams.filter((t) => t.university === selectedTab2Univ)
        : unassignedSchoolTeams;
      if (selectedSchoolTeamIds.length > 0) {
        return univScoped.filter((t) => selectedSchoolTeamIds.includes(t.id));
      }
      return univScoped;
    }
    if (assignDrawerStage === 'prelim') {
      if (selectedPrelimTeamIds.length > 0) {
        return unassignedPrelimTeams.filter((t) => selectedPrelimTeamIds.includes(t.id));
      }
      return unassignedPrelimTeams;
    }
    return [];
  }, [
    assignDrawerStage,
    selectedTab2Univ,
    selectedSchoolTeamIds,
    unassignedSchoolTeams,
    selectedPrelimTeamIds,
    unassignedPrelimTeams,
  ]);

  const computeFinalistAutoSelectionForScope = (scopeTeams: WorksTeamRecord[]) => {
    const groupOrder = [
      '自由作品赛',
      ...(activeConfig?.propositionDirections && activeConfig.propositionDirections.length > 0
        ? activeConfig.propositionDirections
        : WORKS_PROPOSITION_DIRECTIONS),
    ];
    return computeGroupedAutoSelectedIds(
      scopeTeams,
      'prelim',
      getWorksTrackGroupKey,
      groupOrder,
      activeConfig?.prelimPromoMode || 'ratio',
      activeConfig?.prelimPromoValue ?? 100
    );
  };

  // 秘书处 Tab 4：【申报决赛名单】弹窗初始化（全国所有院校统一按赛道及各命题方向独立排名与向上取整）
  const handleOpenGenerateFinalists = () => {
    if (!(activeConfig?.enablePrelimReview ?? true)) {
      notify('初赛评审开关处于关闭状态，无法申报决赛名单！');
      return;
    }
    if (prelimTeams.length === 0) {
      notify('当前暂无可申报决赛的初赛队伍！');
      return;
    }
    setFinalistCheckedIds(computeFinalistAutoSelectionForScope(prelimTeams));
    setFinalistLeftCheckedIds([]);
    setFinalistLeftSearch('');
    setFinalistLeftDirFilter('all');
    setFinalistLeftPage(1);
    setShowFinalistGenModal(true);
  };

  const handlePublishFinalists = () => {
    if (!(activeConfig?.enablePrelimReview ?? true)) {
      notify('初赛评审开关处于关闭状态，无法发布决赛名单！');
      return;
    }
    const scopeTeams = prelimTeams;
    const scopeIdSet = new Set(scopeTeams.map((t) => t.id));
    const finalistSet = new Set(finalistCheckedIds);
    const nowTs = getWorksCurrentDateTimeString();
    // 按自由作品赛及命题挑战赛各个方向分别计算 1, 2, 3... 初赛排名
    const prelimGroupRankMap = new Map<string, number>();
    const prelimGroupCounter = new Map<string, number>();
    finalistCheckedIds.forEach((id) => {
      const team = worksTeams.find((t) => t.id === id);
      if (!team) return;
      const gKey = getWorksTrackGroupKey(team);
      const nextRank = (prelimGroupCounter.get(gKey) || 0) + 1;
      prelimGroupCounter.set(gKey, nextRank);
      prelimGroupRankMap.set(id, nextRank);
    });

    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (!scopeIdSet.has(t.id)) return t;
        if (finalistSet.has(t.id)) {
          return {
            ...t,
            status: 'finalist',
            isFinalistSelected: true,
            prelimRank: prelimGroupRankMap.get(t.id) || t.prelimRank || 1,
            secretariatAuditStatus: 'approved',
            secretariatAuditedAt: nowTs,
            updatedAt: nowTs,
          };
        }
        return {
          ...t,
          status: 'eliminated',
          isFinalistSelected: false,
          prelimRank: undefined,
          secretariatAuditStatus: 'rejected',
          secretariatAuditedAt: nowTs,
          updatedAt: nowTs,
        };
      })
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '作品赛报名管理',
      device: 'Web 管理端',
      action: '发布决赛晋级名单（全国统一选拔）',
      result: '成功',
      detail: `共选入 ${finalistCheckedIds.length} 支晋级决赛，其余 ${Math.max(
        0,
        scopeTeams.length - finalistCheckedIds.length
      )} 支标记为止步初赛`,
    });
    notify(
      `决赛名单已正式发布！共 ${finalistCheckedIds.length} 支队伍变更为「已晋级决赛」（已按自由作品赛及各命题方向保存独立排名），其余未入围队伍变更为「止步初赛」。`
    );
    setShowFinalistGenModal(false);
  };

  const detailModalTeam = detailModalState
    ? worksTeams.find((t) => t.id === detailModalState.teamId) || null
    : null;

  // ============================================================================
  // 视图 2：新增 / 编辑作品赛报名配置页（与防护赛报名配置页 UI 风格与桌面排版完全一致）
  // ============================================================================
  if (subView === 'config') {
    const totalMaxScore = cfgDimensions.reduce(
      (sum, d) => sum + Math.max(0, Number(d.maxScore) || 0),
      0
    );
    const editingCompTitle =
      competitions.find((c) => c.id === cfgEventId)?.title || cfgEventId || '未选择赛事';

    return (
      <form
        onSubmit={handleSaveConfig}
        className="max-w-6xl 2xl:max-w-[1360px] mx-auto space-y-6 pb-12"
      >
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 xl:p-10 space-y-6">
          {/* 顶部标题栏 */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {cfgEditingId
                  ? '编辑作品赛报名配置（规则级设计）'
                  : '新增作品赛报名配置（规则级设计）'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                配置基础报名规则（起止时间、队伍/指导教师人数、提前关闭通道）、命题方向及各方向专家匹配关键词、评分维度与分差提醒阈值、作品附件上传规则
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回报名列表</span>
            </button>
          </div>

          {cfgError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cfgError}</span>
            </div>
          )}

          {/* 1. 关联赛事 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              关联赛事（作品赛） <span className="text-red-500">*</span>
            </label>
            {cfgEditingId ? (
              <input
                type="text"
                value={editingCompTitle}
                readOnly
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded-xl cursor-not-allowed"
              />
            ) : (
              <select
                value={cfgEventId}
                onChange={(e) => setCfgEventId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none cursor-pointer"
              >
                <option value="">请选择已创建的作品赛赛事...</option>
                {worksCompetitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* 2. 报名起止时间与高校晋级提报截止时间（精确到时分秒） */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                报名开始时间（精确到时分秒） <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                step="1"
                value={toDateTimeLocal(cfgStartTime)}
                onChange={(e) => setCfgStartTime(fromDateTimeLocal(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                高校晋级提报截止时间（精确到时分秒） <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                step="1"
                value={toDateTimeLocal(cfgSchoolNominationDeadline)}
                onChange={(e) =>
                  setCfgSchoolNominationDeadline(fromDateTimeLocal(e.target.value))
                }
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                须介于报名开始时间与报名截止时间之间
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                报名截止时间（精确到时分秒） <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                step="1"
                value={toDateTimeLocal(cfgEndTime)}
                onChange={(e) => setCfgEndTime(fromDateTimeLocal(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 3. 提前关闭报名通道（作品赛默认仅限本校组队，不支持跨校） */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-800">提前关闭报名通道</div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                开启后将强制终止本赛事前台报名与提交入口（状态立即变更为“已截止”）。作品赛默认仅限本校同校师生组队参赛。
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cfgEarlyClosed}
              onClick={() => setCfgEarlyClosed((v) => !v)}
              className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                cfgEarlyClosed ? 'bg-red-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  cfgEarlyClosed ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 4. 人数设置（先设置队伍人数，再设置指导教师人数 — 同防护赛双栏布局） */}
          <div className="p-5 rounded-xl bg-sky-50/40 border border-sky-200/80 space-y-5">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                人数设置（先设置队伍人数，再设置指导教师人数）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                前台作品赛报名填写页将按此处配置动态校验成员邀请数量与指导教师名额上限
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 左侧：队伍人数限制 */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  1. 队伍人数限制（最少含队长 1人，最多20 人） <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="text-[11px] text-slate-500 mb-1">最少人数（含队长）</div>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={cfgTeamMin}
                      onChange={(e) => setCfgTeamMin(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <span className="text-slate-400 font-bold pt-5">~</span>
                  <div className="flex-1">
                    <div className="text-[11px] text-slate-500 mb-1">最多人数（含队长）</div>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={cfgTeamMax}
                      onChange={(e) => setCfgTeamMax(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 右侧：指导教师人数设置 */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    2. 指导教师人数设置 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {cfgIncludeAdvisor ? '启用指导教师' : '不设指导教师'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={cfgIncludeAdvisor}
                      onClick={() => setCfgIncludeAdvisor((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        cfgIncludeAdvisor ? 'bg-[#0284C7]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          cfgIncludeAdvisor ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {cfgIncludeAdvisor ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 mb-1">最少人数（可设为 0-5 人）</div>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={cfgAdvMin}
                        onChange={(e) => setCfgAdvMin(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 mb-1">最多人数（可设为0-5人）</div>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={cfgAdvMax}
                        onChange={(e) => setCfgAdvMax(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="py-2.5 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500">
                    已关闭指导教师配置，前台作品赛报名页将隐藏指导教师邀请模块。
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5. 命题方向配置与各方向专家匹配关键词（每个命题方向 2 组两级联动） */}
          <div className="p-5 rounded-xl bg-sky-50/40 border border-sky-200/80 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-[#0284C7]" />
                  <span>命题方向与专家匹配关键词配置</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  维护命题挑战赛可选命题方向，并为每个命题方向配置 2 组专家匹配关键词（按第 1→2 组顺序匹配，每组内先匹配二级再回退一级；自由作品赛直接按选手填报的关键词匹配）
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const defaults = [...WORKS_PROPOSITION_DIRECTIONS];
                  setCfgDirections(defaults);
                  setCfgDirectionKeywords((prev) => {
                    const next = buildDefaultDirectionExpertKeywords(defaults);
                    defaults.forEach((d) => {
                      if (prev[d]) next[d] = [{ ...prev[d][0] }, { ...prev[d][1] }];
                    });
                    return next;
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                恢复默认 9 大方向
              </button>
            </div>

            {/* 5.1 命题挑战赛方向列表管理 */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  1. 命题挑战赛可选命题方向（当前 {cfgDirections.length} 个） <span className="text-red-500">*</span>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cfgNewDirectionInput}
                    onChange={(e) => setCfgNewDirectionInput(e.target.value)}
                    placeholder="输入新增命题方向名称..."
                    className="w-56 px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = cfgNewDirectionInput.trim();
                      if (!val) return;
                      if (val === '自由作品赛' || cfgDirections.includes(val)) {
                        setCfgError(`方向「${val}」已存在或与固定赛道重名`);
                        return;
                      }
                      setCfgError(null);
                      setCfgDirections((prev) => [...prev, val]);
                      setCfgDirectionKeywords((prev) => ({
                        ...prev,
                        [val]:
                          DEFAULT_DIRECTION_KEYWORD_MAP[val]
                            ? [
                                { ...DEFAULT_DIRECTION_KEYWORD_MAP[val][0] },
                                { ...DEFAULT_DIRECTION_KEYWORD_MAP[val][1] },
                              ]
                            : createFallbackDirectionKeywordTuple(),
                      }));
                      setCfgNewDirectionInput('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加方向</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {cfgDirections.map((dir, dIdx) => (
                  <div
                    key={dir}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-50/70 border border-sky-200 text-xs font-bold text-[#0369A1]"
                  >
                    <span className="font-mono-num text-[11px] text-[#0284C7]">{dIdx + 1}.</span>
                    <span>{dir}</span>
                    {cfgDirections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCfgDirections((prev) => prev.filter((item) => item !== dir));
                        }}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        title="移除该命题方向"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 5.2 各命题方向 2 组专家匹配关键词配置 */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  2. 各命题方向对应的专家匹配关键词（每方向必填 2 组，一级/二级联动选择）
                </span>
                <span className="text-[11px] text-slate-500">
                  优先级：第 1 组 &gt; 第 2 组；组内先匹配二级，未命中再匹配一级
                </span>
              </div>

              <div className="space-y-3">
                {cfgDirections.map((dirKey) => {
                  const tuple =
                    cfgDirectionKeywords[dirKey] || createFallbackDirectionKeywordTuple();
                  return (
                    <div
                      key={dirKey}
                      className="p-3.5 rounded-xl border space-y-2.5 bg-slate-50/70 border-slate-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold border bg-sky-100 text-[#0369A1] border-sky-200">
                            命题方向
                          </span>
                          <span>{dirKey}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                        {[0, 1].map((gIdx) => {
                          const row: ExpertKeywordRow = tuple[gIdx] || {
                            primary: '',
                            secondary: '',
                          };
                          const cat = EXPERT_KEYWORD_TAXONOMY.find(
                            (c) => c.primary === row.primary
                          );
                          return (
                            <div
                              key={gIdx}
                              className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5"
                            >
                              <div className="text-[11px] font-bold text-slate-600">
                                第 {gIdx + 1} 组关键词
                                {gIdx === 0 && (
                                  <span className="ml-1 text-[#0284C7]">（最高优先）</span>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                <select
                                  value={row.primary}
                                  onChange={(e) => {
                                    const nextPrimary = e.target.value;
                                    const firstSec =
                                      EXPERT_KEYWORD_TAXONOMY.find(
                                        (c) => c.primary === nextPrimary
                                      )?.secondaries[0] || '';
                                    setCfgDirectionKeywords((prev) => {
                                      const curr =
                                        prev[dirKey] || createFallbackDirectionKeywordTuple();
                                      const nextTuple: WorksDirectionKeywordTuple = [
                                        { ...curr[0] },
                                        { ...curr[1] },
                                      ];
                                      nextTuple[gIdx] = {
                                        primary: nextPrimary,
                                        secondary: firstSec,
                                      };
                                      return { ...prev, [dirKey]: nextTuple };
                                    });
                                  }}
                                  className="w-full px-2 py-1.5 text-[11px] bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                                >
                                  <option value="">一级关键词</option>
                                  {EXPERT_KEYWORD_TAXONOMY.map((c) => (
                                    <option key={c.primary} value={c.primary}>
                                      {c.primary}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={row.secondary}
                                  disabled={!row.primary}
                                  onChange={(e) => {
                                    const nextSec = e.target.value;
                                    setCfgDirectionKeywords((prev) => {
                                      const curr =
                                        prev[dirKey] || createFallbackDirectionKeywordTuple();
                                      const nextTuple: WorksDirectionKeywordTuple = [
                                        { ...curr[0] },
                                        { ...curr[1] },
                                      ];
                                      nextTuple[gIdx] = {
                                        ...nextTuple[gIdx],
                                        secondary: nextSec,
                                      };
                                      return { ...prev, [dirKey]: nextTuple };
                                    });
                                  }}
                                  className="w-full px-2 py-1.5 text-[11px] bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer disabled:opacity-50"
                                >
                                  <option value="">二级关键词</option>
                                  {(cat?.secondaries || []).map((sec) => (
                                    <option key={sec} value={sec}>
                                      {sec}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 6. 评分维度动态模板与分差提醒配置 */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#0284C7]" />
                  <span>评分维度动态模板与分差提醒配置</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自定义专家评审打分维度（如“应用性(10分)”、“创新性(10分)”），支持自由增删改及极差超限标红提醒
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono-num px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-[#0369A1] font-bold">
                  当前维度满分合计：{totalMaxScore} 分（权重合计：{totalMaxScore > 0 ? '100%' : '0%'}）
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCfgDimensions((prev) => [
                      ...prev,
                      {
                        id: `dim-${Date.now()}`,
                        name: '',
                        maxScore: 10,
                        description: '',
                      },
                    ])
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增评分维度</span>
                </button>
              </div>
            </div>

            {/* 分差提醒阈值 */}
            <div className="p-4 rounded-xl bg-white border border-red-200/90 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <span className="font-extrabold text-red-700">分差提醒阈值：</span>
                同一作品多位专家打分的最高分与最低分之差大于该阈值时，系统在评审列表与评分详情中自动标红提醒。
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">极差 &gt;</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  step={0.5}
                  value={cfgScoreDiffThreshold}
                  onChange={(e) => setCfgScoreDiffThreshold(Number(e.target.value))}
                  className="w-24 px-3 py-1.5 text-sm font-mono-num font-extrabold bg-red-50/50 border border-red-300 rounded-lg text-red-700 focus:bg-white focus:outline-none"
                />
                <span className="text-xs font-bold text-red-700">分标红提醒</span>
              </div>
            </div>

            {/* 动态维度表格化桌面行 */}
            <div className="space-y-2">
              <div className="hidden md:grid md:grid-cols-12 gap-3 px-3.5 text-[11px] font-bold text-slate-500">
                <div className="md:col-span-3">维度名称 *</div>
                <div className="md:col-span-2">满分分值 *</div>
                <div className="md:col-span-2">权重占比（自动计算）</div>
                <div className="md:col-span-4">评审要点与给分参考说明</div>
                <div className="md:col-span-1 text-right">操作</div>
              </div>
              {cfgDimensions.map((dim, idx) => {
                const dimScore = Math.max(0, Number(dim.maxScore) || 0);
                const weightPercent = totalMaxScore > 0 ? (dimScore / totalMaxScore) * 100 : 0;
                const weightLabel =
                  totalMaxScore > 0 ? `${Number(weightPercent.toFixed(2))}%` : '0%';
                return (
                  <div
                    key={dim.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-xl bg-white border border-slate-200 items-center"
                  >
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={dim.name}
                        onChange={(e) =>
                          setCfgDimensions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder="维度名称（如：应用性）"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg font-semibold focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={dim.maxScore}
                        onChange={(e) =>
                          setCfgDimensions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, maxScore: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-full px-3 py-2 text-xs font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                      <span className="text-xs text-slate-500 shrink-0">分</span>
                    </div>
                    <div className="md:col-span-2">
                      <div
                        className="w-full px-3 py-2 text-xs font-mono-num font-bold bg-sky-50/80 border border-sky-200/80 text-[#0369A1] rounded-lg flex items-center justify-between md:justify-center"
                        title={`该维度满分 ${dimScore} 分占当前总分 ${totalMaxScore} 分的权重占比`}
                      >
                        <span className="md:hidden text-[11px] font-semibold text-slate-500">
                          权重占比
                        </span>
                        <span>{weightLabel}</span>
                      </div>
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={dim.description}
                        onChange={(e) =>
                          setCfgDimensions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, description: e.target.value } : item
                            )
                          )
                        }
                        placeholder="评审要点与给分参考说明..."
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setCfgDimensions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="删除维度"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7. 作品附件上传规则配置（总大小上限 + 4个栏目格式与数量限制） */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/90 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-[#0284C7]" />
                  <span>作品附件上传规则配置</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置参赛队伍提交作品时 4 类附件栏目的总体存储容量上限，以及各栏目的允许文件格式与最大上传附件数量
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCfgAttachmentConfig(createDefaultWorksAttachmentConfig());
                  setCfgUnrestrictedSlots({
                    techDoc: false,
                    demoVideo: false,
                    codePackage: false,
                    supplement: true,
                  });
                  setCfgExtInputs({
                    techDoc: '',
                    demoVideo: '',
                    codePackage: '',
                    supplement: '',
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复默认附件规则</span>
              </button>
            </div>

            {/* 总大小上限配置 */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <span>作品附件总大小上限（GB）</span>
                  <span className="text-red-500">*</span>
                  <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-bold text-[#0369A1]">
                    默认 6 GB · 最大不超过 {WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT} GB
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  单支作品队伍上传的全部 4 类栏目附件累计占用容量总和不得超过该上限，前台报名填报与决赛补充修改将实时校验拦截。
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-slate-600">总上限</span>
                <input
                  type="number"
                  min={1}
                  max={WORKS_ATTACHMENT_MAX_TOTAL_GB_LIMIT}
                  step={0.5}
                  value={cfgAttachmentConfig.maxTotalSizeGb}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCfgAttachmentConfig((prev) => ({
                      ...prev,
                      maxTotalSizeGb: val,
                    }));
                  }}
                  className="w-24 px-3 py-1.5 text-sm font-mono-num font-extrabold bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-[#0284C7] focus:outline-none text-center"
                />
                <span className="text-xs font-bold text-slate-700">GB</span>
              </div>
            </div>

            {/* 4 个附件栏目逐项配置 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {WORKS_ATTACHMENT_SLOTS_META.map((slotMeta) => {
                const slot = slotMeta.slot;
                const rule = cfgAttachmentConfig.slots[slot];
                const isUnrestricted = cfgUnrestrictedSlots[slot];
                const inputVal = cfgExtInputs[slot] || '';
                const suggestedExts = WORKS_ATTACHMENT_SUGGESTED_EXTS[slot].filter(
                  (ext) => !rule.allowedExts.includes(ext)
                );
                const SlotIcon =
                  slot === 'techDoc'
                    ? FileText
                    : slot === 'demoVideo'
                    ? Video
                    : slot === 'codePackage'
                    ? FileArchive
                    : Paperclip;

                const handleAddExts = () => {
                  const tokens = inputVal
                    .split(/[,，/\s;；|]+/)
                    .map(normalizeAttachmentExtToken)
                    .filter(Boolean);
                  if (tokens.length === 0) return;
                  setCfgUnrestrictedSlots((prev) => ({ ...prev, [slot]: false }));
                  setCfgAttachmentConfig((prev) => ({
                    ...prev,
                    slots: {
                      ...prev.slots,
                      [slot]: {
                        ...prev.slots[slot],
                        allowedExts: Array.from(
                          new Set([...prev.slots[slot].allowedExts, ...tokens])
                        ),
                      },
                    },
                  }));
                  setCfgExtInputs((prev) => ({ ...prev, [slot]: '' }));
                };

                return (
                  <div
                    key={slot}
                    className="p-4 rounded-xl bg-white border border-slate-200 space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <SlotIcon className="w-4 h-4 text-[#0284C7]" />
                          <span className="text-xs font-extrabold text-slate-900">
                            {slotMeta.label}
                          </span>
                          {slotMeta.required ? (
                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">
                              必传
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                              选传
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-600">数量上限</span>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            step={1}
                            value={rule.maxCount}
                            onChange={(e) => {
                              const nextCount = Number(e.target.value);
                              setCfgAttachmentConfig((prev) => ({
                                ...prev,
                                slots: {
                                  ...prev.slots,
                                  [slot]: {
                                    ...prev.slots[slot],
                                    maxCount: nextCount,
                                  },
                                },
                              }));
                            }}
                            className="w-16 px-2 py-1 text-xs font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg text-center focus:bg-white focus:border-[#0284C7] focus:outline-none"
                          />
                          <span className="text-[11px] text-slate-500">个附件</span>
                        </div>
                      </div>

                      {/* 允许格式限制切换 */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          允许上传格式：
                        </span>
                        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                          <button
                            type="button"
                            onClick={() => {
                              setCfgUnrestrictedSlots((prev) => ({ ...prev, [slot]: false }));
                              if (rule.allowedExts.length === 0) {
                                const fallback =
                                  slotMeta.acceptExts.length > 0
                                    ? [...slotMeta.acceptExts]
                                    : ['pdf', 'doc', 'docx', 'zip'];
                                setCfgAttachmentConfig((prev) => ({
                                  ...prev,
                                  slots: {
                                    ...prev.slots,
                                    [slot]: {
                                      ...prev.slots[slot],
                                      allowedExts: fallback,
                                    },
                                  },
                                }));
                              }
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                              !isUnrestricted
                                ? 'bg-white text-[#0284C7] shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            限制指定格式
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCfgUnrestrictedSlots((prev) => ({ ...prev, [slot]: true }));
                              setCfgAttachmentConfig((prev) => ({
                                ...prev,
                                slots: {
                                  ...prev.slots,
                                  [slot]: {
                                    ...prev.slots[slot],
                                    allowedExts: [],
                                  },
                                },
                              }));
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                              isUnrestricted
                                ? 'bg-white text-emerald-700 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            不限制格式
                          </button>
                        </div>
                      </div>

                      {isUnrestricted ? (
                        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-[11px] text-emerald-800 leading-relaxed">
                          当前设为<strong>不限制格式</strong>，参赛队伍可上传任意扩展名文件，单栏目最多支持上传{' '}
                          <strong className="font-mono-num">{rule.maxCount || 0}</strong> 个附件。
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {/* 已启用的格式标签 */}
                          <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                            {rule.allowedExts.length === 0 ? (
                              <span className="text-[11px] text-amber-600 font-semibold">
                                请从下方添加或输入至少 1 种允许格式
                              </span>
                            ) : (
                              rule.allowedExts.map((ext) => (
                                <span
                                  key={ext}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[11px] font-mono-num font-bold text-[#0369A1]"
                                >
                                  <span>{ext.toUpperCase()}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCfgAttachmentConfig((prev) => ({
                                        ...prev,
                                        slots: {
                                          ...prev.slots,
                                          [slot]: {
                                            ...prev.slots[slot],
                                            allowedExts: prev.slots[slot].allowedExts.filter(
                                              (item) => item !== ext
                                            ),
                                          },
                                        },
                                      }))
                                    }
                                    className="text-sky-500 hover:text-red-600 cursor-pointer"
                                    title={`移除 ${ext.toUpperCase()}`}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))
                            )}
                          </div>

                          {/* 快捷常用格式补充 */}
                          {suggestedExts.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] text-slate-400 mr-0.5">快捷添加：</span>
                              {suggestedExts.map((ext) => (
                                <button
                                  key={ext}
                                  type="button"
                                  onClick={() =>
                                    setCfgAttachmentConfig((prev) => ({
                                      ...prev,
                                      slots: {
                                        ...prev.slots,
                                        [slot]: {
                                          ...prev.slots[slot],
                                          allowedExts: [...prev.slots[slot].allowedExts, ext],
                                        },
                                      },
                                    }))
                                  }
                                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-[10px] font-mono-num font-semibold text-slate-600 hover:text-[#0284C7] cursor-pointer"
                                >
                                  + {ext.toUpperCase()}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* 自定义格式输入 */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={inputVal}
                              onChange={(e) =>
                                setCfgExtInputs((prev) => ({ ...prev, [slot]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddExts();
                                }
                              }}
                              placeholder="自定义格式，如 pdf, tar.gz（逗号分隔）"
                              className="flex-1 px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAddExts}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              添加
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between gap-2">
                      <span>当前规则：{formatAllowedExtsSummary(isUnrestricted ? [] : rule.allowedExts)}</span>
                      <span className="font-mono-num font-semibold text-slate-500">
                        上限 {rule.maxCount || 0} 个
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 底部提交按钮栏 */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-extrabold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl shadow-xs cursor-pointer"
            >
              保存报名配置
            </button>
          </div>
        </div>
      </form>
    );
  }

  // ============================================================================
  // 视图 3：二级业务台（含整页作品与队伍详情页，与防护赛 UI 风格完全一致）
  // ============================================================================
  if (subView === 'workbench' && activeConfig) {
    const threshold = activeConfig.scoreDiffThreshold || 3;
    const activeViewingWorkTeam = viewingWorkTeam
      ? worksTeams.find((t) => t.id === viewingWorkTeam.id) || viewingWorkTeam
      : null;

    const renderAttachmentPreviewModal = () => {
      if (!previewModalState) return null;
      const { kind, mediaUrl, meta } = previewModalState;
      const extUpper = (resolveAttachmentExt(meta.name, meta.ext) || 'FILE').toUpperCase();
      const imageSizeClass =
        previewZoom === 75
          ? 'max-w-[70%] max-h-[54vh]'
          : previewZoom === 125
          ? 'w-[115%] max-w-none max-h-none'
          : previewZoom === 150
          ? 'w-[140%] max-w-none max-h-none'
          : 'max-w-full max-h-[70vh]';

      return (
        <div
          onClick={() => setPreviewModalState(null)}
          className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {kind === 'image' ? (
                  <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
                ) : (
                  <Video className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <span className="px-2 py-0.5 rounded bg-[#0284C7] text-[10px] font-extrabold tracking-wide shrink-0">
                  {extUpper}
                </span>
                <span className="text-xs sm:text-sm font-bold truncate">{meta.name}</span>
                {meta.sizeLabel && (
                  <span className="text-[11px] text-slate-400 font-mono-num shrink-0">
                    ({meta.sizeLabel})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {kind === 'image' && (
                  <div className="inline-flex items-center gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700">
                    <button
                      type="button"
                      disabled={previewZoom <= 75}
                      onClick={() =>
                        setPreviewZoom((z) =>
                          z === 150 ? 125 : z === 125 ? 100 : 75
                        )
                      }
                      className="p-1 rounded hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                      title="缩小"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1.5 text-[11px] font-mono-num font-bold text-slate-200">
                      {previewZoom}%
                    </span>
                    <button
                      type="button"
                      disabled={previewZoom >= 150}
                      onClick={() =>
                        setPreviewZoom((z) =>
                          z === 75 ? 100 : z === 100 ? 125 : 150
                        )
                      }
                      className="p-1 rounded hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                      title="放大"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(100)}
                      className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
                      title="重置比例"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadPreviewMeta(meta)}
                  className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalState(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center min-h-[340px]">
              {kind === 'image' ? (
                <img
                  src={mediaUrl}
                  alt={meta.name}
                  className={`${imageSizeClass} object-contain rounded-xl shadow-lg bg-white border border-slate-200 transition-all`}
                />
              ) : mediaUrl ? (
                <video
                  src={mediaUrl}
                  controls
                  autoPlay
                  className="w-full max-h-[68vh] rounded-xl bg-black shadow-lg"
                />
              ) : (
                <div className="w-full max-w-2xl rounded-2xl bg-slate-900 text-white p-8 text-center space-y-4 border border-slate-700 shadow-xl">
                  <div className="w-14 h-14 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center mx-auto">
                    <Video className="w-7 h-7 text-sky-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold">{meta.name}</div>
                    <div className="text-xs text-slate-400">
                      {meta.teamName ? `${meta.teamName} · ` : ''}
                      {meta.workTitle || '作品演示视频'}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-lg mx-auto">
                    当前为平台示例视频条目，完整实机演示视频包（{meta.sizeLabel || '—'}）支持点击下方按钮下载查看；管理员在编辑弹窗中上传本地视频文件后即可在此直接播放。
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadPreviewMeta(meta)}
                      className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下载演示视频</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
              <span>
                {meta.university ? `所属院校：${meta.university} · ` : ''}
                {meta.teamName ? `队伍：${meta.teamName}` : '附件预览弹窗'}
              </span>
              <span className="font-mono-num">
                {meta.uploadedAt ? `上传时间：${meta.uploadedAt}` : '支持点击空白处或右上角关闭'}
              </span>
            </div>
          </div>
        </div>
      );
    };

    const renderVersionHistoryModal = () => {
      if (!versionHistoryModalTeam) return null;
      const liveTeam =
        worksTeams.find((t) => t.id === versionHistoryModalTeam.id) || versionHistoryModalTeam;
      const orderedVersions = [...(liveTeam.versions || [])].reverse();
      return (
        <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] text-sky-100">
                  {liveTeam.university} · {liveTeam.teamName}
                </div>
                <h3 className="text-base font-extrabold mt-0.5 flex items-center gap-2">
                  <History className="w-4 h-4 shrink-0" />
                  <span>作品版本与修改记录（共 {orderedVersions.length} 条）</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVersionHistoryModalTeam(null)}
                className="p-1 text-white/80 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {orderedVersions.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400">
                  该队伍尚未正式提交作品审核，暂未生成提交编号与版本记录。
                </div>
              ) : (
                <div className="space-y-3">
                  {orderedVersions.map((ver, idx) => {
                    const isLatest = idx === 0;
                    return (
                      <div
                        key={`${ver.version}-${ver.submittedAt}`}
                        className={`p-4 rounded-xl border space-y-2.5 ${
                          isLatest
                            ? 'bg-sky-50/60 border-sky-200'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-extrabold text-[11px]">
                              {ver.version}
                            </span>
                            {isLatest && (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                                最新版本
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-bold text-[11px]">
                              {ver.actionLabel || '作品提交'}
                            </span>
                            {ver.operatorName && (
                              <span className="text-slate-500">
                                操作人：<strong className="text-slate-800">{ver.operatorName}</strong>
                              </span>
                            )}
                          </div>
                          <span className="font-mono-num text-slate-500">{ver.submittedAt}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-lg bg-white border border-slate-200/80">
                          <div>
                            <span className="text-slate-400">作品提交编号：</span>
                            <strong className="font-mono-num text-slate-900">
                              {ver.submissionCode || '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400">电子回执编号：</span>
                            <strong className="font-mono-num text-[#0369A1]">
                              {ver.receiptNo || '—'}
                            </strong>
                          </div>
                        </div>

                        {ver.workTitle && (
                          <div className="text-slate-700">
                            <span className="text-slate-500 font-semibold">作品名称：</span>
                            <strong className="text-slate-900">{ver.workTitle}</strong>
                          </div>
                        )}

                        <div className="text-[11px] text-slate-500">
                          附件（{ver.fileCount} 份）
                          {ver.attachmentNames && ver.attachmentNames.length > 0 && (
                            <span>：{ver.attachmentNames.join('、')}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setVersionHistoryModalTeam(null)}
                className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      );
    };

    // 申报晋级弹窗内的可选列表与自动勾选预览（含未晋级初赛以便重报）
    const eligiblePromoTeams = schoolReviewCandidates.filter(
      (t) =>
        t.status === 'school_reviewing' ||
        t.status === 'pending_promotion' ||
        t.status === 'not_promoted_prelim'
    );
    const hasSchoolScores =
      activeConfig.enableSchoolReview &&
      eligiblePromoTeams.some(
        (t) => computeExpertReviewSummary(t.schoolAssignedExperts).averageScore !== null
      );

    // 整页查看作品与队伍详情（与防护赛 team-detail 桌面排版 100% 一致）
    if (activeViewingWorkTeam) {
      const st = WORKS_STATUS_META[activeViewingWorkTeam.status];
      const schoolRev = computeExpertReviewSummary(activeViewingWorkTeam.schoolAssignedExperts);
      const prelimRev = computeExpertReviewSummary(activeViewingWorkTeam.prelimAssignedExperts);

      const getSlotIcon = (slot: string) => {
        if (slot === 'techDoc') return <FileText className="w-4 h-4 text-[#0284C7]" />;
        if (slot === 'demoVideo') return <Video className="w-4 h-4 text-[#0284C7]" />;
        if (slot === 'codePackage') return <FileArchive className="w-4 h-4 text-[#0284C7]" />;
        return <Paperclip className="w-4 h-4 text-[#0284C7]" />;
      };

      return (
        <div className="space-y-5 pb-12">
          {/* 顶部返回导航栏（同防护赛 team-detail） */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setViewingWorkTeam(null);
                setViewingWorkTeamMode('standard');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0284C7] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>返回查看报名列表</span>
            </button>
            <span className="text-xs font-bold text-slate-500">查看作品与队伍详情</span>
          </div>

          {/* 详情主体卡片 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8 space-y-6">
            {/* 队伍头部信息 + 快捷审核操作 */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="flex items-start gap-4">
                <TeamLogoAvatar
                  logo={activeViewingWorkTeam.teamLogo}
                  teamName={activeViewingWorkTeam.teamName}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {activeViewingWorkTeam.teamName}
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                      作品赛
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 text-xs font-bold">
                      {formatWorksTrackLabel(activeViewingWorkTeam)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold border ${st.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                      <span>{st.label}</span>
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      所属院校：<strong className="text-slate-800">{activeViewingWorkTeam.university}</strong>
                    </span>
                    <span>
                      队长：<strong className="text-slate-800">{activeViewingWorkTeam.captainName}</strong>
                    </span>
                    {(() => {
                      const latestVer = getLatestWorksVersion(activeViewingWorkTeam);
                      return (
                        <>
                          <span>
                            当前版本：
                            <strong className="font-mono-num text-[#0284C7]">
                              {latestVer?.version || '未提交发版'}
                            </strong>
                          </span>
                          {latestVer?.submissionCode && (
                            <span className="font-mono-num">
                              提交编号：<strong className="text-slate-800">{latestVer.submissionCode}</strong>
                            </span>
                          )}
                          {latestVer?.receiptNo && (
                            <span className="font-mono-num">
                              电子回执：<strong className="text-[#0369A1]">{latestVer.receiptNo}</strong>
                            </span>
                          )}
                        </>
                      );
                    })()}
                    <span className="font-mono-num">
                      提交时间：{activeViewingWorkTeam.submittedAt || activeViewingWorkTeam.updatedAt}
                    </span>
                  </div>
                </div>
              </div>

              {activeViewingWorkTeam.status === 'pending_review' && (
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={!activeConfig.enableSchoolReview}
                      title={!activeConfig.enableSchoolReview ? '校内评审开关处于关闭状态，仅可查看详情' : undefined}
                      onClick={() => handleSchoolApproveWork(activeViewingWorkTeam)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-xs"
                    >
                      {!activeConfig.enableSchoolReview ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>审核通过</span>
                    </button>
                    <button
                      type="button"
                      disabled={!activeConfig.enableSchoolReview}
                      title={!activeConfig.enableSchoolReview ? '校内评审开关处于关闭状态，仅可查看详情' : undefined}
                      onClick={() => {
                        if (!activeConfig.enableSchoolReview) return;
                        setRejectReasonInput('');
                        setRejectModalTeam(activeViewingWorkTeam);
                      }}
                      className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {!activeConfig.enableSchoolReview ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>驳回修改</span>
                    </button>
                  </div>
                )}
            </div>

            {/* 驳回意见提示 */}
            {activeViewingWorkTeam.status === 'rejected' && activeViewingWorkTeam.rejectReason && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <strong className="font-extrabold">审核驳回意见：</strong>
                {activeViewingWorkTeam.rejectReason}
              </div>
            )}

            {/* 一、作品申报核心信息 */}
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900">一、作品申报核心信息</h3>
              <div className="p-4 rounded-xl bg-sky-50/50 border border-sky-200/80">
                <div className="text-[11px] font-bold text-[#0369A1]">参赛作品名称</div>
                <div className="text-base font-extrabold text-slate-900 mt-1">
                  {activeViewingWorkTeam.workTitle}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-600">作品简介</div>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeViewingWorkTeam.workSummary || '暂无填写'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-600">核心创新点</div>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeViewingWorkTeam.workInnovation || '暂无填写'}
                  </p>
                </div>
              </div>
            </div>

            {/* 二、队长、队员与指导教师名单（队长排在首位 1，队员按 2..N 顺序排列，指导教师不参与排序） */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  二、团队成员与指导教师（共 {1 + activeViewingWorkTeam.members.length} 人）
                </h3>
                <span className="text-[11px] text-slate-500">
                  队长排在首位（1），其余队员按证书展示顺序依次排列；指导教师不参与队员顺序排列
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4 whitespace-nowrap">证书顺序</th>
                      <th className="py-3 px-4 whitespace-nowrap">姓名</th>
                      <th className="py-3 px-4 whitespace-nowrap">队内身份</th>
                      <th className="py-3 px-4 whitespace-nowrap">所属院校</th>
                      <th className="py-3 px-4 whitespace-nowrap">手机号（脱敏）</th>
                      <th className="py-3 px-4 whitespace-nowrap">邮箱（脱敏）</th>
                      <th className="py-3 px-4 min-w-[160px]">成员分工</th>
                      <th className="py-3 px-4 whitespace-nowrap">确认状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    <tr className="bg-sky-50/40">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-bold text-[11px]">
                          1
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {activeViewingWorkTeam.captainName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 font-bold">
                          队长
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {activeViewingWorkTeam.university}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                        {maskPhone(activeViewingWorkTeam.captainPhone)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                        {maskEmail(activeViewingWorkTeam.captainEmail)}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {activeViewingWorkTeam.captainDivisionDesc || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-emerald-700 font-bold">已确认</span>
                      </td>
                    </tr>
                    {activeViewingWorkTeam.members
                      .filter((m) => m.role === 'member')
                      .map((m, idx) => (
                        <tr key={m.id}>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono-num font-bold text-[11px]">
                              {idx + 2}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                            {m.name}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded border font-bold bg-slate-100 text-slate-700 border-slate-200">
                              队员
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                            {m.university}
                          </td>
                          <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                            {maskPhone(m.phone)}
                          </td>
                          <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                            {maskEmail(m.email)}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {m.divisionDesc || '—'}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={
                                m.confirmStatus === 'accepted'
                                  ? 'text-emerald-700 font-bold'
                                  : m.confirmStatus === 'declined'
                                  ? 'text-red-600 font-bold'
                                  : 'text-amber-600 font-bold'
                              }
                            >
                              {m.confirmStatus === 'accepted'
                                ? '已同意'
                                : m.confirmStatus === 'declined'
                                ? '已拒绝'
                                : '待确认'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    {activeViewingWorkTeam.members
                      .filter((m) => m.role === 'advisor')
                      .map((m) => (
                        <tr key={m.id} className="bg-slate-50/40">
                          <td className="py-3 px-4 whitespace-nowrap text-slate-400 font-mono-num">
                            不参与排序
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                            {m.name}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded border font-bold bg-amber-50 text-amber-700 border-amber-200">
                              指导教师
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                            {m.university}
                          </td>
                          <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                            {maskPhone(m.phone)}
                          </td>
                          <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                            {maskEmail(m.email)}
                          </td>
                          <td className="py-3 px-4 text-slate-400">—</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={
                                m.confirmStatus === 'accepted'
                                  ? 'text-emerald-700 font-bold'
                                  : m.confirmStatus === 'declined'
                                  ? 'text-red-600 font-bold'
                                  : 'text-amber-600 font-bold'
                              }
                            >
                              {m.confirmStatus === 'accepted'
                                ? '已同意'
                                : m.confirmStatus === 'declined'
                                ? '已拒绝'
                                : '待确认'}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 三、作品附件（4 类槽位）与历史提交版本 */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  三、作品附件清单（4 类槽位）与历史版本记录
                </h3>
                <button
                  type="button"
                  onClick={() => handleBatchDownloadTeamAttachments(activeViewingWorkTeam)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>一键打包下载全部附件</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {WORKS_ATTACHMENT_SLOTS_META.map((m) => {
                  const files = activeViewingWorkTeam.attachments.filter((a) => a.slot === m.slot);
                  return (
                    <div
                      key={m.slot}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                          {getSlotIcon(m.slot)}
                          <span>
                            {m.label}（{files.length}）
                          </span>
                        </div>
                        {m.required && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200">
                            必传项
                          </span>
                        )}
                      </div>
                      {files.length === 0 ? (
                        <div className="text-slate-400">未上传文件</div>
                      ) : (
                        <div className="space-y-1.5">
                          {files.map((f) => {
                            const previewCategory = getAttachmentPreviewCategory(f.name, f.ext);
                            const canPreview = previewCategory !== 'unsupported';
                            const isDocNewWin = previewCategory === 'document';
                            const previewMeta: PreviewableAttachmentMeta = {
                              name: f.name,
                              ext: f.ext,
                              sizeLabel: f.sizeLabel,
                              uploadedAt: f.uploadedAt,
                              fileUrl: f.fileUrl,
                              slotLabel: m.label,
                              teamName: activeViewingWorkTeam.teamName,
                              university: activeViewingWorkTeam.university,
                              workTitle: activeViewingWorkTeam.workTitle,
                              workSummary: activeViewingWorkTeam.workSummary,
                              workInnovation: activeViewingWorkTeam.workInnovation,
                              propositionDirection: activeViewingWorkTeam.propositionDirection,
                              kind: 'work_attachment',
                            };
                            return (
                              <div
                                key={f.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200"
                              >
                                {canPreview ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewAttachment(previewMeta)}
                                    title={isDocNewWin ? '点击在新窗口预览文档' : '点击打开弹窗预览'}
                                    className="font-semibold text-slate-800 hover:text-[#0284C7] hover:underline truncate text-left cursor-pointer"
                                  >
                                    {f.name}
                                  </button>
                                ) : (
                                  <span className="font-semibold text-slate-800 truncate">
                                    {f.name}
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono-num text-[11px] text-slate-400 mr-0.5">
                                    {f.sizeLabel}
                                  </span>
                                  {canPreview && (
                                    <button
                                      type="button"
                                      onClick={() => handlePreviewAttachment(previewMeta)}
                                      title={isDocNewWin ? '新窗口打开预览' : '打开弹窗预览'}
                                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-[#0284C7] text-slate-700 hover:text-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                      {isDocNewWin ? (
                                        <ExternalLink className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                      <span>预览</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadSingleAttachment(f, activeViewingWorkTeam.teamName)
                                    }
                                    className="px-2 py-0.5 rounded bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>下载</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {(() => {
                const latestVer = getLatestWorksVersion(activeViewingWorkTeam);
                return (
                  <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/90 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                        <FileCheck2 className="w-4 h-4 text-[#0284C7]" />
                        <span>
                          作品版本凭证与修改记录（共 {activeViewingWorkTeam.versions.length} 条）
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVersionHistoryModalTeam(activeViewingWorkTeam)}
                        className="px-3 py-1 rounded-lg bg-white hover:bg-sky-50 border border-sky-200 text-[#0284C7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>查看完整修改记录</span>
                      </button>
                    </div>
                    {latestVer ? (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-white border border-sky-100">
                        <div>
                          <span className="text-[11px] text-slate-400 block">当前最新版本</span>
                          <strong className="font-mono-num text-[#0284C7]">{latestVer.version}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">作品提交编号</span>
                          <strong className="font-mono-num text-slate-900">
                            {latestVer.submissionCode || '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">最新提交时间戳</span>
                          <strong className="font-mono-num text-slate-800">{latestVer.submittedAt}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">电子回执编号</span>
                          <strong className="font-mono-num text-[#0369A1]">
                            {latestVer.receiptNo || '—'}
                          </strong>
                        </div>
                      </div>
                    ) : (
                      <div className="text-slate-500">尚未正式提交审核，暂无版本记录。</div>
                    )}
                    {activeViewingWorkTeam.versions.length > 0 && (
                      <div className="space-y-1.5">
                        {[...activeViewingWorkTeam.versions].reverse().map((ver, idx) => (
                          <div
                            key={`${ver.version}-${ver.submittedAt}`}
                            className="px-3 py-2 rounded-lg bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] font-mono-num font-extrabold">
                                {ver.version}
                              </span>
                              {idx === 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  最新
                                </span>
                              )}
                              <span className="font-bold text-slate-700">
                                {ver.actionLabel || '作品提交'}
                              </span>
                              {ver.submissionCode && (
                                <span className="font-mono-num text-slate-500">
                                  [{ver.submissionCode}]
                                </span>
                              )}
                              {ver.workTitle && (
                                <span className="text-slate-700 font-medium truncate">
                                  《{ver.workTitle}》
                                </span>
                              )}
                              <span className="text-slate-500">
                                附件 {ver.fileCount} 份
                              </span>
                            </div>
                            <span className="text-slate-400 font-mono-num shrink-0">
                              {ver.submittedAt} · 回执 {ver.receiptNo || '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* 四、状态与评审得分概览 */}
            {viewingWorkTeamMode === 'tracking' ? (
              (() => {
                const stages = resolveWorksAuditStages(activeViewingWorkTeam);
                return (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      四、审核状态与评审得分概览
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">报名状态</span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${stages.regBadgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${stages.regDotClass}`} />
                          <span>{stages.regStatusLabel}</span>
                        </span>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">高校审核</span>
                        <AuditStageBadgeWithTooltip
                          status={stages.schoolStatus}
                          customLabel={stages.schoolBadgeLabel}
                          rejectReason={stages.schoolRejectReason}
                          stage="school"
                          stageLabel="高校审核"
                        />
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">秘书处审核</span>
                        <AuditStageBadgeWithTooltip
                          status={stages.secretariatStatus}
                          customLabel={stages.secretariatBadgeLabel}
                          rejectReason={activeViewingWorkTeam.secretariatRejectReason}
                          stage="secretariat"
                          stageLabel="秘书处审核"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-slate-500 font-semibold">校赛得分</div>
                          <div className="mt-1 font-mono-num text-slate-600">
                            {schoolRev.assignedCount > 0
                              ? `已评 ${schoolRev.scoredCount} / ${schoolRev.assignedCount} 位专家`
                              : '直接推荐晋级 / 未分配校赛专家'}
                          </div>
                        </div>
                        <div className="text-lg font-mono-num font-extrabold text-[#0284C7]">
                          {schoolRev.averageScore !== null ? `${schoolRev.averageScore} 分` : '-'}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-slate-500 font-semibold">初赛得分</div>
                          <div className="mt-1 font-mono-num text-slate-600">
                            {prelimRev.assignedCount > 0
                              ? `已评 ${prelimRev.scoredCount} / ${prelimRev.assignedCount} 位专家`
                              : '尚未进入初赛评审评分'}
                          </div>
                        </div>
                        <div className="text-lg font-mono-num font-extrabold text-[#0284C7]">
                          {prelimRev.averageScore !== null ? `${prelimRev.averageScore} 分` : '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              (schoolRev.assignedCount > 0 || prelimRev.assignedCount > 0) && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-900">四、专家评审得分概览</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-slate-500 font-semibold">校赛评审进度 / 总分</div>
                        <div className="mt-1 font-mono-num text-slate-700">
                          已评 {schoolRev.scoredCount} / {schoolRev.assignedCount} 位专家
                        </div>
                      </div>
                      <div className="text-lg font-mono-num font-extrabold text-[#0284C7]">
                        {schoolRev.averageScore !== null ? `${schoolRev.averageScore} 分` : '-'}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-slate-500 font-semibold">初赛评审进度 / 总分</div>
                        <div className="mt-1 font-mono-num text-slate-700">
                          已评 {prelimRev.scoredCount} / {prelimRev.assignedCount} 位专家
                        </div>
                      </div>
                      <div className="text-lg font-mono-num font-extrabold text-[#0284C7]">
                        {prelimRev.averageScore !== null ? `${prelimRev.averageScore} 分` : '-'}
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>

          {/* 驳回弹窗（支持在整页详情中直接驳回） */}
          {rejectModalTeam && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
                <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
                  <span>驳回作品申报（{rejectModalTeam.teamName}）</span>
                  <button
                    type="button"
                    onClick={() => setRejectModalTeam(null)}
                    className="text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <label className="block text-xs font-bold text-slate-700">
                    驳回修改意见 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReasonInput}
                    onChange={(e) => setRejectReasonInput(e.target.value)}
                    placeholder="请填写明确驳回原因，队员端将实时展示并允许修改重提..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:border-red-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRejectModalTeam(null)}
                      className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      disabled={!rejectReasonInput.trim()}
                      onClick={handleConfirmSchoolRejectWork}
                      className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg cursor-pointer"
                    >
                      确认驳回
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {renderAttachmentPreviewModal()}
          {renderVersionHistoryModal()}
        </div>
      );
    }

    return (
      <div className="space-y-5 pb-12">
        {/* 顶部面包屑导航栏（同防护赛查看报名顶部栏） */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0284C7] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>返回报名管理列表</span>
            </button>
            <span className="text-slate-300">|</span>
            <span className="text-sm font-extrabold text-slate-900 truncate">
              当前赛事：{activeCompetition?.title || activeConfig.eventId}
            </span>
          </div>
        </div>

        {/* 全局评审开关与晋级规则配置栏（移至查看报名页面顶部） */}
        {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') ? (
          <div className="bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/50 rounded-2xl border border-sky-200/90 p-4 sm:p-5 text-slate-900 space-y-4 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {/* 开关1：校内评审开关 */}
                <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-bold text-slate-700">校内评审开关</span>
                  <button
                    type="button"
                    onClick={() => handleToggleWorksReviewSwitch('school')}
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                      activeConfig.enableSchoolReview
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                    }`}
                  >
                    {activeConfig.enableSchoolReview ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>已开启</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                        <span>未开启</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 开关2：初赛评审开关 */}
                <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-bold text-slate-700">初赛评审开关</span>
                  <button
                    type="button"
                    onClick={() => handleToggleWorksReviewSwitch('prelim')}
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                      activeConfig.enablePrelimReview ?? true
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                    }`}
                  >
                    {activeConfig.enablePrelimReview ?? true ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>已开启</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                        <span>未开启</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {isFinalistListPublished && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-bold">
                    决赛名单已发布（专家分配与评分已锁定）
                  </span>
                </div>
              )}
            </div>

            {/* 顶部晋级规则配置（校赛晋级初赛 + 初赛晋级决赛：默认锁定只读，点击右侧【编辑】后可修改保存） */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-sky-200/70">
              {(() => {
                const isEditingSchool = Boolean(editingSchoolPromoRule);
                const curSchoolMode = isEditingSchool
                  ? editingSchoolPromoRule!.mode
                  : activeConfig.schoolPromoMode;
                const curSchoolVal = isEditingSchool
                  ? editingSchoolPromoRule!.value
                  : activeConfig.schoolPromoValue;
                return (
                  <div className="p-3 rounded-xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <Sliders className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>校赛晋级初赛规则</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isEditingSchool
                            ? 'cursor-pointer text-slate-700'
                            : 'cursor-not-allowed text-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isEditingSchool}
                          name={`school-promo-mode-${activeConfig.id}`}
                          checked={curSchoolMode === 'ratio'}
                          onChange={() =>
                            setEditingSchoolPromoRule((prev) => ({
                              mode: 'ratio',
                              value: prev ? Math.min(100, prev.value) : 100,
                            }))
                          }
                          className="accent-[#0284C7]"
                        />
                        <span>按比例(%)</span>
                      </label>
                      <label
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isEditingSchool
                            ? 'cursor-pointer text-slate-700'
                            : 'cursor-not-allowed text-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isEditingSchool}
                          name={`school-promo-mode-${activeConfig.id}`}
                          checked={curSchoolMode === 'count'}
                          onChange={() =>
                            setEditingSchoolPromoRule((prev) => ({
                              mode: 'count',
                              value: prev ? prev.value : activeConfig.schoolPromoValue,
                            }))
                          }
                          className="accent-[#0284C7]"
                        />
                        <span>按数量(支)</span>
                      </label>
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          disabled={!isEditingSchool}
                          min={1}
                          max={curSchoolMode === 'ratio' ? 100 : 200}
                          value={curSchoolVal}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Math.min(
                                curSchoolMode === 'ratio' ? 100 : 200,
                                Number(e.target.value) || 1
                              )
                            );
                            setEditingSchoolPromoRule({ mode: curSchoolMode, value: val });
                          }}
                          className="w-20 px-2.5 py-1 text-xs font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                        />
                        <span className="font-bold text-slate-700">
                          {curSchoolMode === 'ratio' ? '%' : '支 / 校'}
                        </span>
                      </div>

                      {!isEditingSchool ? (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSchoolPromoRule({
                              mode: activeConfig.schoolPromoMode,
                              value: activeConfig.schoolPromoValue,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>编辑</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateWorksConfigs(
                                worksConfigs.map((c) =>
                                  c.id === activeConfig.id
                                    ? {
                                        ...c,
                                        schoolPromoMode: curSchoolMode,
                                        schoolPromoValue: curSchoolVal,
                                      }
                                    : c
                                )
                              );
                              setEditingSchoolPromoRule(null);
                              notify(
                                `已保存校赛晋级初赛规则：${
                                  curSchoolMode === 'ratio'
                                    ? `按比例 ${curSchoolVal}%`
                                    : `按数量每校 ${curSchoolVal} 支`
                                }`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                          >
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSchoolPromoRule(null)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
                          >
                            取消
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const isEditingPrelim = Boolean(editingPrelimPromoRule);
                const curPrelimMode = isEditingPrelim
                  ? editingPrelimPromoRule!.mode
                  : activeConfig.prelimPromoMode;
                const curPrelimVal = isEditingPrelim
                  ? editingPrelimPromoRule!.value
                  : activeConfig.prelimPromoValue;
                return (
                  <div className="p-3 rounded-xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <Sliders className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>初赛晋级决赛规则</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isEditingPrelim
                            ? 'cursor-pointer text-slate-700'
                            : 'cursor-not-allowed text-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isEditingPrelim}
                          name={`prelim-promo-mode-${activeConfig.id}`}
                          checked={curPrelimMode === 'ratio'}
                          onChange={() =>
                            setEditingPrelimPromoRule((prev) => ({
                              mode: 'ratio',
                              value: prev ? Math.min(100, prev.value) : 100,
                            }))
                          }
                          className="accent-[#0284C7]"
                        />
                        <span>按比例(%)</span>
                      </label>
                      <label
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isEditingPrelim
                            ? 'cursor-pointer text-slate-700'
                            : 'cursor-not-allowed text-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isEditingPrelim}
                          name={`prelim-promo-mode-${activeConfig.id}`}
                          checked={curPrelimMode === 'count'}
                          onChange={() =>
                            setEditingPrelimPromoRule((prev) => ({
                              mode: 'count',
                              value: prev ? prev.value : activeConfig.prelimPromoValue,
                            }))
                          }
                          className="accent-[#0284C7]"
                        />
                        <span>按数量(支)</span>
                      </label>
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          disabled={!isEditingPrelim}
                          min={1}
                          max={curPrelimMode === 'ratio' ? 100 : 500}
                          value={curPrelimVal}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Math.min(
                                curPrelimMode === 'ratio' ? 100 : 500,
                                Number(e.target.value) || 1
                              )
                            );
                            setEditingPrelimPromoRule({ mode: curPrelimMode, value: val });
                          }}
                          className="w-20 px-2.5 py-1 text-xs font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                        />
                        <span className="font-bold text-slate-700">
                          {curPrelimMode === 'ratio' ? '%' : '支'}
                        </span>
                      </div>

                      {!isEditingPrelim ? (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPrelimPromoRule({
                              mode: activeConfig.prelimPromoMode,
                              value: activeConfig.prelimPromoValue,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>编辑</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateWorksConfigs(
                                worksConfigs.map((c) =>
                                  c.id === activeConfig.id
                                    ? {
                                        ...c,
                                        prelimPromoMode: curPrelimMode,
                                        prelimPromoValue: curPrelimVal,
                                      }
                                    : c
                                )
                              );
                              setEditingPrelimPromoRule(null);
                              notify(
                                `已保存初赛晋级决赛规则：${
                                  curPrelimMode === 'ratio'
                                    ? `按比例 ${curPrelimVal}%`
                                    : `按数量全国 ${curPrelimVal} 支`
                                }`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                          >
                            保存
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPrelimPromoRule(null)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
                          >
                            取消
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <div className="bg-sky-50/70 rounded-2xl border border-sky-200/80 px-4 py-3 text-xs text-slate-700 flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="font-bold text-[#0369A1]">当前赛事晋级规则：</span>
            <span>
              校赛晋级初赛：
              <strong className="text-slate-900">
                {activeConfig.schoolPromoMode === 'ratio'
                  ? `前 ${activeConfig.schoolPromoValue}%`
                  : `每校最多 ${activeConfig.schoolPromoValue} 支`}
              </strong>
            </span>
            <span>
              初赛晋级决赛：
              <strong className="text-slate-900">
                {activeConfig.prelimPromoMode === 'ratio'
                  ? `前 ${activeConfig.prelimPromoValue}%`
                  : `全国 ${activeConfig.prelimPromoValue} 支`}
              </strong>
            </span>
          </div>
        )}

        {/* 统一业务台 TAB 栏：超管与秘书处可见完整 5 个 TAB；高校管理员可见前 2 个 TAB + 专属【初赛晋级队伍跟踪】TAB */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setWorkbenchTab('audit')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  activeWorkbenchTab === 'audit'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                报名资格审核
              </button>

              <button
                type="button"
                onClick={() => setWorkbenchTab('review_promote')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  activeWorkbenchTab === 'review_promote'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                校内选拔与申报
              </button>

              {adminRole === 'school_admin' && (
                <button
                  type="button"
                  onClick={() => setWorkbenchTab('prelim_tracking')}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    activeWorkbenchTab === 'prelim_tracking'
                      ? 'bg-[#0284C7] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  初赛晋级队伍跟踪
                </button>
              )}

              {adminRole !== 'school_admin' && (
                <>
                  <button
                    type="button"
                    onClick={() => setWorkbenchTab('promo_audit')}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                      activeWorkbenchTab === 'promo_audit'
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    晋级名单复核
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkbenchTab('prelim_final')}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                      activeWorkbenchTab === 'prelim_final'
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    初赛评审与选拔
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWorkbenchTab('final_roster');
                      setSelectedFinalistIds([]);
                    }}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeWorkbenchTab === 'final_roster'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                    <span>最终决赛名单</span>
                  </button>
                </>
              )}
            </div>

            {adminRole === 'school_admin' && (
              <span className="text-xs font-semibold text-slate-500 shrink-0">
                当前管辖院校：<strong className="text-[#0369A1]">{adminInstitutionName}</strong>
              </span>
            )}
          </div>

          {/* ==================================================================
              TAB 1：资格与作品审核
             ================================================================== */}
          {activeWorkbenchTab === 'audit' && (
            <div className="space-y-4">
              {!activeConfig.enableSchoolReview && (
                <div className="px-4 py-3 rounded-2xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">校内评审开关已关闭：</strong>
                    当前「报名资格审核」与「校内选拔与申报」所有审核通过、驳回、编辑、分配评审专家、申报晋级队伍及修改分配详情操作均已锁定禁用，仅支持查看详情。
                  </span>
                </div>
              )}
              {/* 顶部：高校晋级提报截止时间提醒 & 本校报名截止时间配置 */}
              {(() => {
                const nominationDeadline =
                  activeConfig.schoolNominationDeadline || activeConfig.regEndTime;
                const deadlineUnivOptions = Array.from(
                  new Set([
                    ...(adminRole === 'school_admin'
                      ? [adminInstitutionName]
                      : [
                          ...availableSchoolsInEvent,
                          adminInstitutionName,
                          ...institutions.map((i) => i.name),
                        ]),
                  ])
                ).filter(Boolean);
                const effectiveTargetUniv =
                  adminRole === 'school_admin'
                    ? adminInstitutionName
                    : tab1SchoolFilter !== 'all'
                    ? tab1SchoolFilter
                    : tab1DeadlineUniv && deadlineUnivOptions.includes(tab1DeadlineUniv)
                    ? tab1DeadlineUniv
                    : deadlineUnivOptions[0] || adminInstitutionName;
                const savedUnivDeadline =
                  activeConfig.schoolRegDeadlinesByUni?.[effectiveTargetUniv] ||
                  nominationDeadline;
                const draftKey = `${activeConfig.id}::${effectiveTargetUniv}`;
                const currentDeadlineVal =
                  tab1DeadlineDraft?.key === draftKey
                    ? tab1DeadlineDraft.value
                    : savedUnivDeadline;

                const handleSaveUnivDeadline = () => {
                  if (!currentDeadlineVal) {
                    setTab1DeadlineError('请选择有效的本校报名截止时间');
                    return;
                  }
                  if (
                    currentDeadlineVal < activeConfig.regStartTime ||
                    currentDeadlineVal > nominationDeadline
                  ) {
                    setTab1DeadlineError(
                      `本校报名截止时间须在 ${activeConfig.regStartTime} 与高校晋级提报截止时间（${nominationDeadline}）之间`
                    );
                    return;
                  }
                  setTab1DeadlineError(null);
                  onUpdateWorksConfigs(
                    worksConfigs.map((c) =>
                      c.id === activeConfig.id
                        ? {
                            ...c,
                            schoolRegDeadlinesByUni: {
                              ...(c.schoolRegDeadlinesByUni || {}),
                              [effectiveTargetUniv]: currentDeadlineVal,
                            },
                            updatedAt: '2026-10-28 17:35:00',
                          }
                        : c
                    )
                  );
                  setTab1DeadlineDraft(null);
                  setIsEditingTab1Deadline(false);
                  notify(
                    `已保存【${effectiveTargetUniv}】本校报名截止时间：${currentDeadlineVal}`
                  );
                };

                return (
                  <div className="bg-white rounded-2xl border border-sky-200/90 shadow-2xs p-4 sm:p-5 space-y-3 text-xs">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="font-bold">高校晋级提报截止时间：</span>
                          <span className="font-mono-num font-extrabold text-amber-700">
                            {nominationDeadline}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100">
                        <span className="font-extrabold text-slate-800 shrink-0">
                          本校报名截止时间配置：
                        </span>
                        {adminRole === 'school_admin' ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-bold text-[#0369A1]">
                            {effectiveTargetUniv}
                          </span>
                        ) : (
                          <div className="w-52">
                            <SearchableSchoolSelect
                              value={effectiveTargetUniv}
                              disabled={tab1SchoolFilter !== 'all'}
                              allLabel=""
                              placeholder="搜索选择高校..."
                              compact
                              options={deadlineUnivOptions}
                              onChange={(u) => {
                                setTab1DeadlineUniv(u);
                                setTab1DeadlineDraft(null);
                                setTab1DeadlineError(null);
                              }}
                            />
                          </div>
                        )}
                        {!isEditingTab1Deadline ? (
                          <>
                            <span className="px-3 py-1.5 text-xs font-mono-num font-bold bg-slate-100 border border-slate-200 rounded-lg text-slate-700">
                              {savedUnivDeadline}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setTab1DeadlineDraft({
                                  key: draftKey,
                                  value: savedUnivDeadline,
                                });
                                setTab1DeadlineError(null);
                                setIsEditingTab1Deadline(true);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>编辑</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <input
                              type="datetime-local"
                              step="1"
                              value={toDateTimeLocal(currentDeadlineVal)}
                              onChange={(e) => {
                                setTab1DeadlineDraft({
                                  key: draftKey,
                                  value: fromDateTimeLocal(e.target.value),
                                });
                                setTab1DeadlineError(null);
                              }}
                              className="px-3 py-1.5 text-xs font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleSaveUnivDeadline}
                              className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer shrink-0"
                            >
                              保存
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsEditingTab1Deadline(false);
                                setTab1DeadlineDraft(null);
                                setTab1DeadlineError(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer shrink-0"
                            >
                              取消
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {tab1DeadlineError && (
                      <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{tab1DeadlineError}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      各高校可在报名开始时间（{activeConfig.regStartTime}）至高校晋级提报截止时间（{nominationDeadline}）之间自主设定本校学生报名截止时间，默认与高校晋级提报截止时间一致。
                    </div>
                  </div>
                );
              })()}

              {/* 顶部筛选栏（对齐防护赛报名管理） */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      关键字（队伍名称 / 作品名称 / 队长）
                    </label>
                    <input
                      type="text"
                      value={tab1Keyword}
                      onChange={(e) => setTab1Keyword(e.target.value)}
                      placeholder="输入队伍名称或作品名称..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      所属院校{adminRole === 'school_admin' ? '（已绑定本校）' : ''}
                    </label>
                    {adminRole === 'school_admin' ? (
                      <input
                        type="text"
                        disabled
                        value={adminInstitutionName}
                        className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-bold cursor-not-allowed"
                      />
                    ) : (
                      <SearchableSchoolSelect
                        value={tab1SchoolFilter}
                        onChange={setTab1SchoolFilter}
                        options={availableSchoolsInEvent}
                        allLabel="全部所属院校"
                        placeholder="搜索所属院校..."
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      报名状态
                    </label>
                    <select
                      value={tab1StatusFilter}
                      onChange={(e) => setTab1StatusFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部报名状态</option>
                      <option value="pending_review">已提交</option>
                      <option value="school_reviewing">校内评审中</option>
                      <option value="rejected">已驳回</option>
                      <option value="pending_promotion">待秘书处初审</option>
                      <option value="not_promoted_prelim">未晋级初赛</option>
                      <option value="prelim_reviewing">初赛评审中</option>
                      <option value="finalist">已晋级决赛</option>
                      <option value="eliminated">止步初赛</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      命题方向
                    </label>
                    <select
                      value={tab1DirectionFilter}
                      onChange={(e) => setTab1DirectionFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部方向</option>
                      <option value="自由作品赛">自由作品赛</option>
                      {(activeConfig.propositionDirections && activeConfig.propositionDirections.length > 0
                        ? activeConfig.propositionDirections
                        : WORKS_PROPOSITION_DIRECTIONS
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {(() => {
                  const visiblePendingIds = filteredSchoolTeams
                    .filter((t) => t.status === 'pending_review')
                    .map((t) => t.id);
                  const selectedPendingIds = visiblePendingIds.filter((id) =>
                    selectedTab1TeamIds.includes(id)
                  );
                  return (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={
                            selectedPendingIds.length === 0 || !activeConfig.enableSchoolReview
                          }
                          onClick={() => {
                            setTab1BatchRejectReason('');
                            setTab1BatchAuditError(null);
                            setTab1BatchAuditModal({
                              teamIds: selectedPendingIds,
                              decision: 'approve',
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            批量审核 ({selectedPendingIds.length})
                            {!activeConfig.enableSchoolReview ? ' [阶段已关闭]' : ''}
                          </span>
                        </button>
                        {selectedPendingIds.length > 0 && (
                          <span className="text-[11px] text-slate-500">
                            已勾选 <strong className="text-[#0284C7] font-mono">{selectedPendingIds.length}</strong> 支待审队伍
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTab1Keyword('');
                          setTab1SchoolFilter('all');
                          setTab1StatusFilter('all');
                          setTab1DirectionFilter('all');
                          setSelectedTab1TeamIds([]);
                        }}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>重置筛选</span>
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 px-4 w-10">
                          {(() => {
                            const visiblePendingIds = filteredSchoolTeams
                              .filter((t) => t.status === 'pending_review')
                              .map((t) => t.id);
                            const allSelected =
                              visiblePendingIds.length > 0 &&
                              visiblePendingIds.every((id) => selectedTab1TeamIds.includes(id));
                            return (
                              <button
                                type="button"
                                disabled={visiblePendingIds.length === 0}
                                onClick={() =>
                                  setSelectedTab1TeamIds(allSelected ? [] : visiblePendingIds)
                                }
                                className="text-slate-500 hover:text-[#0284C7] disabled:opacity-40 cursor-pointer flex items-center"
                                title="全选当前待审核队伍"
                              >
                                {allSelected ? (
                                  <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                ) : (
                                  <Square className="w-4 h-4" />
                                )}
                              </button>
                            );
                          })()}
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        {adminRole !== 'school_admin' && (
                          <th className="py-3.5 px-4 whitespace-nowrap">所属院校</th>
                        )}
                        <th className="py-3.5 px-4 min-w-[220px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">提交时间</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">高校审核</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSchoolTeams.length === 0 ? (
                        <tr>
                          <td
                            colSpan={adminRole !== 'school_admin' ? 9 : 8}
                            className="py-12 text-center text-slate-400"
                          >
                            暂无符合条件的已提交作品赛队伍
                          </td>
                        </tr>
                      ) : (
                        filteredSchoolTeams.map((team) => {
                          const stages = resolveWorksAuditStages(team);
                          const canBatchSelect = team.status === 'pending_review';
                          const isChecked = canBatchSelect && selectedTab1TeamIds.includes(team.id);
                          return (
                            <tr
                              key={team.id}
                              className={`hover:bg-sky-50/30 ${isChecked ? 'bg-sky-50/50' : ''}`}
                            >
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  disabled={!canBatchSelect}
                                  title={
                                    canBatchSelect
                                      ? '勾选加入批量审核'
                                      : '仅待高校审核状态的队伍支持批量审核'
                                  }
                                  onClick={() => {
                                    if (!canBatchSelect) return;
                                    setSelectedTab1TeamIds((prev) =>
                                      prev.includes(team.id)
                                        ? prev.filter((id) => id !== team.id)
                                        : [...prev, team.id]
                                    );
                                  }}
                                  className={`flex items-center ${
                                    canBatchSelect
                                      ? 'text-slate-400 hover:text-[#0284C7] cursor-pointer'
                                      : 'text-slate-200 cursor-not-allowed'
                                  }`}
                                >
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                                <div>{team.teamName}</div>
                                <div className="text-[11px] font-normal text-slate-400">
                                  队长：{team.captainName}
                                </div>
                              </td>
                              {adminRole !== 'school_admin' && (
                                <td className="py-3.5 px-4 font-bold text-[#0369A1] whitespace-nowrap">
                                  {team.university}
                                </td>
                              )}
                              <td className="py-3.5 px-4 font-bold text-slate-800 max-w-xs">
                                <div className="line-clamp-2">{team.workTitle}</div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                  {team.propositionDirection || '自由作品赛'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono-num text-slate-500 whitespace-nowrap">
                                {team.submittedAt || team.updatedAt}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${stages.regBadgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${stages.regDotClass}`} />
                                  <span>{stages.regStatusLabel}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <AuditStageBadgeWithTooltip
                                  status={stages.schoolStatus}
                                  customLabel={stages.schoolBadgeLabel}
                                  rejectReason={stages.schoolRejectReason}
                                  stage="school"
                                  stageLabel="高校审核"
                                />
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingWorkTeamMode('standard');
                                      setViewingWorkTeam(team);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    查看
                                  </button>
                                  {(adminRole === 'super_admin' ||
                                    adminRole === 'secretariat_admin') && (
                                    <button
                                      type="button"
                                      disabled={!activeConfig.enableSchoolReview}
                                      title={!activeConfig.enableSchoolReview ? '校内评审开关已关闭，仅可查看详情' : undefined}
                                      onClick={() => {
                                        if (!activeConfig.enableSchoolReview) return;
                                        setEditingWorkTeam({
                                          ...team,
                                          members: team.members.map((m) => ({ ...m })),
                                          attachments: team.attachments.map((a) => ({ ...a })),
                                        });
                                        setWorkEditError(null);
                                        setNewWorkMemberKw('');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
                                    >
                                      编辑
                                    </button>
                                  )}
                                  {team.status === 'pending_review' && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={!activeConfig.enableSchoolReview}
                                        title={!activeConfig.enableSchoolReview ? '校内评审开关已关闭，仅可查看详情' : undefined}
                                        onClick={() => handleSchoolApproveWork(team)}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        通过
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!activeConfig.enableSchoolReview}
                                        title={!activeConfig.enableSchoolReview ? '校内评审开关已关闭，仅可查看详情' : undefined}
                                        onClick={() => {
                                          if (!activeConfig.enableSchoolReview) return;
                                          setRejectReasonInput('');
                                          setRejectModalTeam(team);
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 font-bold cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        驳回
                                      </button>
                                    </>
                                  )}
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
            </div>
          )}

          {/* ==================================================================
              TAB 2：校赛评审与晋级申报
             ================================================================== */}
          {activeWorkbenchTab === 'review_promote' && (
            <div className="space-y-4">
              {!activeConfig.enableSchoolReview && (
                <div className="px-4 py-3 rounded-2xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">校内评审开关已关闭：</strong>
                    当前「报名资格审核」与「校内选拔与申报」所有通过、驳回、分配评审专家、申报/修改/撤回晋级队伍及修改分配详情操作均已锁定禁用，仅支持查看详情。
                  </span>
                </div>
              )}
              {/* 高校晋级提报截止时间提示栏 */}
              <div className="px-4 py-3 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    高校晋级提报截止时间：
                    <strong className="font-mono-num text-amber-700 ml-1">
                      {activeConfig.schoolNominationDeadline || activeConfig.regEndTime}
                    </strong>
                  </span>
                </div>
                <span className="text-amber-800">
                  请各高校务必在提报截止时间前完成校内评审并提交晋级推荐名单至秘书处初审
                </span>
              </div>

              {/* 筛选栏 */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      关键字（队伍名称 / 作品名称 / 队长）
                    </label>
                    <input
                      type="text"
                      value={tab2Keyword}
                      onChange={(e) => setTab2Keyword(e.target.value)}
                      placeholder="输入队伍名称或作品名称..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      所属院校{adminRole === 'school_admin' ? '（已绑定本校）' : ''}
                    </label>
                    {adminRole === 'school_admin' ? (
                      <input
                        type="text"
                        disabled
                        value={adminInstitutionName}
                        className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-bold cursor-not-allowed"
                      />
                    ) : (
                      <SearchableSchoolSelect
                        value={tab2SchoolFilter}
                        onChange={(val) => {
                          setTab2SchoolFilter(val);
                          setSelectedSchoolTeamIds([]);
                          if (val !== 'all') {
                            setTab2DeclareSchoolHighlight(false);
                            if (declarableSchoolsInEvent.includes(val)) {
                              setTab2DeclareSchool(val);
                            }
                          } else {
                            setTab2DeclareSchool('');
                          }
                        }}
                        options={availableSchoolsInEvent}
                        allLabel="全部所属院校"
                        placeholder="搜索所属院校..."
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      报名状态
                    </label>
                    <select
                      value={tab2StatusFilter}
                      onChange={(e) => setTab2StatusFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部报名状态</option>
                      <option value="school_reviewing">校内评审中</option>
                      <option value="pending_promotion">待秘书处初审</option>
                      <option value="not_promoted_prelim">未晋级初赛</option>
                      <option value="prelim_reviewing">初赛评审中</option>
                      <option value="finalist">已晋级决赛</option>
                      <option value="eliminated">止步初赛</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      命题方向
                    </label>
                    <select
                      value={tab2DirectionFilter}
                      onChange={(e) => setTab2DirectionFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部方向</option>
                      <option value="自由作品赛">自由作品赛</option>
                      {(activeConfig.propositionDirections && activeConfig.propositionDirections.length > 0
                        ? activeConfig.propositionDirections
                        : WORKS_PROPOSITION_DIRECTIONS
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setTab2Keyword('');
                      setTab2SchoolFilter('all');
                      setTab2StatusFilter('all');
                      setTab2DirectionFilter('all');
                    }}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>重置筛选</span>
                  </button>
                </div>
              </div>

              {(() => {
                const filteredSchoolFallback =
                  tab2SchoolFilter !== 'all' && declarableSchoolsInEvent.includes(tab2SchoolFilter)
                    ? tab2SchoolFilter
                    : '';
                const targetTab2Univ =
                  adminRole === 'school_admin'
                    ? adminInstitutionName
                    : tab2DeclareSchool || filteredSchoolFallback;
                const currentTab2EditableBatch = targetTab2Univ
                  ? eventBatches.find(
                      (b) => b.university === targetTab2Univ && b.status !== 'approved'
                    ) || null
                  : null;
                const needsSchoolPickBeforeAssign =
                  adminRole !== 'school_admin' && !selectedTab2Univ;
                const scopedUnassignedSchoolTeams = selectedTab2Univ
                  ? unassignedSchoolTeams.filter((t) => t.university === selectedTab2Univ)
                  : unassignedSchoolTeams;
                const selectedUnassignedCount =
                  selectedSchoolTeamIds.length > 0
                    ? scopedUnassignedSchoolTeams.filter((t) =>
                        selectedSchoolTeamIds.includes(t.id)
                      ).length
                    : 0;
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={
                          !activeConfig.enableSchoolReview ||
                          (!needsSchoolPickBeforeAssign &&
                            scopedUnassignedSchoolTeams.length === 0) ||
                          isFinalistListPublished
                        }
                        title={
                          !activeConfig.enableSchoolReview
                            ? '校内评审开关处于关闭状态，无法分配评审专家'
                            : needsSchoolPickBeforeAssign
                            ? '请先选择一个院校后再打开分配评审专家弹窗'
                            : scopedUnassignedSchoolTeams.length === 0
                            ? `【${selectedTab2Univ}】当前暂无“未分配”校内专家的队伍`
                            : undefined
                        }
                        onClick={() => {
                          if (!activeConfig.enableSchoolReview) {
                            notify('校内评审开关处于关闭状态，无法分配评审专家！');
                            return;
                          }
                          if (adminRole !== 'school_admin' && !selectedTab2Univ) {
                            setTab2DeclareSchoolHighlight(true);
                            notify('请先在【所属院校】或【当前申报院校】选择一个高校，再分配评审专家！');
                            return;
                          }
                          if (scopedUnassignedSchoolTeams.length === 0) {
                            notify(`【${selectedTab2Univ}】当前暂无“未分配”校内评审专家的队伍！`);
                            return;
                          }
                          if (selectedSchoolTeamIds.length > 0 && selectedUnassignedCount === 0) {
                            notify(
                              `当前勾选队伍不属于【${selectedTab2Univ}】或均已分配过校内评审专家，请重新勾选或取消勾选后再分配；如需调整已分配队伍，请点击行内【分配详情】。`
                            );
                            return;
                          }
                          setTab2DeclareSchoolHighlight(false);
                          setAssignDrawerStage('school');
                        }}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-[#0284C7] text-[#0284C7] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {!activeConfig.enableSchoolReview ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                        <span>
                          分配评审专家
                          {!activeConfig.enableSchoolReview
                            ? '（校内评审未开启）'
                            : needsSchoolPickBeforeAssign
                            ? '（请先选院校）'
                            : selectedSchoolTeamIds.length > 0
                            ? `（待分配 ${selectedUnassignedCount} 队）`
                            : `（未分配 ${scopedUnassignedSchoolTeams.length} 队）`}
                        </span>
                      </button>

                      <span className="text-xs text-slate-500">
                        {activeConfig.enableSchoolReview
                          ? `校内评审截止：${activeConfig.schoolReviewDeadline || '不限时（手动关闭）'}（校赛得分仅作申报参考，未分配/未评分队伍亦可直接申报）`
                          : '校内评审开关已关闭，仅可查看详情，暂不可分配评审专家、申报晋级队伍或修改分配详情'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {adminRole !== 'school_admin' ? (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-bold text-slate-600 shrink-0">当前申报院校：</span>
                          <div
                            className={`w-52 rounded-lg transition-all ${
                              tab2DeclareSchoolHighlight && !selectedTab2Univ
                                ? 'ring-2 ring-red-500 ring-offset-1'
                                : ''
                            }`}
                          >
                            <SearchableSchoolSelect
                              value={targetTab2Univ}
                              onChange={(val) => {
                                setTab2DeclareSchool(val);
                                setTab2DeclareSchoolHighlight(false);
                              }}
                              options={declarableSchoolsInEvent}
                              allLabel=""
                              placeholder="请先选择院校"
                            />
                          </div>
                          {tab2DeclareSchoolHighlight && !selectedTab2Univ && (
                            <span className="text-[11px] font-bold text-red-600">
                              请先选定院校
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-bold text-slate-600 shrink-0">当前申报院校：</span>
                          <select
                            disabled
                            value={adminInstitutionName}
                            aria-label="当前申报院校"
                            className="px-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-bold cursor-not-allowed"
                          >
                            <option value={adminInstitutionName}>{adminInstitutionName}</option>
                          </select>
                        </div>
                      )}

                      {currentTab2EditableBatch && currentTab2EditableBatch.status === 'pending' && (
                        <button
                          type="button"
                          disabled={!activeConfig.enableSchoolReview}
                          title={!activeConfig.enableSchoolReview ? '校内评审开关已关闭，无法撤回提报' : undefined}
                          onClick={() => handleWithdrawWorksPromotionSubmission(targetTab2Univ)}
                          className="px-3.5 py-2 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-2xs transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>撤回提报</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!activeConfig.enableSchoolReview}
                        title={!activeConfig.enableSchoolReview ? '校内评审开关已关闭，无法申报晋级队伍' : undefined}
                        onClick={() => handleOpenPromoDeclareModal(targetTab2Univ || undefined)}
                        className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-xs transition-all"
                      >
                        {!activeConfig.enableSchoolReview ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>
                          {currentTab2EditableBatch?.status === 'rejected'
                            ? '重新申报晋级队伍'
                            : currentTab2EditableBatch?.status === 'pending'
                            ? '修改已提报晋级名单'
                            : '申报晋级队伍'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 pl-4 pr-2 w-10">选择</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        {adminRole !== 'school_admin' && (
                          <th className="py-3.5 px-4 whitespace-nowrap">所属院校</th>
                        )}
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">校内专家进度</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">校赛得分</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">秘书处审核</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSchoolReviewCandidates.length === 0 ? (
                        <tr>
                          <td
                            colSpan={adminRole !== 'school_admin' ? 10 : 9}
                            className="py-12 text-center text-slate-400"
                          >
                            暂无符合条件的校赛评审或晋级申报队伍
                          </td>
                        </tr>
                      ) : (
                        filteredSchoolReviewCandidates.map((team) => {
                          const checked = selectedSchoolTeamIds.includes(team.id);
                          const stages = resolveWorksAuditStages(team);
                          const summary = computeExpertReviewSummary(team.schoolAssignedExperts);
                          const isSchoolDiffWarn =
                            summary.scoredCount >= 2 && summary.scoreDiff > threshold;
                          return (
                            <tr
                              key={team.id}
                              className={
                                isSchoolDiffWarn
                                  ? 'bg-red-50/40 hover:bg-red-50/70'
                                  : 'hover:bg-sky-50/30'
                              }
                            >
                              <td className="py-3.5 pl-4 pr-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedSchoolTeamIds((prev) =>
                                      prev.includes(team.id)
                                        ? prev.filter((id) => id !== team.id)
                                        : [...prev, team.id]
                                    )
                                  }
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer"
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                                {team.teamName}
                              </td>
                              {adminRole !== 'school_admin' && (
                                <td className="py-3.5 px-4 font-bold text-[#0369A1] whitespace-nowrap">
                                  {team.university}
                                </td>
                              )}
                              <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs">
                                <div className="line-clamp-2">{team.workTitle}</div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                  {team.propositionDirection || '自由作品赛'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono-num whitespace-nowrap">
                                {summary.assignedCount === 0 ? (
                                  <span className="text-slate-400">未分配</span>
                                ) : (
                                  <span
                                    className={
                                      summary.isAllScored
                                        ? 'text-emerald-700 font-bold'
                                        : 'text-amber-600 font-bold'
                                    }
                                  >
                                    {summary.scoredCount}/{summary.assignedCount} 已评
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-mono-num whitespace-nowrap">
                                <div className="flex flex-col gap-0.5">
                                  <span
                                    className={`font-extrabold ${
                                      isSchoolDiffWarn ? 'text-red-600' : 'text-slate-900'
                                    }`}
                                  >
                                    {summary.averageScore !== null
                                      ? `${summary.averageScore} 分`
                                      : '-'}
                                  </span>
                                  {isSchoolDiffWarn && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-300 text-[10px] font-extrabold">
                                      <AlertTriangle className="w-3 h-3" />
                                      分差 {summary.scoreDiff} 分提醒
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${stages.regBadgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${stages.regDotClass}`} />
                                  <span>{stages.regStatusLabel}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <AuditStageBadgeWithTooltip
                                  status={stages.secretariatStatus}
                                  customLabel={stages.secretariatBadgeLabel}
                                  rejectReason={team.secretariatRejectReason}
                                  stage="secretariat"
                                  stageLabel="秘书处审核"
                                />
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDetailModalState({ teamId: team.id, stage: 'school' })
                                    }
                                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                      isSchoolDiffWarn
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200'
                                    }`}
                                  >
                                    分配详情
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingWorkTeamMode('standard');
                                      setViewingWorkTeam(team);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    查看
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
            </div>
          )}

          {/* ==================================================================
              高校管理员专属 TAB：初赛晋级队伍跟踪
             ================================================================== */}
          {adminRole === 'school_admin' && activeWorkbenchTab === 'prelim_tracking' && (
            <div className="space-y-4">
              {/* 顶部筛选栏 */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      关键字（队伍名称 / 作品名称 / 队长）
                    </label>
                    <input
                      type="text"
                      value={trackingKeyword}
                      onChange={(e) => setTrackingKeyword(e.target.value)}
                      placeholder="输入队伍名称或作品名称..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      所属院校（已绑定本校）
                    </label>
                    <SearchableSchoolSelect
                      value={adminInstitutionName}
                      disabled
                      allLabel=""
                      options={[adminInstitutionName]}
                      onChange={() => {}}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      报名状态
                    </label>
                    <select
                      value={trackingStatusFilter}
                      onChange={(e) => setTrackingStatusFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部报名状态</option>
                      <option value="pending_promotion">待秘书处初审</option>
                      <option value="prelim_reviewing">初赛评审中</option>
                      <option value="finalist">已晋级决赛</option>
                      <option value="eliminated">止步初赛</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      命题方向
                    </label>
                    <select
                      value={trackingDirectionFilter}
                      onChange={(e) => setTrackingDirectionFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="all">全部方向</option>
                      <option value="自由作品赛">自由作品赛</option>
                      {(activeConfig.propositionDirections && activeConfig.propositionDirections.length > 0
                        ? activeConfig.propositionDirections
                        : WORKS_PROPOSITION_DIRECTIONS
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setTrackingKeyword('');
                      setTrackingStatusFilter('all');
                      setTrackingDirectionFilter('all');
                    }}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>重置筛选</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">所属院校</th>
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">校赛得分</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">初赛得分</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">秘书处审核</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPrelimTrackingTeams.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-slate-400">
                            暂无符合条件的本校初赛晋级跟踪队伍
                          </td>
                        </tr>
                      ) : (
                        filteredPrelimTrackingTeams.map((team) => {
                          const stages = resolveWorksAuditStages(team);
                          const schoolSum = computeExpertReviewSummary(team.schoolAssignedExperts);
                          const prelimSum = computeExpertReviewSummary(team.prelimAssignedExperts);
                          return (
                            <tr key={team.id} className="hover:bg-sky-50/30">
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-extrabold text-slate-900">{team.teamName}</div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  队长：{team.captainName}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-bold text-[#0369A1] whitespace-nowrap">
                                {team.university}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs">
                                <div className="line-clamp-2">{team.workTitle}</div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                  {team.propositionDirection || '自由作品赛'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono-num font-extrabold text-slate-900 whitespace-nowrap">
                                {schoolSum.averageScore !== null ? `${schoolSum.averageScore} 分` : '-'}
                              </td>
                              <td className="py-3.5 px-4 font-mono-num font-extrabold text-[#0284C7] whitespace-nowrap">
                                {prelimSum.averageScore !== null ? `${prelimSum.averageScore} 分` : '-'}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${stages.regBadgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${stages.regDotClass}`} />
                                  <span>{stages.regStatusLabel}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <AuditStageBadgeWithTooltip
                                  status={stages.secretariatStatus}
                                  customLabel={stages.secretariatBadgeLabel}
                                  rejectReason={team.secretariatRejectReason}
                                  stage="secretariat"
                                  stageLabel="秘书处审核"
                                />
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewingWorkTeamMode('tracking');
                                    setViewingWorkTeam(team);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                >
                                  查看
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB 3：晋级名单初审（标准表格排版，与其他列表完全统一）
             ================================================================== */}
          {adminRole !== 'school_admin' && activeWorkbenchTab === 'promo_audit' && (
            <div className="space-y-4">
              {!(activeConfig.enablePrelimReview ?? true) && (
                <div className="px-4 py-3 rounded-2xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">初赛评审开关已关闭：</strong>
                    当前「晋级名单复核」、「初赛评审与选拔」及「最终决赛名单」所有通过、驳回、分配评审专家、申报决赛名单、修改分配详情及移除晋级决赛队伍操作均已锁定禁用，仅支持查看详情。
                  </span>
                </div>
              )}
              {/* 顶部筛选与批量审核栏 */}
              {(() => {
                const visiblePendingBatches = filteredEventBatches.filter(
                  (b) => b.status === 'pending'
                );
                const selectedPendingBatches = visiblePendingBatches.filter((b) =>
                  selectedTab3BatchIds.includes(b.id)
                );
                const prelimSwitchOpen = activeConfig.enablePrelimReview ?? true;
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-[210px]">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          所属院校
                        </label>
                        <SearchableSchoolSelect
                          value={tab3SchoolFilter}
                          onChange={setTab3SchoolFilter}
                          options={availableSchoolsInBatches}
                          allLabel="全部所属院校"
                          placeholder="搜索所属院校..."
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          初审状态
                        </label>
                        <select
                          value={tab3StatusFilter}
                          onChange={(e) =>
                            setTab3StatusFilter(
                              e.target.value as 'all' | 'pending' | 'approved' | 'rejected'
                            )
                          }
                          className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                        >
                          <option value="all">全部初审状态</option>
                          <option value="pending">待秘书处初审</option>
                          <option value="approved">初审通过（已进初赛）</option>
                          <option value="rejected">初审驳回</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={selectedPendingBatches.length === 0 || !prelimSwitchOpen}
                        onClick={() => {
                          setSecBatchAuditError(null);
                          setSecBatchRejectReason('');
                          setSecBatchAuditModal({
                            batches: selectedPendingBatches,
                            decision: 'approve',
                          });
                        }}
                        className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          批量审核 ({selectedPendingBatches.length})
                          {!prelimSwitchOpen ? ' [阶段已关闭]' : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTab3SchoolFilter('all');
                          setTab3StatusFilter('all');
                          setSelectedTab3BatchIds([]);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>重置</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 px-4 w-10">
                          {(() => {
                            const visiblePendingIds = filteredEventBatches
                              .filter((b) => b.status === 'pending')
                              .map((b) => b.id);
                            const allSelected =
                              visiblePendingIds.length > 0 &&
                              visiblePendingIds.every((id) => selectedTab3BatchIds.includes(id));
                            return (
                              <button
                                type="button"
                                disabled={visiblePendingIds.length === 0}
                                onClick={() =>
                                  setSelectedTab3BatchIds(allSelected ? [] : visiblePendingIds)
                                }
                                className="text-slate-500 hover:text-[#0284C7] disabled:opacity-40 cursor-pointer flex items-center"
                                title="全选当前待秘书处初审批次"
                              >
                                {allSelected ? (
                                  <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                ) : (
                                  <Square className="w-4 h-4" />
                                )}
                              </button>
                            );
                          })()}
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">所属院校</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">申报晋级队伍数</th>
                        <th className="py-3.5 px-4 min-w-[240px]">晋级队伍概览</th>
                        <th className="py-3.5 px-4 min-w-[200px]">佐证成绩单附件</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">申报人 / 提交时间</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">初审状态</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEventBatches.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            暂无符合条件的高校晋级申报批次
                          </td>
                        </tr>
                      ) : (
                        filteredEventBatches.map((batch) => {
                          const batchTeams = worksTeams.filter((t) => batch.teamIds.includes(t.id));
                          const canSelectBatch = batch.status === 'pending';
                          const isChecked =
                            canSelectBatch && selectedTab3BatchIds.includes(batch.id);
                          return (
                            <tr
                              key={batch.id}
                              className={`hover:bg-sky-50/30 align-top ${
                                isChecked ? 'bg-sky-50/50' : ''
                              }`}
                            >
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  disabled={!canSelectBatch}
                                  title={
                                    canSelectBatch
                                      ? '勾选加入批量审核'
                                      : '仅待秘书处初审状态的批次支持批量审核'
                                  }
                                  onClick={() => {
                                    if (!canSelectBatch) return;
                                    setSelectedTab3BatchIds((prev) =>
                                      prev.includes(batch.id)
                                        ? prev.filter((id) => id !== batch.id)
                                        : [...prev, batch.id]
                                    );
                                  }}
                                  className={`flex items-center ${
                                    canSelectBatch
                                      ? 'text-slate-400 hover:text-[#0284C7] cursor-pointer'
                                      : 'text-slate-200 cursor-not-allowed'
                                  }`}
                                >
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                                {batch.university}
                              </td>
                              <td className="py-3.5 px-4 font-mono-num font-extrabold text-[#0369A1] whitespace-nowrap">
                                {batchTeams.length} 支队伍
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-wrap gap-1.5">
                                  {batchTeams.slice(0, 3).map((t) => (
                                    <span
                                      key={t.id}
                                      className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700"
                                    >
                                      {t.teamName}
                                    </span>
                                  ))}
                                  {batchTeams.length > 3 && (
                                    <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] text-[11px] font-bold">
                                      +{batchTeams.length - 3} 支
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePreviewAttachment({
                                      name: batch.proofFileName,
                                      sizeLabel: batch.proofFileSize,
                                      uploadedAt: batch.submittedAt,
                                      fileUrl: batch.proofFileUrl,
                                      university: batch.university,
                                      teamName: batchTeams.map((bt) => bt.teamName).join('、'),
                                      slotLabel: '校赛成绩单及晋级公章证明',
                                      kind: 'proof_document',
                                      extraLines: batchTeams.map(
                                        (bt, i) =>
                                          `第 ${bt.schoolRank ?? i + 1} 名：${bt.teamName} —— 《${bt.workTitle}》（${formatWorksTrackLabel(bt)}）`
                                      ),
                                    })
                                  }
                                  title={
                                    getAttachmentPreviewCategory(batch.proofFileName) === 'document'
                                      ? '点击在新窗口预览证明材料'
                                      : '点击打开弹窗预览证明图片'
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-slate-700 hover:text-[#0284C7] font-semibold max-w-[260px] cursor-pointer transition-colors"
                                >
                                  <Paperclip className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                                  <span className="truncate underline decoration-slate-300 underline-offset-2">
                                    {batch.proofFileName}
                                  </span>
                                  <span className="text-slate-400 font-mono-num shrink-0">
                                    ({batch.proofFileSize})
                                  </span>
                                </button>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-bold text-slate-800">{batch.submittedBy}</div>
                                <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                                  {batch.submittedAt}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="space-y-1">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${
                                      batch.status === 'approved'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : batch.status === 'rejected'
                                        ? 'bg-red-50 text-red-700 border-red-200'
                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        batch.status === 'approved'
                                          ? 'bg-emerald-500'
                                          : batch.status === 'rejected'
                                          ? 'bg-red-500'
                                          : 'bg-amber-500'
                                      }`}
                                    />
                                    <span>
                                      {batch.status === 'approved'
                                        ? '初审通过（已进初赛）'
                                        : batch.status === 'rejected'
                                        ? '初审驳回'
                                        : '待秘书处初审'}
                                    </span>
                                  </span>
                                  {batch.status === 'rejected' && batch.rejectReason && (
                                    <div
                                      className="text-[11px] text-red-600 max-w-[200px] truncate"
                                      title={batch.rejectReason}
                                    >
                                      原因：{batch.rejectReason}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setViewingBatchModal(batch)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    查看晋级名单
                                  </button>
                                  {batch.status === 'pending' && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={!(activeConfig.enablePrelimReview ?? true)}
                                        title={
                                          !(activeConfig.enablePrelimReview ?? true)
                                            ? '初赛评审开关已关闭，仅可查看详情'
                                            : undefined
                                        }
                                        onClick={() => {
                                          if (!(activeConfig.enablePrelimReview ?? true)) return;
                                          setSecBatchAuditError(null);
                                          setSecBatchRejectReason('');
                                          setSecBatchAuditModal({ batches: [batch], decision: 'approve' });
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        通过（进初赛）
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!(activeConfig.enablePrelimReview ?? true)}
                                        title={
                                          !(activeConfig.enablePrelimReview ?? true)
                                            ? '初赛评审开关已关闭，仅可查看详情'
                                            : undefined
                                        }
                                        onClick={() => {
                                          if (!(activeConfig.enablePrelimReview ?? true)) return;
                                          setSecBatchAuditError(null);
                                          setSecBatchRejectReason('');
                                          setSecBatchAuditModal({ batches: [batch], decision: 'reject' });
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 font-bold cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        驳回
                                      </button>
                                    </>
                                  )}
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
            </div>
          )}

          {/* ==================================================================
              TAB 4：初赛评审与决赛申报
             ================================================================== */}
          {adminRole !== 'school_admin' && activeWorkbenchTab === 'prelim_final' && (
            <div className="space-y-4">
              {!(activeConfig.enablePrelimReview ?? true) && (
                <div className="px-4 py-3 rounded-2xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">初赛评审开关已关闭：</strong>
                    当前「晋级名单复核」、「初赛评审与选拔」及「最终决赛名单」所有通过、驳回、分配评审专家、申报决赛名单、修改分配详情及移除晋级决赛队伍操作均已锁定禁用，仅支持查看详情。
                  </span>
                </div>
              )}
              {/* 筛选栏 */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">关键字</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={tab4Keyword}
                      onChange={(e) => setTab4Keyword(e.target.value)}
                      placeholder="队伍名称 / 作品名称 / 队长"
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">所属院校</label>
                  <SearchableSchoolSelect
                    value={tab4SchoolFilter}
                    onChange={setTab4SchoolFilter}
                    options={availablePrelimSchools}
                    allLabel="全部所属院校"
                    placeholder="搜索所属院校..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">报名状态</label>
                  <select
                    value={tab4StatusFilter}
                    onChange={(e) => setTab4StatusFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-700 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                  >
                    <option value="all">全部报名状态</option>
                    <option value="prelim_reviewing">初赛评审中</option>
                    <option value="finalist">已晋级决赛</option>
                    <option value="eliminated">止步初赛</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">命题方向</label>
                  <select
                    value={tab4DirectionFilter}
                    onChange={(e) => setTab4DirectionFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-700 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                  >
                    <option value="all">全部方向</option>
                    <option value="自由作品赛">自由作品赛</option>
                    {(activeConfig.propositionDirections && activeConfig.propositionDirections.length > 0
                      ? activeConfig.propositionDirections
                      : WORKS_PROPOSITION_DIRECTIONS
                    ).map((dir) => (
                      <option key={dir} value={dir}>
                        {dir}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={
                      !(activeConfig.enablePrelimReview ?? true) ||
                      unassignedPrelimTeams.length === 0 ||
                      isFinalistListPublished
                    }
                    title={
                      !(activeConfig.enablePrelimReview ?? true)
                        ? '初赛评审开关处于关闭状态，无法分配评审专家'
                        : unassignedPrelimTeams.length === 0
                        ? '当前暂无“未分配”初赛专家的队伍'
                        : undefined
                    }
                    onClick={() => {
                      if (!(activeConfig.enablePrelimReview ?? true)) {
                        notify('初赛评审开关处于关闭状态，无法分配评审专家！');
                        return;
                      }
                      const selectedUnassigned =
                        selectedPrelimTeamIds.length > 0
                          ? unassignedPrelimTeams.filter((t) =>
                              selectedPrelimTeamIds.includes(t.id)
                            ).length
                          : 0;
                      if (selectedPrelimTeamIds.length > 0 && selectedUnassigned === 0) {
                        notify(
                          '所选队伍均已分配过初赛评审专家，仅支持对“未分配”队伍批量分配；如需调整已分配队伍，请点击行内【分配详情】。'
                        );
                        return;
                      }
                      setAssignDrawerStage('prelim');
                    }}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-[#0284C7] text-[#0284C7] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {!(activeConfig.enablePrelimReview ?? true) ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <UserCheck className="w-4 h-4" />
                    )}
                    <span>
                      分配评审专家
                      {!(activeConfig.enablePrelimReview ?? true)
                        ? '（初赛评审未开启）'
                        : selectedPrelimTeamIds.length > 0
                        ? `（待分配 ${
                            unassignedPrelimTeams.filter((t) =>
                              selectedPrelimTeamIds.includes(t.id)
                            ).length
                          } 队）`
                        : `（未分配 ${unassignedPrelimTeams.length} 队）`}
                    </span>
                  </button>

                  {activeConfig.prelimReviewDeadline && (
                    <span className="text-xs text-slate-500">
                      初赛截止：
                      <strong className="font-mono-num text-slate-700">
                        {activeConfig.prelimReviewDeadline}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  {!(activeConfig.enablePrelimReview ?? true) && (
                    <span className="text-red-600 font-bold">
                      初赛评审开关已关闭，暂不可分配初赛专家、修改分配详情或申报决赛名单
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={!(activeConfig.enablePrelimReview ?? true) || prelimTeams.length === 0}
                    title={
                      !(activeConfig.enablePrelimReview ?? true)
                        ? '初赛评审开关处于关闭状态，无法申报决赛名单'
                        : undefined
                    }
                    onClick={handleOpenGenerateFinalists}
                    className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-xs"
                  >
                    {!(activeConfig.enablePrelimReview ?? true) ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Award className="w-4 h-4" />
                    )}
                    <span>申报决赛名单</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 pl-4 pr-2 w-10">选择</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">所属院校</th>
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">评分进度</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">初赛得分</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">秘书处审核</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPrelimTeams.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-12 text-center text-slate-400">
                            暂无符合条件的全国初赛评审队伍
                          </td>
                        </tr>
                      ) : (
                        filteredPrelimTeams.map((team) => {
                          const checked = selectedPrelimTeamIds.includes(team.id);
                          const rev = computeExpertReviewSummary(team.prelimAssignedExperts);
                          const isScoreDiffWarn =
                            rev.scoredCount >= 2 && rev.scoreDiff > threshold;
                          const auditStage = resolveWorksAuditStages(team);

                          return (
                            <tr
                              key={team.id}
                              className={
                                isScoreDiffWarn
                                  ? 'bg-red-50/40 hover:bg-red-50/70'
                                  : 'hover:bg-sky-50/40'
                              }
                            >
                              <td className="py-3.5 pl-4 pr-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedPrelimTeamIds((prev) =>
                                      prev.includes(team.id)
                                        ? prev.filter((id) => id !== team.id)
                                        : [...prev, team.id]
                                    )
                                  }
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer"
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-extrabold text-slate-900">{team.teamName}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  队长：{team.captainName}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-bold text-[#0369A1] whitespace-nowrap">
                                {team.university}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs">
                                <div className="line-clamp-2">{team.workTitle}</div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                  {team.propositionDirection || '自由作品赛'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono-num whitespace-nowrap">
                                {rev.assignedCount === 0 ? (
                                  <span className="text-slate-400">未分配</span>
                                ) : (
                                  <span
                                    className={
                                      rev.isAllScored
                                        ? 'text-emerald-700 font-bold'
                                        : 'text-amber-600 font-bold'
                                    }
                                  >
                                    {rev.scoredCount}/{rev.assignedCount} 已评
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-mono-num whitespace-nowrap">
                                <div className="flex flex-col gap-0.5">
                                  <span
                                    className={`font-extrabold ${
                                      isScoreDiffWarn ? 'text-red-600' : 'text-slate-900'
                                    }`}
                                  >
                                    {rev.averageScore !== null ? `${rev.averageScore} 分` : '-'}
                                  </span>
                                  {isScoreDiffWarn && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-300 text-[10px] font-extrabold">
                                      <AlertTriangle className="w-3 h-3" />
                                      分差 {rev.scoreDiff} 分提醒
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${auditStage.regBadgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${auditStage.regDotClass}`} />
                                  <span>{auditStage.regStatusLabel}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <AuditStageBadgeWithTooltip
                                  status={auditStage.secretariatStatus}
                                  customLabel={auditStage.secretariatBadgeLabel}
                                  rejectReason={team.secretariatRejectReason}
                                  stage="secretariat"
                                  stageLabel="秘书处审核"
                                />
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDetailModalState({ teamId: team.id, stage: 'prelim' })
                                    }
                                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                      isScoreDiffWarn
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200'
                                    }`}
                                  >
                                    分配详情
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingWorkTeamMode('standard');
                                      setViewingWorkTeam(team);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    查看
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
            </div>
          )}

          {/* ==================================================================
              TAB 5：晋级进决赛队伍清单
             ================================================================== */}
          {adminRole !== 'school_admin' && activeWorkbenchTab === 'final_roster' && (
            <div className="space-y-4">
              {!(activeConfig.enablePrelimReview ?? true) && (
                <div className="px-4 py-3 rounded-2xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">初赛评审开关已关闭：</strong>
                    当前「晋级名单复核」、「初赛评审与选拔」及「最终决赛名单」所有通过、驳回、分配评审专家、申报决赛名单、修改分配详情及移除晋级决赛队伍操作均已锁定禁用，仅支持查看详情与导出名单。
                  </span>
                </div>
              )}
              {/* 顶部：晋级决赛作品修改截止时间配置（仅超级管理员与秘书处管理员可操作） */}
              {(() => {
                const canConfigureFinalDeadline =
                  adminRole === 'super_admin' || adminRole === 'secretariat_admin';
                const savedModifyDeadline = resolveFinalistModifyDeadline(activeConfig);
                const currentDraftVal =
                  tab5ModifyDeadlineDraft?.configId === activeConfig.id
                    ? tab5ModifyDeadlineDraft.value
                    : savedModifyDeadline;
                const isWindowOpen = isBeforeFinalistModifyDeadline({
                  ...activeConfig,
                  finalistModifyDeadline: savedModifyDeadline,
                });

                const handleSaveFinalModifyDeadline = () => {
                  if (!canConfigureFinalDeadline) return;
                  if (!currentDraftVal) {
                    setTab5DeadlineError('请选择有效的作品修改截止时间');
                    return;
                  }
                  setTab5DeadlineError(null);
                  const nowTs = getWorksCurrentDateTimeString();
                  onUpdateWorksConfigs(
                    worksConfigs.map((c) =>
                      c.id === activeConfig.id
                        ? {
                            ...c,
                            finalistModifyDeadline: currentDraftVal,
                            updatedAt: nowTs,
                          }
                        : c
                    )
                  );
                  setTab5ModifyDeadlineDraft(null);
                  setIsEditingTab5Deadline(false);
                  onAddAuditLog?.({
                    operator: adminName,
                    ip: '10.28.104.22',
                    location: '作品赛报名管理',
                    device: 'Web 管理端',
                    action: `配置晋级决赛作品修改截止时间（${activeCompetition?.title || activeConfig.eventId}）`,
                    result: '成功',
                    detail: `作品修改截止时间调整为：${currentDraftVal}`,
                  });
                  notify(`已保存晋级决赛作品修改截止时间：${currentDraftVal}`);
                };

                return (
                  <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-2xs p-4 sm:p-5 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CalendarClock className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-extrabold text-slate-800">
                          晋级决赛作品修改截止时间：
                        </span>
                        {!isEditingTab5Deadline ? (
                          <span className="font-mono-num font-extrabold text-emerald-700">
                            {savedModifyDeadline}
                          </span>
                        ) : (
                          <input
                            type="datetime-local"
                            step="1"
                            value={toDateTimeLocal(currentDraftVal)}
                            onChange={(e) => {
                              setTab5ModifyDeadlineDraft({
                                configId: activeConfig.id,
                                value: fromDateTimeLocal(e.target.value),
                              });
                              setTab5DeadlineError(null);
                            }}
                            className="px-3 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                          />
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${
                            isWindowOpen
                              ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {isWindowOpen ? '修改通道开放中' : '已过截止时间（作品已锁定）'}
                        </span>
                      </div>

                      {canConfigureFinalDeadline ? (
                        <div className="flex items-center gap-2">
                          {!isEditingTab5Deadline ? (
                            <button
                              type="button"
                              onClick={() => {
                                setTab5ModifyDeadlineDraft({
                                  configId: activeConfig.id,
                                  value: savedModifyDeadline,
                                });
                                setTab5DeadlineError(null);
                                setIsEditingTab5Deadline(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>编辑</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={handleSaveFinalModifyDeadline}
                                className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                              >
                                保存
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsEditingTab5Deadline(false);
                                  setTab5ModifyDeadlineDraft(null);
                                  setTab5DeadlineError(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
                              >
                                取消
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          仅超级管理员或秘书处管理员可调整作品修改截止时间
                        </span>
                      )}
                    </div>
                    {tab5DeadlineError && (
                      <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{tab5DeadlineError}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      前台晋级决赛队伍的队长可在该截止时间前通过【我的报名 → 补充修改】重新上传或调整 4 类作品附件（作品名称、作品简介及核心创新点已锁定不可修改）；截止后将自动锁定。
                    </div>
                  </div>
                );
              })()}

              {/* 筛选与导出操作区（排版对齐防护赛最终参赛队伍清单） */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      所属院校
                    </label>
                    <SearchableSchoolSelect
                      value={finalRosterSchoolFilter}
                      onChange={(val) => {
                        setFinalRosterSchoolFilter(val);
                        setSelectedFinalistIds([]);
                      }}
                      options={availableFinalistSchools}
                      allLabel="全部所属院校"
                      placeholder="搜索所属院校..."
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      关键字（队伍名称 / 作品名称 / 队长 / 所属院校）
                    </label>
                    <input
                      type="text"
                      value={finalRosterKeyword}
                      onChange={(e) => setFinalRosterKeyword(e.target.value)}
                      placeholder="输入队伍名称、作品名称或队长姓名..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportFinalistExcel}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>
                        导出晋级决赛队伍清单
                        {selectedFinalistIds.length > 0
                          ? `（已选 ${selectedFinalistIds.length} 队）`
                          : ''}
                      </span>
                    </button>

                    {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
                      <button
                        type="button"
                        onClick={() => setWorksStatsWindowOpen(true)}
                        className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4" />
                        <span>报名统计</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={
                        !(activeConfig.enablePrelimReview ?? true) ||
                        selectedFinalistIds.length === 0
                      }
                      title={
                        !(activeConfig.enablePrelimReview ?? true)
                          ? '初赛评审开关处于关闭状态，无法移除晋级决赛队伍'
                          : undefined
                      }
                      onClick={() => {
                        if (!(activeConfig.enablePrelimReview ?? true)) return;
                        setConfirmRemoveFinalistsModal(true);
                      }}
                      className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-red-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      {!(activeConfig.enablePrelimReview ?? true) ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                      <span>
                        移除
                        {selectedFinalistIds.length > 0
                          ? `（已选 ${selectedFinalistIds.length} 队）`
                          : ''}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setFinalRosterSchoolFilter('all');
                      setFinalRosterKeyword('');
                      setSelectedFinalistIds([]);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>重置</span>
                  </button>
                </div>
              </div>

              {/* 晋级进决赛队伍清单表格 */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                        <th className="py-3.5 pl-4 pr-2 w-10">
                          <button
                            type="button"
                            onClick={() => {
                              const allSelected =
                                filteredFinalistTeams.length > 0 &&
                                filteredFinalistTeams.every((t) =>
                                  selectedFinalistIds.includes(t.id)
                                );
                              if (allSelected) {
                                setSelectedFinalistIds([]);
                              } else {
                                setSelectedFinalistIds(filteredFinalistTeams.map((t) => t.id));
                              }
                            }}
                            className="text-slate-500 hover:text-[#0284C7] cursor-pointer flex items-center"
                            title="全选 / 取消全选"
                          >
                            {filteredFinalistTeams.length > 0 &&
                            filteredFinalistTeams.every((t) =>
                              selectedFinalistIds.includes(t.id)
                            ) ? (
                              <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍LOGO / 队伍名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">所属院校 / 所在地 / 赛区</th>
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称 / 赛道方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队长 / 队伍人数</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">初赛得分</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">晋级时间</th>
                        <th className="py-3.5 px-5 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs bg-white">
                      {filteredFinalistTeams.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            当前暂无已晋级全国总决赛的队伍，请先在【初赛评审与选拔】发布决赛名单
                          </td>
                        </tr>
                      ) : (
                        filteredFinalistTeams.map((team) => {
                          const isChecked = selectedFinalistIds.includes(team.id);
                          const locAndDiv = resolveUniversityLocationAndDivision(
                            team.university,
                            institutions,
                            divisions
                          );
                          const prelimRev = computeExpertReviewSummary(team.prelimAssignedExperts);
                          const contestantCount =
                            1 + team.members.filter((m) => m.role === 'member').length;
                          const advisorCount = team.members.filter((m) => m.role === 'advisor').length;

                          return (
                            <tr
                              key={team.id}
                              className={`hover:bg-emerald-50/30 transition-colors ${
                                isChecked ? 'bg-emerald-50/40' : ''
                              }`}
                            >
                              <td className="py-4 pl-4 pr-2 align-middle">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedFinalistIds((prev) =>
                                      prev.includes(team.id)
                                        ? prev.filter((id) => id !== team.id)
                                        : [...prev, team.id]
                                    )
                                  }
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                >
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>

                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <div className="flex items-center gap-3">
                                  <TeamLogoAvatar
                                    logo={team.teamLogo}
                                    teamName={team.teamName}
                                    size="sm"
                                  />
                                  <div>
                                    <div className="font-extrabold text-slate-900">
                                      {team.teamName}
                                    </div>
                                    <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                      已晋级决赛
                                    </span>
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <div className="font-bold text-[#0369A1]">{team.university}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {locAndDiv.locationText} ·{' '}
                                  <span className="font-bold text-slate-700">
                                    {locAndDiv.divisionName}
                                  </span>
                                </div>
                              </td>

                              <td className="py-4 px-4 align-middle max-w-xs">
                                <div className="font-bold text-slate-900 line-clamp-2">
                                  {team.workTitle}
                                </div>
                                <div className="text-[11px] text-indigo-700 font-semibold mt-0.5">
                                  {formatWorksTrackLabel(team)}
                                </div>
                                {(() => {
                                  const latestVer = getLatestWorksVersion(team);
                                  if (!latestVer) return null;
                                  return (
                                    <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                                      {latestVer.version} · {latestVer.submissionCode || '—'}
                                    </div>
                                  );
                                })()}
                              </td>

                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <div className="font-bold text-slate-900">{team.captainName}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                                  队员 {contestantCount} 人
                                  {advisorCount > 0 ? ` · 指导教师 ${advisorCount} 人` : ''}
                                </div>
                              </td>

                              <td className="py-4 px-4 align-middle whitespace-nowrap font-mono-num font-extrabold text-[#0284C7]">
                                {prelimRev.averageScore !== null
                                  ? `${prelimRev.averageScore} 分`
                                  : '-'}
                              </td>

                              <td className="py-4 px-4 align-middle whitespace-nowrap font-mono-num text-slate-600">
                                {team.secretariatAuditedAt || team.updatedAt}
                              </td>

                              <td className="py-4 px-5 align-middle text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingWorkTeamMode('standard');
                                      setViewingWorkTeam(team);
                                    }}
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 text-slate-700 hover:text-[#0284C7] font-bold cursor-pointer"
                                  >
                                    查看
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
            </div>
          )}
        </div>

        {/* 整页作品详情已在 workbench 顶部接管渲染，此处无需再弹出小窗 */}

        {/* ================== 业务台弹窗 2：高校驳回作品 ================== */}
        {rejectModalTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
                <span>驳回作品申报（{rejectModalTeam.teamName}）</span>
                <button
                  type="button"
                  onClick={() => setRejectModalTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <label className="block text-xs font-bold text-slate-700">
                  驳回修改意见 <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  placeholder="请填写明确驳回原因，队员端将实时展示并允许修改重提..."
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:border-red-500 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRejectModalTeam(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={!rejectReasonInput.trim()}
                    onClick={handleConfirmSchoolRejectWork}
                    className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg cursor-pointer"
                  >
                    确认驳回
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 2B：Tab 1 报名资格批量审核弹窗 ================== */}
        {tab1BatchAuditModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 text-slate-900 font-extrabold text-sm flex items-center justify-between">
                <span>
                  批量审核作品赛报名资格（共 {tab1BatchAuditModal.teamIds.length} 支队伍）
                </span>
                <button
                  type="button"
                  onClick={() => setTab1BatchAuditModal(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                {tab1BatchAuditError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                    {tab1BatchAuditError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTab1BatchAuditError(null);
                      setTab1BatchAuditModal({
                        ...tab1BatchAuditModal,
                        decision: 'approve',
                      });
                    }}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      tab1BatchAuditModal.decision === 'approve'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>批量审核通过</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab1BatchAuditError(null);
                      setTab1BatchAuditModal({
                        ...tab1BatchAuditModal,
                        decision: 'reject',
                      });
                    }}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      tab1BatchAuditModal.decision === 'reject'
                        ? 'bg-red-50 border-red-500 text-red-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span>批量驳回重改</span>
                  </button>
                </div>

                {tab1BatchAuditModal.decision === 'approve' ? (
                  <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                    <strong>批量审核通过后：</strong>所选 {tab1BatchAuditModal.teamIds.length}{' '}
                    支待审队伍将正式通过报名资格审核，状态流转至
                    <strong>「校内评审中」</strong>，可在【校内选拔与申报】分配校内专家评审或申报晋级。
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-slate-700">
                      统一驳回修改意见 <span className="text-red-500">*（必填）</span>
                    </label>
                    <textarea
                      rows={3}
                      value={tab1BatchRejectReason}
                      onChange={(e) => setTab1BatchRejectReason(e.target.value)}
                      placeholder="请填写明确驳回原因，所选队伍队长端将实时展示并允许修改重提..."
                      className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-red-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTab1BatchAuditModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmTab1BatchAudit}
                    className={`px-5 py-2 rounded-lg text-white text-xs font-bold cursor-pointer ${
                      tab1BatchAuditModal.decision === 'approve'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    确认提交批量审核
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 4：高校【申报晋级队伍】（宽屏双栏穿梭 + 左侧分页表格 + 两赛道独立排名） ================== */}
        {showPromoDeclareModal && (() => {
          const targetUniv = promoDeclareUniv;
          const existingPromoBatch =
            eventBatches.find((b) => b.university === targetUniv && b.status !== 'approved') || null;
          const promoEligiblePool = sortWorksTeamsForSelection(
            eligiblePromoTeams.filter((t) => t.university === targetUniv),
            'school'
          );
          const hasTargetSchoolScores =
            Boolean(activeConfig.enableSchoolReview) &&
            promoEligiblePool.some(
              (t) => computeExpertReviewSummary(t.schoolAssignedExperts).averageScore !== null
            );
          const leftPoolTeamsAll = promoEligiblePool.filter(
            (t) => !promoCheckedIds.includes(t.id)
          );
          const leftSearchKw = promoLeftSearch.trim().toLowerCase();
          const leftPoolTeamsFiltered = leftPoolTeamsAll.filter((t) => {
            if (promoLeftDirFilter !== 'all') {
              if (promoLeftDirFilter === '自由作品赛' && t.trackType !== '自由作品赛') return false;
              if (
                promoLeftDirFilter === '命题挑战赛' &&
                t.trackType !== '命题挑战赛'
              ) {
                return false;
              }
              if (
                promoLeftDirFilter !== '自由作品赛' &&
                promoLeftDirFilter !== '命题挑战赛' &&
                t.propositionDirection !== promoLeftDirFilter
              ) {
                return false;
              }
            }
            if (leftSearchKw) {
              const hit =
                t.teamName.toLowerCase().includes(leftSearchKw) ||
                t.workTitle.toLowerCase().includes(leftSearchKw) ||
                t.captainName.toLowerCase().includes(leftSearchKw) ||
                t.university.toLowerCase().includes(leftSearchKw);
              if (!hit) return false;
            }
            return true;
          });
          const promoTotalPages = Math.max(
            1,
            Math.ceil(leftPoolTeamsFiltered.length / promoLeftPageSize)
          );
          const safePromoPage = Math.min(promoLeftPage, promoTotalPages);
          const pagedLeftPoolTeams = leftPoolTeamsFiltered.slice(
            (safePromoPage - 1) * promoLeftPageSize,
            safePromoPage * promoLeftPageSize
          );
          const isAllCurrentPromoPageChecked =
            pagedLeftPoolTeams.length > 0 &&
            pagedLeftPoolTeams.every((t) => promoLeftCheckedIds.includes(t.id));

          const rightSelectedTeams = promoCheckedIds
            .map(
              (id) =>
                promoEligiblePool.find((t) => t.id === id) ||
                worksTeams.find((t) => t.id === id)
            )
            .filter((t): t is WorksTeamRecord => Boolean(t));

          // 校内选拔阶段：自由作品赛与命题挑战赛两赛道分开独立计算排名（所有命题方向合并计算）
          const groupKeysOrder = ['自由作品赛', '命题挑战赛'];
          const groupMap = new Map<string, WorksTeamRecord[]>();
          rightSelectedTeams.forEach((t) => {
            const k = getSchoolStagePoolKey(t);
            const list = groupMap.get(k) || [];
            list.push(t);
            groupMap.set(k, list);
          });
          const orderedGroupEntries = [
            ...groupKeysOrder
              .filter((k) => groupMap.has(k))
              .map((k) => [k, groupMap.get(k)!] as [string, WorksTeamRecord[]]),
            ...Array.from(groupMap.entries()).filter(
              ([k]) => !groupKeysOrder.includes(k)
            ),
          ];

          return (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-[96vw] xl:max-w-[1400px] w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                  <div>
                    <div className="text-[11px] text-sky-100">
                      校赛晋级推荐申报（自由作品赛与命题挑战赛分开独立计算校内排名，命题挑战赛各方向合并排名）
                    </div>
                    <h3 className="text-base font-extrabold mt-0.5">
                      申报晋级队伍 · {targetUniv}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPromoDeclareModal(false)}
                    className="text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
                  {existingPromoBatch &&
                    (existingPromoBatch.status === 'rejected' ||
                      existingPromoBatch.status === 'withdrawn') && (
                      <div
                        className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                          existingPromoBatch.status === 'rejected'
                            ? 'bg-red-50 border-red-200 text-red-800'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="font-extrabold">
                            {existingPromoBatch.status === 'rejected'
                              ? '秘书处复核驳回重报（已自动回显上次勾选队伍、校内排名及证明材料）：'
                              : '撤回后重新编辑（已自动回显原勾选队伍、校内排名及已上传证明材料）：'}
                          </div>
                          {existingPromoBatch.rejectReason && (
                            <div>驳回原因：{existingPromoBatch.rejectReason}</div>
                          )}
                        </div>
                      </div>
                    )}

                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-bold text-[#0369A1]">
                      {hasTargetSchoolScores
                        ? '检测到校赛评分结果，已按分数由高到低排序（未完成评分与未分配排后，按比例向上取整且每赛道至少 1 队）：'
                        : '当前暂无校赛打分记录，已按默认排序自动选入全部待选队伍，您可直接补充证明材料或切换手动调序：'}
                    </span>
                    <div className="inline-flex bg-white p-1 rounded-lg border border-sky-200">
                      <button
                        type="button"
                        onClick={() => {
                          setPromoSelectMode('auto');
                          setPromoCheckedIds(
                            hasTargetSchoolScores
                              ? computeGroupedAutoSelectedIds(
                                  promoEligiblePool,
                                  'school',
                                  getSchoolStagePoolKey,
                                  ['自由作品赛', '命题挑战赛'],
                                  activeConfig.schoolPromoMode,
                                  activeConfig.schoolPromoValue
                                )
                              : promoEligiblePool.map((t) => t.id)
                          );
                          setPromoLeftCheckedIds([]);
                          setPromoLeftPage(1);
                        }}
                        className={`px-3 py-1 rounded-md font-bold cursor-pointer ${
                          promoSelectMode === 'auto'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        按得分自动选入（
                        {activeConfig.schoolPromoMode === 'ratio'
                          ? `前 ${activeConfig.schoolPromoValue}%`
                          : `最多 ${activeConfig.schoolPromoValue} 队`}
                        ）
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromoSelectMode('manual')}
                        className={`px-3 py-1 rounded-md font-bold cursor-pointer ${
                          promoSelectMode === 'manual'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        手动调序
                      </button>
                    </div>
                  </div>

                  {/* 左右双栏穿梭区 */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    {/* 左侧待选池：横向多列表格 + 筛选 + 分页 */}
                    <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col h-[520px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                            左侧：待选池（校内审核已通过）
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            待选 {leftPoolTeamsAll.length} 支 · 未选入右侧将标记为“未晋级初赛”
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={promoLeftCheckedIds.length === 0}
                          onClick={() => {
                            setPromoSelectMode('manual');
                            setPromoCheckedIds((prev) => [
                              ...prev,
                              ...promoLeftCheckedIds.filter((id) => !prev.includes(id)),
                            ]);
                            setPromoLeftCheckedIds([]);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold cursor-pointer shrink-0"
                        >
                          加入右侧晋级名单 ({promoLeftCheckedIds.length}) &rarr;
                        </button>
                      </div>

                      {/* 搜索与方向筛选条 */}
                      <div className="py-2.5 flex flex-wrap items-center gap-2 border-b border-slate-200/70">
                        <div className="relative flex-1 min-w-[180px]">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={promoLeftSearch}
                            onChange={(e) => {
                              setPromoLeftSearch(e.target.value);
                              setPromoLeftPage(1);
                            }}
                            placeholder="搜索队伍名称、作品名称或队长..."
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
                          />
                        </div>
                        <select
                          value={promoLeftDirFilter}
                          onChange={(e) => {
                            setPromoLeftDirFilter(e.target.value);
                            setPromoLeftPage(1);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                        >
                          <option value="all">全部赛道/方向</option>
                          <option value="自由作品赛">自由作品赛</option>
                          <option value="命题挑战赛">命题挑战赛（全部方向）</option>
                          {(activeConfig.propositionDirections &&
                          activeConfig.propositionDirections.length > 0
                            ? activeConfig.propositionDirections
                            : WORKS_PROPOSITION_DIRECTIONS
                          ).map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 表格主体 */}
                      <div className="flex-1 overflow-auto bg-white rounded-xl border border-slate-200 mt-2.5">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                            <tr>
                              <th className="py-2.5 pl-3 pr-2 w-9">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const pageIds = pagedLeftPoolTeams.map((t) => t.id);
                                    if (isAllCurrentPromoPageChecked) {
                                      setPromoLeftCheckedIds((prev) =>
                                        prev.filter((id) => !pageIds.includes(id))
                                      );
                                    } else {
                                      setPromoLeftCheckedIds((prev) =>
                                        Array.from(new Set([...prev, ...pageIds]))
                                      );
                                    }
                                  }}
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                  title="全选/取消本页"
                                >
                                  {isAllCurrentPromoPageChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">队伍名称</th>
                              <th className="py-2.5 px-2.5 min-w-[160px]">作品名称</th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">赛道 / 方向</th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">校赛得分</th>
                              <th className="py-2.5 px-2.5 text-right whitespace-nowrap">操作</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {pagedLeftPoolTeams.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-12 text-center text-slate-400">
                                  {leftPoolTeamsAll.length === 0
                                    ? '暂无更多待选队伍'
                                    : '暂无符合搜索或方向筛选条件的待选队伍'}
                                </td>
                              </tr>
                            ) : (
                              pagedLeftPoolTeams.map((t) => {
                                const schoolRev = computeExpertReviewSummary(
                                  t.schoolAssignedExperts
                                );
                                const avg = schoolRev.averageScore;
                                const isChecked = promoLeftCheckedIds.includes(t.id);
                                return (
                                  <tr
                                    key={t.id}
                                    className={
                                      isChecked ? 'bg-sky-50/50' : 'hover:bg-slate-50/80'
                                    }
                                  >
                                    <td className="py-2.5 pl-3 pr-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPromoLeftCheckedIds((prev) =>
                                            prev.includes(t.id)
                                              ? prev.filter((id) => id !== t.id)
                                              : [...prev, t.id]
                                          )
                                        }
                                        className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                      >
                                        {isChecked ? (
                                          <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                        ) : (
                                          <Square className="w-4 h-4" />
                                        )}
                                      </button>
                                    </td>
                                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                                      <div className="font-extrabold text-slate-900">
                                        {t.teamName}
                                      </div>
                                      <div className="text-[11px] text-slate-400">
                                        队长：{t.captainName}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-2.5 font-semibold text-slate-700 max-w-[220px]">
                                      <div className="line-clamp-2">{t.workTitle}</div>
                                    </td>
                                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                                        {getWorksTrackGroupKey(t)}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-2.5 font-mono-num whitespace-nowrap">
                                      {avg !== null ? (
                                        <span className="font-bold text-[#0284C7]">{avg} 分</span>
                                      ) : schoolRev.assignedCount === 0 ? (
                                        <span className="text-slate-400 font-semibold">未分配</span>
                                      ) : (
                                        <span className="text-slate-400 font-semibold">未评分</span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPromoSelectMode('manual');
                                          setPromoCheckedIds((prev) =>
                                            prev.includes(t.id) ? prev : [...prev, t.id]
                                          );
                                          setPromoLeftCheckedIds((prev) =>
                                            prev.filter((id) => id !== t.id)
                                          );
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 font-bold cursor-pointer transition-colors"
                                      >
                                        选入 &rarr;
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* 左侧分页面脚 */}
                      <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <div>
                          共 <strong>{leftPoolTeamsFiltered.length}</strong> 支待选（第{' '}
                          <span className="font-mono-num font-bold">{safePromoPage}</span> /{' '}
                          <span className="font-mono-num">{promoTotalPages}</span> 页）
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={promoLeftPageSize}
                            onChange={(e) => {
                              setPromoLeftPageSize(Number(e.target.value) as 10 | 20 | 50);
                              setPromoLeftPage(1);
                            }}
                            className="px-2 py-1 bg-white border border-slate-200 rounded-md font-semibold text-slate-700 cursor-pointer"
                          >
                            <option value={10}>10 条/页</option>
                            <option value={20}>20 条/页</option>
                            <option value={50}>50 条/页</option>
                          </select>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={safePromoPage <= 1}
                              onClick={() => setPromoLeftPage((p) => Math.max(1, p - 1))}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer disabled:cursor-not-allowed"
                            >
                              上一页
                            </button>
                            <button
                              type="button"
                              disabled={safePromoPage >= promoTotalPages}
                              onClick={() =>
                                setPromoLeftPage((p) => Math.min(promoTotalPages, p + 1))
                              }
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer disabled:cursor-not-allowed"
                            >
                              下一页
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 右侧：按赛道/命题方向分组独立排序 */}
                    <div className="xl:col-span-5 rounded-2xl border border-sky-200 bg-sky-50/30 p-4 flex flex-col h-[520px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <span>右侧：已选晋级名单（自由作品赛 / 命题挑战赛独立排名）</span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold bg-[#0284C7] text-white">
                              已选 {rightSelectedTeams.length} 支
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            自由作品赛与命题挑战赛各自内部从 <strong>1, 2, 3...</strong> 编号排序
                          </div>
                        </div>
                        {rightSelectedTeams.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPromoSelectMode('manual');
                              setPromoCheckedIds([]);
                            }}
                            className="font-bold text-slate-500 hover:text-red-600 cursor-pointer"
                          >
                            清空已选
                          </button>
                        )}
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 pt-2.5 pr-1">
                        {rightSelectedTeams.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center px-4 space-y-1">
                            <Trophy className="w-7 h-7 text-slate-300 stroke-[1.5]" />
                            <div>请从左侧待选池添加本校晋级队伍</div>
                          </div>
                        ) : (
                          orderedGroupEntries.map(([groupName, groupTeams]) => {
                            const groupIds = groupTeams.map((gt) => gt.id);
                            return (
                              <div
                                key={groupName}
                                className="rounded-xl border border-sky-200/80 bg-white/90 p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                  <span className="font-extrabold text-[#0369A1]">
                                    {groupName}
                                  </span>
                                  <span className="text-[11px] font-mono-num text-slate-500">
                                    组内共 {groupTeams.length} 支
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {groupTeams.map((t, gIdx) => {
                                    const avg = computeExpertReviewSummary(
                                      t.schoolAssignedExperts
                                    ).averageScore;
                                    const rankNum = gIdx + 1;
                                    return (
                                      <div
                                        key={t.id}
                                        className="p-2.5 rounded-xl border border-slate-200 bg-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                          <span
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold font-mono-num shrink-0 ${
                                              rankNum === 1
                                                ? 'bg-amber-500 text-white'
                                                : rankNum === 2
                                                ? 'bg-sky-600 text-white'
                                                : 'bg-emerald-600 text-white'
                                            }`}
                                          >
                                            校内第 {rankNum} 名
                                          </span>
                                          <div className="min-w-0">
                                            <div className="font-extrabold text-slate-900 truncate">
                                              {t.teamName}
                                              <span className="ml-2 font-mono-num text-[#0284C7]">
                                                {avg !== null ? `${avg}分` : ''}
                                              </span>
                                            </div>
                                            <div className="text-[11px] text-slate-500 truncate">
                                              {t.workTitle}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          <span className="text-[11px] text-slate-500">设排名:</span>
                                          <input
                                            type="number"
                                            min={1}
                                            max={groupTeams.length}
                                            value={rankNum}
                                            onChange={(e) => {
                                              const val = parseInt(e.target.value, 10);
                                              if (!Number.isNaN(val)) {
                                                setPromoSelectMode('manual');
                                                setPromoCheckedIds((prev) =>
                                                  moveOrderedIdWithinGroup(
                                                    prev,
                                                    groupIds,
                                                    t.id,
                                                    val - 1
                                                  )
                                                );
                                              }
                                            }}
                                            className="w-11 px-1 py-0.5 text-center font-mono-num font-bold border border-slate-300 rounded bg-slate-50 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                                          />
                                          <button
                                            type="button"
                                            disabled={gIdx === 0}
                                            onClick={() => {
                                              setPromoSelectMode('manual');
                                              setPromoCheckedIds((prev) =>
                                                moveOrderedIdWithinGroup(
                                                  prev,
                                                  groupIds,
                                                  t.id,
                                                  gIdx - 1
                                                )
                                              );
                                            }}
                                            className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                            title="组内上移"
                                          >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={gIdx === groupTeams.length - 1}
                                            onClick={() => {
                                              setPromoSelectMode('manual');
                                              setPromoCheckedIds((prev) =>
                                                moveOrderedIdWithinGroup(
                                                  prev,
                                                  groupIds,
                                                  t.id,
                                                  gIdx + 1
                                                )
                                              );
                                            }}
                                            className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                            title="组内下移"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setPromoSelectMode('manual');
                                              setPromoCheckedIds((prev) =>
                                                prev.filter((id) => id !== t.id)
                                              );
                                            }}
                                            className="px-2 py-0.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer"
                                          >
                                            移除
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 必传：【校赛成绩单/证明材料】 */}
                  <div className="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-extrabold text-slate-800">
                        上传【校赛成绩单 / 证明材料】 <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => promoFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-300 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>选择文件</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPromoProofFile({
                              name: `${targetUniv}_2026作品赛校赛成绩单及公章证明.pdf`,
                              size: '2.6 MB',
                              ext: 'pdf',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-[#0284C7] font-bold cursor-pointer"
                        >
                          [演示] 一键填入盖章件
                        </button>
                      </div>
                      <input
                        ref={promoFileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setPromoProofFile({
                              name: f.name,
                              size: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
                              fileUrl: URL.createObjectURL(f),
                              ext: resolveAttachmentExt(f.name),
                            });
                          }
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </div>
                    {promoProofFile ? (
                      <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            handlePreviewAttachment({
                              name: promoProofFile.name,
                              ext: promoProofFile.ext,
                              sizeLabel: promoProofFile.size,
                              fileUrl: promoProofFile.fileUrl,
                              university: targetUniv,
                              teamName: rightSelectedTeams.map((t) => t.teamName).join('、'),
                              slotLabel: '校赛成绩单及公章证明',
                              kind: 'proof_document',
                              extraLines: rightSelectedTeams.map(
                                (t, i) =>
                                  `校内第 ${i + 1} 名：${t.teamName} —— 《${t.workTitle}》（${getWorksTrackGroupKey(t)}）`
                              ),
                            })
                          }
                          className="truncate text-left hover:underline cursor-pointer"
                        >
                          已上传：{promoProofFile.name}（{promoProofFile.size}）
                        </button>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {isPreviewableAttachment(promoProofFile.name, promoProofFile.ext) && (
                            <button
                              type="button"
                              onClick={() =>
                                handlePreviewAttachment({
                                  name: promoProofFile.name,
                                  ext: promoProofFile.ext,
                                  sizeLabel: promoProofFile.size,
                                  fileUrl: promoProofFile.fileUrl,
                                  university: targetUniv,
                                  teamName: rightSelectedTeams.map((t) => t.teamName).join('、'),
                                  slotLabel: '校赛成绩单及公章证明',
                                  kind: 'proof_document',
                                  extraLines: rightSelectedTeams.map(
                                    (t, i) =>
                                      `校内第 ${i + 1} 名：${t.teamName} —— 《${t.workTitle}》（${getWorksTrackGroupKey(t)}）`
                                  ),
                                })
                              }
                              className="px-2.5 py-0.5 rounded bg-white hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              {getAttachmentPreviewCategory(promoProofFile.name, promoProofFile.ext) ===
                              'document' ? (
                                <ExternalLink className="w-3 h-3" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                              <span>预览</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPromoProofFile(null)}
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            移除
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">
                        必须上传加盖院系/教务公章的校赛成绩单或推荐证明扫描件，方可提交至秘书处初审。
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold text-slate-600">
                    已选晋级队伍：<strong className="text-[#0284C7]">{promoCheckedIds.length}</strong> 支
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPromoDeclareModal(false)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      disabled={promoCheckedIds.length === 0 || !promoProofFile}
                      onClick={handleSubmitSchoolPromotion}
                      className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed"
                    >
                      提交至秘书处初审
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================== 业务台弹窗 5：秘书处晋级名单复核（支持单批与多高校批量审核） ================== */}
        {secBatchAuditModal && (() => {
          const batches = secBatchAuditModal.batches;
          const isMulti = batches.length > 1;
          const totalTeamCount = batches.reduce((sum, b) => sum + b.teamIds.length, 0);
          const univTitle = isMulti
            ? `${batches.length} 所高校（${batches.map((b) => b.university).join('、')}）`
            : `【${batches[0]?.university}】`;
          return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 text-slate-900 font-extrabold text-sm flex items-center justify-between gap-2">
                <span className="truncate">
                  秘书处{isMulti ? '批量' : ''}复核 —— {univTitle}晋级名单（共 {totalTeamCount} 支队伍）
                </span>
                <button
                  type="button"
                  onClick={() => setSecBatchAuditModal(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {secBatchAuditError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                    {secBatchAuditError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSecBatchAuditError(null);
                      setSecBatchAuditModal({ ...secBatchAuditModal, decision: 'approve' });
                    }}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      secBatchAuditModal.decision === 'approve'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{isMulti ? '批量通过所选名单' : '审核通过整批名单'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecBatchAuditError(null);
                      setSecBatchAuditModal({ ...secBatchAuditModal, decision: 'reject' });
                    }}
                    className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      secBatchAuditModal.decision === 'reject'
                        ? 'bg-red-50 border-red-500 text-red-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span>{isMulti ? '批量驳回重报' : '驳回高校重报'}</span>
                  </button>
                </div>

                {secBatchAuditModal.decision === 'approve' ? (
                  <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                    <strong>秘书处复核通过后：</strong>
                    {univTitle}提报的 {totalTeamCount} 支队伍将正式进入
                    <strong>“初赛评审中”</strong>，自动纳入{' '}
                    <strong>【初赛评审与选拔】</strong>环节，同时前台个人中心与高校跟踪台同步更新！
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                      <strong>打回高校重报机制：</strong>驳回后将直接退回给
                      {univTitle}高校管理员重新调整晋级排名或补充校赛证明材料后重新提交（前台队长无需改动报名表）。
                    </div>
                    <label className="block text-xs font-bold text-slate-700">
                      填写驳回原因 <span className="text-red-500">*（必填）</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400">快捷原因：</span>
                      {[
                        '校赛成绩单缺少教务处或学院公章，请补充盖章扫描件后重新提报',
                        '上传的证明材料模糊，无法核对各赛道晋级排名与成绩明细',
                        '晋级推荐名单与成绩单排名顺序或数量规则不一致，请核对后重新提报',
                      ].map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          onClick={() => setSecBatchRejectReason(phrase)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 cursor-pointer"
                        >
                          {phrase.slice(0, 14)}...
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={3}
                      value={secBatchRejectReason}
                      onChange={(e) => setSecBatchRejectReason(e.target.value)}
                      placeholder="请输入具体驳回原因（如：公章不清晰、晋级名额与成绩单不一致等）..."
                      className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSecBatchAuditModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSecretariatWorksBatchAudit}
                    className={`px-6 py-2 rounded-lg text-white text-xs font-bold cursor-pointer ${
                      secBatchAuditModal.decision === 'approve'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    确认提交复核结论
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* ================== 业务台弹窗 5B：晋级名单初审 - 查看某高校晋级队伍明细（排版对齐防护赛） ================== */}
        {viewingBatchModal && (() => {
          const batchTeams = worksTeams.filter((t) => viewingBatchModal.teamIds.includes(t.id));
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                  <div>
                    <div className="text-[11px] text-sky-100">
                      高校晋级申报批次明细 · 申报人：{viewingBatchModal.submittedBy}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold mt-0.5">
                      {viewingBatchModal.university} — 已申报 {batchTeams.length} 支晋级队伍
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingBatchModal(null)}
                    className="text-white/80 hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
                  {/* 申报概览 */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div>
                        <span className="text-slate-500">所属院校：</span>
                        <strong className="text-slate-900">{viewingBatchModal.university}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">申报人 / 申报时间：</span>
                        <span className="font-mono-num text-slate-700">
                          {viewingBatchModal.submittedBy} · {viewingBatchModal.submittedAt}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 font-semibold">秘书处审核：</span>
                      <AuditStageBadgeWithTooltip
                        status={
                          viewingBatchModal.status === 'pending'
                            ? 'pending'
                            : viewingBatchModal.status === 'approved'
                            ? 'approved'
                            : 'rejected'
                        }
                        rejectReason={viewingBatchModal.rejectReason}
                        stage="secretariat"
                        stageLabel="秘书处审核"
                      />
                    </div>
                  </div>

                  {/* 晋级队伍明细表（第一列校内排名） */}
                  <div className="space-y-2">
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      一、高校校赛选拔排名与晋级队伍明细（共 {batchTeams.length} 支）
                    </h4>
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                            <th className="py-3 px-4 whitespace-nowrap">校内排名</th>
                            <th className="py-3 px-4 whitespace-nowrap">队伍名称</th>
                            <th className="py-3 px-4">作品名称</th>
                            <th className="py-3 px-4 whitespace-nowrap">赛道与方向</th>
                            <th className="py-3 px-4 whitespace-nowrap">校赛得分</th>
                            <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {batchTeams.map((t, idx) => {
                            const sSum = computeExpertReviewSummary(t.schoolAssignedExperts);
                            const rank = t.schoolRank ?? idx + 1;
                            return (
                              <tr key={t.id} className="hover:bg-sky-50/30">
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-extrabold font-mono-num">
                                    第 {rank} 名
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                                  <div>{t.teamName}</div>
                                  <div className="text-[11px] font-normal text-slate-400">
                                    队长：{t.captainName}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-700">
                                  {t.workTitle}
                                </td>
                                <td className="py-3 px-4 text-indigo-700 font-semibold whitespace-nowrap">
                                  {formatWorksTrackLabel(t)}
                                </td>
                                <td className="py-3 px-4 font-mono-num font-extrabold text-[#0369A1] whitespace-nowrap">
                                  {sSum.averageScore !== null ? `${sSum.averageScore} 分` : '-'}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingBatchModal(null);
                                      setViewingWorkTeamMode('standard');
                                      setViewingWorkTeam(t);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    查看
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 二、证明材料 */}
                  <div className="space-y-2">
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      二、校赛成绩单与证明材料
                    </h4>
                    {(() => {
                      const batchProofMeta: PreviewableAttachmentMeta = {
                        name: viewingBatchModal.proofFileName,
                        sizeLabel: viewingBatchModal.proofFileSize,
                        uploadedAt: viewingBatchModal.submittedAt,
                        fileUrl: viewingBatchModal.proofFileUrl,
                        university: viewingBatchModal.university,
                        teamName: batchTeams.map((bt) => bt.teamName).join('、'),
                        slotLabel: '校赛成绩单及晋级公章证明',
                        kind: 'proof_document',
                        extraLines: batchTeams.map(
                          (bt, i) =>
                            `第 ${bt.schoolRank ?? i + 1} 名：${bt.teamName} —— 《${bt.workTitle}》（${formatWorksTrackLabel(bt)}）`
                        ),
                      };
                      const proofCategory = getAttachmentPreviewCategory(
                        viewingBatchModal.proofFileName
                      );
                      const canPreviewProof = proofCategory !== 'unsupported';
                      const isProofDoc = proofCategory === 'document';
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <Paperclip className="w-4 h-4 text-[#0284C7] shrink-0" />
                            {canPreviewProof ? (
                              <button
                                type="button"
                                onClick={() => handlePreviewAttachment(batchProofMeta)}
                                title={isProofDoc ? '点击在新窗口预览' : '点击打开弹窗预览'}
                                className="font-bold text-slate-800 hover:text-[#0284C7] hover:underline truncate text-left cursor-pointer"
                              >
                                {viewingBatchModal.proofFileName}
                              </button>
                            ) : (
                              <span className="font-bold text-slate-700 truncate">
                                {viewingBatchModal.proofFileName}
                              </span>
                            )}
                            <span className="text-slate-400 font-mono-num shrink-0">
                              ({viewingBatchModal.proofFileSize})
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-slate-500 font-mono-num mr-1">
                              申报时间：{viewingBatchModal.submittedAt}
                            </span>
                            {canPreviewProof && (
                              <button
                                type="button"
                                onClick={() => handlePreviewAttachment(batchProofMeta)}
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                {isProofDoc ? (
                                  <ExternalLink className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                                <span>预览</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownloadPreviewMeta(batchProofMeta)}
                              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>下载</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingBatchModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    关闭
                  </button>
                  {viewingBatchModal.status === 'pending' && (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={!(activeConfig.enablePrelimReview ?? true)}
                        title={
                          !(activeConfig.enablePrelimReview ?? true)
                            ? '初赛评审开关处于关闭状态，仅可查看详情'
                            : undefined
                        }
                        onClick={() => {
                          if (!(activeConfig.enablePrelimReview ?? true)) return;
                          const target = viewingBatchModal;
                          setViewingBatchModal(null);
                          setSecBatchAuditError(null);
                          setSecBatchRejectReason('');
                          setSecBatchAuditModal({ batches: [target], decision: 'reject' });
                        }}
                        className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        驳回名单
                      </button>
                      <button
                        type="button"
                        disabled={!(activeConfig.enablePrelimReview ?? true)}
                        title={
                          !(activeConfig.enablePrelimReview ?? true)
                            ? '初赛评审开关处于关闭状态，仅可查看详情'
                            : undefined
                        }
                        onClick={() => {
                          if (!(activeConfig.enablePrelimReview ?? true)) return;
                          const target = viewingBatchModal;
                          setViewingBatchModal(null);
                          setSecBatchAuditError(null);
                          setSecBatchRejectReason('');
                          setSecBatchAuditModal({ batches: [target], decision: 'approve' });
                        }}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed shadow-xs"
                      >
                        通过（进初赛）
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================== 业务台弹窗 6：3步走【分配评审专家】全屏抽屉（校赛 & 初赛统一） ================== */}
        {assignDrawerStage &&
          (assignDrawerStage === 'prelim' ||
            adminRole === 'school_admin' ||
            Boolean(selectedTab2Univ)) && (
          <WorksExpertAssignDrawer
            key={`${assignDrawerStage}-${activeConfig.id}-${selectedTab2Univ || 'all'}`}
            isOpen={Boolean(assignDrawerStage)}
            stage={assignDrawerStage}
            competitionTitle={activeCompetition?.title || activeConfig.eventId}
            activeConfig={activeConfig}
            targetTeams={assignDrawerTargetTeams}
            allEventTeams={eventTeams}
            expertCertRecords={expertCertRecords}
            adminRole={adminRole}
            adminName={adminName}
            adminInstitutionName={adminInstitutionName}
            onClose={() => setAssignDrawerStage(null)}
            onCommitAssignments={handleCommitSmartAssignments}
            onAddAuditLog={onAddAuditLog}
            onSendSystemNotification={onSendSystemNotification}
          />
        )}

        {/* ================== 业务台弹窗 7：【作品评审分配详情】（更换/作废/增派/冻结锁定/审计日志） ================== */}
        {detailModalState && detailModalTeam && (
          <WorksAssignmentDetailModal
            isOpen={Boolean(detailModalState && detailModalTeam)}
            stage={detailModalState.stage}
            team={detailModalTeam}
            allEventTeams={eventTeams}
            activeConfig={activeConfig}
            expertCertRecords={expertCertRecords}
            isFinalistListPublished={isFinalistListPublished}
            isStageReviewEnabled={
              detailModalState.stage === 'school'
                ? Boolean(activeConfig.enableSchoolReview)
                : activeConfig.enablePrelimReview ?? true
            }
            adminName={adminName}
            adminInstitutionName={adminInstitutionName}
            onClose={() => setDetailModalState(null)}
            onUpdateTeamExperts={handleUpdateSingleTeamExperts}
            onSimulateScore={handleSimulateExpertScoring}
            onAddAuditLog={onAddAuditLog}
            onSendSystemNotification={onSendSystemNotification}
            onEnqueueReviewAssignEmails={
              onEnqueueReviewAssignEmails
                ? (params) =>
                    onEnqueueReviewAssignEmails({
                      ...params,
                      competitionTitle:
                        activeCompetition?.title || params.competitionTitle,
                    })
                : undefined
            }
          />
        )}

        {/* ================== 业务台弹窗 8：秘书处【申报决赛名单】宽屏双栏穿梭 + 左侧分页表格 + 独立排名弹窗 ================== */}
        {showFinalistGenModal && (() => {
          const scopePrelimPool = prelimTeams;
          const sortedPrelimPool = sortWorksTeamsForSelection(scopePrelimPool, 'prelim');
          const leftPoolTeamsAll = sortedPrelimPool.filter(
            (t) => !finalistCheckedIds.includes(t.id)
          );
          const leftSearchKw = finalistLeftSearch.trim().toLowerCase();
          const leftPoolTeamsFiltered = leftPoolTeamsAll.filter((t) => {
            if (finalistLeftDirFilter !== 'all') {
              const gKey = getWorksTrackGroupKey(t);
              if (gKey !== finalistLeftDirFilter) return false;
            }
            if (leftSearchKw) {
              const hit =
                t.teamName.toLowerCase().includes(leftSearchKw) ||
                t.workTitle.toLowerCase().includes(leftSearchKw) ||
                t.university.toLowerCase().includes(leftSearchKw) ||
                t.captainName.toLowerCase().includes(leftSearchKw);
              if (!hit) return false;
            }
            return true;
          });
          const finalistTotalPages = Math.max(
            1,
            Math.ceil(leftPoolTeamsFiltered.length / finalistLeftPageSize)
          );
          const safeFinalistPage = Math.min(finalistLeftPage, finalistTotalPages);
          const pagedFinalistLeftTeams = leftPoolTeamsFiltered.slice(
            (safeFinalistPage - 1) * finalistLeftPageSize,
            safeFinalistPage * finalistLeftPageSize
          );
          const isAllCurrentFinalistPageChecked =
            pagedFinalistLeftTeams.length > 0 &&
            pagedFinalistLeftTeams.every((t) => finalistLeftCheckedIds.includes(t.id));

          const rightSelectedTeams = finalistCheckedIds
            .map((id) => sortedPrelimPool.find((t) => t.id === id))
            .filter((t): t is WorksTeamRecord => Boolean(t));

          const groupKeysOrder = [
            '自由作品赛',
            ...(activeConfig.propositionDirections && activeConfig.propositionDirections.length > 0
              ? activeConfig.propositionDirections
              : WORKS_PROPOSITION_DIRECTIONS),
          ];
          const groupMap = new Map<string, WorksTeamRecord[]>();
          rightSelectedTeams.forEach((t) => {
            const k = getWorksTrackGroupKey(t);
            const list = groupMap.get(k) || [];
            list.push(t);
            groupMap.set(k, list);
          });
          const orderedGroupEntries = [
            ...groupKeysOrder
              .filter((k) => groupMap.has(k))
              .map((k) => [k, groupMap.get(k)!] as [string, WorksTeamRecord[]]),
            ...Array.from(groupMap.entries()).filter(
              ([k]) => !groupKeysOrder.includes(k)
            ),
          ];

          return (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-[96vw] xl:max-w-[1400px] w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                  <div>
                    <div className="text-[11px] text-sky-100">
                      全国初赛队伍统一排位：按初赛得分降序排布（未完成评分与未分配排后），按规则（
                      {activeConfig.prelimPromoMode === 'ratio'
                        ? `前 ${activeConfig.prelimPromoValue}% 向上取整`
                        : `全国 ${activeConfig.prelimPromoValue} 支`}
                      ）预选，并保证自由作品赛及各命题方向至少入选 1 队且独立排名
                    </div>
                    <h3 className="text-base font-extrabold mt-0.5">
                      申报并发布决赛晋级名单 · 全国统一选拔
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFinalistGenModal(false)}
                    className="text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-slate-700 font-semibold">
                      点击【发布决赛名单】后，右侧入围队伍将变更为「已晋级决赛」，其余待选队伍将变更为「止步初赛」。
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFinalistCheckedIds(computeFinalistAutoSelectionForScope(scopePrelimPool));
                        setFinalistLeftCheckedIds([]);
                        setFinalistLeftPage(1);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-sky-200 text-[#0284C7] font-bold hover:bg-sky-100 cursor-pointer shrink-0"
                    >
                      按初赛得分重算默认入围名单
                    </button>
                  </div>

                  {/* 左右双栏穿梭 */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    {/* 左侧待选池：横向多列表格 + 筛选 + 分页 */}
                    <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col h-[520px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                            左侧：初赛待选池
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            待选 {leftPoolTeamsAll.length} 支 · 未选入右侧将标记为“止步初赛”
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={finalistLeftCheckedIds.length === 0}
                          onClick={() => {
                            setFinalistCheckedIds((prev) => [
                              ...prev,
                              ...finalistLeftCheckedIds.filter((id) => !prev.includes(id)),
                            ]);
                            setFinalistLeftCheckedIds([]);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold cursor-pointer shrink-0"
                        >
                          加入右侧决赛名单 ({finalistLeftCheckedIds.length}) &rarr;
                        </button>
                      </div>

                      {/* 搜索与方向筛选条 */}
                      <div className="py-2.5 flex flex-wrap items-center gap-2 border-b border-slate-200/70">
                        <div className="relative flex-1 min-w-[180px]">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={finalistLeftSearch}
                            onChange={(e) => {
                              setFinalistLeftSearch(e.target.value);
                              setFinalistLeftPage(1);
                            }}
                            placeholder="搜索队伍名称、院校、作品名称或队长..."
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
                          />
                        </div>
                        <select
                          value={finalistLeftDirFilter}
                          onChange={(e) => {
                            setFinalistLeftDirFilter(e.target.value);
                            setFinalistLeftPage(1);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                        >
                          <option value="all">全部赛道/方向</option>
                          <option value="自由作品赛">自由作品赛</option>
                          {(activeConfig.propositionDirections &&
                          activeConfig.propositionDirections.length > 0
                            ? activeConfig.propositionDirections
                            : WORKS_PROPOSITION_DIRECTIONS
                          ).map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 表格主体 */}
                      <div className="flex-1 overflow-auto bg-white rounded-xl border border-slate-200 mt-2.5">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                            <tr>
                              <th className="py-2.5 pl-3 pr-2 w-9">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const pageIds = pagedFinalistLeftTeams.map((t) => t.id);
                                    if (isAllCurrentFinalistPageChecked) {
                                      setFinalistLeftCheckedIds((prev) =>
                                        prev.filter((id) => !pageIds.includes(id))
                                      );
                                    } else {
                                      setFinalistLeftCheckedIds((prev) =>
                                        Array.from(new Set([...prev, ...pageIds]))
                                      );
                                    }
                                  }}
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                  title="全选/取消本页"
                                >
                                  {isAllCurrentFinalistPageChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">队伍名称</th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">所属院校</th>
                              <th className="py-2.5 px-2.5 min-w-[150px]">作品名称</th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">赛道 / 方向</th>
                              <th className="py-2.5 px-2.5 whitespace-nowrap">初赛得分</th>
                              <th className="py-2.5 px-2.5 text-right whitespace-nowrap">操作</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {pagedFinalistLeftTeams.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="py-12 text-center text-slate-400">
                                  {leftPoolTeamsAll.length === 0
                                    ? '初赛候选队伍已全部选入右侧决赛名单'
                                    : '暂无符合搜索或方向筛选条件的待选队伍'}
                                </td>
                              </tr>
                            ) : (
                              pagedFinalistLeftTeams.map((t) => {
                                const rev = computeExpertReviewSummary(t.prelimAssignedExperts);
                                const isChecked = finalistLeftCheckedIds.includes(t.id);
                                return (
                                  <tr
                                    key={t.id}
                                    className={
                                      isChecked ? 'bg-sky-50/50' : 'hover:bg-slate-50/80'
                                    }
                                  >
                                    <td className="py-2.5 pl-3 pr-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setFinalistLeftCheckedIds((prev) =>
                                            prev.includes(t.id)
                                              ? prev.filter((id) => id !== t.id)
                                              : [...prev, t.id]
                                          )
                                        }
                                        className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                      >
                                        {isChecked ? (
                                          <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                        ) : (
                                          <Square className="w-4 h-4" />
                                        )}
                                      </button>
                                    </td>
                                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                                      <div className="font-extrabold text-slate-900">
                                        {t.teamName}
                                      </div>
                                      <div className="text-[11px] text-slate-400">
                                        队长：{t.captainName}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-2.5 font-bold text-[#0369A1] whitespace-nowrap">
                                      {t.university}
                                    </td>
                                    <td className="py-2.5 px-2.5 font-semibold text-slate-700 max-w-[200px]">
                                      <div className="line-clamp-2">{t.workTitle}</div>
                                    </td>
                                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                                        {getWorksTrackGroupKey(t)}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-2.5 font-mono-num font-bold text-[#0284C7] whitespace-nowrap">
                                      {rev.averageScore !== null
                                        ? `${rev.averageScore} 分`
                                        : '未评完'}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setFinalistCheckedIds((prev) =>
                                            prev.includes(t.id) ? prev : [...prev, t.id]
                                          );
                                          setFinalistLeftCheckedIds((prev) =>
                                            prev.filter((id) => id !== t.id)
                                          );
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 font-bold cursor-pointer transition-colors"
                                      >
                                        选入 &rarr;
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* 左侧分页面脚 */}
                      <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <div>
                          共 <strong>{leftPoolTeamsFiltered.length}</strong> 支待选（第{' '}
                          <span className="font-mono-num font-bold">{safeFinalistPage}</span> /{' '}
                          <span className="font-mono-num">{finalistTotalPages}</span> 页）
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={finalistLeftPageSize}
                            onChange={(e) => {
                              setFinalistLeftPageSize(Number(e.target.value) as 10 | 20 | 50);
                              setFinalistLeftPage(1);
                            }}
                            className="px-2 py-1 bg-white border border-slate-200 rounded-md font-semibold text-slate-700 cursor-pointer"
                          >
                            <option value={10}>10 条/页</option>
                            <option value={20}>20 条/页</option>
                            <option value={50}>50 条/页</option>
                          </select>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={safeFinalistPage <= 1}
                              onClick={() => setFinalistLeftPage((p) => Math.max(1, p - 1))}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer disabled:cursor-not-allowed"
                            >
                              上一页
                            </button>
                            <button
                              type="button"
                              disabled={safeFinalistPage >= finalistTotalPages}
                              onClick={() =>
                                setFinalistLeftPage((p) =>
                                  Math.min(finalistTotalPages, p + 1)
                                )
                              }
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer disabled:cursor-not-allowed"
                            >
                              下一页
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 右侧：按赛道/命题方向分组独立排序 */}
                    <div className="xl:col-span-5 rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 flex flex-col h-[520px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <span>右侧：拟晋级决赛名单（分赛道方向独立排名）</span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold bg-emerald-600 text-white">
                              已选 {rightSelectedTeams.length} 支
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            各赛道与命题方向内部独立从 <strong>1, 2, 3...</strong> 编号排序
                          </div>
                        </div>
                        {rightSelectedTeams.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFinalistCheckedIds([])}
                            className="font-bold text-slate-500 hover:text-red-600 cursor-pointer"
                          >
                            清空已选
                          </button>
                        )}
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 pt-2.5 pr-1">
                        {rightSelectedTeams.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center px-4 space-y-1">
                            <Trophy className="w-7 h-7 text-slate-300 stroke-[1.5]" />
                            <div>请从左侧待选池添加晋级决赛的队伍</div>
                          </div>
                        ) : (
                          orderedGroupEntries.map(([groupName, groupTeams]) => {
                            const groupIds = groupTeams.map((gt) => gt.id);
                            return (
                              <div
                                key={groupName}
                                className="rounded-xl border border-emerald-200/80 bg-white/95 p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                  <span className="font-extrabold text-emerald-700">
                                    {groupName}
                                  </span>
                                  <span className="text-[11px] font-mono-num text-slate-500">
                                    拟晋级 {groupTeams.length} 支
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {groupTeams.map((t, gIdx) => {
                                    const rev = computeExpertReviewSummary(t.prelimAssignedExperts);
                                    const rankNum = gIdx + 1;
                                    return (
                                      <div
                                        key={t.id}
                                        className="p-2.5 rounded-xl border border-slate-200 bg-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                          <span
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold font-mono-num shrink-0 ${
                                              rankNum === 1
                                                ? 'bg-amber-500 text-white'
                                                : rankNum === 2
                                                ? 'bg-sky-600 text-white'
                                                : 'bg-emerald-600 text-white'
                                            }`}
                                          >
                                            初赛第 {rankNum} 名
                                          </span>
                                          <div className="min-w-0">
                                            <div className="font-extrabold text-slate-900 truncate">
                                              {t.teamName} · <span className="text-[#0369A1]">{t.university}</span>
                                              <span className="ml-2 font-mono-num text-[#0284C7]">
                                                {rev.averageScore !== null ? `${rev.averageScore}分` : ''}
                                              </span>
                                            </div>
                                            <div className="text-[11px] text-slate-500 truncate">
                                              {t.workTitle}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          <span className="text-[11px] text-slate-500">设排名:</span>
                                          <input
                                            type="number"
                                            min={1}
                                            max={groupTeams.length}
                                            value={rankNum}
                                            onChange={(e) => {
                                              const val = parseInt(e.target.value, 10);
                                              if (!Number.isNaN(val)) {
                                                setFinalistCheckedIds((prev) =>
                                                  moveOrderedIdWithinGroup(
                                                    prev,
                                                    groupIds,
                                                    t.id,
                                                    val - 1
                                                  )
                                                );
                                              }
                                            }}
                                            className="w-11 px-1 py-0.5 text-center font-mono-num font-bold border border-slate-300 rounded bg-slate-50 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                                          />
                                          <button
                                            type="button"
                                            disabled={gIdx === 0}
                                            onClick={() =>
                                              setFinalistCheckedIds((prev) =>
                                                moveOrderedIdWithinGroup(
                                                  prev,
                                                  groupIds,
                                                  t.id,
                                                  gIdx - 1
                                                )
                                              )
                                            }
                                            className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                            title="组内上移"
                                          >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={gIdx === groupTeams.length - 1}
                                            onClick={() =>
                                              setFinalistCheckedIds((prev) =>
                                                moveOrderedIdWithinGroup(
                                                  prev,
                                                  groupIds,
                                                  t.id,
                                                  gIdx + 1
                                                )
                                              )
                                            }
                                            className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                            title="组内下移"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setFinalistCheckedIds((prev) =>
                                                prev.filter((id) => id !== t.id)
                                              )
                                            }
                                            className="px-2 py-0.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer"
                                          >
                                            移除
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold text-slate-700">
                    拟晋级决赛：<strong className="text-emerald-700">{finalistCheckedIds.length}</strong> /{' '}
                    {scopePrelimPool.length} 支队伍
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowFinalistGenModal(false)}
                      className="px-4 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200 cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handlePublishFinalists}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      发布决赛名单
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================== 业务台弹窗 8B：Tab 5 批量移除决赛队伍确认弹窗 ================== */}
        {confirmRemoveFinalistsModal && selectedFinalistIds.length > 0 && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
                <span>确认移除已选决赛队伍（{selectedFinalistIds.length} 支）</span>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveFinalistsModal(false)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                  <strong>移除联动说明：</strong>确认后，所选{' '}
                  <strong>{selectedFinalistIds.length}</strong> 支队伍将从【最终决赛名单】中移出，并在【初赛评审与选拔】列表中同步变更为
                  <strong>「止步初赛」</strong>状态。
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-3 bg-slate-50">
                  {finalistTeams
                    .filter((t) => selectedFinalistIds.includes(t.id))
                    .map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">{t.teamName}</span>
                        <span className="text-slate-500">{t.university}</span>
                      </div>
                    ))}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveFinalistsModal(false)}
                    className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveSelectedFinalists}
                    className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                  >
                    确认移除
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 9：晋级决赛队伍清单 Excel 双 Sheet 导出预览弹窗 ================== */}
        {finalistExportPreview && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-6xl w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-emerald-50 border-b border-emerald-200 text-emerald-900 font-extrabold text-sm flex items-center justify-between">
                <span>
                  晋级决赛队伍清单 Excel 已生成并下载（包含队伍维度与队员维度完整信息：作品名称、赛道方向、院校所在地、所属赛区、手机号、邮箱、身份证号等）
                </span>
                <button
                  type="button"
                  onClick={() => setFinalistExportPreview(null)}
                  className="text-emerald-700/70 hover:text-emerald-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setFinalistExportPreview({ ...finalistExportPreview, sheetTab: 'sheet1' })
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        finalistExportPreview.sheetTab === 'sheet1'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Sheet1（队伍维度汇总详情）
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFinalistExportPreview({ ...finalistExportPreview, sheetTab: 'sheet2' })
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        finalistExportPreview.sheetTab === 'sheet2'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Sheet2（队伍及队员全部详细信息）
                    </button>
                  </div>
                  <span className="text-xs text-slate-500">
                    共导出 {finalistExportPreview.teams.length} 支晋级决赛队伍
                  </span>
                </div>

                <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-xl">
                  {finalistExportPreview.sheetTab === 'sheet1' ? (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 whitespace-nowrap">
                          <th className="py-2.5 px-3">队伍名称</th>
                          <th className="py-2.5 px-3">所属院校</th>
                          <th className="py-2.5 px-3">院校所在地</th>
                          <th className="py-2.5 px-3">所属赛区</th>
                          <th className="py-2.5 px-3">作品名称</th>
                          <th className="py-2.5 px-3">赛道方向</th>
                          <th className="py-2.5 px-3">初赛得分</th>
                          <th className="py-2.5 px-3">队长姓名</th>
                          <th className="py-2.5 px-3">队长手机号</th>
                          <th className="py-2.5 px-3">队长邮箱</th>
                          <th className="py-2.5 px-3">参赛人数</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 whitespace-nowrap">
                        {finalistExportPreview.teams.map((t) => {
                          const capInfo = resolveWorksPersonExportInfo({
                            name: t.captainName,
                            phone: t.captainPhone,
                            email: t.captainEmail,
                            university: t.university,
                            roleType: 'captain',
                            studentOrStaffId: t.captainStudentId,
                          });
                          const prelimRev = computeExpertReviewSummary(t.prelimAssignedExperts);
                          const cnt = 1 + t.members.filter((m) => m.role === 'member').length;
                          return (
                            <tr key={t.id}>
                              <td className="py-2 px-3 font-bold">{t.teamName}</td>
                              <td className="py-2 px-3">{t.university}</td>
                              <td className="py-2 px-3">{capInfo.universityLocation}</td>
                              <td className="py-2 px-3 font-semibold text-[#0284C7]">
                                {capInfo.divisionName}
                              </td>
                              <td className="py-2 px-3 font-semibold">{t.workTitle}</td>
                              <td className="py-2 px-3">{formatWorksTrackLabel(t)}</td>
                              <td className="py-2 px-3 font-mono-num">
                                {prelimRev.averageScore !== null ? `${prelimRev.averageScore}` : '—'}
                              </td>
                              <td className="py-2 px-3 font-semibold">{capInfo.name}</td>
                              <td className="py-2 px-3 font-mono-num">{capInfo.phone}</td>
                              <td className="py-2 px-3 font-mono-num">{capInfo.email}</td>
                              <td className="py-2 px-3 font-mono-num">{cnt}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 whitespace-nowrap">
                          <th className="py-2.5 px-3">所属队伍</th>
                          <th className="py-2.5 px-3">作品名称</th>
                          <th className="py-2.5 px-3">姓名</th>
                          <th className="py-2.5 px-3">队内身份</th>
                          <th className="py-2.5 px-3">学历</th>
                          <th className="py-2.5 px-3">学号/工号</th>
                          <th className="py-2.5 px-3">手机号</th>
                          <th className="py-2.5 px-3">邮箱</th>
                          <th className="py-2.5 px-3">身份证号</th>
                          <th className="py-2.5 px-3">所属院校</th>
                          <th className="py-2.5 px-3">院校所在地</th>
                          <th className="py-2.5 px-3">所属赛区</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 whitespace-nowrap">
                        {finalistExportPreview.teams.flatMap((t) => {
                          const capInfo = resolveWorksPersonExportInfo({
                            name: t.captainName,
                            phone: t.captainPhone,
                            email: t.captainEmail,
                            university: t.university,
                            roleType: 'captain',
                            studentOrStaffId: t.captainStudentId,
                          });
                          const memberInfos = t.members.map((p) =>
                            resolveWorksPersonExportInfo({
                              name: p.name,
                              phone: p.phone,
                              email: p.email,
                              university: p.university || t.university,
                              roleType: p.role === 'advisor' ? 'advisor' : 'member',
                              studentOrStaffId: p.studentOrStaffId,
                            })
                          );
                          return [capInfo, ...memberInfos].map((pInfo, idx) => (
                            <tr key={`${t.id}-${pInfo.name}-${idx}`}>
                              <td className="py-2 px-3 font-bold">{t.teamName}</td>
                              <td className="py-2 px-3">{t.workTitle}</td>
                              <td className="py-2 px-3 font-bold">{pInfo.name}</td>
                              <td className="py-2 px-3">{pInfo.identityLabel}</td>
                              <td className="py-2 px-3">{pInfo.educationLevel}</td>
                              <td className="py-2 px-3 font-mono-num">{pInfo.studentOrStaffId}</td>
                              <td className="py-2 px-3 font-mono-num">{pInfo.phone}</td>
                              <td className="py-2 px-3 font-mono-num">{pInfo.email}</td>
                              <td className="py-2 px-3 font-mono-num">{pInfo.idCard}</td>
                              <td className="py-2 px-3">{pInfo.university}</td>
                              <td className="py-2 px-3">{pInfo.universityLocation}</td>
                              <td className="py-2 px-3 font-semibold text-emerald-700">
                                {pInfo.divisionName}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFinalistExportPreview(null)}
                    className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    关闭预览
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 10：超管/秘书处特批编辑队伍信息与作品信息 ================== */}
        {editingWorkTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                <div>
                  <div className="text-[11px] text-sky-100">
                    超级管理员 / 秘书处特批调整入口 · {editingWorkTeam.university}
                  </div>
                  <h3 className="text-base font-extrabold mt-0.5">
                    编辑队伍与作品信息 —— {editingWorkTeam.teamName}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setVersionHistoryModalTeam(editingWorkTeam)}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>修改记录（{editingWorkTeam.versions?.length || 0}）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWorkTeam(null);
                      setWorkEditError(null);
                    }}
                    className="text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
                {workEditError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{workEditError}</span>
                  </div>
                )}

                {/* 一、队伍基本信息与成员管理 */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <h4 className="text-sm font-extrabold text-slate-900">
                      一、队伍信息与成员调整
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setNewCaptainSearchQuery('');
                        setNewCaptainSearchError(null);
                        setSelectedNewCaptainMemberId(newCaptainCandidates[0]?.id || '');
                        setRemoveCaptainModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>移除队长（需指定新队长）</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        队伍名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={editingWorkTeam.teamName}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            teamName: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">队长姓名</label>
                      <input
                        type="text"
                        value={editingWorkTeam.captainName}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            captainName: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">队长手机号</label>
                      <input
                        type="text"
                        value={editingWorkTeam.captainPhone}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            captainPhone: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono-num focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">队长邮箱</label>
                      <input
                        type="email"
                        value={editingWorkTeam.captainEmail}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            captainEmail: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono-num focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-slate-700">
                          队长分工说明（50字以内）
                        </label>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {(editingWorkTeam.captainDivisionDesc || '').length}/50 字
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={50}
                        value={editingWorkTeam.captainDivisionDesc || ''}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            captainDivisionDesc: e.target.value.slice(0, 50),
                          })
                        }
                        placeholder="请输入队长在本作品中的具体职责分工（50字以内）"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">队伍简介</label>
                      <textarea
                        rows={2}
                        value={editingWorkTeam.teamIntro}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            teamIntro: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 队员与指导教师调整 */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        队员与指导教师名单（队长排在首位，支持调整队员顺序、移除或新增人员，参赛队员可编辑各自 50 字以内分工说明）
                      </span>
                    </div>

                    <div className="space-y-2">
                      {editingWorkTeam.members.map((m, idx) => {
                        const isMember = m.role === 'member';
                        const memberIndices = editingWorkTeam.members
                          .map((item, i) => (item.role === 'member' ? i : -1))
                          .filter((i) => i !== -1);
                        const posInMembers = memberIndices.indexOf(idx);

                        return (
                          <div
                            key={m.id}
                            className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded font-bold border ${
                                    isMember
                                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  {isMember ? '队员' : '指导教师'}
                                </span>
                                <input
                                  type="text"
                                  value={m.name}
                                  onChange={(e) =>
                                    setEditingWorkTeam({
                                      ...editingWorkTeam,
                                      members: editingWorkTeam.members.map((item, i) =>
                                        i === idx ? { ...item, name: e.target.value } : item
                                      ),
                                    })
                                  }
                                  className="w-24 px-2 py-1 rounded border border-slate-300 font-bold"
                                  placeholder="姓名"
                                />
                                <input
                                  type="text"
                                  value={m.phone}
                                  onChange={(e) =>
                                    setEditingWorkTeam({
                                      ...editingWorkTeam,
                                      members: editingWorkTeam.members.map((item, i) =>
                                        i === idx ? { ...item, phone: e.target.value } : item
                                      ),
                                    })
                                  }
                                  className="w-32 px-2 py-1 rounded border border-slate-300 font-mono-num"
                                  placeholder="手机号"
                                />
                                <input
                                  type="text"
                                  value={m.university}
                                  onChange={(e) =>
                                    setEditingWorkTeam({
                                      ...editingWorkTeam,
                                      members: editingWorkTeam.members.map((item, i) =>
                                        i === idx ? { ...item, university: e.target.value } : item
                                      ),
                                    })
                                  }
                                  className="w-36 px-2 py-1 rounded border border-slate-300"
                                  placeholder="所属院校"
                                />
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {isMember && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={posInMembers <= 0}
                                      onClick={() => {
                                        const prevIdx = memberIndices[posInMembers - 1];
                                        const next = [...editingWorkTeam.members];
                                        const tmp = next[prevIdx];
                                        next[prevIdx] = next[idx];
                                        next[idx] = tmp;
                                        setEditingWorkTeam({
                                          ...editingWorkTeam,
                                          members: next,
                                        });
                                      }}
                                      className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                      title="上移"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={posInMembers === -1 || posInMembers >= memberIndices.length - 1}
                                      onClick={() => {
                                        const nextIdx = memberIndices[posInMembers + 1];
                                        const next = [...editingWorkTeam.members];
                                        const tmp = next[nextIdx];
                                        next[nextIdx] = next[idx];
                                        next[idx] = tmp;
                                        setEditingWorkTeam({
                                          ...editingWorkTeam,
                                          members: next,
                                        });
                                      }}
                                      className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                      title="下移"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingWorkTeam({
                                      ...editingWorkTeam,
                                      members: editingWorkTeam.members.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold cursor-pointer"
                                >
                                  移除
                                </button>
                              </div>
                            </div>

                            {isMember && (
                              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100">
                                <span className="text-[11px] font-bold text-slate-500 shrink-0">
                                  分工说明：
                                </span>
                                <input
                                  type="text"
                                  maxLength={50}
                                  value={m.divisionDesc || ''}
                                  onChange={(e) =>
                                    setEditingWorkTeam({
                                      ...editingWorkTeam,
                                      members: editingWorkTeam.members.map((item, i) =>
                                        i === idx
                                          ? { ...item, divisionDesc: e.target.value.slice(0, 50) }
                                          : item
                                      ),
                                    })
                                  }
                                  placeholder="填写该队员承担的具体分工（50字以内）"
                                  className="flex-1 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                                />
                                <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                                  {(m.divisionDesc || '').length}/50
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* 新增成员 / 指导教师快捷行 */}
                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                      <select
                        value={newWorkMemberRole}
                        onChange={(e) =>
                          setNewWorkMemberRole(e.target.value as 'member' | 'advisor')
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold"
                      >
                        <option value="member">新增队员</option>
                        <option value="advisor">新增指导教师</option>
                      </select>
                      <input
                        type="text"
                        value={newWorkMemberKw}
                        onChange={(e) => setNewWorkMemberKw(e.target.value)}
                        placeholder="输入姓名/手机号快速匹配平台用户，或直接填姓名新增..."
                        className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const kw = newWorkMemberKw.trim();
                          if (!kw) return;
                          const matched = platformUsers.find(
                            (u) =>
                              u.name.includes(kw) ||
                              u.phone.includes(kw) ||
                              u.email.toLowerCase().includes(kw.toLowerCase())
                          );
                          const newItem: WorksMemberItem = {
                            id: `wm-edit-${Date.now()}`,
                            name: matched?.name || kw,
                            phone: matched?.phone || '13800138000',
                            email: matched?.email || `${kw}@edu.cn`,
                            university: matched?.university || editingWorkTeam.university,
                            role: newWorkMemberRole,
                            confirmStatus: 'accepted',
                            divisionDesc: newWorkMemberRole === 'member' ? '' : undefined,
                          };
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            members: [...editingWorkTeam.members, newItem],
                          });
                          setNewWorkMemberKw('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                      >
                        + 添加人员
                      </button>
                    </div>
                  </div>
                </section>

                {/* 二、作品信息修改 */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <h4 className="text-sm font-extrabold text-slate-900">
                      二、作品信息与附件修改
                    </h4>
                    {(() => {
                      const latestVer = getLatestWorksVersion(editingWorkTeam);
                      return latestVer ? (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono-num">
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 font-bold">
                            当前版本 {latestVer.version}
                          </span>
                          {latestVer.submissionCode && (
                            <span>提交编号：{latestVer.submissionCode}</span>
                          )}
                          {latestVer.receiptNo && <span>回执：{latestVer.receiptNo}</span>}
                        </div>
                      ) : null;
                    })()}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        所选赛道 <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={editingWorkTeam.trackType}
                        onChange={(e) => {
                          const nextTrack = e.target.value as WorksTrackType;
                          const availDirs =
                            activeConfig?.propositionDirections &&
                            activeConfig.propositionDirections.length > 0
                              ? activeConfig.propositionDirections
                              : WORKS_PROPOSITION_DIRECTIONS;
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            trackType: nextTrack,
                            propositionDirection:
                              nextTrack === '命题挑战赛'
                                ? editingWorkTeam.propositionDirection || availDirs[0]
                                : undefined,
                            freeTrackKeyword:
                              nextTrack === '自由作品赛'
                                ? editingWorkTeam.freeTrackKeyword || {
                                    primary: EXPERT_KEYWORD_TAXONOMY[0].primary,
                                    secondary: EXPERT_KEYWORD_TAXONOMY[0].secondaries[0],
                                  }
                                : undefined,
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold focus:border-[#0284C7] focus:outline-none"
                      >
                        <option value="命题挑战赛">命题挑战赛</option>
                        <option value="自由作品赛">自由作品赛</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {editingWorkTeam.trackType === '命题挑战赛'
                          ? '命题方向 *'
                          : '自由作品赛技术领域关键词'}
                      </label>
                      {editingWorkTeam.trackType === '命题挑战赛' ? (
                        <select
                          value={editingWorkTeam.propositionDirection || ''}
                          onChange={(e) =>
                            setEditingWorkTeam({
                              ...editingWorkTeam,
                              propositionDirection: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold focus:border-[#0284C7] focus:outline-none"
                        >
                          {(activeConfig?.propositionDirections &&
                          activeConfig.propositionDirections.length > 0
                            ? activeConfig.propositionDirections
                            : WORKS_PROPOSITION_DIRECTIONS
                          ).map((dir) => (
                            <option key={dir} value={dir}>
                              {dir}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={editingWorkTeam.freeTrackKeyword?.primary || ''}
                            onChange={(e) => {
                              const nextPrimary = e.target.value;
                              const firstSec =
                                EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === nextPrimary)
                                  ?.secondaries[0] || '';
                              setEditingWorkTeam({
                                ...editingWorkTeam,
                                freeTrackKeyword: {
                                  primary: nextPrimary,
                                  secondary: firstSec,
                                },
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-semibold focus:border-[#0284C7] focus:outline-none"
                          >
                            <option value="">一级关键词</option>
                            {EXPERT_KEYWORD_TAXONOMY.map((c) => (
                              <option key={c.primary} value={c.primary}>
                                {c.primary}
                              </option>
                            ))}
                          </select>
                          <select
                            value={editingWorkTeam.freeTrackKeyword?.secondary || ''}
                            disabled={!editingWorkTeam.freeTrackKeyword?.primary}
                            onChange={(e) =>
                              setEditingWorkTeam({
                                ...editingWorkTeam,
                                freeTrackKeyword: {
                                  primary: editingWorkTeam.freeTrackKeyword?.primary || '',
                                  secondary: e.target.value,
                                },
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-semibold focus:border-[#0284C7] focus:outline-none disabled:opacity-50"
                          >
                            <option value="">二级关键词</option>
                            {(
                              EXPERT_KEYWORD_TAXONOMY.find(
                                (c) => c.primary === editingWorkTeam.freeTrackKeyword?.primary
                              )?.secondaries || []
                            ).map((sec) => (
                              <option key={sec} value={sec}>
                                {sec}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        参赛作品名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={editingWorkTeam.workTitle}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            workTitle: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">作品简介</label>
                      <textarea
                        rows={3}
                        value={editingWorkTeam.workSummary}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            workSummary: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">核心创新点</label>
                      <textarea
                        rows={3}
                        value={editingWorkTeam.workInnovation}
                        onChange={(e) =>
                          setEditingWorkTeam({
                            ...editingWorkTeam,
                            workInnovation: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 作品附件管理 */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        作品附件列表（支持替换补充或移除异常附件）
                      </span>
                      <label className="px-3 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-300 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>补充上传附件</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const ext = f.name.split('.').pop()?.toLowerCase() || 'pdf';
                              const slot: WorksAttachmentSlot = ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)
                                ? 'demoVideo'
                                : ['zip', 'rar', '7z', 'gz', 'tar'].includes(ext)
                                ? 'codePackage'
                                : ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)
                                ? 'supplement'
                                : 'techDoc';
                              const item: WorksAttachmentItem = {
                                id: `watt-edit-${Date.now()}`,
                                slot,
                                name: f.name,
                                sizeBytes: f.size,
                                sizeLabel: formatBytesReadable(f.size),
                                ext,
                                uploadedAt: '2026-10-28 17:38:00',
                                fileUrl: URL.createObjectURL(f),
                              };
                              setEditingWorkTeam({
                                ...editingWorkTeam,
                                attachments: [...editingWorkTeam.attachments, item],
                              });
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <div className="space-y-2">
                      {editingWorkTeam.attachments.map((att, idx) => {
                        const previewCategory = getAttachmentPreviewCategory(att.name, att.ext);
                        const canPreview = previewCategory !== 'unsupported';
                        const isDocNewWin = previewCategory === 'document';
                        const previewMeta: PreviewableAttachmentMeta = {
                          name: att.name,
                          ext: att.ext,
                          sizeLabel: att.sizeLabel,
                          uploadedAt: att.uploadedAt,
                          fileUrl: att.fileUrl,
                          teamName: editingWorkTeam.teamName,
                          university: editingWorkTeam.university,
                          workTitle: editingWorkTeam.workTitle,
                          workSummary: editingWorkTeam.workSummary,
                          workInnovation: editingWorkTeam.workInnovation,
                          propositionDirection: editingWorkTeam.propositionDirection,
                          kind: 'work_attachment',
                        };
                        return (
                          <div
                            key={att.id}
                            className="px-3 py-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <Paperclip className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                              <input
                                type="text"
                                value={att.name}
                                onChange={(e) =>
                                  setEditingWorkTeam({
                                    ...editingWorkTeam,
                                    attachments: editingWorkTeam.attachments.map((a, i) =>
                                      i === idx ? { ...a, name: e.target.value } : a
                                    ),
                                  })
                                }
                                className="flex-1 min-w-0 px-2 py-0.5 rounded border border-slate-200 font-semibold text-slate-800"
                              />
                              <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                                {att.sizeLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {canPreview && (
                                <button
                                  type="button"
                                  onClick={() => handlePreviewAttachment(previewMeta)}
                                  title={isDocNewWin ? '新窗口打开预览' : '打开弹窗预览'}
                                  className="px-2 py-0.5 rounded bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  {isDocNewWin ? (
                                    <ExternalLink className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                  <span>预览</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingWorkTeam({
                                    ...editingWorkTeam,
                                    attachments: editingWorkTeam.attachments.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })
                                }
                                className="text-red-600 hover:underline font-bold cursor-pointer"
                              >
                                移除
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingWorkTeam(null);
                    setWorkEditError(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveWorkTeamEdit}
                  className="px-6 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold shadow-xs cursor-pointer"
                >
                  保存修改
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 11：移除队长时强制指定新队长 ================== */}
        {removeCaptainModalOpen && editingWorkTeam && (
          <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-amber-50 border-b border-amber-200 text-amber-900 font-extrabold text-sm flex items-center justify-between">
                <span>请指定新队长</span>
                <button
                  type="button"
                  onClick={() => setRemoveCaptainModalOpen(false)}
                  className="text-amber-700/70 hover:text-amber-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  您正在移除当前队长 <strong>{editingWorkTeam.captainName}</strong>。队伍不可无队长，请输入手机号、邮箱或姓名搜索并指定一名新队长：
                </p>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={newCaptainSearchQuery}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewCaptainSearchQuery(val);
                          setNewCaptainSearchError(null);
                          const q = val.trim().toLowerCase();
                          if (q) {
                            const matched = newCaptainCandidates.find(
                              (c) =>
                                c.phone.toLowerCase().includes(q) ||
                                c.email.toLowerCase().includes(q) ||
                                c.name.toLowerCase().includes(q)
                            );
                            if (matched) {
                              setSelectedNewCaptainMemberId(matched.id);
                            }
                          }
                        }}
                        placeholder="输入手机号、邮箱或姓名搜索新队长..."
                        className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    {newCaptainSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewCaptainSearchQuery('');
                          setNewCaptainSearchError(null);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer shrink-0"
                      >
                        清空
                      </button>
                    )}
                  </div>

                  {newCaptainSearchError && (
                    <div className="text-xs font-semibold text-red-600">
                      {newCaptainSearchError}
                    </div>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/50">
                  {filteredNewCaptainCandidates.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      未找到匹配该手机号、邮箱或姓名的候选用户
                    </div>
                  ) : (
                    filteredNewCaptainCandidates.map((cand) => {
                      const isSelected = selectedNewCaptainMemberId === cand.id;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => {
                            setSelectedNewCaptainMemberId(cand.id);
                            setNewCaptainSearchError(null);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-sky-50/90 text-slate-900'
                              : 'bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold flex items-center gap-2 flex-wrap">
                              <span>{cand.name}</span>
                              <span className="text-xs font-normal text-slate-500">
                                （{cand.university}）
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  cand.source === 'team_member'
                                    ? 'bg-sky-100 text-[#0369A1]'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {cand.source === 'team_member' ? '本队现有队员' : '平台用户'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-num mt-0.5 truncate">
                              手机：{cand.phone} · 邮箱：{cand.email}
                            </div>
                          </div>
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRemoveCaptainModalOpen(false)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReplaceCaptain}
                    className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    确认移交队长并移除原队长
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {renderAttachmentPreviewModal()}
        {renderVersionHistoryModal()}
        {worksStatsWindowOpen &&
          activeConfig &&
          (adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
            <RegistrationStatsPage
              kind="works"
              competitionId={activeConfig.eventId}
              competitionTitle={activeCompetition?.title || activeConfig.eventId}
              adminRole={adminRole}
              competitions={competitions}
              captainTeams={[]}
              worksTeams={worksTeams}
              worksConfigs={worksConfigs}
              institutions={institutions}
              divisions={divisions}
              platformUsers={platformUsers}
              onClose={() => setWorksStatsWindowOpen(false)}
            />
          )}
      </div>
    );
  }

  // ============================================================================
  // 视图 1：一级列表页（报名管理 -> 作品赛报名管理，与防护赛报名管理列表页完全对齐）
  // ============================================================================
  return (
    <div className="space-y-5 pb-12">
      {/* 筛选与新增按钮栏 */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 whitespace-nowrap">报名状态：</span>
            <select
              value={regStatusFilter}
              onChange={(e) =>
                setRegStatusFilter(
                  e.target.value as 'all' | 'upcoming' | 'open' | 'closed' | 'ended' | 'disabled'
                )
              }
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部报名状态 ({regStatusCounts.all})</option>
              <option value="upcoming">未开始 ({regStatusCounts.upcoming})</option>
              <option value="open">开启中 ({regStatusCounts.open})</option>
              <option value="closed">提前关闭 ({regStatusCounts.closed})</option>
              <option value="ended">已截止 ({regStatusCounts.ended})</option>
              <option value="disabled">已停用 ({regStatusCounts.disabled})</option>
            </select>
          </div>

          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索关联赛事名称..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            />
          </div>
        </div>

        {adminRole !== 'school_admin' && (
          <button
            type="button"
            onClick={handleOpenCreateConfig}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>新增报名配置</span>
          </button>
        )}
      </div>

      {/* 作品赛报名管理一级表格 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3.5 px-4 min-w-[240px]">关联赛事名称</th>
                <th className="py-3.5 px-4 whitespace-nowrap">报名起止时间（精确到时分秒）</th>
                <th className="py-3.5 px-4 whitespace-nowrap">
                  {adminRole === 'school_admin' ? '本校已报队伍数' : '已报名队伍数'}
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">
                  {adminRole === 'school_admin' ? '本校已报人数' : '已报名人数'}
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">审核阶段开关状态</th>
                <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs bg-white">
              {filteredConfigs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    暂无符合条件的作品赛报名配置记录
                  </td>
                </tr>
              ) : (
                filteredConfigs.map((cfg) => {
                  const comp = competitions.find((c) => c.id === cfg.eventId);
                  const isRelatedCompDeleted = !comp;
                  const regSt = computeWorksRegStatus(cfg, '2026-10-28 12:00:00', isRelatedCompDeleted);
                  const eventValidTeams = worksTeams.filter(
                    (t) =>
                      t.competitionId === cfg.eventId &&
                      t.status !== 'disbanded' &&
                      (adminRole !== 'school_admin' || t.university === adminInstitutionName)
                  );
                  const teamsCount = eventValidTeams.length;
                  const personCount = eventValidTeams.reduce(
                    (sum, t) => sum + 1 + t.members.length,
                    0
                  );
                  const dotColor =
                    regSt.key === 'open'
                      ? 'bg-emerald-500'
                      : regSt.key === 'upcoming'
                      ? 'bg-sky-500'
                      : regSt.key === 'closed'
                      ? 'bg-orange-500'
                      : regSt.key === 'disabled'
                      ? 'bg-red-500'
                      : 'bg-slate-400';

                  return (
                    <tr key={cfg.id} className="hover:bg-sky-50/40 transition-colors">
                      <td className="py-4 px-4 align-middle">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {comp?.title || `${cfg.eventId}（关联赛事已删除）`}
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle font-mono-num text-slate-600 whitespace-nowrap space-y-0.5">
                        <div>起：{cfg.regStartTime}</div>
                        <div>止：{cfg.regEndTime}</div>
                      </td>

                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="font-mono-num text-sm font-extrabold text-[#0284C7]">
                          {teamsCount}
                        </span>
                        <span className="text-slate-500 ml-1">支</span>
                      </td>

                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="font-mono-num text-sm font-extrabold text-slate-800">
                          {personCount}
                        </span>
                        <span className="text-slate-500 ml-1">人</span>
                      </td>

                      <td className="py-4 px-4 align-middle whitespace-nowrap text-[11px] space-y-0.5">
                        <div>
                          校内评审：
                          <span
                            className={`font-bold ${
                              cfg.enableSchoolReview ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {cfg.enableSchoolReview ? '已开启' : '未开启'}
                          </span>
                        </div>
                        <div>
                          初赛评审：
                          <span
                            className={`font-bold ${
                              cfg.enablePrelimReview ?? true ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {cfg.enablePrelimReview ?? true ? '已开启' : '未开启'}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold border ${regSt.badgeClass}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                          <span>{regSt.label}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveConfigId(cfg.id);
                              setViewingWorkTeam(null);
                              setViewingWorkTeamMode('standard');
                              setIsEditingTab1Deadline(false);
                              setTab1DeadlineDraft(null);
                              setTab1DeadlineError(null);
                              setSelectedSchoolTeamIds([]);
                              setSelectedPrelimTeamIds([]);
                              setEditingSchoolPromoRule(null);
                              setEditingPrelimPromoRule(null);
                              setSubView('workbench');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>查看报名</span>
                          </button>

                          {adminRole !== 'school_admin' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditConfig(cfg)}
                                className="text-[#0284C7] hover:text-[#0369A1] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Settings className="w-3.5 h-3.5" />
                                <span>编辑</span>
                              </button>

                              <button
                                type="button"
                                disabled={!isRelatedCompDeleted}
                                title={
                                  isRelatedCompDeleted
                                    ? '关联的作品赛赛事已删除，可删除此条报名配置'
                                    : '关联的作品赛赛事未删除前不可删除此条报名配置'
                                }
                                onClick={() => setDeleteWorksConfigTarget(cfg)}
                                className={`font-bold inline-flex items-center gap-1 ${
                                  isRelatedCompDeleted
                                    ? 'text-red-600 hover:text-red-700 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>删除</span>
                              </button>
                            </>
                          )}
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

      {/* 删除报名配置确认弹窗 */}
      {deleteWorksConfigTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
              <span>确认删除作品赛报名配置</span>
              <button
                type="button"
                onClick={() => setDeleteWorksConfigTarget(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs text-slate-700">
              <p className="leading-relaxed">
                关联的作品赛赛事（ID：<strong>{deleteWorksConfigTarget.eventId}</strong>）已被删除，确认永久删除此条报名配置记录？删除后无法恢复。
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteWorksConfigTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteWorksConfig}
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
