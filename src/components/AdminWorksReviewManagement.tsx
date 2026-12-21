import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  RotateCcw,
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Video,
  FileArchive,
  Paperclip,
  Award,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
  Lock,
  Save,
  Send,
  CheckSquare,
  Square,
  Sparkles,
  Loader2,
  Play,
  ClipboardCheck,
  EyeOff,
  ExternalLink,
  History,
  FileCheck2,
} from 'lucide-react';
import {
  computeCompetitionStatus,
  getCompetitionStatusLabel,
  type CompetitionCatalogItem,
} from '../data/competitionData';
import {
  WORKS_PROPOSITION_DIRECTIONS,
  DEFAULT_WORKS_SCORING_DIMENSIONS,
  formatWorksTrackLabel,
  getLatestWorksVersion,
  getWorksWorkCode,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksAttachmentItem,
  type WorksExpertScoreRecord,
} from '../data/worksCompetitionData';
import {
  getAttachmentPreviewCategory,
  buildMockPreviewImageDataUrl,
  openDocumentPreviewInNewWindow,
} from '../utils/attachmentPreview';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import { SearchableSchoolSelect } from './SearchableSchoolSelect';

interface AdminWorksReviewManagementProps {
  reviewStage: 'school' | 'prelim';
  competitions: CompetitionCatalogItem[];
  worksConfigs: WorksRegistrationConfig[];
  worksTeams: WorksTeamRecord[];
  onUpdateWorksTeams: React.Dispatch<React.SetStateAction<WorksTeamRecord[]>>;
  institutions?: { id: string; name: string; platformStatus?: string }[];
  adminRole?: BackendAdminRoleType;
  adminName: string;
  adminInstitutionName: string;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast?: (msg: string) => void;
}

const PLATFORM_REF_TIME = '2026-10-28 12:00:00';

const PROGRESS_WIDTH_CLASSES = [
  'w-0',
  'w-[10%]',
  'w-[20%]',
  'w-[30%]',
  'w-[40%]',
  'w-[50%]',
  'w-[60%]',
  'w-[70%]',
  'w-[80%]',
  'w-[90%]',
  'w-full',
] as const;

function getProgressWidthClass(pct: number): string {
  const clamped = Math.max(0, Math.min(100, pct));
  if (clamped === 0) return PROGRESS_WIDTH_CLASSES[0];
  const idx = Math.min(10, Math.max(1, Math.round(clamped / 10)));
  return PROGRESS_WIDTH_CLASSES[idx];
}

function normalizeReviewerName(name: string): string {
  return name.replace(/（.*?）/g, '').replace(/\s+(教授|副教授|研究员|高级工程师).*$/, '').trim();
}

/** 获取某队伍在当前评审轮次的评委记录与评审状态（优先匹配当前登录评审人） */
function resolveTeamStageReview(
  team: WorksTeamRecord,
  stage: 'school' | 'prelim',
  reviewerName?: string
): {
  isScored: boolean;
  hasDraft: boolean;
  displayScore: number | null;
  targetSlot: WorksExpertScoreRecord | null;
  pendingSlots: WorksExpertScoreRecord[];
} {
  const rawList = stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
  const list = (rawList || []).filter((e) => !e.isVoided);
  if (list.length === 0) {
    return {
      isScored: false,
      hasDraft: false,
      displayScore: null,
      targetSlot: null,
      pendingSlots: [],
    };
  }

  const cleanReviewer = reviewerName ? normalizeReviewerName(reviewerName) : '';
  const matchedOwnSlot = cleanReviewer
    ? list.find((e) => {
        const cleanExp = normalizeReviewerName(e.expertName);
        return cleanExp === cleanReviewer || e.expertName.includes(cleanReviewer);
      })
    : undefined;

  if (matchedOwnSlot) {
    const hasDraft = Boolean(
      matchedOwnSlot.status === 'pending' &&
        ((matchedOwnSlot.draftScoresByDimension &&
          Object.keys(matchedOwnSlot.draftScoresByDimension).length > 0) ||
          (matchedOwnSlot.draftComment && matchedOwnSlot.draftComment.trim().length > 0))
    );
    return {
      isScored: matchedOwnSlot.status === 'scored',
      hasDraft,
      displayScore:
        matchedOwnSlot.status === 'scored' && typeof matchedOwnSlot.totalScore === 'number'
          ? matchedOwnSlot.totalScore
          : null,
      targetSlot: matchedOwnSlot,
      pendingSlots: matchedOwnSlot.status === 'pending' ? [matchedOwnSlot] : [],
    };
  }

  const pendingSlots = list.filter((e) => e.status === 'pending');
  if (pendingSlots.length > 0) {
    const firstPending = pendingSlots[0];
    const hasDraft = Boolean(
      (firstPending.draftScoresByDimension &&
        Object.keys(firstPending.draftScoresByDimension).length > 0) ||
        (firstPending.draftComment && firstPending.draftComment.trim().length > 0)
    );
    return {
      isScored: false,
      hasDraft,
      displayScore: null,
      targetSlot: firstPending,
      pendingSlots,
    };
  }

  const scoredSlots = list.filter(
    (e) => e.status === 'scored' && typeof e.totalScore === 'number'
  );
  const avg =
    scoredSlots.length > 0
      ? Number(
          (
            scoredSlots.reduce((sum, item) => sum + (item.totalScore || 0), 0) / scoredSlots.length
          ).toFixed(1)
        )
      : null;
  return {
    isScored: true,
    hasDraft: false,
    displayScore: avg,
    targetSlot: scoredSlots[scoredSlots.length - 1] || list[0],
    pendingSlots: [],
  };
}

export const AdminWorksReviewManagement: React.FC<AdminWorksReviewManagementProps> = ({
  reviewStage,
  competitions,
  worksConfigs,
  worksTeams,
  onUpdateWorksTeams,
  institutions = [],
  adminRole = 'school_admin',
  adminName,
  adminInstitutionName,
  onAddAuditLog,
  onToast,
}) => {
  const isSchoolStage = reviewStage === 'school';
  const stageLabel = isSchoolStage ? '校内评审' : '初赛评审';
  const showSchoolFilterForManager =
    isSchoolStage && (adminRole === 'super_admin' || adminRole === 'secretariat_admin');

  // 超级管理员/秘书处管理员视角下，校内评审可选院校列表（优先包含已有校内评审作品的院校，其次补充启用中的院校）
  const schoolFilterOptions = useMemo(() => {
    const ordered = new Set<string>();
    worksTeams.forEach((t) => {
      if (
        t.university &&
        (t.status === 'school_reviewing' || t.schoolAssignedExperts.length > 0)
      ) {
        ordered.add(t.university);
      }
    });
    worksTeams.forEach((t) => {
      if (t.university) ordered.add(t.university);
    });
    institutions
      .filter((inst) => inst.platformStatus !== 'disabled')
      .forEach((inst) => {
        if (inst.name) ordered.add(inst.name);
      });
    return Array.from(ordered);
  }, [worksTeams, institutions]);

  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>(
    () => schoolFilterOptions[0] || ''
  );

  useEffect(() => {
    if (!showSchoolFilterForManager) return;
    if (
      schoolFilterOptions.length > 0 &&
      (!selectedSchoolFilter || !schoolFilterOptions.includes(selectedSchoolFilter))
    ) {
      setSelectedSchoolFilter(schoolFilterOptions[0]);
    }
  }, [showSchoolFilterForManager, schoolFilterOptions, selectedSchoolFilter]);

  const effectiveSchoolName = isSchoolStage
    ? showSchoolFilterForManager
      ? selectedSchoolFilter || schoolFilterOptions[0] || ''
      : adminInstitutionName
    : '';

  // 一级页面 / 二级页面切换
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // 切换子菜单（校内评审 <-> 初赛评审）时自动回到一级赛事列表
  useEffect(() => {
    setSelectedEventId(null);
    setSelectedTeamIds([]);
  }, [reviewStage]);

  // 一级页面筛选
  const [compSearchKw, setCompSearchKw] = useState('');
  const [compStatusFilter, setCompStatusFilter] = useState<'all' | 'upcoming' | 'ongoing' | 'ended'>(
    'all'
  );

  // 二级页面筛选与勾选
  const [teamSearchKw, setTeamSearchKw] = useState('');
  const [directionFilter, setDirectionFilter] = useState<string>('all');
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | 'pending' | 'scored'>('all');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  // 异步打包导出任务提示条
  const [exportJob, setExportJob] = useState<{
    status: 'packing' | 'done';
    label: string;
    progress: number;
    count: number;
  } | null>(null);

  // 查看作品详情（只读弹窗，隐藏全部队伍信息）
  const [detailTeam, setDetailTeam] = useState<WorksTeamRecord | null>(null);
  const [detailHistoryOpen, setDetailHistoryOpen] = useState(false);

  // 附件在线预览弹窗
  const [previewFileModal, setPreviewFileModal] = useState<{
    file: WorksAttachmentItem;
    team: WorksTeamRecord;
  } | null>(null);

  // 评分弹窗（核心交互）
  const [scoringModalTarget, setScoringModalTarget] = useState<{
    team: WorksTeamRecord;
    targetExpertId?: string;
    targetExpertName?: string;
    isAlreadyScored: boolean;
    isReadOnly: boolean;
    isDeadlinePassed: boolean;
    deadline: string;
  } | null>(null);
  const [scoreInputs, setScoreInputs] = useState<Record<string, string>>({});
  const [scoreComment, setScoreComment] = useState('');
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [confirmSubmitStep, setConfirmSubmitStep] = useState(false);

  const [localToast, setLocalToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setLocalToast(msg);
    setTimeout(() => setLocalToast((prev) => (prev === msg ? null : prev)), 3800);
    if (onToast) onToast(msg);
  };

  // 获取某个赛事在当前评审阶段（校内按所选院校或本校 / 初赛看全国）对应的作品集合
  const getStageTeamsForEvent = (eventId: string): WorksTeamRecord[] => {
    return worksTeams.filter((team) => {
      if (team.competitionId !== eventId) return false;
      if (isSchoolStage) {
        if (effectiveSchoolName && team.university !== effectiveSchoolName) {
          return false;
        }
        return (
          team.status === 'school_reviewing' ||
          team.schoolAssignedExperts.length > 0
        );
      } else {
        // 初赛评审看全国入围初赛/决赛/淘汰的作品
        return (
          team.status === 'prelim_reviewing' ||
          team.status === 'finalist' ||
          team.status === 'eliminated' ||
          team.prelimAssignedExperts.length > 0
        );
      }
    });
  };

  // 一级页面：赛事维度汇总行
  const competitionRows = useMemo(() => {
    return worksConfigs
      .filter(() => true)
      .map((cfg) => {
        const comp = competitions.find((c) => c.id === cfg.eventId);
        if (!comp) return null;
        const compStatus = computeCompetitionStatus(comp.startDate, comp.endDate);
        const deadline = isSchoolStage
          ? (effectiveSchoolName && cfg.schoolReviewDeadlinesByUni?.[effectiveSchoolName]) ||
            cfg.schoolReviewDeadline ||
            cfg.regEndTime
          : cfg.prelimReviewDeadline || cfg.regEndTime;
        const isDeadlinePassed = deadline < PLATFORM_REF_TIME;
        const stageTeams = getStageTeamsForEvent(cfg.eventId);
        const isStageReviewOpen = isSchoolStage
          ? Boolean(cfg.enableSchoolReview)
          : cfg.enablePrelimReview ?? true;
        let scoredCount = 0;
        let pendingCount = 0;
        stageTeams.forEach((t) => {
          const st = resolveTeamStageReview(t, reviewStage, adminName);
          if (st.isScored) scoredCount += 1;
          else pendingCount += 1;
        });
        return {
          config: cfg,
          competition: comp,
          compStatus,
          compStatusLabel: getCompetitionStatusLabel(compStatus),
          deadline,
          isDeadlinePassed,
          isStageReviewOpen,
          totalCount: stageTeams.length,
          scoredCount,
          pendingCount,
          teams: stageTeams,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .filter((row) => {
        if (compSearchKw.trim()) {
          const kw = compSearchKw.trim().toLowerCase();
          if (!row.competition.title.toLowerCase().includes(kw)) return false;
        }
        if (compStatusFilter !== 'all' && row.compStatus !== compStatusFilter) return false;
        return true;
      });
  }, [
    worksConfigs,
    competitions,
    worksTeams,
    reviewStage,
    effectiveSchoolName,
    adminName,
    compSearchKw,
    compStatusFilter,
  ]);

  const activeEventRow = useMemo(
    () => competitionRows.find((r) => r.config.eventId === selectedEventId) || null,
    [competitionRows, selectedEventId]
  );

  // 当前赛事评分维度模板
  const activeDimensions = useMemo(() => {
    if (
      activeEventRow?.config.scoringDimensions &&
      activeEventRow.config.scoringDimensions.length > 0
    ) {
      return activeEventRow.config.scoringDimensions;
    }
    return DEFAULT_WORKS_SCORING_DIMENSIONS;
  }, [activeEventRow]);

  const activeMaxTotalScore = useMemo(
    () => activeDimensions.reduce((sum, d) => sum + d.maxScore, 0),
    [activeDimensions]
  );

  // 二级页面：过滤后的待评作品列表（严格隐藏队伍信息，仅按作品名称等检索）
  const filteredStageWorks = useMemo(() => {
    if (!activeEventRow) return [];
    return activeEventRow.teams
      .map((team) => {
        const review = resolveTeamStageReview(team, reviewStage, adminName);
        return { team, review };
      })
      .filter(({ team, review }) => {
        if (teamSearchKw.trim()) {
          const kw = teamSearchKw.trim().toLowerCase();
          const code = getWorksWorkCode(team).toLowerCase();
          if (!team.workTitle.toLowerCase().includes(kw) && !code.includes(kw)) {
            return false;
          }
        }
        if (directionFilter !== 'all') {
          const teamDir =
            team.trackType === '自由作品赛' ? '自由作品赛' : team.propositionDirection || '';
          if (teamDir !== directionFilter) return false;
        }
        if (reviewStatusFilter === 'scored' && !review.isScored) return false;
        if (reviewStatusFilter === 'pending' && review.isScored) return false;
        return true;
      });
  }, [
    activeEventRow,
    reviewStage,
    adminName,
    teamSearchKw,
    directionFilter,
    reviewStatusFilter,
  ]);

  // 触发下载辅助函数（生成打包清单/文件下载）
  const triggerTextFileDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // 【导出作品】：异步打包下载（未勾选 -> 下载当前筛选条件全部；已勾选 -> 下载所选队伍附件）
  const handleAsyncExportWorks = () => {
    if (!activeEventRow) return;
    const targets =
      selectedTeamIds.length > 0
        ? filteredStageWorks.filter((item) => selectedTeamIds.includes(item.team.id))
        : filteredStageWorks;

    if (targets.length === 0) {
      notify('当前筛选条件下没有可导出的作品。');
      return;
    }

    const modeDesc =
      selectedTeamIds.length > 0
        ? `已勾选的 ${targets.length} 件作品附件包`
        : `当前筛选条件下的全部 ${targets.length} 件作品附件包`;

    setExportJob({
      status: 'packing',
      label: `正在异步打包：${modeDesc}...`,
      progress: 25,
      count: targets.length,
    });

    setTimeout(() => {
      setExportJob((prev) => (prev ? { ...prev, progress: 70 } : null));
    }, 450);

    setTimeout(() => {
      const manifestLines = [
        `赛事名称：${activeEventRow.competition.title}`,
        `评审阶段：${stageLabel}`,
        `隐私保护：评审端已屏蔽全部参赛队伍信息`,
        `导出范围：${modeDesc}`,
        `导出时间：2026-10-28 16:10:00`,
        '------------------------------------------------------------',
        ...targets.map(({ team, review }, i) => {
          const files = team.attachments.map((a) => `${a.name} [${a.sizeLabel}]`).join('；');
          return `${i + 1}. 作品名称：${team.workTitle}\n   赛道方向：${formatWorksTrackLabel(team)}\n   评审状态：${
            review.isScored ? `已评（${review.displayScore} 分）` : '未评'
          }\n   包含附件：${files || '无'}`;
        }),
      ];
      triggerTextFileDownload(
        `${stageLabel}_作品导出打包清单_${targets.length}件作品.txt`,
        manifestLines.join('\n')
      );
      setExportJob({
        status: 'done',
        label: `打包完成！已开始下载 ${modeDesc}`,
        progress: 100,
        count: targets.length,
      });
      notify(`已完成异步打包下载：${modeDesc}`);
      setTimeout(() => setExportJob(null), 3500);
    }, 1000);
  };

  // 单件作品【打包下载】
  const handleDownloadSingleTeamBundle = (team: WorksTeamRecord) => {
    const safeTitle = team.workTitle.slice(0, 24).replace(/[\\/:*?"<>|]/g, '_');
    const content = [
      `作品打包清单（${stageLabel}）`,
      `作品名称：${team.workTitle}`,
      `赛道方向：${formatWorksTrackLabel(team)}`,
      '附件列表：',
      ...team.attachments.map((a, i) => `${i + 1}. [${a.slot}] ${a.name} (${a.sizeLabel})`),
    ].join('\n');
    triggerTextFileDownload(`${safeTitle}_作品附件包.txt`, content);
    notify(`已开始打包下载《${team.workTitle}》的全部作品附件（共 ${team.attachments.length} 个文件）`);
  };

  // 单文件下载
  const handleDownloadSingleFile = (file: WorksAttachmentItem) => {
    triggerTextFileDownload(
      `${file.name}.txt`,
      `文件名称：${file.name}\n文件大小：${file.sizeLabel}\n上传时间：${file.uploadedAt}\n说明：长城杯作品评审安全下载文件。`
    );
    notify(`已开始下载文件：${file.name}`);
  };

  // 全选 / 单选
  const isAllFilteredSelected =
    filteredStageWorks.length > 0 &&
    filteredStageWorks.every((item) => selectedTeamIds.includes(item.team.id));

  const handleToggleSelectAll = () => {
    if (isAllFilteredSelected) {
      setSelectedTeamIds([]);
    } else {
      setSelectedTeamIds(filteredStageWorks.map((item) => item.team.id));
    }
  };

  const handleToggleSelectTeam = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  // 打开【评分】弹窗
  const handleOpenScoringModal = (team: WorksTeamRecord) => {
    if (!activeEventRow) return;
    if (!activeEventRow.isStageReviewOpen) {
      notify(`${stageLabel}开关当前处于关闭状态，无法开展${stageLabel}评分操作！`);
      return;
    }
    const review = resolveTeamStageReview(team, reviewStage, adminName);
    const initialScores: Record<string, string> = {};

    if (review.isScored && review.targetSlot) {
      activeDimensions.forEach((dim) => {
        const val = review.targetSlot?.scoresByDimension?.[dim.id];
        initialScores[dim.id] = typeof val === 'number' ? String(val) : '';
      });
      setScoreComment(review.targetSlot.comment || '');
    } else if (review.targetSlot?.draftScoresByDimension) {
      activeDimensions.forEach((dim) => {
        const val = review.targetSlot?.draftScoresByDimension?.[dim.id];
        initialScores[dim.id] = typeof val === 'number' ? String(val) : '';
      });
      setScoreComment(review.targetSlot.draftComment || '');
    } else {
      activeDimensions.forEach((dim) => {
        initialScores[dim.id] = '';
      });
      setScoreComment('');
    }

    setScoreInputs(initialScores);
    setScoreError(null);
    setConfirmSubmitStep(false);
    setScoringModalTarget({
      team,
      targetExpertId: review.targetSlot?.expertId,
      targetExpertName: review.targetSlot?.expertName,
      isAlreadyScored: review.isScored,
      isReadOnly: activeEventRow.isDeadlinePassed || !activeEventRow.isStageReviewOpen,
      isDeadlinePassed: activeEventRow.isDeadlinePassed,
      deadline: activeEventRow.deadline,
    });
  };

  // 实时计算当前总分
  const liveTotalScore = useMemo(() => {
    let total = 0;
    activeDimensions.forEach((dim) => {
      const raw = scoreInputs[dim.id];
      const num = parseFloat(raw);
      if (!Number.isNaN(num) && num >= 0) {
        total += Math.min(num, dim.maxScore);
      }
    });
    return Number(total.toFixed(1));
  }, [activeDimensions, scoreInputs]);

  // 校验评分表单
  const validateScoreInputs = (requireAllFilled: boolean): Record<string, number> | null => {
    const parsed: Record<string, number> = {};
    for (const dim of activeDimensions) {
      const raw = (scoreInputs[dim.id] ?? '').trim();
      if (!raw) {
        if (requireAllFilled) {
          setScoreError(`请填写「${dim.name}」维度的得分（0 ~ ${dim.maxScore} 分）`);
          return null;
        }
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num) || num < 0 || num > dim.maxScore) {
        setScoreError(`「${dim.name}」得分须在 0 ~ ${dim.maxScore} 分之间`);
        return null;
      }
      parsed[dim.id] = Number(num.toFixed(1));
    }
    return parsed;
  };

  // 写入草稿【暂存】（保存数据，但评审状态仍为“未评”）
  const handleSaveDraftScore = () => {
    if (!scoringModalTarget || scoringModalTarget.isReadOnly || scoringModalTarget.isAlreadyScored) return;
    const parsed = validateScoreInputs(false);
    if (!parsed) return;

    const nowTime = '2026-10-28 16:15:00';
    onUpdateWorksTeams((prev) =>
      prev.map((team) => {
        if (team.id !== scoringModalTarget.team.id) return team;
        const fieldKey = isSchoolStage ? 'schoolAssignedExperts' : 'prelimAssignedExperts';
        const list = [...team[fieldKey]];
        const targetIdx = scoringModalTarget.targetExpertId
          ? list.findIndex(
              (e) =>
                !e.isVoided &&
                e.expertId === scoringModalTarget.targetExpertId &&
                e.status === 'pending'
            )
          : list.findIndex((e) => !e.isVoided && e.status === 'pending');

        if (targetIdx !== -1) {
          list[targetIdx] = {
            ...list[targetIdx],
            draftScoresByDimension: parsed,
            draftComment: scoreComment.trim(),
            draftSavedAt: nowTime,
          };
        } else {
          list.push({
            expertId: `exp-current-${Date.now()}`,
            expertName: adminName,
            expertUniversity: adminInstitutionName,
            expertTitle: '评审专家',
            status: 'pending',
            scoresByDimension: {},
            draftScoresByDimension: parsed,
            draftComment: scoreComment.trim(),
            draftSavedAt: nowTime,
          });
        }
        return { ...team, [fieldKey]: list, updatedAt: nowTime };
      })
    );

    const workCode = getWorksWorkCode(scoringModalTarget.team);
    onAddAuditLog?.({
      operator: adminName,
      operatorName: adminName,
      operatorRole:
        adminRole === 'school_expert'
          ? '高校专家'
          : adminRole === 'competition_expert'
          ? '大赛专家'
          : adminRole === 'super_admin'
          ? '超级管理员'
          : adminRole === 'secretariat_admin'
          ? '秘书处'
          : '高校管理员',
      ip: '114.247.50.18',
      location: '北京市海淀区',
      device: 'Windows 11 / Chrome 130.0',
      action: `${stageLabel}评分草稿暂存`,
      behaviorType: '评分',
      result: '成功',
      businessObject: `${activeEventRow?.competition.title || '作品赛'} · ${scoringModalTarget.team.workTitle}`,
      businessId: workCode,
      relatedCompetition: activeEventRow?.competition.title,
      relatedTeam: scoringModalTarget.team.teamName,
      relatedWork: `${workCode} ${scoringModalTarget.team.workTitle}`,
      detail: `专家 ${adminName} 在【${stageLabel}】暂存作品《${scoringModalTarget.team.workTitle}》（编号 ${workCode}）评分草稿。`,
    });

    setScoringModalTarget(null);
    notify(
      `已暂存《${scoringModalTarget.team.workTitle}》的评分草稿，当前评审状态仍为「未评」。`
    );
  };

  // 【提交评分】（评审截止时间前支持重复修改评分，超截止时间锁定）
  const handleSubmitFinalScore = () => {
    if (!scoringModalTarget || scoringModalTarget.isReadOnly || scoringModalTarget.isDeadlinePassed) {
      return;
    }
    const parsed = validateScoreInputs(true);
    if (!parsed) return;

    if (!confirmSubmitStep) {
      setScoreError(null);
      setConfirmSubmitStep(true);
      return;
    }

    const finalTotal = Number(
      Object.values(parsed)
        .reduce((a, b) => a + b, 0)
        .toFixed(1)
    );
    const nowTime = '2026-10-28 16:20:00';
    const fieldKey = isSchoolStage ? 'schoolAssignedExperts' : 'prelimAssignedExperts';
    const prevList = scoringModalTarget.team[fieldKey];
    const prevIdx = scoringModalTarget.targetExpertId
      ? prevList.findIndex(
          (e) => !e.isVoided && e.expertId === scoringModalTarget.targetExpertId
        )
      : prevList.findIndex((e) => !e.isVoided && e.status === 'pending');
    const prevRecord = prevIdx !== -1 ? prevList[prevIdx] : undefined;
    const prevTotalText =
      prevRecord?.status === 'scored' && typeof prevRecord.totalScore === 'number'
        ? `${prevRecord.totalScore} 分`
        : '未评分';

    onUpdateWorksTeams((prev) =>
      prev.map((team) => {
        if (team.id !== scoringModalTarget.team.id) return team;
        const list = [...team[fieldKey]];
        const targetIdx = scoringModalTarget.targetExpertId
          ? list.findIndex(
              (e) => !e.isVoided && e.expertId === scoringModalTarget.targetExpertId
            )
          : list.findIndex((e) => !e.isVoided && e.status === 'pending');

        if (targetIdx !== -1) {
          list[targetIdx] = {
            ...list[targetIdx],
            status: 'scored',
            scoresByDimension: parsed,
            totalScore: finalTotal,
            comment: scoreComment.trim() || '评审通过。',
            scoredAt: nowTime,
            draftScoresByDimension: undefined,
            draftComment: undefined,
          };
        } else {
          list.push({
            expertId: `exp-current-${Date.now()}`,
            expertName: adminName,
            expertUniversity: adminInstitutionName,
            expertTitle: '评审专家',
            status: 'scored',
            scoresByDimension: parsed,
            totalScore: finalTotal,
            comment: scoreComment.trim() || '评审通过。',
            scoredAt: nowTime,
          });
        }
        return { ...team, [fieldKey]: list, updatedAt: nowTime };
      })
    );

    const wasEdit = scoringModalTarget.isAlreadyScored;
    const workCode = getWorksWorkCode(scoringModalTarget.team);
    onAddAuditLog?.({
      operator: adminName,
      operatorName: adminName,
      operatorRole:
        adminRole === 'school_expert'
          ? '高校专家'
          : adminRole === 'competition_expert'
          ? '大赛专家'
          : adminRole === 'super_admin'
          ? '超级管理员'
          : adminRole === 'secretariat_admin'
          ? '秘书处'
          : '高校管理员',
      ip: '114.247.50.18',
      location: '北京市海淀区',
      device: 'Windows 11 / Chrome 130.0',
      action: wasEdit ? `${stageLabel}修改评分` : `${stageLabel}提交评分`,
      behaviorType: '评分',
      result: '成功',
      businessObject: `${activeEventRow?.competition.title || '作品赛'} · ${scoringModalTarget.team.workTitle}`,
      businessId: workCode,
      relatedCompetition: activeEventRow?.competition.title,
      relatedTeam: scoringModalTarget.team.teamName,
      relatedWork: `${workCode} ${scoringModalTarget.team.workTitle}`,
      versionInfo: wasEdit ? '评审复核修正' : '首次正式打分',
      detail: `${stageLabel}完成作品《${scoringModalTarget.team.workTitle}》（编号 ${workCode}）${wasEdit ? '评分修正' : '正式打分'}，总分 ${finalTotal} 分。`,
      diffSnapshots: [
        {
          field: `${stageLabel}总分`,
          before: prevTotalText,
          after: `${finalTotal} 分`,
        },
        {
          field: '各维度得分',
          before:
            prevRecord?.status === 'scored'
              ? activeDimensions
                  .map((d) => `${d.name}:${prevRecord.scoresByDimension?.[d.id] ?? '-'} `)
                  .join('；')
              : '未提交',
          after: activeDimensions
            .map((d) => `${d.name}:${parsed[d.id] ?? 0}`)
            .join('；'),
        },
      ],
    });

    setScoringModalTarget(null);
    setConfirmSubmitStep(false);
    notify(
      wasEdit
        ? `评分已更新提交（总分 ${finalTotal} 分），在评审截止时间前仍可继续调整！`
        : `评分已正式提交（总分 ${finalTotal} 分），在评审截止时间前仍可修改！`
    );
  };

  // 按分类整理附件（方案、视频、代码及其他补充）
  const groupAttachmentsByCategory = (attachments: WorksAttachmentItem[]) => {
    return [
      {
        key: 'techDoc',
        title: '技术方案文档',
        icon: FileText,
        items: attachments.filter((a) => a.slot === 'techDoc'),
      },
      {
        key: 'demoVideo',
        title: '作品演示视频',
        icon: Video,
        items: attachments.filter((a) => a.slot === 'demoVideo'),
      },
      {
        key: 'codePackage',
        title: '源代码与可执行包',
        icon: FileArchive,
        items: attachments.filter((a) => a.slot === 'codePackage'),
      },
      {
        key: 'supplement',
        title: '其他补充证明材料',
        icon: Paperclip,
        items: attachments.filter((a) => a.slot === 'supplement'),
      },
    ];
  };

  // =========================================================================
  // 渲染一级页面：赛事维度列表
  // =========================================================================
  if (!selectedEventId || !activeEventRow) {
    return (
      <div className="space-y-5">
        {/* 顶部标题卡片 */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">作品评审 · {stageLabel}</h2>
                <span className="px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0284C7] text-xs font-bold">
                  {isSchoolStage
                    ? showSchoolFilterForManager
                      ? `当前筛选院校：${effectiveSchoolName || '未选择'}`
                      : `数据源：本校（${adminInstitutionName}）`
                    : '数据源：全国入围作品'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSchoolStage
                  ? showSchoolFilterForManager
                    ? '按院校区分各高校的校内评审截止时间、校内专家池及校内评审进度（默认选中第一个院校）'
                    : '面向本校已进入校内评审阶段的作品赛队伍开展专家评审、防泄密预览与动态维度打分'
                  : '面向全国经高校晋级申报并进入全国初赛评审的作品开展盲评打分、附件导出与进度追踪'}
              </p>
            </div>
          </div>
        </div>

        {/* 筛选条 */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-wrap items-center gap-3">
          {showSchoolFilterForManager && (
            <div className="w-full sm:w-64 shrink-0">
              <SearchableSchoolSelect
                value={selectedSchoolFilter}
                onChange={(val) => {
                  setSelectedSchoolFilter(val);
                  setSelectedTeamIds([]);
                }}
                options={schoolFilterOptions}
                allLabel=""
                placeholder="搜索并选择高校..."
              />
            </div>
          )}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={compSearchKw}
              onChange={(e) => setCompSearchKw(e.target.value)}
              placeholder="搜索作品赛赛事名称..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={compStatusFilter}
            onChange={(e) =>
              setCompStatusFilter(e.target.value as 'all' | 'upcoming' | 'ongoing' | 'ended')
            }
            className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
          >
            <option value="all">全部赛事状态</option>
            <option value="ongoing">进行中</option>
            <option value="upcoming">即将开始</option>
            <option value="ended">已结束</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setCompSearchKw('');
              setCompStatusFilter('all');
              if (showSchoolFilterForManager && schoolFilterOptions[0]) {
                setSelectedSchoolFilter(schoolFilterOptions[0]);
              }
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>

        {/* 赛事维度表格 */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">赛事名称</th>
                  <th className="py-3.5 px-4">赛事起止时间</th>
                  <th className="py-3.5 px-4">当前赛事状态</th>
                  <th className="py-3.5 px-4">评审截止时间</th>
                  <th className="py-3.5 px-4">评审进度</th>
                  <th className="py-3.5 px-5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {competitionRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-slate-400">
                      暂无匹配的作品赛评审任务
                    </td>
                  </tr>
                ) : (
                  competitionRows.map((row) => {
                    const pct =
                      row.totalCount > 0 ? Math.round((row.scoredCount / row.totalCount) * 100) : 0;
                    return (
                      <tr key={row.config.id} className="hover:bg-sky-50/35 transition-colors">
                        <td className="py-4 px-5">
                          <div className="font-bold text-slate-900 text-sm">
                            {row.competition.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                              评分维度：{row.config.scoringDimensions.length} 项（满分{' '}
                              {row.config.scoringDimensions.reduce((s, d) => s + d.maxScore, 0)} 分）
                            </span>
                            {row.config.enableBlindReview && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                <EyeOff className="w-3 h-3" />
                                已开启盲评
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
                                row.isStageReviewOpen
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                              }`}
                            >
                              {row.isStageReviewOpen ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{stageLabel}已开启</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>{stageLabel}未开启</span>
                                </>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono text-slate-600 whitespace-nowrap">
                          <div>{row.competition.startDate}</div>
                          <div className="text-slate-400 text-[11px]">至 {row.competition.endDate}</div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md font-bold border ${
                              row.compStatus === 'ongoing'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : row.compStatus === 'upcoming'
                                ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {row.compStatusLabel}
                          </span>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-800">{row.deadline}</div>
                          {row.isDeadlinePassed ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 mt-0.5">
                              <Clock className="w-3 h-3" />
                              已超过评审截止时间
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mt-0.5">
                              <Clock className="w-3 h-3" />
                              评审通道开放中
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 min-w-[180px]">
                          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                            <span className="text-emerald-700">已评 {row.scoredCount}</span>
                            <span className="text-slate-300">/</span>
                            <span className="text-amber-600">待评 {row.pendingCount}</span>
                            <span className="text-[11px] font-mono text-slate-400 ml-auto">
                              {pct}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full bg-[#0284C7] rounded-full transition-all ${getProgressWidthClass(
                                pct
                              )}`}
                            />
                          </div>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={!row.isStageReviewOpen}
                            title={
                              row.isStageReviewOpen
                                ? `进入${stageLabel}`
                                : `当前${stageLabel}开关已关闭，暂不可开展${stageLabel}`
                            }
                            onClick={() => {
                              if (!row.isStageReviewOpen) {
                                notify(`${stageLabel}开关处于关闭状态，无法进入${stageLabel}！`);
                                return;
                              }
                              setSelectedEventId(row.config.eventId);
                              setSelectedTeamIds([]);
                              setTeamSearchKw('');
                              setDirectionFilter('all');
                              setReviewStatusFilter('all');
                            }}
                            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                              row.isStageReviewOpen
                                ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-xs cursor-pointer'
                                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            {!row.isStageReviewOpen && <Lock className="w-3.5 h-3.5" />}
                            <span>{row.isStageReviewOpen ? '进入作品评审' : `${stageLabel}未开启`}</span>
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
    );
  }

  // =========================================================================
  // 渲染二级页面：待评作品列表
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* 返回一级列表 + 赛事评审摘要卡片 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedEventId(null);
                setSelectedTeamIds([]);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回赛事列表</span>
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {activeEventRow.competition.title}
                </h2>
                <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284C7] text-xs font-bold">
                  {stageLabel}
                </span>
                {isSchoolStage && effectiveSchoolName && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold">
                    所属院校：{effectiveSchoolName}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
                <span>
                  评审截止时间：
                  <strong
                    className={`font-mono ${
                      activeEventRow.isDeadlinePassed ? 'text-red-600' : 'text-slate-800'
                    }`}
                  >
                    {activeEventRow.deadline}
                  </strong>
                  {activeEventRow.isDeadlinePassed && '（已截止，提交评分按钮已锁定）'}
                </span>
                <span>
                  评审进度：
                  <strong className="text-emerald-700">已评 {activeEventRow.scoredCount}</strong> /{' '}
                  <strong className="text-amber-600">待评 {activeEventRow.pendingCount}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 顶部操作栏：【导出作品】异步打包下载 */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleAsyncExportWorks}
              disabled={exportJob?.status === 'packing'}
              className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              {exportJob?.status === 'packing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                导出作品
                {selectedTeamIds.length > 0
                  ? `（已选 ${selectedTeamIds.length} 件）`
                  : `（当前筛选 ${filteredStageWorks.length} 件）`}
              </span>
            </button>
          </div>
        </div>

        {/* 评审开关关闭警告条 */}
        {!activeEventRow.isStageReviewOpen && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 text-red-600 shrink-0" />
            <span>
              当前赛事【{stageLabel}】开关处于关闭状态，评分操作已锁定（需超级管理员或秘书处管理员在作品赛报名管理开启后方可评分）。
            </span>
          </div>
        )}

        {/* 异步打包导出进度条 */}
        {exportJob && (
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold text-[#0369A1]">
              <span className="flex items-center gap-2">
                {exportJob.status === 'packing' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                <span>{exportJob.label}</span>
              </span>
              <span className="font-mono">{exportJob.progress}%</span>
            </div>
            <div className="w-full h-1.5 bg-sky-100 rounded-full overflow-hidden">
              <div
                className={`h-full bg-[#0284C7] transition-all duration-300 ${getProgressWidthClass(
                  exportJob.progress
                )}`}
              />
            </div>
          </div>
        )}
      </div>

      {localToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{localToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocalToast(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 筛选区：作品名称、作品方向、评审状态（未评/已评） */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            作品名称 / 作品编号
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={teamSearchKw}
              onChange={(e) => setTeamSearchKw(e.target.value)}
              placeholder="输入作品名称或作品编号关键词搜索"
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">作品方向</label>
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer"
          >
            <option value="all">全部作品方向</option>
            {(activeEventRow.config.propositionDirections &&
            activeEventRow.config.propositionDirections.length > 0
              ? activeEventRow.config.propositionDirections
              : WORKS_PROPOSITION_DIRECTIONS
            ).map((dir) => (
              <option key={dir} value={dir}>
                {dir}
              </option>
            ))}
            <option value="自由作品赛">自由作品赛（自主选题）</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">评审状态</label>
          <select
            value={reviewStatusFilter}
            onChange={(e) => setReviewStatusFilter(e.target.value as 'all' | 'pending' | 'scored')}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer"
          >
            <option value="all">全部状态</option>
            <option value="pending">未评</option>
            <option value="scored">已评</option>
          </select>
        </div>

        <div className="md:col-span-2 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setTeamSearchKw('');
              setDirectionFilter('all');
              setReviewStatusFilter('all');
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>
      </div>

      {/* 待评作品数据表 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1040px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-10">
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="text-slate-500 hover:text-[#0284C7] cursor-pointer flex items-center"
                    title="全选 / 取消全选"
                  >
                    {isAllFilteredSelected ? (
                      <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">作品编号</th>
                <th className="py-3.5 px-4">所选赛道</th>
                <th className="py-3.5 px-4">作品方向</th>
                <th className="py-3.5 px-4">作品名称</th>
                <th className="py-3.5 px-4">提交时间</th>
                <th className="py-3.5 px-4">评审得分</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredStageWorks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    当前筛选条件下暂无待评作品数据
                  </td>
                </tr>
              ) : (
                filteredStageWorks.map(({ team, review }) => {
                  const isChecked = selectedTeamIds.includes(team.id);
                  const workCode = getWorksWorkCode(team);
                  return (
                    <tr
                      key={team.id}
                      className={`hover:bg-sky-50/35 transition-colors ${
                        isChecked ? 'bg-sky-50/50' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectTeam(team.id)}
                          className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono-num font-bold text-[#0369A1]">
                          {workCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded font-bold border ${
                            team.trackType === '命题挑战赛'
                              ? 'bg-sky-50 text-[#0369A1] border-sky-200'
                              : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          {team.trackType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-semibold">
                        <div>
                          {team.trackType === '自由作品赛'
                            ? '自由作品赛（自主选题）'
                            : team.propositionDirection || '—'}
                        </div>
                        {team.trackType === '自由作品赛' && team.freeTrackKeyword?.primary && (
                          <div className="text-[11px] font-normal text-purple-700 mt-0.5">
                            {team.freeTrackKeyword.primary} / {team.freeTrackKeyword.secondary}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[300px]">
                        <div className="font-bold text-slate-900 line-clamp-2 leading-snug">
                          {team.workTitle}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          附件 {team.attachments.length} 份
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {team.submittedAt || team.updatedAt}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {review.isScored && review.displayScore !== null ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-sm font-extrabold text-emerald-700">
                              {review.displayScore} 分
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              已评
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400 font-mono">—</span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              {review.hasDraft ? '未评(有暂存)' : '未评'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTeam(team)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>查看详情</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSingleTeamBundle(team)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 hover:text-[#0284C7] text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>打包下载</span>
                          </button>
                          <button
                            type="button"
                            disabled={!activeEventRow.isStageReviewOpen}
                            onClick={() => handleOpenScoringModal(team)}
                            title={
                              activeEventRow.isStageReviewOpen
                                ? undefined
                                : `当前${stageLabel}开关已关闭，不可进行评分`
                            }
                            className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 shadow-2xs ${
                              !activeEventRow.isStageReviewOpen
                                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                                : review.isScored && activeEventRow.isDeadlinePassed
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer'
                                : review.isScored
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer'
                                : 'bg-[#0284C7] hover:bg-[#0369A1] text-white cursor-pointer'
                            }`}
                          >
                            {!activeEventRow.isStageReviewOpen ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Award className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {review.isScored
                                ? activeEventRow.isDeadlinePassed
                                  ? '查看评分'
                                  : '修改评分'
                                : '评分'}
                            </span>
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

      {/* =====================================================================
          弹窗一：查看作品详情（只读弹窗，严格屏蔽队伍信息）
         ===================================================================== */}
      {detailTeam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-6 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-[#0284C7] text-xs font-bold">
                    只读详情
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 truncate">
                    {detailTeam.workTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeEventRow.competition.title} · {stageLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDetailTeam(null);
                  setDetailHistoryOpen(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* 1. 作品信息 */}
              {(() => {
                const latestVer = getLatestWorksVersion(detailTeam);
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#0284C7]" />
                        <span>作品信息</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailHistoryOpen(true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>修改记录（{detailTeam.versions.length}）</span>
                      </button>
                    </div>

                    <div className="rounded-xl bg-sky-50/70 border border-sky-200 px-4 py-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-[11px]">
                      <div>
                        <span className="text-slate-500 block">当前版本</span>
                        <span className="font-mono-num font-extrabold text-[#0369A1]">
                          {latestVer?.version || 'V1.0'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">作品编号</span>
                        <span className="font-mono-num font-bold text-slate-900 break-all">
                          {getWorksWorkCode(detailTeam)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">最新提交时间戳</span>
                        <span className="font-mono-num font-bold text-slate-800">
                          {latestVer?.submittedAt || detailTeam.submittedAt || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">电子回执编号</span>
                        <span className="font-mono-num font-bold text-emerald-700 break-all">
                          {latestVer?.receiptNo || '—'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-slate-500">所选赛道：</span>
                          <span className="font-bold text-[#0284C7]">{detailTeam.trackType}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">作品方向：</span>
                          <span className="font-bold text-slate-900">
                            {detailTeam.trackType === '自由作品赛'
                              ? '自由作品赛（自主选题）'
                              : detailTeam.propositionDirection || '—'}
                          </span>
                        </div>
                        {detailTeam.trackType === '自由作品赛' && detailTeam.freeTrackKeyword?.primary && (
                          <div className="sm:col-span-2">
                            <span className="text-slate-500">技术领域关键词：</span>
                            <span className="font-bold text-purple-700">
                              {detailTeam.freeTrackKeyword.primary} / {detailTeam.freeTrackKeyword.secondary}
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-slate-500 mb-1">作品简介：</div>
                        <div className="p-3 rounded-lg bg-white border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
                          {detailTeam.workSummary}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 mb-1">核心创新点：</div>
                        <div className="p-3 rounded-lg bg-white border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
                          {detailTeam.workInnovation}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 2. 附件列表（分类展示方案、视频、代码，提供【预览】和【单文件下载】） */}
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-[#0284C7]" />
                  <span>作品提交附件清单（支持在线预览与单文件下载）</span>
                </div>

                <div className="space-y-3">
                  {groupAttachmentsByCategory(detailTeam.attachments).map((group) => {
                    const Icon = group.icon;
                    if (group.items.length === 0) return null;
                    return (
                      <div
                        key={group.key}
                        className="rounded-xl border border-slate-200 overflow-hidden"
                      >
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-slate-700 flex items-center gap-2">
                          <Icon className="w-4 h-4 text-[#0284C7]" />
                          <span>{group.title}</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            ({group.items.length})
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100 bg-white">
                          {group.items.map((att) => (
                            <div
                              key={att.id}
                              className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900">{att.name}</div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  格式：{att.ext.toUpperCase()} · 大小：{att.sizeLabel} · 上传时间：
                                  {att.uploadedAt}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewFileModal({
                                      file: att,
                                      team: detailTeam,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>预览</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadSingleFile(att)}
                                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>单文件下载</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => handleDownloadSingleTeamBundle(detailTeam)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>打包下载全部附件</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDetailTeam(null);
                  setDetailHistoryOpen(false);
                }}
                className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          弹窗一B：作品版本与修改记录（严格保留盲审脱敏，不展示队伍名称/院校/操作人姓名）
         ===================================================================== */}
      {detailTeam && detailHistoryOpen && (
        <div className="fixed inset-0 z-[65] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck2 className="w-5 h-5 text-[#0284C7] shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 truncate">
                    作品提交回执与修改记录（{detailTeam.versions.length} 次）
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {detailTeam.workTitle} · 盲审模式已自动脱敏队伍与操作人身份
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailHistoryOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 text-xs">
              {detailTeam.versions.length === 0 ? (
                <div className="py-10 text-center text-slate-400">暂无正式提交或修改记录</div>
              ) : (
                [...detailTeam.versions].reverse().map((v, idx) => (
                  <div
                    key={`${v.version}-${v.submittedAt}-${idx}`}
                    className={`rounded-xl border p-4 space-y-2 ${
                      idx === 0
                        ? 'bg-sky-50/70 border-sky-200'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-bold text-[11px]">
                          {v.version}
                        </span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                            最新版本
                          </span>
                        )}
                        <span className="font-bold text-slate-900">
                          {v.actionLabel || '作品提交'}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-500">
                        {v.submittedAt}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] bg-white rounded-lg border border-slate-200/80 px-3 py-2">
                      <div>
                        <span className="text-slate-400">提交编号：</span>
                        <span className="font-mono-num font-bold text-slate-800 break-all">
                          {v.submissionCode || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">电子回执：</span>
                        <span className="font-mono-num font-bold text-emerald-700 break-all">
                          {v.receiptNo || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">操作角色：</span>
                        <span className="font-semibold text-slate-700">
                          {v.actionType === 'admin_edit'
                            ? '组委会管理员'
                            : '参赛队长（盲审脱敏）'}
                        </span>
                      </div>
                    </div>

                    {v.workTitle && (
                      <div className="text-[11px] text-slate-700">
                        <span className="text-slate-400">版本作品名称：</span>
                        <span className="font-semibold text-slate-900">{v.workTitle}</span>
                      </div>
                    )}

                    {v.attachmentNames && v.attachmentNames.length > 0 && (
                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5 pt-0.5">
                        <span className="text-slate-400">版本附件：</span>
                        {v.attachmentNames.map((name, aIdx) => (
                          <span
                            key={aIdx}
                            className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDetailHistoryOpen(false)}
                className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          弹窗二：附件在线预览弹窗
         ===================================================================== */}
      {previewFileModal && (
        <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="text-sm font-bold truncate">{previewFileModal.file.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFileModal(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative p-8 bg-slate-100 min-h-[420px] overflow-hidden flex items-center justify-center">
              {/* 分类预览内容 */}
              <div className="relative z-10 w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-md p-6 space-y-4">
                {(() => {
                  const pFile = previewFileModal.file;
                  const pTeam = previewFileModal.team;
                  const category = getAttachmentPreviewCategory(pFile.name, pFile.ext);
                  const isBlind = Boolean(activeEventRow?.config.enableBlindReview);
                  const previewMeta = {
                    name: pFile.name,
                    ext: pFile.ext,
                    sizeLabel: pFile.sizeLabel,
                    uploadedAt: pFile.uploadedAt,
                    fileUrl: pFile.fileUrl,
                    teamName: isBlind ? '盲评作品（队伍信息已脱敏）' : pTeam.teamName,
                    university: isBlind ? '盲评高校（已隐藏）' : pTeam.university,
                    workTitle: pTeam.workTitle,
                    workSummary: pTeam.workSummary,
                    workInnovation: pTeam.workInnovation,
                    propositionDirection: formatWorksTrackLabel(pTeam),
                    kind: 'work_attachment' as const,
                  };

                  if (pFile.slot === 'demoVideo' || category === 'video') {
                    return (
                      <div className="space-y-3">
                        <div className="aspect-video rounded-xl bg-slate-900 flex flex-col items-center justify-center text-white relative overflow-hidden">
                          <div className="w-14 h-14 rounded-full bg-[#0284C7]/90 flex items-center justify-center shadow-lg">
                            <Play className="w-6 h-6 ml-0.5" />
                          </div>
                          <p className="text-sm font-bold mt-3 px-4 text-center">
                            {pTeam.workTitle}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            作品演示视频在线播放预览
                          </p>
                        </div>
                      </div>
                    );
                  }

                  if (pFile.slot === 'codePackage') {
                    return (
                      <div className="space-y-2.5 text-xs">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <FileArchive className="w-4 h-4 text-[#0284C7]" />
                          <span>源码包结构只读预览（{pFile.name}）</span>
                        </div>
                        <pre className="p-4 rounded-lg bg-slate-900 text-sky-200 font-mono text-[11px] leading-relaxed overflow-x-auto">
{`├── README.md                  (${pTeam.workTitle} 部署与复现说明)
├── docs/
│   └── architecture.pdf       (系统安全设计方案)
├── src/
│   ├── engine/detector.py     (核心检测引擎)
│   ├── api/gateway.ts         (防护网关入口)
│   └── eval/benchmark.py      (基准评测脚本)
└── docker-compose.yml         (一键容器化评测环境)`}
                        </pre>
                      </div>
                    );
                  }

                  if (category === 'image') {
                    return (
                      <div className="space-y-3 text-center">
                        <img
                          src={pFile.fileUrl || buildMockPreviewImageDataUrl(previewMeta)}
                          alt={pFile.name}
                          className="max-h-[340px] mx-auto rounded-lg border border-slate-200 object-contain bg-slate-50"
                        />
                        <div className="text-[11px] text-slate-500">
                          {pTeam.workTitle} · {pFile.name}（{pFile.sizeLabel}）
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                      <div className="border-b border-slate-200 pb-3 flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] text-[#0284C7] font-bold">
                            技术方案在线只读文档预览 · {pFile.ext.toUpperCase()}
                          </div>
                          <h4 className="text-base font-extrabold text-slate-900 mt-1">
                            {pTeam.workTitle}
                          </h4>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            赛道方向：{formatWorksTrackLabel(pTeam)} · 文件大小：{pFile.sizeLabel}
                          </div>
                        </div>
                        {category === 'document' && (
                          <button
                            type="button"
                            onClick={() => openDocumentPreviewInNewWindow(previewMeta)}
                            className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>新窗口打开文档</span>
                          </button>
                        )}
                      </div>
                      <div>
                        <strong>1. 作品简介：</strong>
                        <p className="mt-1 text-slate-600 whitespace-pre-line">
                          {pTeam.workSummary || '暂无作品简介'}
                        </p>
                      </div>
                      <div>
                        <strong>2. 核心创新点：</strong>
                        <p className="mt-1 text-slate-600 whitespace-pre-line">
                          {pTeam.workInnovation || '暂无核心创新点说明'}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          弹窗三：动态维度评分弹窗（核心交互）
         ===================================================================== */}
      {scoringModalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]">
            {/* 顶部标题 */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      专家作品评分（{stageLabel}）
                    </h3>
                    {scoringModalTarget.isReadOnly ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold">
                        <Lock className="w-3 h-3" />
                        已锁定只读
                      </span>
                    ) : scoringModalTarget.isAlreadyScored ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        已评分（截止前可修改）
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    作品编号：<span className="font-mono-num font-bold text-slate-700">{getWorksWorkCode(scoringModalTarget.team)}</span> · 作品：
                    {scoringModalTarget.team.workTitle} · 赛道：
                    {formatWorksTrackLabel(scoringModalTarget.team)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScoringModalTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 评分表单区 */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* 状态提醒条 */}
              {scoringModalTarget.isDeadlinePassed && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    已超过赛事配置的评审截止时间（{scoringModalTarget.deadline}
                    ），当前评分记录已自动锁定，不可再提交或修改。
                  </span>
                </div>
              )}

              {!scoringModalTarget.isReadOnly && scoringModalTarget.isAlreadyScored && (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-[#0369A1] text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>
                    您已完成该作品的初次评分；在评审截止时间（{scoringModalTarget.deadline}
                    ）前，仍可随时修改各维度得分与评语并重新提交覆盖，逾期后将自动锁定。
                  </span>
                </div>
              )}

              {scoreError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{scoreError}</span>
                </div>
              )}

              {/* 动态评分模板循环渲染 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-800">
                    动态评分维度（读取自当前赛事报名配置模板）
                  </span>
                  <span className="text-slate-500 font-mono">满分：{activeMaxTotalScore} 分</span>
                </div>

                {activeDimensions.map((dim, idx) => (
                  <div
                    key={dim.id}
                    className="p-4 rounded-xl bg-slate-50/90 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 flex-1">
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-sky-100 text-[#0284C7] text-xs font-mono flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span>{dim.name}</span>
                      </div>
                      <p className="text-xs text-slate-500 pl-7">{dim.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={dim.maxScore}
                        disabled={scoringModalTarget.isReadOnly}
                        value={scoreInputs[dim.id] ?? ''}
                        onChange={(e) => {
                          setScoreInputs((prev) => ({ ...prev, [dim.id]: e.target.value }));
                          setScoreError(null);
                          setConfirmSubmitStep(false);
                        }}
                        placeholder="0"
                        className="w-24 px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono font-bold text-right text-slate-900 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                      />
                      <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                        分 <span className="text-slate-400 font-normal">（满分 {dim.maxScore} 分）</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 实时总分自动计算展示条 */}
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700">
                  系统根据各维度分值实时汇总计算
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs font-bold text-slate-600">当前总分：</span>
                  <span className="text-2xl font-extrabold font-mono text-[#0284C7]">
                    {liveTotalScore}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    分 / {activeMaxTotalScore} 分
                  </span>
                </div>
              </div>

              {/* 专家评语 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">专家评语</label>
                <textarea
                  rows={4}
                  disabled={scoringModalTarget.isReadOnly}
                  value={scoreComment}
                  onChange={(e) => setScoreComment(e.target.value)}
                  placeholder="请输入对该作品技术创新性、工程实现与落地前景的综合评审意见及改进建议..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 resize-none"
                />
              </div>

              {/* 提交前确认提醒 */}
              {confirmSubmitStep && !scoringModalTarget.isReadOnly && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    确认正式提交{scoringModalTarget.isAlreadyScored ? '修改后的' : ''}评分（总分{' '}
                    {liveTotalScore} 分）？在评审截止时间（{scoringModalTarget.deadline}
                    ）前仍可重新修改，逾期后将自动锁定，请再次点击【确认提交评分】完成操作。
                  </span>
                </div>
              )}
            </div>

            {/* 底部操作区：【暂存】 / 【提交评分】 */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] text-slate-500">
                评审截止时间：<span className="font-mono font-bold">{scoringModalTarget.deadline}</span>
              </div>

              {scoringModalTarget.isReadOnly ? (
                <button
                  type="button"
                  onClick={() => setScoringModalTarget(null)}
                  className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  关闭
                </button>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScoringModalTarget(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    取消
                  </button>
                  {!scoringModalTarget.isAlreadyScored && (
                    <button
                      type="button"
                      onClick={handleSaveDraftScore}
                      className="px-4 py-2 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>暂存</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={scoringModalTarget.isDeadlinePassed}
                    onClick={handleSubmitFinalScore}
                    title={
                      scoringModalTarget.isDeadlinePassed
                        ? '已超过赛事配置的评审截止时间，不可提交或修改评分'
                        : '评审截止前可随时修改评分，逾期后自动锁定'
                    }
                    className={`px-5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      scoringModalTarget.isDeadlinePassed
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : confirmSubmitStep
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs'
                        : 'bg-[#0284C7] hover:bg-[#0369A1] text-white cursor-pointer shadow-xs'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {confirmSubmitStep
                        ? '确认提交评分'
                        : scoringModalTarget.isAlreadyScored
                        ? '提交修改评分'
                        : '提交评分'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
