import React, { useState, useMemo, useRef } from 'react';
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
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import { TeamLogoAvatar, maskPhone, maskEmail } from './TeamRegistrationSystem';
import {
  INITIAL_EXPERT_CERT_RECORDS,
  type ExpertCertApplicationRecord,
} from '../data/expertAndReviewData';
import {
  WORKS_STATUS_META,
  WORKS_ATTACHMENT_SLOTS_META,
  DEFAULT_WORKS_SCORING_DIMENSIONS,
  computeWorksRegStatus,
  computeExpertReviewSummary,
  formatWorksTrackLabel,
  type WorksRegistrationConfig,
  type WorksScoringDimension,
  type WorksTeamRecord,
  type WorksSchoolPromotionBatch,
  type WorksExpertScoreRecord,
} from '../data/worksCompetitionData';
import {
  WorksExpertAssignDrawer,
  type UnifiedPoolExpert,
} from './WorksExpertAssignDrawer';
import { WorksAssignmentDetailModal } from './WorksAssignmentDetailModal';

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
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification?: (title: string, desc: string) => void;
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
  onAddAuditLog,
  onSendSystemNotification,
  onToast,
}) => {
  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  // 一级页面视图切换：list（一级列表） | config（报名配置页） | workbench（二级业务台）
  const [subView, setSubView] = useState<'list' | 'config' | 'workbench'>('list');
  const [activeConfigId, setActiveConfigId] = useState<string | null>(null);

  // 一级列表筛选
  const [searchKeyword, setSearchKeyword] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | 'upcoming' | 'open' | 'ended'>('all');

  // --- 配置页表单状态 ---
  const [cfgEditingId, setCfgEditingId] = useState<string | null>(null);
  const [cfgEventId, setCfgEventId] = useState('');
  const [cfgStartTime, setCfgStartTime] = useState('2026-10-20 09:00:00');
  const [cfgEndTime, setCfgEndTime] = useState('2026-12-05 23:59:59');
  const [cfgEarlyClosed, setCfgEarlyClosed] = useState(false);
  const [cfgTeamMin, setCfgTeamMin] = useState(1);
  const [cfgTeamMax, setCfgTeamMax] = useState(5);
  const [cfgIncludeAdvisor, setCfgIncludeAdvisor] = useState(true);
  const [cfgAdvMin, setCfgAdvMin] = useState(0);
  const [cfgAdvMax, setCfgAdvMax] = useState(2);
  const [cfgCrossSchool, setCfgCrossSchool] = useState(false);
  const [cfgEnableSchoolReview, setCfgEnableSchoolReview] = useState(true);
  const [cfgSchoolPromoMode, setCfgSchoolPromoMode] = useState<'ratio' | 'count'>('ratio');
  const [cfgSchoolPromoVal, setCfgSchoolPromoVal] = useState(20);
  const [cfgPrelimPromoMode, setCfgPrelimPromoMode] = useState<'ratio' | 'count'>('ratio');
  const [cfgPrelimPromoVal, setCfgPrelimPromoVal] = useState(30);
  const [cfgScoreDiffThreshold, setCfgScoreDiffThreshold] = useState(3);
  const [cfgDimensions, setCfgDimensions] = useState<WorksScoringDimension[]>([]);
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
  // 超级管理员与秘书处管理员可见完整4个TAB；高校管理员仅可见前2个高校TAB（权限由顶部全局角色切换统一控制）
  const [workbenchTab, setWorkbenchTab] = useState<
    'audit' | 'review_promote' | 'promo_audit' | 'prelim_final'
  >('audit');
  const activeWorkbenchTab: 'audit' | 'review_promote' | 'promo_audit' | 'prelim_final' =
    adminRole === 'school_admin' &&
    (workbenchTab === 'promo_audit' || workbenchTab === 'prelim_final')
      ? 'audit'
      : workbenchTab;

  // 超管/秘书处在高校维度 TAB 中支持按高校筛选（高校管理员固定仅看本校）
  const [schoolScopeFilter, setSchoolScopeFilter] = useState<string>('all');

  // 弹窗与多选状态
  const [viewingWorkTeam, setViewingWorkTeam] = useState<WorksTeamRecord | null>(null);
  const [rejectModalTeam, setRejectModalTeam] = useState<WorksTeamRecord | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // 统一 3步走【分配评审专家】全屏抽屉 & 【作品评审分配详情】弹窗
  const [assignDrawerStage, setAssignDrawerStage] = useState<'school' | 'prelim' | null>(null);
  const [detailModalState, setDetailModalState] = useState<{
    teamId: string;
    stage: 'school' | 'prelim';
  } | null>(null);

  // 高校 Tab 2：多选队伍 & 申报晋级队伍
  const [selectedSchoolTeamIds, setSelectedSchoolTeamIds] = useState<string[]>([]);
  const [showPromoDeclareModal, setShowPromoDeclareModal] = useState(false);
  const [promoSelectMode, setPromoSelectMode] = useState<'auto' | 'manual'>('auto');
  const [promoCheckedIds, setPromoCheckedIds] = useState<string[]>([]);
  const [promoProofFile, setPromoProofFile] = useState<{ name: string; size: string } | null>(null);
  const promoFileInputRef = useRef<HTMLInputElement | null>(null);

  // 秘书处 Tab 3：晋级名单初审（查看名单弹窗 / 驳回弹窗）
  const [viewingBatchModal, setViewingBatchModal] = useState<WorksSchoolPromotionBatch | null>(
    null
  );
  const [rejectBatchModal, setRejectBatchModal] = useState<WorksSchoolPromotionBatch | null>(null);
  const [rejectBatchReason, setRejectBatchReason] = useState('');

  // 秘书处 Tab 4：多选初赛队伍 & 一键生成决赛名单
  const [selectedPrelimTeamIds, setSelectedPrelimTeamIds] = useState<string[]>([]);
  const [showFinalistGenModal, setShowFinalistGenModal] = useState(false);
  const [finalistCheckedIds, setFinalistCheckedIds] = useState<string[]>([]);

  const worksCompetitions = useMemo(
    () => competitions.filter((c) => c.competitionType === '作品赛'),
    [competitions]
  );

  const activeConfig = useMemo(
    () => worksConfigs.find((c) => c.id === activeConfigId) || worksConfigs[0] || null,
    [worksConfigs, activeConfigId]
  );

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
      const st = computeWorksRegStatus(cfg);
      if (regStatusFilter !== 'all') {
        if (regStatusFilter === 'ended' && st.key !== 'ended' && st.key !== 'closed') return false;
        if (regStatusFilter !== 'ended' && st.key !== regStatusFilter) return false;
      }
      return true;
    });
  }, [worksConfigs, competitions, searchKeyword, regStatusFilter]);

  const regStatusCounts = useMemo(() => {
    const counts = { all: worksConfigs.length, upcoming: 0, open: 0, ended: 0 };
    worksConfigs.forEach((cfg) => {
      const k = computeWorksRegStatus(cfg).key;
      if (k === 'upcoming') counts.upcoming += 1;
      else if (k === 'open') counts.open += 1;
      else counts.ended += 1;
    });
    return counts;
  }, [worksConfigs]);

  // 打开配置页（编辑 / 新增）
  const handleOpenEditConfig = (cfg: WorksRegistrationConfig) => {
    setCfgEditingId(cfg.id);
    setCfgEventId(cfg.eventId);
    setCfgStartTime(cfg.regStartTime);
    setCfgEndTime(cfg.regEndTime);
    setCfgEarlyClosed(cfg.isEarlyClosed);
    setCfgTeamMin(cfg.teamMinSize);
    setCfgTeamMax(cfg.teamMaxSize);
    setCfgIncludeAdvisor(cfg.advisorMaxCount > 0);
    setCfgAdvMin(cfg.advisorMinCount);
    setCfgAdvMax(cfg.advisorMaxCount);
    setCfgCrossSchool(cfg.allowCrossSchool);
    setCfgEnableSchoolReview(cfg.enableSchoolReview);
    setCfgSchoolPromoMode(cfg.schoolPromoMode);
    setCfgSchoolPromoVal(cfg.schoolPromoValue);
    setCfgPrelimPromoMode(cfg.prelimPromoMode);
    setCfgPrelimPromoVal(cfg.prelimPromoValue);
    setCfgScoreDiffThreshold(cfg.scoreDiffThreshold);
    setCfgDimensions(cfg.scoringDimensions.map((d) => ({ ...d })));
    setCfgError(null);
    setSubView('config');
  };

  const handleOpenCreateConfig = () => {
    const usedIds = new Set(worksConfigs.map((c) => c.eventId));
    const available = worksCompetitions.find((c) => !usedIds.has(c.id)) || worksCompetitions[0];
    setCfgEditingId(null);
    setCfgEventId(available?.id || '');
    setCfgStartTime('2026-10-25 09:00:00');
    setCfgEndTime('2026-12-15 23:59:59');
    setCfgEarlyClosed(false);
    setCfgTeamMin(1);
    setCfgTeamMax(5);
    setCfgIncludeAdvisor(true);
    setCfgAdvMin(0);
    setCfgAdvMax(2);
    setCfgCrossSchool(false);
    setCfgEnableSchoolReview(true);
    setCfgSchoolPromoMode('ratio');
    setCfgSchoolPromoVal(20);
    setCfgPrelimPromoMode('ratio');
    setCfgPrelimPromoVal(30);
    setCfgScoreDiffThreshold(3);
    setCfgDimensions(DEFAULT_WORKS_SCORING_DIMENSIONS.map((d) => ({ ...d })));
    setCfgError(null);
    setSubView('config');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfgEventId) {
      setCfgError('请选择需要关联的作品赛赛事');
      return;
    }
    if (!cfgStartTime || !cfgEndTime) {
      setCfgError('请完整设置报名开始时间与报名截止时间');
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
    if (cfgDimensions.length === 0) {
      setCfgError('请至少配置 1 个评分维度');
      return;
    }
    const nowTs = '2026-10-28 16:50:00';
    if (cfgEditingId) {
      onUpdateWorksConfigs(
        worksConfigs.map((c) =>
          c.id === cfgEditingId
            ? {
                ...c,
                eventId: cfgEventId,
                regStartTime: cfgStartTime,
                regEndTime: cfgEndTime,
                isEarlyClosed: cfgEarlyClosed,
                teamMinSize: cfgTeamMin,
                teamMaxSize: cfgTeamMax,
                advisorMinCount: finalAdvMin,
                advisorMaxCount: finalAdvMax,
                allowCrossSchool: cfgCrossSchool,
                enableSchoolReview: cfgEnableSchoolReview,
                schoolPromoMode: cfgSchoolPromoMode,
                schoolPromoValue: cfgSchoolPromoVal,
                prelimPromoMode: cfgPrelimPromoMode,
                prelimPromoValue: cfgPrelimPromoVal,
                scoreDiffThreshold: cfgScoreDiffThreshold,
                scoringDimensions: cfgDimensions,
                updatedAt: nowTs,
              }
            : c
        )
      );
      notify('已保存作品赛报名配置（含校内评审开关、晋级规则与评分维度模板）！');
    } else {
      const newCfg: WorksRegistrationConfig = {
        id: `wreg-cfg-${Date.now()}`,
        eventId: cfgEventId,
        regStartTime: cfgStartTime,
        regEndTime: cfgEndTime,
        isEarlyClosed: cfgEarlyClosed,
        teamMinSize: cfgTeamMin,
        teamMaxSize: cfgTeamMax,
        advisorMinCount: finalAdvMin,
        advisorMaxCount: finalAdvMax,
        allowCrossSchool: cfgCrossSchool,
        enableSchoolReview: cfgEnableSchoolReview,
        schoolPromoMode: cfgSchoolPromoMode,
        schoolPromoValue: cfgSchoolPromoVal,
        prelimPromoMode: cfgPrelimPromoMode,
        prelimPromoValue: cfgPrelimPromoVal,
        scoreDiffThreshold: cfgScoreDiffThreshold,
        scoringDimensions: cfgDimensions,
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

  // 名单冻结状态：若本赛事已有队伍变更为已晋级决赛/未晋级决赛，说明决赛名单已正式发布并锁定评审记录
  const isFinalistListPublished = useMemo(
    () => eventTeams.some((t) => t.status === 'finalist' || t.status === 'eliminated'),
    [eventTeams]
  );

  // 资格与作品审核队伍列表：高校管理员仅看本校；超管/秘书处看全部（支持按高校筛选）
  const schoolTeams = useMemo(
    () =>
      eventTeams.filter((t) => {
        if (t.status === 'draft' || t.status === 'inviting') return false;
        if (adminRole === 'school_admin') return t.university === adminInstitutionName;
        if (schoolScopeFilter !== 'all') return t.university === schoolScopeFilter;
        return true;
      }),
    [eventTeams, adminRole, adminInstitutionName, schoolScopeFilter]
  );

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

  // 晋级名单初审：本赛事各高校提交的晋级批次
  const eventBatches = useMemo(
    () =>
      activeConfig ? promotionBatches.filter((b) => b.eventId === activeConfig.eventId) : [],
    [promotionBatches, activeConfig]
  );

  // 初赛评审与决赛生成：已进入初赛评审及决赛/淘汰的全国队伍
  const prelimTeams = useMemo(
    () =>
      eventTeams.filter(
        (t) =>
          t.status === 'prelim_reviewing' || t.status === 'finalist' || t.status === 'eliminated'
      ),
    [eventTeams]
  );

  // 高校审核通过（阶段3 -> 阶段4 校内评审中，后续高校可选择分配专家评审或不选直接申报晋级）
  const handleSchoolApproveWork = (team: WorksTeamRecord) => {
    const nextStatus = 'school_reviewing';
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === team.id
          ? {
              ...t,
              status: nextStatus,
              rejectReason: undefined,
              schoolAuditedAt: '2026-10-28 16:55:00',
              secretariatAuditStatus: 'none',
              updatedAt: '2026-10-28 16:55:00',
            }
          : t
      )
    );
    notify(
      `队伍【${team.teamName}】高校审核已通过！已流转至「${WORKS_STATUS_META[nextStatus].label}」（可按需分配校内专家评审，或直接申报晋级队伍）。`
    );
  };

  // 高校审核驳回
  const handleConfirmSchoolRejectWork = () => {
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

  // 统一处理 3步走【分配评审专家】抽屉的最终确认发布
  const handleCommitSmartAssignments = (payload: {
    assignmentsByTeamId: Record<string, UnifiedPoolExpert[]>;
    deadline?: string;
    avoidSameSchool: boolean;
    expertsPerWork: number;
  }) => {
    if (!assignDrawerStage || !activeConfig) return;
    const stage = assignDrawerStage;
    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';
    const assignedTeamCount = Object.keys(payload.assignmentsByTeamId).length;
    const notifiedExpertNames = new Set<string>();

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

    // 同步保存评审截止时间至赛事报名配置
    onUpdateWorksConfigs(
      worksConfigs.map((cfg) =>
        cfg.id === activeConfig.id
          ? stage === 'school'
            ? { ...cfg, schoolReviewDeadline: payload.deadline || undefined }
            : { ...cfg, prelimReviewDeadline: payload.deadline || cfg.prelimReviewDeadline }
          : cfg
      )
    );

    // 发送系统通知给相关专家
    onSendSystemNotification?.(
      '您有新的作品评审任务，请及时处理',
      `【${activeCompetition?.title || activeConfig.eventId}】${stageLabel}已完成智能专家分配（涉及 ${assignedTeamCount} 件作品，每件目标 ${payload.expertsPerWork} 位专家，截止时间：${payload.deadline || '不限时'}），请相关专家尽快登录后台【作品评审】处理。`
    );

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

  // 打开【申报晋级队伍】弹窗：自动判断是否有校赛分数，按规则自动勾选前 N 名
  const handleOpenPromoDeclareModal = () => {
    const eligible = schoolReviewCandidates.filter(
      (t) =>
        t.status === 'school_reviewing' ||
        t.status === 'pending_promotion' ||
        t.status === 'not_promoted_prelim'
    );
    const scoredList = eligible
      .map((t) => ({
        team: t,
        avg: computeExpertReviewSummary(t.schoolAssignedExperts).averageScore,
      }))
      .filter((x) => x.avg !== null)
      .sort((a, b) => (b.avg as number) - (a.avg as number));

    const hasAnyScores = Boolean(activeConfig?.enableSchoolReview) && scoredList.length > 0;
    setPromoSelectMode(hasAnyScores ? 'auto' : 'manual');

    if (hasAnyScores && activeConfig) {
      const targetN =
        activeConfig.schoolPromoMode === 'ratio'
          ? Math.max(1, Math.ceil((eligible.length * activeConfig.schoolPromoValue) / 100))
          : Math.min(eligible.length, activeConfig.schoolPromoValue);
      setPromoCheckedIds(scoredList.slice(0, targetN).map((x) => x.team.id));
    } else {
      setPromoCheckedIds([]);
    }
    setPromoProofFile(null);
    setShowPromoDeclareModal(true);
  };

  // 提交高校晋级申报至秘书处（选中->阶段6 待秘书处初审；未选中->阶段7 未晋级初赛，流程终止）
  const handleSubmitSchoolPromotion = () => {
    if (!activeConfig || promoCheckedIds.length === 0 || !promoProofFile) return;
    const nowTs = '2026-10-28 17:05:00';
    const newBatch: WorksSchoolPromotionBatch = {
      id: `wbatch-${Date.now()}`,
      eventId: activeConfig.eventId,
      university: adminInstitutionName,
      submittedBy: adminName,
      submittedAt: nowTs,
      teamIds: promoCheckedIds,
      proofFileName: promoProofFile.name,
      proofFileSize: promoProofFile.size,
      status: 'pending',
    };
    onUpdatePromotionBatches([
      newBatch,
      ...promotionBatches.filter(
        (b) =>
          !(
            b.eventId === activeConfig.eventId &&
            b.university === adminInstitutionName &&
            b.status === 'rejected'
          )
      ),
    ]);
    const promoSet = new Set(promoCheckedIds);
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.competitionId !== activeConfig.eventId || t.university !== adminInstitutionName) {
          return t;
        }
        if (promoSet.has(t.id)) {
          const rankIdx = promoCheckedIds.indexOf(t.id);
          return {
            ...t,
            status: 'pending_promotion',
            schoolRank: rankIdx >= 0 ? rankIdx + 1 : t.schoolRank,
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
            secretariatAuditStatus: 'none',
            secretariatRejectReason: undefined,
            updatedAt: nowTs,
          };
        }
        return t;
      })
    );
    notify(
      `已向秘书处申报 ${promoCheckedIds.length} 支本校晋级队伍（状态变更为「待秘书处初审」），其余未入选校内候选队伍已标记为「未晋级初赛」。`
    );
    setShowPromoDeclareModal(false);
  };

  // 秘书处 Tab 1：初审通过（阶段6 -> 阶段8 初赛评审中）
  const handleSecretariatApproveBatch = (batch: WorksSchoolPromotionBatch) => {
    const nowTs = '2026-10-28 17:10:00';
    onUpdatePromotionBatches(
      promotionBatches.map((b) =>
        b.id === batch.id
          ? {
              ...b,
              status: 'approved',
              reviewedBy: adminName,
              reviewedAt: nowTs,
              rejectReason: undefined,
            }
          : b
      )
    );
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (batch.teamIds.includes(t.id)) {
          return {
            ...t,
            status: 'prelim_reviewing',
            isPromotedToPrelim: true,
            secretariatAuditStatus: 'approved',
            secretariatRejectReason: undefined,
            secretariatAuditedAt: nowTs,
            updatedAt: nowTs,
          };
        }
        return t;
      })
    );
    notify(
      `已通过【${batch.university}】晋级名单初审，名单内 ${batch.teamIds.length} 支队伍正式进入「初赛评审中」！`
    );
  };

  // 秘书处 Tab 1：初审驳回高校晋级名单（阶段6 -> 阶段9 待秘书处初审 / 初审驳回（待高校重报））
  const handleSecretariatRejectBatch = () => {
    if (!rejectBatchModal || !rejectBatchReason.trim()) return;
    const reason = rejectBatchReason.trim();
    const nowTs = '2026-10-28 17:12:00';
    onUpdatePromotionBatches(
      promotionBatches.map((b) =>
        b.id === rejectBatchModal.id
          ? {
              ...b,
              status: 'rejected',
              rejectReason: reason,
              reviewedBy: adminName,
              reviewedAt: nowTs,
            }
          : b
      )
    );
    const rejectedTeamIds = new Set(rejectBatchModal.teamIds);
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        rejectedTeamIds.has(t.id)
          ? {
              ...t,
              status: 'pending_promotion',
              secretariatAuditStatus: 'rejected',
              secretariatRejectReason: reason,
              secretariatAuditedAt: nowTs,
              updatedAt: nowTs,
            }
          : t
      )
    );
    notify(`已驳回【${rejectBatchModal.university}】晋级申报批次，已通知高校管理员重新修改晋级名单并提交。`);
    setRejectBatchModal(null);
    setRejectBatchReason('');
  };

  // 供 3步走【分配评审专家】抽屉计算待分配目标作品清单
  const assignDrawerTargetTeams = useMemo(() => {
    if (assignDrawerStage === 'school') {
      if (selectedSchoolTeamIds.length > 0) {
        return schoolReviewCandidates.filter((t) => selectedSchoolTeamIds.includes(t.id));
      }
      return schoolReviewCandidates;
    }
    if (assignDrawerStage === 'prelim') {
      if (selectedPrelimTeamIds.length > 0) {
        return prelimTeams.filter((t) => selectedPrelimTeamIds.includes(t.id));
      }
      return prelimTeams;
    }
    return [];
  }, [
    assignDrawerStage,
    selectedSchoolTeamIds,
    schoolReviewCandidates,
    selectedPrelimTeamIds,
    prelimTeams,
  ]);

  // 秘书处 Tab 2：【一键生成决赛名单】弹窗初始化
  const handleOpenGenerateFinalists = () => {
    const ranked = [...prelimTeams]
      .map((t) => ({
        team: t,
        summary: computeExpertReviewSummary(t.prelimAssignedExperts),
      }))
      .sort((a, b) => (b.summary.averageScore ?? -1) - (a.summary.averageScore ?? -1));

    const targetCount = activeConfig
      ? activeConfig.prelimPromoMode === 'ratio'
        ? Math.max(1, Math.ceil((ranked.length * activeConfig.prelimPromoValue) / 100))
        : Math.min(ranked.length, activeConfig.prelimPromoValue)
      : Math.max(1, Math.ceil(ranked.length * 0.5));

    setFinalistCheckedIds(ranked.slice(0, targetCount).map((r) => r.team.id));
    setShowFinalistGenModal(true);
  };

  const handlePublishFinalists = () => {
    const finalistSet = new Set(finalistCheckedIds);
    const nowTs = '2026-10-28 17:20:00';
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (!prelimTeams.some((p) => p.id === t.id)) return t;
        if (finalistSet.has(t.id)) {
          return {
            ...t,
            status: 'finalist',
            isFinalistSelected: true,
            secretariatAuditStatus: 'approved',
            secretariatAuditedAt: nowTs,
            updatedAt: nowTs,
          };
        }
        return {
          ...t,
          status: 'eliminated',
          isFinalistSelected: false,
          secretariatAuditStatus: 'rejected',
          secretariatAuditedAt: nowTs,
          updatedAt: nowTs,
        };
      })
    );
    notify(
      `决赛名单已正式发布！共 ${finalistCheckedIds.length} 支队伍变更为「已晋级决赛」（前台可进行决赛补充修改），其余未入围队伍变更为「未晋级决赛」。`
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
    const totalMaxScore = cfgDimensions.reduce((sum, d) => sum + (Number(d.maxScore) || 0), 0);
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
                配置基础报名规则（起止时间、队伍/指导教师人数、跨校组队）、校内评审开关、校赛/初赛晋级规则及评分维度与分差预警阈值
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

          {/* 2. 报名起止时间（精确到时分秒） */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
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

          {/* 3. 提前关闭报名 & 跨校组队开关（双栏桌面开关卡片，同防护赛） */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-slate-800">是否允许跨校组队</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  关闭后，队长仅可邀请与本人同院校认证通过的队员与指导教师组队参赛。
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cfgCrossSchool}
                onClick={() => setCfgCrossSchool((v) => !v)}
                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  cfgCrossSchool ? 'bg-[#0284C7]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    cfgCrossSchool ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-slate-800">提前关闭报名通道</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  开启后将强制终止本赛事前台报名与提交入口（状态立即变更为“已截止”）。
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

          {/* 5. 校内评审开关与晋级规则配置 */}
          <div className="p-5 rounded-xl bg-sky-50/40 border border-sky-200/80 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-[#0284C7]" />
                  <span>校内评审开关与晋级规则配置</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  控制高校阶段是否启用校内专家打分，并设定校赛晋级与全国初赛晋级决赛的名额测算方式
                </p>
              </div>
            </div>

            {/* 校内评审开关卡片 */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  【校内评审开关】
                  <span
                    className={`ml-2 px-2 py-0.5 rounded text-[11px] font-bold border ${
                      cfgEnableSchoolReview
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {cfgEnableSchoolReview ? '当前：开启' : '当前：关闭'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  开启后，高校管理员二级业务台将显示【分配专家】并支持按校赛得分自动勾选前 N 名申报晋级；关闭后由高校管理员直接手动勾选晋级队伍。
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cfgEnableSchoolReview}
                onClick={() => setCfgEnableSchoolReview((v) => !v)}
                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  cfgEnableSchoolReview ? 'bg-[#0284C7]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    cfgEnableSchoolReview ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* 校赛晋级 + 初赛晋级决赛 双栏白卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    1. 校赛晋级规则（晋级全国初赛）
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                      <input
                        type="radio"
                        checked={cfgSchoolPromoMode === 'ratio'}
                        onChange={() => setCfgSchoolPromoMode('ratio')}
                        className="accent-[#0284C7]"
                      />
                      <span>按比例（%）</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                      <input
                        type="radio"
                        checked={cfgSchoolPromoMode === 'count'}
                        onChange={() => setCfgSchoolPromoMode('count')}
                        className="accent-[#0284C7]"
                      />
                      <span>按数量（支）</span>
                    </label>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-slate-500 shrink-0">
                    {cfgSchoolPromoMode === 'ratio' ? '每校推荐晋级比例（前）' : '每校推荐晋级上限（最多）'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={cfgSchoolPromoMode === 'ratio' ? 100 : 200}
                    value={cfgSchoolPromoVal}
                    onChange={(e) => setCfgSchoolPromoVal(Number(e.target.value))}
                    className="w-28 px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    {cfgSchoolPromoMode === 'ratio' ? '%' : '支 / 校'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">2. 初赛晋级决赛规则</span>
                  <div className="flex items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                      <input
                        type="radio"
                        checked={cfgPrelimPromoMode === 'ratio'}
                        onChange={() => setCfgPrelimPromoMode('ratio')}
                        className="accent-[#0284C7]"
                      />
                      <span>按比例（%）</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                      <input
                        type="radio"
                        checked={cfgPrelimPromoMode === 'count'}
                        onChange={() => setCfgPrelimPromoMode('count')}
                        className="accent-[#0284C7]"
                      />
                      <span>按数量（支）</span>
                    </label>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-slate-500 shrink-0">
                    {cfgPrelimPromoMode === 'ratio' ? '全国初赛晋级比例（前）' : '全国总决赛晋级名额（共）'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={cfgPrelimPromoMode === 'ratio' ? 100 : 500}
                    value={cfgPrelimPromoVal}
                    onChange={(e) => setCfgPrelimPromoVal(Number(e.target.value))}
                    className="w-28 px-3 py-2 text-sm font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    {cfgPrelimPromoMode === 'ratio' ? '%' : '支'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 6. 评分维度动态模板与分差预警配置 */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#0284C7]" />
                  <span>评分维度动态模板与分差预警配置</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自定义专家评审打分维度（如“应用性(10分)”、“创新性(10分)”），支持自由增删改及极差超限标红预警
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono-num px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-[#0369A1] font-bold">
                  当前维度满分合计：{totalMaxScore} 分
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

            {/* 分差预警阈值 */}
            <div className="p-4 rounded-xl bg-white border border-red-200/90 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <span className="font-extrabold text-red-700">分差预警阈值：</span>
                同一作品多位专家打分的最高分与最低分之差大于该阈值时，系统在初赛评审列表与评分详情中自动标红预警。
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
                <span className="text-xs font-bold text-red-700">分标红预警</span>
              </div>
            </div>

            {/* 动态维度表格化桌面行 */}
            <div className="space-y-2">
              <div className="hidden md:grid md:grid-cols-12 gap-3 px-3.5 text-[11px] font-bold text-slate-500">
                <div className="md:col-span-3">维度名称 *</div>
                <div className="md:col-span-2">满分分值 *</div>
                <div className="md:col-span-6">评审要点与给分参考说明</div>
                <div className="md:col-span-1 text-right">操作</div>
              </div>
              {cfgDimensions.map((dim, idx) => (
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
                  <div className="md:col-span-6">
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
              ))}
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
              onClick={() => setViewingWorkTeam(null)}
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
                      onClick={() => handleSchoolApproveWork(activeViewingWorkTeam)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>审核通过</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectReasonInput('');
                        setRejectModalTeam(activeViewingWorkTeam);
                      }}
                      className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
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

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-bold text-slate-600">成员分工说明</div>
                <p className="text-slate-800 leading-relaxed">
                  {activeViewingWorkTeam.memberDivisionText || '未填写'}
                </p>
              </div>
            </div>

            {/* 二、队长、队员与指导教师名单（队长固定第 1 顺位，队员按第 2..N 顺位排列，指导教师不参与排序） */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  二、团队成员与指导教师（共 {1 + activeViewingWorkTeam.members.length} 人）
                </h3>
                <span className="text-[11px] text-slate-500">
                  队长固定排在第 1 顺位，其余队员按证书打印顺位依次排列；指导教师不参与队员顺位排序
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4 whitespace-nowrap">证书顺位</th>
                      <th className="py-3 px-4 whitespace-nowrap">姓名</th>
                      <th className="py-3 px-4 whitespace-nowrap">队内身份</th>
                      <th className="py-3 px-4 whitespace-nowrap">所属院校</th>
                      <th className="py-3 px-4 whitespace-nowrap">手机号（脱敏）</th>
                      <th className="py-3 px-4 whitespace-nowrap">邮箱（脱敏）</th>
                      <th className="py-3 px-4 whitespace-nowrap">确认状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    <tr className="bg-sky-50/40">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-bold text-[11px]">
                          第 1 顺位（固定）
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
                              第 {idx + 2} 顺位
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
              <h3 className="text-sm font-extrabold text-slate-900">
                三、作品附件清单（4 类槽位）与历史版本记录
              </h3>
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
                          {files.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200"
                            >
                              <span className="font-semibold text-slate-800 truncate">{f.name}</span>
                              <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                                {f.sizeLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {activeViewingWorkTeam.finalSupplementAttachments.length > 0 && (
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-2">
                  <div className="font-extrabold text-emerald-800">
                    决赛补充材料（{activeViewingWorkTeam.finalSupplementAttachments.length} 个）
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {activeViewingWorkTeam.finalSupplementAttachments.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200"
                      >
                        <span className="font-semibold text-slate-800 truncate">{f.name}</span>
                        <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                          {f.sizeLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeViewingWorkTeam.versions.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>历史提交版本（{activeViewingWorkTeam.versions.length}）</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeViewingWorkTeam.versions.map((ver) => (
                      <div
                        key={ver.version}
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 flex items-center gap-2"
                      >
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] font-mono-num font-extrabold">
                          {ver.version}
                        </span>
                        <span className="text-slate-700 font-semibold">{ver.summary}</span>
                        <span className="text-slate-400 font-mono-num">({ver.submittedAt})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 四、评审得分概览（如有校赛或初赛专家记录） */}
            {(schoolRev.assignedCount > 0 || prelimRev.assignedCount > 0) && (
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
          {adminRole !== 'school_admin' && (
            <button
              type="button"
              onClick={() => handleOpenEditConfig(activeConfig)}
              className="px-3.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>编辑配置</span>
            </button>
          )}
        </div>

        {/* 规则摘要条（已移除重复视角切换，由后台顶部全局角色切换统一控制） */}
        <div className="bg-gradient-to-r from-sky-50/90 via-white to-sky-50/40 rounded-2xl border border-sky-200/90 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                作品赛业务台
              </span>
              <span className="font-bold text-[#0369A1]">
                {adminRole === 'school_admin'
                  ? `当前权限：高校管理员（仅查看 ${adminInstitutionName} 本校审核与校赛评审）`
                  : adminRole === 'secretariat_admin'
                  ? '当前权限：秘书处管理员（完整 4 阶段全流程业务视图）'
                  : '当前权限：组委会超级管理员（完整 4 阶段全流程业务视图）'}
              </span>
              {isFinalistListPublished && (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-bold">
                  决赛名单已发布（专家分配与评分已冻结锁定）
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
              <span>
                校内评审：
                <strong
                  className={
                    activeConfig.enableSchoolReview ? 'text-emerald-700' : 'text-slate-600'
                  }
                >
                  {activeConfig.enableSchoolReview ? '已开启' : '已关闭'}
                </strong>
              </span>
              <span>
                校赛晋级：
                <strong className="text-slate-900">
                  {activeConfig.schoolPromoMode === 'ratio'
                    ? `前 ${activeConfig.schoolPromoValue}%`
                    : `最多 ${activeConfig.schoolPromoValue} 支/校`}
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
              <span>
                分差预警阈值：
                <strong className="text-red-600 font-mono-num">&gt; {threshold} 分标红</strong>
              </span>
            </div>
          </div>

          {adminRole !== 'school_admin' &&
            (activeWorkbenchTab === 'audit' || activeWorkbenchTab === 'review_promote') && (
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="font-bold text-slate-600">高校筛选：</span>
                <select
                  value={schoolScopeFilter}
                  onChange={(e) => {
                    setSchoolScopeFilter(e.target.value);
                    setSelectedSchoolTeamIds([]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-bold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                >
                  <option value="all">全部高校（{availableSchoolsInEvent.length} 所）</option>
                  {availableSchoolsInEvent.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            )}
        </div>

        {/* 统一业务台 TAB 栏：超管与秘书处可见完整 4 个 TAB；高校管理员仅可见前 2 个 TAB */}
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
                资格与作品审核（{schoolTeams.length}）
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
                校赛评审与晋级申报（{schoolReviewCandidates.length}）
              </button>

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
                    晋级名单初审（{eventBatches.length} 所高校）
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
                    初赛评审与决赛生成（{prelimTeams.length} 队）
                  </button>
                </>
              )}
            </div>

            <span className="text-xs font-semibold text-slate-500 shrink-0">
              {adminRole === 'school_admin' ? (
                <>
                  当前管辖院校：<strong className="text-[#0369A1]">{adminInstitutionName}</strong>
                </>
              ) : (
                '全流程监管工作台 · 覆盖高校审核与全国初赛'
              )}
            </span>
          </div>

          {/* ==================================================================
              TAB 1：资格与作品审核
             ================================================================== */}
          {activeWorkbenchTab === 'audit' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                      {adminRole !== 'school_admin' && (
                        <th className="py-3.5 px-4 whitespace-nowrap">高校</th>
                      )}
                      <th className="py-3.5 px-4 min-w-[220px]">作品名称</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">提交时间</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">审核状态</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">校赛总分</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schoolTeams.length === 0 ? (
                      <tr>
                        <td
                          colSpan={adminRole !== 'school_admin' ? 8 : 7}
                          className="py-12 text-center text-slate-400"
                        >
                          暂未收到已提交审核的作品赛队伍
                        </td>
                      </tr>
                    ) : (
                      schoolTeams.map((team) => {
                        const st = WORKS_STATUS_META[team.status];
                        const schoolRev = computeExpertReviewSummary(team.schoolAssignedExperts);
                        return (
                          <tr key={team.id} className="hover:bg-sky-50/30">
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
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${st.badgeClass}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                                <span>{st.label}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono-num font-extrabold text-slate-900 whitespace-nowrap">
                              {activeConfig.enableSchoolReview && schoolRev.averageScore !== null
                                ? `${schoolRev.averageScore} 分`
                                : '-'}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setViewingWorkTeam(team)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                >
                                  查看作品详情
                                </button>
                                {team.status === 'pending_review' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleSchoolApproveWork(team)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                    >
                                      审核通过
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectReasonInput('');
                                        setRejectModalTeam(team);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold cursor-pointer"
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
          )}

          {/* ==================================================================
              TAB 2：校赛评审与晋级申报
             ================================================================== */}
          {activeWorkbenchTab === 'review_promote' && (
            <div className="space-y-4">
              {(() => {
                const targetUniv =
                  adminRole === 'school_admin'
                    ? adminInstitutionName
                    : schoolScopeFilter !== 'all'
                    ? schoolScopeFilter
                    : adminInstitutionName;
                const rejectedSchoolBatch = eventBatches.find(
                  (b) => b.university === targetUniv && b.status === 'rejected'
                );
                if (!rejectedSchoolBatch) return null;
                return (
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="font-extrabold text-red-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>
                          秘书处初审已驳回【{rejectedSchoolBatch.university}】上一次晋级名单申报（待高校重报）
                        </span>
                      </div>
                      <p className="text-red-700">
                        <strong>秘书处驳回原因：</strong>
                        {rejectedSchoolBatch.rejectReason ||
                          '请核实晋级队伍名单与成绩单附件后重新申报。'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenPromoDeclareModal}
                      className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shrink-0 cursor-pointer"
                    >
                      重新申报晋级队伍
                    </button>
                  </div>
                );
              })()}

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeConfig.enableSchoolReview && (
                    <button
                      type="button"
                      disabled={schoolReviewCandidates.length === 0 || isFinalistListPublished}
                      onClick={() => setAssignDrawerStage('school')}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-[#0284C7] text-[#0284C7] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>
                        分配评审专家
                        {selectedSchoolTeamIds.length > 0
                          ? `（已勾选 ${selectedSchoolTeamIds.length} 队）`
                          : `（默认全部 ${schoolReviewCandidates.length} 队）`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenPromoDeclareModal}
                    className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Send className="w-4 h-4" />
                    <span>申报晋级队伍</span>
                  </button>
                </div>

                <span className="text-xs text-slate-500">
                  {activeConfig.enableSchoolReview
                    ? `校内评审截止：${activeConfig.schoolReviewDeadline || '不限时（手动关闭）'} · 支持智能分配与单作品分配详情调整`
                    : '未开启校内评审：请直接点击【申报晋级队伍】手动勾选推荐晋级队伍并上传成绩证明材料。'}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 pl-4 pr-2 w-10">选择</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        {adminRole !== 'school_admin' && (
                          <th className="py-3.5 px-4 whitespace-nowrap">高校</th>
                        )}
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        {activeConfig.enableSchoolReview && (
                          <>
                            <th className="py-3.5 px-4 whitespace-nowrap">校内专家进度</th>
                            <th className="py-3.5 px-4 whitespace-nowrap">校赛总分</th>
                          </>
                        )}
                        <th className="py-3.5 px-4 whitespace-nowrap">当前状态</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schoolReviewCandidates.length === 0 ? (
                        <tr>
                          <td
                            colSpan={adminRole !== 'school_admin' ? 9 : 8}
                            className="py-12 text-center text-slate-400"
                          >
                            暂无已通过资格审核的队伍，请先在【资格与作品审核】完成审核
                          </td>
                        </tr>
                      ) : (
                        schoolReviewCandidates.map((team) => {
                          const checked = selectedSchoolTeamIds.includes(team.id);
                          const st = WORKS_STATUS_META[team.status];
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
                              {activeConfig.enableSchoolReview && (
                                <>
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
                                          分差 {summary.scoreDiff} 分预警
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                </>
                              )}
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold border ${st.badgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                                  <span>{st.label}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  {activeConfig.enableSchoolReview && (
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
                                      查看分配详情
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setViewingWorkTeam(team)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    作品详情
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
              TAB 3：晋级名单初审（标准表格排版，与其他列表完全统一）
             ================================================================== */}
          {adminRole !== 'school_admin' && activeWorkbenchTab === 'promo_audit' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3.5 px-4 whitespace-nowrap">申报高校</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">申报晋级队伍数</th>
                      <th className="py-3.5 px-4 min-w-[240px]">晋级队伍概览</th>
                      <th className="py-3.5 px-4 min-w-[200px]">佐证成绩单附件</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">申报人 / 提交时间</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">初审状态</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eventBatches.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          暂无高校提交的作品赛晋级申报批次
                        </td>
                      </tr>
                    ) : (
                      eventBatches.map((batch) => {
                        const batchTeams = worksTeams.filter((t) => batch.teamIds.includes(t.id));
                        return (
                          <tr key={batch.id} className="hover:bg-sky-50/30 align-top">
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
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold max-w-[260px]">
                                <Paperclip className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                                <span className="truncate">{batch.proofFileName}</span>
                                <span className="text-slate-400 font-mono-num shrink-0">
                                  ({batch.proofFileSize})
                                </span>
                              </div>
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
                                      onClick={() => handleSecretariatApproveBatch(batch)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                    >
                                      通过（进初赛）
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectBatchReason('');
                                        setRejectBatchModal(batch);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold cursor-pointer"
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
          )}

          {/* ==================================================================
              TAB 4：初赛评审与决赛生成
             ================================================================== */}
          {adminRole !== 'school_admin' && activeWorkbenchTab === 'prelim_final' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={prelimTeams.length === 0 || isFinalistListPublished}
                    onClick={() => setAssignDrawerStage('prelim')}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-[#0284C7] text-[#0284C7] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>
                      分配评审专家
                      {selectedPrelimTeamIds.length > 0
                        ? `（已选 ${selectedPrelimTeamIds.length} 队 · 强制同校回避）`
                        : `（默认全部 ${prelimTeams.length} 队 · 强制同校回避）`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={prelimTeams.length === 0}
                    onClick={handleOpenGenerateFinalists}
                    className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Award className="w-4 h-4" />
                    <span>一键生成决赛名单</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  {activeConfig.prelimReviewDeadline && (
                    <span>
                      初赛截止：
                      <strong className="font-mono-num text-slate-700">
                        {activeConfig.prelimReviewDeadline}
                      </strong>
                    </span>
                  )}
                  <span>
                    分差预警阈值：<strong className="text-red-600">&gt; {threshold} 分标红</strong>
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3.5 pl-4 pr-2 w-10">选择</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">高校</th>
                        <th className="py-3.5 px-4 min-w-[200px]">作品名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">命题方向</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">分配专家数</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">评分进度</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">总分</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {prelimTeams.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-slate-400">
                            暂无进入全国初赛评审的队伍，请先在【晋级名单初审】通过高校晋级名单
                          </td>
                        </tr>
                      ) : (
                        prelimTeams.map((team) => {
                          const checked = selectedPrelimTeamIds.includes(team.id);
                          const rev = computeExpertReviewSummary(team.prelimAssignedExperts);
                          const isScoreDiffWarn =
                            rev.scoredCount >= 2 && rev.scoreDiff > threshold;
                          const st = WORKS_STATUS_META[team.status];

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
                                <span
                                  className={`inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${st.badgeClass}`}
                                >
                                  {st.label}
                                </span>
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
                              <td className="py-3.5 px-4 font-mono-num font-bold text-slate-700 whitespace-nowrap">
                                {rev.assignedCount} 人
                              </td>
                              <td className="py-3.5 px-4 font-mono-num whitespace-nowrap">
                                <span
                                  className={
                                    rev.isAllScored
                                      ? 'text-emerald-700 font-bold'
                                      : 'text-amber-600 font-bold'
                                  }
                                >
                                  {rev.scoredCount}/{rev.assignedCount} 已评
                                </span>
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
                                      分差 {rev.scoreDiff} 分预警
                                    </span>
                                  )}
                                </div>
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
                                    查看分配详情
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setViewingWorkTeam(team)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                  >
                                    作品详情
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

        {/* ================== 业务台弹窗 4：高校【申报晋级队伍】（核心交互） ================== */}
        {showPromoDeclareModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                <div>
                  <div className="text-[11px] text-sky-100">校赛晋级推荐申报（提交至秘书处初审）</div>
                  <h3 className="text-base font-extrabold mt-0.5">
                    申报晋级队伍 · {adminInstitutionName}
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

              <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
                {/* 若有分数，提供两种模式切换；若无分数，纯手动勾选 */}
                {hasSchoolScores ? (
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-bold text-[#0369A1]">
                      检测到校赛评分结果，请选择晋级勾选模式：
                    </span>
                    <div className="inline-flex bg-white p-1 rounded-lg border border-sky-200">
                      <button
                        type="button"
                        onClick={() => {
                          setPromoSelectMode('auto');
                          const scored = eligiblePromoTeams
                            .map((t) => ({
                              t,
                              avg: computeExpertReviewSummary(t.schoolAssignedExperts).averageScore,
                            }))
                            .filter((x) => x.avg !== null)
                            .sort((a, b) => (b.avg as number) - (a.avg as number));
                          const n =
                            activeConfig.schoolPromoMode === 'ratio'
                              ? Math.max(
                                  1,
                                  Math.ceil(
                                    (eligiblePromoTeams.length * activeConfig.schoolPromoValue) / 100
                                  )
                                )
                              : Math.min(eligiblePromoTeams.length, activeConfig.schoolPromoValue);
                          setPromoCheckedIds(scored.slice(0, n).map((x) => x.t.id));
                        }}
                        className={`px-3 py-1 rounded-md font-bold cursor-pointer ${
                          promoSelectMode === 'auto'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        按得分自动勾选（前
                        {activeConfig.schoolPromoMode === 'ratio'
                          ? `${activeConfig.schoolPromoValue}%`
                          : `${activeConfig.schoolPromoValue}名`}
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
                        手动勾选
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                    当前无校赛打分记录（或未开启校内评审），请直接从下方本校队伍列表中<strong>手动勾选</strong>晋级队伍。
                  </div>
                )}

                {/* 队伍勾选列表 */}
                <div className="space-y-2">
                  {eligiblePromoTeams.length === 0 ? (
                    <div className="py-6 text-center text-slate-400">暂无可申报晋级的本校队伍</div>
                  ) : (
                    eligiblePromoTeams
                      .slice()
                      .sort(
                        (a, b) =>
                          (computeExpertReviewSummary(b.schoolAssignedExperts).averageScore ?? -1) -
                          (computeExpertReviewSummary(a.schoolAssignedExperts).averageScore ?? -1)
                      )
                      .map((t) => {
                        const avg = computeExpertReviewSummary(t.schoolAssignedExperts).averageScore;
                        const checked = promoCheckedIds.includes(t.id);
                        return (
                          <label
                            key={t.id}
                            className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer ${
                              checked
                                ? 'bg-sky-50/70 border-[#0284C7]'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  setPromoSelectMode('manual');
                                  setPromoCheckedIds((prev) =>
                                    prev.includes(t.id)
                                      ? prev.filter((id) => id !== t.id)
                                      : [...prev, t.id]
                                  );
                                }}
                                className="rounded"
                              />
                              <div className="min-w-0">
                                <div className="font-extrabold text-slate-900 truncate">
                                  {t.teamName}
                                </div>
                                <div className="text-slate-500 truncate">{t.workTitle}</div>
                              </div>
                            </div>
                            <span className="font-mono-num font-extrabold text-[#0284C7] shrink-0">
                              {avg !== null ? `${avg} 分` : '无评分'}
                            </span>
                          </label>
                        );
                      })
                  )}
                </div>

                {/* 必传：【校赛成绩单/证明材料】 */}
                <div className="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 space-y-2.5">
                  <div className="flex items-center justify-between">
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
                            name: `${adminInstitutionName}_2026作品赛校赛成绩单及公章证明.pdf`,
                            size: '2.6 MB',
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
                          });
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </div>
                  {promoProofFile ? (
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                      <span>
                        已上传：{promoProofFile.name}（{promoProofFile.size}）
                      </span>
                      <button
                        type="button"
                        onClick={() => setPromoProofFile(null)}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        移除
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500">
                      必须上传加盖院系/教务公章的校赛成绩单或推荐证明扫描件，方可提交至秘书处初审。
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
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
        )}

        {/* ================== 业务台弹窗 5：秘书处驳回高校晋级名单 ================== */}
        {rejectBatchModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
                <span>驳回【{rejectBatchModal.university}】晋级名单</span>
                <button
                  type="button"
                  onClick={() => setRejectBatchModal(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <textarea
                  rows={3}
                  value={rejectBatchReason}
                  onChange={(e) => setRejectBatchReason(e.target.value)}
                  placeholder="请输入驳回意见（如：公章不清晰 / 晋级名额超出比例要求）..."
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:border-red-500 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRejectBatchModal(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={!rejectBatchReason.trim()}
                    onClick={handleSecretariatRejectBatch}
                    className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg cursor-pointer"
                  >
                    确认驳回
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================== 业务台弹窗 5B：晋级名单初审 - 查看某高校晋级队伍明细 ================== */}
        {viewingBatchModal && (() => {
          const batchTeams = worksTeams.filter((t) => viewingBatchModal.teamIds.includes(t.id));
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                  <div>
                    <div className="text-[11px] text-sky-100">
                      高校晋级申报批次明细 · 申报人：{viewingBatchModal.submittedBy}
                    </div>
                    <h3 className="text-base font-extrabold mt-0.5">
                      {viewingBatchModal.university} — 申报晋级名单（共 {batchTeams.length} 支队伍）
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingBatchModal(null)}
                    className="text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                      <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>佐证成绩单：{viewingBatchModal.proofFileName}</span>
                      <span className="text-slate-400 font-mono-num">
                        ({viewingBatchModal.proofFileSize})
                      </span>
                    </span>
                    <span className="text-slate-500 font-mono-num">
                      申报时间：{viewingBatchModal.submittedAt}
                    </span>
                  </div>

                  {viewingBatchModal.status === 'rejected' && viewingBatchModal.rejectReason && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                      <strong>初审驳回原因：</strong>
                      {viewingBatchModal.rejectReason}
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="py-2.5 px-3.5">队伍名称</th>
                          <th className="py-2.5 px-3.5">作品名称</th>
                          <th className="py-2.5 px-3.5">赛道与方向</th>
                          <th className="py-2.5 px-3.5">校赛得分</th>
                          <th className="py-2.5 px-3.5 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {batchTeams.map((t) => {
                          const sSum = computeExpertReviewSummary(t.schoolAssignedExperts);
                          return (
                            <tr key={t.id} className="hover:bg-sky-50/30">
                              <td className="py-3 px-3.5 font-extrabold text-slate-900 whitespace-nowrap">
                                <div>{t.teamName}</div>
                                <div className="text-[11px] font-normal text-slate-400">
                                  队长：{t.captainName}
                                </div>
                              </td>
                              <td className="py-3 px-3.5 font-semibold text-slate-700">
                                {t.workTitle}
                              </td>
                              <td className="py-3 px-3.5 text-indigo-700 font-semibold whitespace-nowrap">
                                {formatWorksTrackLabel(t)}
                              </td>
                              <td className="py-3 px-3.5 font-mono-num font-extrabold text-[#0369A1] whitespace-nowrap">
                                {sSum.averageScore !== null ? `${sSum.averageScore} 分` : '-'}
                              </td>
                              <td className="py-3 px-3.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewingBatchModal(null);
                                    setViewingWorkTeam(t);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                                >
                                  查看作品详情
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
                  {viewingBatchModal.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const target = viewingBatchModal;
                          setViewingBatchModal(null);
                          setRejectBatchReason('');
                          setRejectBatchModal(target);
                        }}
                        className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
                      >
                        驳回名单
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSecretariatApproveBatch(viewingBatchModal);
                          setViewingBatchModal(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        通过（进初赛）
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingBatchModal(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    关闭
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================== 业务台弹窗 6：3步走【分配评审专家】全屏抽屉（校赛 & 初赛统一） ================== */}
        {assignDrawerStage && (
          <WorksExpertAssignDrawer
            key={`${assignDrawerStage}-${activeConfig.id}`}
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
            adminName={adminName}
            adminInstitutionName={adminInstitutionName}
            onClose={() => setDetailModalState(null)}
            onUpdateTeamExperts={handleUpdateSingleTeamExperts}
            onSimulateScore={handleSimulateExpertScoring}
            onAddAuditLog={onAddAuditLog}
            onSendSystemNotification={onSendSystemNotification}
          />
        )}

        {/* ================== 业务台弹窗 8：秘书处【一键生成决赛名单】并【发布】 ================== */}
        {showFinalistGenModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-6 py-4 bg-[#0284C7] text-white flex items-center justify-between shrink-0">
                <div>
                  <div className="text-[11px] text-sky-100">
                    系统已按初赛总分降序及配置规则（
                    {activeConfig.prelimPromoMode === 'ratio'
                      ? `前 ${activeConfig.prelimPromoValue}%`
                      : `全国 ${activeConfig.prelimPromoValue} 支`}
                    ）自动勾选入围队伍
                  </div>
                  <h3 className="text-base font-extrabold mt-0.5">
                    确认并发布全国总决赛晋级名单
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

              <div className="p-6 space-y-3 overflow-y-auto flex-1 text-xs">
                <p className="text-slate-600">
                  秘书处可对系统自动勾选的入围名单进行人工微调，点击下方【发布决赛名单】后，勾选队伍状态立即变更为「已晋级决赛」，其余变更为「已淘汰」。
                </p>
                {prelimTeams
                  .slice()
                  .sort(
                    (a, b) =>
                      (computeExpertReviewSummary(b.prelimAssignedExperts).averageScore ?? -1) -
                      (computeExpertReviewSummary(a.prelimAssignedExperts).averageScore ?? -1)
                  )
                  .map((t, index) => {
                    const rev = computeExpertReviewSummary(t.prelimAssignedExperts);
                    const checked = finalistCheckedIds.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-400'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFinalistCheckedIds((prev) =>
                                prev.includes(t.id)
                                  ? prev.filter((id) => id !== t.id)
                                  : [...prev, t.id]
                              )
                            }
                            className="rounded"
                          />
                          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-mono-num font-extrabold flex items-center justify-center shrink-0">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 truncate">
                              {t.teamName} · <span className="text-[#0369A1]">{t.university}</span>
                            </div>
                            <div className="text-slate-500 truncate">{t.workTitle}</div>
                          </div>
                        </div>
                        <span className="font-mono-num font-extrabold text-[#0284C7] shrink-0">
                          {rev.averageScore !== null ? `${rev.averageScore} 分` : '未评完'}
                        </span>
                      </label>
                    );
                  })}
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  拟晋级决赛：<strong className="text-emerald-700">{finalistCheckedIds.length}</strong> /{' '}
                  {prelimTeams.length} 支队伍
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
        )}
      </div>
    );
  }

  // ============================================================================
  // 视图 1：一级列表页（报名管理 -> 作品赛报名管理，与防护赛报名管理列表页完全对齐）
  // ============================================================================
  return (
    <div className="space-y-5 pb-12">
      {/* 筛选与新增按钮栏（顺序与防护赛报名管理完全一致：状态筛选 -> 赛事搜索 -> 主操作按钮） */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 whitespace-nowrap">报名状态：</span>
            <select
              value={regStatusFilter}
              onChange={(e) =>
                setRegStatusFilter(e.target.value as 'all' | 'upcoming' | 'open' | 'ended')
              }
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部报名状态 ({regStatusCounts.all})</option>
              <option value="upcoming">未开始 ({regStatusCounts.upcoming})</option>
              <option value="open">开启中 ({regStatusCounts.open})</option>
              <option value="ended">已截止 ({regStatusCounts.ended})</option>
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
            <span>新增作品赛报名配置</span>
          </button>
        )}
      </div>

      {/* 作品赛报名管理一级表格（列结构、间距、色彩与防护赛报名管理完全一致） */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3.5 px-4 min-w-[260px]">关联赛事名称</th>
                <th className="py-3.5 px-4 whitespace-nowrap">报名起止时间（精确到时分秒）</th>
                <th className="py-3.5 px-4 whitespace-nowrap">
                  {adminRole === 'school_admin' ? '本校已报队伍数' : '已报名队伍数'}
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">评审与晋级规则</th>
                <th className="py-3.5 px-4 whitespace-nowrap">状态</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs bg-white">
              {filteredConfigs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    暂无符合条件的作品赛报名配置记录
                  </td>
                </tr>
              ) : (
                filteredConfigs.map((cfg) => {
                  const comp = competitions.find((c) => c.id === cfg.eventId);
                  const regSt = computeWorksRegStatus(cfg);
                  const teamsCount = worksTeams.filter(
                    (t) =>
                      t.competitionId === cfg.eventId &&
                      t.status !== 'disbanded' &&
                      (adminRole !== 'school_admin' || t.university === adminInstitutionName)
                  ).length;
                  const dotColor =
                    regSt.key === 'open'
                      ? 'bg-emerald-500'
                      : regSt.key === 'upcoming'
                      ? 'bg-sky-500'
                      : 'bg-slate-400';

                  return (
                    <tr key={cfg.id} className="hover:bg-sky-50/40 transition-colors">
                      <td className="py-4 px-4 align-middle">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {comp?.title || cfg.eventId}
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
                        <span className="text-slate-500 ml-1">支队伍</span>
                      </td>

                      <td className="py-4 px-4 align-middle whitespace-nowrap text-[11px]">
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
                              setSelectedSchoolTeamIds([]);
                              setSelectedPrelimTeamIds([]);
                              setSubView('workbench');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>查看报名</span>
                          </button>

                          {adminRole !== 'school_admin' && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditConfig(cfg)}
                              className="text-[#0284C7] hover:text-[#0369A1] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <span>编辑配置</span>
                            </button>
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
  );
};
