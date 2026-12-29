import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  FlaskConical,
  History,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import { SearchableSchoolSelect } from './SearchableSchoolSelect';
import {
  EXPERT_KEYWORD_TAXONOMY,
  type ExpertCertApplicationRecord,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import {
  INITIAL_WORKS_EXPERTS,
  DEFAULT_DIRECTION_KEYWORD_MAP,
  createFallbackDirectionKeywordTuple,
  type WorksAssignOperationLog,
  type WorksExpertScoreRecord,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
} from '../data/worksCompetitionData';
import {
  WorksReviewDryRunPanel,
  buildDryRunSnapshot,
  computeAssignInputVersions,
  type DryRunSnapshot,
} from './WorksReviewDryRunPanel';

export interface UnifiedPoolExpert {
  id: string;
  name: string;
  university: string;
  organization: string;
  title: string;
  keywords: string[];
  keywordRows: ExpertKeywordRow[];
  existingTaskCount: number;
  source: 'preset' | 'certified';
}

interface WorksExpertAssignDrawerProps {
  isOpen: boolean;
  stage: 'school' | 'prelim';
  competitionTitle: string;
  activeConfig: WorksRegistrationConfig;
  targetTeams: WorksTeamRecord[];
  allEventTeams: WorksTeamRecord[];
  expertCertRecords: ExpertCertApplicationRecord[];
  adminRole: BackendAdminRoleType;
  adminName: string;
  adminInstitutionName: string;
  operationLogs?: WorksAssignOperationLog[];
  scopeUniversityLabel?: string;
  onClose: () => void;
  onCommitAssignments: (payload: {
    assignmentsByTeamId: Record<string, UnifiedPoolExpert[]>;
    deadline?: string;
    avoidSameSchool: boolean;
    expertsPerWork: number;
    dryRunRuleVersion?: string;
    dryRunRosterVersion?: string;
  }) => void;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification?: (title: string, desc: string) => void;
}

function derivePresetOrganization(title: string, university: string): string {
  const clean = title.split(/[\/｜|]/)[0]?.trim() || '';
  const match = clean.match(/^(.+?(?:学院|研究院|研究所|实验室|中心|系))/);
  if (match && match[1]) return match[1].trim();
  const stripped = clean
    .replace(
      /(教授|副教授|研究员|副研究员|高级工程师|工程师|主任|副主任|所长|副所长|博导|硕导|院长|副院长)+$/g,
      ''
    )
    .trim();
  return stripped || `${university}相关教研单位`;
}

/** 构造统一专家池（融合预设专家库 + 后台专家认证已通过/变更复核中的专家） */
export function buildUnifiedExpertPool(
  expertCertRecords: ExpertCertApplicationRecord[],
  allEventTeams: WorksTeamRecord[],
  stage: 'school' | 'prelim'
): UnifiedPoolExpert[] {
  const taskCounter = new Map<string, number>();
  allEventTeams.forEach((team) => {
    const list =
      stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
    list
      .filter((rec) => !rec.isVoided)
      .forEach((rec) => {
        taskCounter.set(rec.expertId, (taskCounter.get(rec.expertId) || 0) + 1);
      });
  });

  const map = new Map<string, UnifiedPoolExpert>();

  const disabledCertKeys = new Set(
    expertCertRecords
      .filter(
        (rec) =>
          (rec.expertType || 'competition') === (stage === 'school' ? 'school' : 'competition') &&
          rec.status === 'approved' &&
          rec.usageStatus === 'disabled'
      )
      .map((rec) => `${rec.realName.trim()}::${rec.schoolOption || ''}`)
  );

  INITIAL_WORKS_EXPERTS.forEach((exp) => {
    if (disabledCertKeys.has(`${exp.name.trim()}::${exp.university}`)) return;
    const rows = (exp.keywordRows || []).filter((r) => r.primary || r.secondary);
    const kwList: string[] = [];
    rows.forEach((r) => {
      if (r.primary && !kwList.includes(r.primary)) kwList.push(r.primary);
      if (r.secondary && !kwList.includes(r.secondary)) kwList.push(r.secondary);
    });
    map.set(exp.id, {
      id: exp.id,
      name: exp.name,
      university: exp.university,
      organization: derivePresetOrganization(exp.title, exp.university),
      title: exp.title,
      keywords: kwList.length > 0 ? kwList : [...exp.directions],
      keywordRows: rows.map((r) => ({ ...r })),
      existingTaskCount: taskCounter.get(exp.id) || 0,
      source: 'preset',
    });
  });

  expertCertRecords
    .filter(
      (rec) =>
        (rec.status === 'approved' || Boolean(rec.pendingChangeData)) &&
        rec.usageStatus !== 'disabled' &&
        (rec.expertType || 'competition') === (stage === 'school' ? 'school' : 'competition')
    )
    .forEach((rec) => {
      const univ =
        rec.schoolOption && rec.schoolOption !== '其他'
          ? rec.schoolOption
          : rec.organization || '院校专家';
      const org = rec.organization?.trim() || `${univ}专家组`;
      const kwSet = new Set<string>();
      const validRows = rec.keywordRows
        .filter((r) => r.primary.trim() || r.secondary.trim())
        .map((r) => ({ primary: r.primary.trim(), secondary: r.secondary.trim() }));
      validRows.forEach((r) => {
        if (r.primary) kwSet.add(r.primary);
        if (r.secondary) kwSet.add(r.secondary);
      });
      rec.customKeywords.forEach((k) => {
        if (k.trim()) kwSet.add(k.trim());
      });

      const existingSame = Array.from(map.values()).find(
        (e) => e.name.startsWith(rec.realName) && e.university === univ
      );
      if (existingSame) {
        const mergedKw = Array.from(new Set([...Array.from(kwSet), ...existingSame.keywords]));
        existingSame.keywords = mergedKw;
        if (rec.organization?.trim()) {
          existingSame.organization = rec.organization.trim();
        }
        const rowSeen = new Set(
          existingSame.keywordRows.map((r) => `${r.primary}::${r.secondary}`)
        );
        validRows.forEach((r) => {
          const key = `${r.primary}::${r.secondary}`;
          if (!rowSeen.has(key)) {
            rowSeen.add(key);
            existingSame.keywordRows.push(r);
          }
        });
      } else {
        map.set(rec.id, {
          id: rec.id,
          name: rec.realName,
          university: univ,
          organization: org,
          title: rec.position || '认证评审专家',
          keywords: Array.from(kwSet),
          keywordRows: validRows,
          existingTaskCount: taskCounter.get(rec.id) || 0,
          source: 'certified',
        });
      }
    });

  return Array.from(map.values());
}

/**
 * 作品赛专家精准匹配算法：
 * 1) 若为自由作品赛且学生填写了作品领域关键词，按“先二级后一级”加权匹配；
 * 2) 若为命题挑战赛，按命题方向读取后台配置的 2 组关键词；
 * 3) 严格按第 1 组 → 第 2 组顺序匹配；
 * 4) 每组关键词内优先匹配二级关键词，二级未命中时再回退匹配一级关键词。
 */
export function calcWorksExpertMatchDetail(
  expert: UnifiedPoolExpert,
  team: WorksTeamRecord,
  activeConfig?: WorksRegistrationConfig
): { score: number; label: string } {
  const expertPrimaries = new Set<string>();
  const expertSecondaries = new Set<string>();

  (expert.keywordRows || []).forEach((row) => {
    if (row.primary?.trim()) expertPrimaries.add(row.primary.trim().toLowerCase());
    if (row.secondary?.trim()) expertSecondaries.add(row.secondary.trim().toLowerCase());
  });
  expert.keywords.forEach((kw) => {
    const low = kw.trim().toLowerCase();
    if (!low) return;
    const isPrimary = EXPERT_KEYWORD_TAXONOMY.some(
      (cat) => cat.primary.toLowerCase() === low
    );
    if (isPrimary) expertPrimaries.add(low);
    else expertSecondaries.add(low);
  });

  let score = 0;
  let bestLabel = '';

  if (team.trackType === '自由作品赛') {
    if (team.freeTrackKeyword?.primary) {
      const fSec = (team.freeTrackKeyword.secondary || '').trim().toLowerCase();
      const fPri = team.freeTrackKeyword.primary.trim().toLowerCase();
      if (fSec && expertSecondaries.has(fSec)) {
        score += 30000;
        bestLabel = '作品关键词二级命中';
      } else if (fPri && expertPrimaries.has(fPri)) {
        score += 15000;
        bestLabel = '作品关键词一级命中';
      }
    }
    return { score, label: bestLabel };
  }

  const dirKey = team.propositionDirection || '';
  const tuple =
    (dirKey && activeConfig?.directionExpertKeywords?.[dirKey]) ||
    (dirKey && DEFAULT_DIRECTION_KEYWORD_MAP[dirKey]) ||
    createFallbackDirectionKeywordTuple();

  const groupWeights: Array<[number, number]> = [
    [10000, 5000],
    [2000, 1000],
  ];

  tuple.slice(0, 2).forEach((group, idx) => {
    const pri = (group?.primary || '').trim().toLowerCase();
    const sec = (group?.secondary || '').trim().toLowerCase();
    const [secW, priW] = groupWeights[idx] || [2000, 1000];

    if (sec && expertSecondaries.has(sec)) {
      score += secW;
      if (!bestLabel) bestLabel = `第${idx + 1}组二级命中`;
    } else if (pri && expertPrimaries.has(pri)) {
      score += priW;
      if (!bestLabel) bestLabel = `第${idx + 1}组一级命中`;
    }
  });

  return { score, label: bestLabel };
}

function formatDatetimeLocalToStd(val: string): string {
  if (!val) return '';
  const replaced = val.replace('T', ' ');
  return replaced.length === 16 ? `${replaced}:00` : replaced;
}

function formatStdToDatetimeLocal(val?: string): string {
  if (!val) return '';
  const cleaned = val.trim().replace(' ', 'T');
  return cleaned.length >= 19 ? cleaned.slice(0, 19) : cleaned.slice(0, 16);
}

function matchesTwoLevelKeyword(
  exp: UnifiedPoolExpert,
  primaryKw: string,
  secondaryKw: string
): boolean {
  if (secondaryKw !== 'all') {
    const hitRow = (exp.keywordRows || []).some((r) => r.secondary === secondaryKw);
    const hitFlat = exp.keywords.some((k) => k === secondaryKw);
    return hitRow || hitFlat;
  }
  if (primaryKw !== 'all') {
    const hitRow = (exp.keywordRows || []).some((r) => r.primary === primaryKw);
    const hitFlat = exp.keywords.some((k) => k === primaryKw);
    const cat = EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === primaryKw);
    const hitSub = cat ? cat.secondaries.some((s) => exp.keywords.includes(s)) : false;
    return hitRow || hitFlat || hitSub;
  }
  return true;
}

export const WorksExpertAssignDrawer: React.FC<WorksExpertAssignDrawerProps> = ({
  isOpen,
  stage,
  competitionTitle,
  activeConfig,
  targetTeams,
  allEventTeams,
  expertCertRecords,
  adminRole,
  adminInstitutionName,
  operationLogs = [],
  scopeUniversityLabel,
  onClose,
  onCommitAssignments,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showOpLogsModal, setShowOpLogsModal] = useState(false);
  const [dryRunSnapshot, setDryRunSnapshot] = useState<DryRunSnapshot | null>(null);
  const [publishVersionError, setPublishVersionError] = useState<string | null>(null);

  // 回避规则为系统内置刚性约束（不再提供前台可取消开关）
  const avoidSameSchool = stage === 'prelim';

  // Step 1 参数与筛选状态
  const [keywordSearch, setKeywordSearch] = useState('');
  const [poolSchoolFilter, setPoolSchoolFilter] = useState<string>('all');
  const [poolOrgFilter, setPoolOrgFilter] = useState<string>('');
  const [poolPrimaryKw, setPoolPrimaryKw] = useState<string>('all');
  const [poolSecondaryKw, setPoolSecondaryKw] = useState<string>('all');
  const [step1Page, setStep1Page] = useState<number>(1);
  const [step2Page, setStep2Page] = useState<number>(1);
  const targetSchoolForDeadline =
    stage === 'school'
      ? adminRole === 'school_admin'
        ? adminInstitutionName
        : targetTeams[0]?.university || adminInstitutionName
      : '';
  const resolvedStageDeadline =
    stage === 'prelim'
      ? activeConfig.prelimReviewDeadline || '2026-11-18 23:59:59'
      : (targetSchoolForDeadline &&
          activeConfig.schoolReviewDeadlinesByUni?.[targetSchoolForDeadline]) ||
        activeConfig.schoolReviewDeadline ||
        '2026-11-05 23:59:59';

  const [deadlineInput, setDeadlineInput] = useState<string>(() =>
    formatStdToDatetimeLocal(resolvedStageDeadline)
  );
  const [expertsPerWork, setExpertsPerWork] = useState<number>(3);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 2 手动添加二次弹窗状态
  const [draftAssignments, setDraftAssignments] = useState<Record<string, string[]>>({});
  const [activeTeamId, setActiveTeamId] = useState<string>(targetTeams[0]?.id || '');
  const [showManualAddModal, setShowManualAddModal] = useState(false);
  const [manualSearch, setManualSearch] = useState('');
  const [manualSchoolFilter, setManualSchoolFilter] = useState<string>('all');
  const [manualOrgFilter, setManualOrgFilter] = useState<string>('');
  const [manualPrimaryKw, setManualPrimaryKw] = useState<string>('all');
  const [manualSecondaryKw, setManualSecondaryKw] = useState<string>('all');
  const [manualAddError, setManualAddError] = useState<string | null>(null);

  // 全部统一专家库
  const allPoolExperts = useMemo(
    () => buildUnifiedExpertPool(expertCertRecords, allEventTeams, stage),
    [expertCertRecords, allEventTeams, stage]
  );

  // 当前阶段可见的基础专家池
  const baseStageExperts = useMemo(() => {
    if (stage === 'school') {
      if (adminRole === 'school_admin') {
        return allPoolExperts.filter((e) => e.university === adminInstitutionName);
      }
      const teamSchools = new Set(targetTeams.map((t) => t.university));
      return allPoolExperts.filter((e) => teamSchools.has(e.university));
    }
    return allPoolExperts;
  }, [allPoolExperts, stage, adminRole, adminInstitutionName, targetTeams]);

  // Step 1 已勾选专家池 ID（默认全选当前阶段基础池）
  const [selectedPoolIds, setSelectedPoolIds] = useState<string[]>(() =>
    baseStageExperts.map((e) => e.id)
  );

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPoolIds(baseStageExperts.map((e) => e.id));
    setStep(1);
    setStep1Error(null);
    setKeywordSearch('');
    setPoolSchoolFilter('all');
    setPoolOrgFilter('');
    setPoolPrimaryKw('all');
    setPoolSecondaryKw('all');
    setStep1Page(1);
    setStep2Page(1);
    setShowManualAddModal(false);
    setManualAddError(null);
    setShowOpLogsModal(false);
    setDryRunSnapshot(null);
    setPublishVersionError(null);
    setDeadlineInput(formatStdToDatetimeLocal(resolvedStageDeadline));
  }, [
    isOpen,
    stage,
    adminRole,
    adminInstitutionName,
    baseStageExperts,
    resolvedStageDeadline,
  ]);

  // 专家池可选所属高校列表
  const poolSchoolOptions = useMemo(
    () => Array.from(new Set(baseStageExperts.map((e) => e.university).filter(Boolean))),
    [baseStageExperts]
  );

  // Step 1 二级关键词选项
  const step1SecondaryOptions = useMemo(() => {
    if (poolPrimaryKw === 'all') return [];
    return EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === poolPrimaryKw)?.secondaries || [];
  }, [poolPrimaryKw]);

  // Step 2 手动添加二次弹窗二级关键词选项
  const manualSecondaryOptions = useMemo(() => {
    if (manualPrimaryKw === 'all') return [];
    return EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === manualPrimaryKw)?.secondaries || [];
  }, [manualPrimaryKw]);

  // 经过 Step 1 筛选框过滤后的专家列表
  const filteredStep1Experts = useMemo(() => {
    const orgQ = poolOrgFilter.trim().toLowerCase();
    const kwQ = keywordSearch.trim().toLowerCase();
    return baseStageExperts.filter((exp) => {
      if (poolSchoolFilter !== 'all' && exp.university !== poolSchoolFilter) {
        return false;
      }
      if (orgQ && !exp.organization.toLowerCase().includes(orgQ)) {
        return false;
      }
      if (!matchesTwoLevelKeyword(exp, poolPrimaryKw, poolSecondaryKw)) {
        return false;
      }
      if (kwQ) {
        const hit =
          exp.name.toLowerCase().includes(kwQ) ||
          exp.title.toLowerCase().includes(kwQ) ||
          exp.keywords.some((k) => k.toLowerCase().includes(kwQ));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    baseStageExperts,
    poolSchoolFilter,
    poolOrgFilter,
    poolPrimaryKw,
    poolSecondaryKw,
    keywordSearch,
  ]);

  const PAGE_SIZE = 10;
  const step1TotalPages = Math.max(1, Math.ceil(filteredStep1Experts.length / PAGE_SIZE));
  const safeStep1Page = Math.min(step1Page, step1TotalPages);
  const paginatedStep1Experts = useMemo(
    () =>
      filteredStep1Experts.slice(
        (safeStep1Page - 1) * PAGE_SIZE,
        safeStep1Page * PAGE_SIZE
      ),
    [filteredStep1Experts, safeStep1Page]
  );

  const step2TotalPages = Math.max(1, Math.ceil(targetTeams.length / PAGE_SIZE));
  const safeStep2Page = Math.min(step2Page, step2TotalPages);
  const paginatedStep2Teams = useMemo(
    () =>
      targetTeams.slice((safeStep2Page - 1) * PAGE_SIZE, safeStep2Page * PAGE_SIZE),
    [targetTeams, safeStep2Page]
  );

  const allFilteredChecked =
    filteredStep1Experts.length > 0 &&
    filteredStep1Experts.every((e) => selectedPoolIds.includes(e.id));

  const selectedPoolExperts = useMemo(
    () => baseStageExperts.filter((e) => selectedPoolIds.includes(e.id)),
    [baseStageExperts, selectedPoolIds]
  );

  const manualPoolSchoolOptions = useMemo(
    () => Array.from(new Set(selectedPoolExperts.map((e) => e.university).filter(Boolean))),
    [selectedPoolExperts]
  );

  // 实时计算每位专家在本次草稿 + 已有任务中的总任务数
  const liveTaskCountMap = useMemo(() => {
    const map = new Map<string, number>();
    allPoolExperts.forEach((e) => map.set(e.id, e.existingTaskCount));
    Object.entries(draftAssignments).forEach(([teamId, expIds]) => {
      const team = targetTeams.find((t) => t.id === teamId);
      const alreadyOnTeam = new Set(
        (stage === 'school' ? team?.schoolAssignedExperts : team?.prelimAssignedExperts)
          ?.filter((r) => !r.isVoided)
          .map((r) => r.expertId) || []
      );
      expIds.forEach((eid) => {
        if (!alreadyOnTeam.has(eid)) {
          map.set(eid, (map.get(eid) || 0) + 1);
        }
      });
    });
    return map;
  }, [allPoolExperts, draftAssignments, targetTeams, stage]);

  // Step 2 实时统计摘要
  const summaryStats = useMemo(() => {
    let totalSlots = 0;
    let underTargetWorks = 0;
    targetTeams.forEach((team) => {
      const ids = draftAssignments[team.id] || [];
      totalSlots += ids.length;
      if (ids.length < expertsPerWork) underTargetWorks += 1;
    });
    return { totalSlots, underTargetWorks };
  }, [targetTeams, draftAssignments, expertsPerWork]);

  // Step 2 手动添加二次弹窗筛选候选列表
  const manualSearchCandidates = useMemo(() => {
    const q = manualSearch.trim().toLowerCase();
    const orgQ = manualOrgFilter.trim().toLowerCase();
    return selectedPoolExperts.filter((exp) => {
      if (stage === 'prelim' && manualSchoolFilter !== 'all' && exp.university !== manualSchoolFilter) {
        return false;
      }
      if (orgQ && !exp.organization.toLowerCase().includes(orgQ)) {
        return false;
      }
      if (!matchesTwoLevelKeyword(exp, manualPrimaryKw, manualSecondaryKw)) {
        return false;
      }
      if (q) {
        const hit =
          exp.name.toLowerCase().includes(q) ||
          exp.title.toLowerCase().includes(q) ||
          exp.university.toLowerCase().includes(q) ||
          exp.organization.toLowerCase().includes(q) ||
          exp.keywords.some((k) => k.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    selectedPoolExperts,
    stage,
    manualSchoolFilter,
    manualOrgFilter,
    manualPrimaryKw,
    manualSecondaryKw,
    manualSearch,
  ]);

  // 实时计算当前输入版本指纹（规则 + 名单 + 拟分配结果），用于确认发布前核对
  const liveVersions = useMemo(
    () =>
      computeAssignInputVersions({
        stage,
        activeConfig,
        targetTeams,
        selectedPoolIds,
        allPoolExperts,
        draftAssignments,
        deadlineStd: formatDatetimeLocalToStd(deadlineInput),
        expertsPerWork,
        avoidSameSchool,
      }),
    [
      stage,
      activeConfig,
      targetTeams,
      selectedPoolIds,
      allPoolExperts,
      draftAssignments,
      deadlineInput,
      expertsPerWork,
      avoidSameSchool,
    ]
  );

  const isDryRunStale = Boolean(
    dryRunSnapshot && dryRunSnapshot.fingerprint !== liveVersions.fingerprint
  );

  if (!isOpen) return null;

  // Step 1 -> Step 2：执行智能分配算法（方向匹配 + 负载均衡 + 内置同校回避规则）
  const handleStartSmartAllocation = () => {
    setStep1Error(null);
    if (targetTeams.length === 0) {
      setStep1Error('当前没有可分配评审专家的参赛作品，请先返回列表确认作品状态。');
      return;
    }
    if (!deadlineInput.trim()) {
      setStep1Error('请设置评审截止时间（精确到秒）。');
      return;
    }
    if (selectedPoolIds.length === 0) {
      setStep1Error('请至少从专家池中勾选 1 位评审专家。');
      return;
    }
    if (!Number.isFinite(expertsPerWork) || expertsPerWork < 1 || expertsPerWork > 10) {
      setStep1Error('每件作品分配专家数须在 1 ~ 10 之间。');
      return;
    }

    const pool = baseStageExperts.filter((e) => selectedPoolIds.includes(e.id));
    const workingLoad = new Map<string, number>();
    pool.forEach((e) => workingLoad.set(e.id, e.existingTaskCount));

    const nextDraft: Record<string, string[]> = {};

    targetTeams.forEach((team) => {
      const existingRecs: WorksExpertScoreRecord[] = (
        stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts
      ).filter((r) => !r.isVoided);
      const assignedIds: string[] = existingRecs.map((r) => r.expertId);
      const assignedSet = new Set(assignedIds);

      const advisorNames = new Set(
        team.members.filter((m) => m.role === 'advisor').map((m) => m.name.trim())
      );

      while (assignedIds.length < expertsPerWork) {
        const candidates = pool.filter((exp) => {
          if (assignedSet.has(exp.id)) return false;
          if (stage === 'school' && exp.university !== team.university) return false;
          if (avoidSameSchool && exp.university === team.university) return false;
          if (advisorNames.has(exp.name.replace(/\s.*$/, ''))) return false;
          return true;
        });

        if (candidates.length === 0) break;

        candidates.sort((a, b) => {
          const matchA = calcWorksExpertMatchDetail(a, team, activeConfig).score;
          const matchB = calcWorksExpertMatchDetail(b, team, activeConfig).score;
          const scoreA = matchA - (workingLoad.get(a.id) || 0) * 10;
          const scoreB = matchB - (workingLoad.get(b.id) || 0) * 10;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return (workingLoad.get(a.id) || 0) - (workingLoad.get(b.id) || 0);
        });

        const best = candidates[0];
        assignedIds.push(best.id);
        assignedSet.add(best.id);
        workingLoad.set(best.id, (workingLoad.get(best.id) || 0) + 1);
      }

      nextDraft[team.id] = assignedIds;
    });

    setDraftAssignments(nextDraft);
    setActiveTeamId(targetTeams[0]?.id || '');
    setStep2Page(1);
    setShowManualAddModal(false);
    setManualSearch('');
    setManualAddError(null);
    setStep(2);
  };

  const activeTeam = targetTeams.find((t) => t.id === activeTeamId) || targetTeams[0] || null;
  const activeAssignedIds = activeTeam ? draftAssignments[activeTeam.id] || [] : [];

  const handleToggleSelectAllFiltered = () => {
    const filteredIds = filteredStep1Experts.map((e) => e.id);
    if (allFilteredChecked) {
      const filteredSet = new Set(filteredIds);
      setSelectedPoolIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedPoolIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleToggleSingleExpert = (expertId: string) => {
    setSelectedPoolIds((prev) =>
      prev.includes(expertId) ? prev.filter((id) => id !== expertId) : [...prev, expertId]
    );
  };

  const handleRemoveExpertFromWork = (teamId: string, expertId: string) => {
    setManualAddError(null);
    setDraftAssignments((prev) => ({
      ...prev,
      [teamId]: (prev[teamId] || []).filter((id) => id !== expertId),
    }));
  };

  const handleOpenManualAddModal = () => {
    setManualSearch('');
    setManualSchoolFilter('all');
    setManualOrgFilter('');
    setManualPrimaryKw('all');
    setManualSecondaryKw('all');
    setManualAddError(null);
    setShowManualAddModal(true);
  };

  const handleManualAddExpert = (team: WorksTeamRecord, expert: UnifiedPoolExpert) => {
    setManualAddError(null);
    const currentIds = draftAssignments[team.id] || [];

    if (currentIds.includes(expert.id)) {
      setManualAddError(
        `查重拦截：专家【${expert.name}】已在该作品的分配名单中，禁止重复添加！`
      );
      return;
    }

    if (stage === 'school' && expert.university !== team.university) {
      setManualAddError(
        `校赛范围拦截：专家【${expert.name}（${expert.university}）】不属于队伍所属高校「${team.university}」，校内评审仅可指派本校专家！`
      );
      return;
    }

    if (avoidSameSchool && expert.university === team.university) {
      setManualAddError(
        `冲突拦截：专家【${expert.name}（${expert.university}）】与参赛队伍【${team.teamName}】同属「${team.university}」，违反初赛同校回避规则，已禁止添加！`
      );
      return;
    }

    const isAdvisor = team.members.some(
      (m) =>
        m.role === 'advisor' &&
        (m.name === expert.name || expert.name.startsWith(m.name))
    );
    if (isAdvisor) {
      setManualAddError(
        `利益冲突拦截：专家【${expert.name}】为队伍【${team.teamName}】的指导教师，禁止参与该作品评审！`
      );
      return;
    }

    setDraftAssignments((prev) => ({
      ...prev,
      [team.id]: [...(prev[team.id] || []), expert.id],
    }));
  };

  const runDryRunSimulation = () => {
    const snap = buildDryRunSnapshot({
      stage,
      activeConfig,
      targetTeams,
      selectedPoolIds,
      allPoolExperts,
      draftAssignments,
      deadlineStd: formatDatetimeLocalToStd(deadlineInput),
      expertsPerWork,
      avoidSameSchool,
    });
    setDryRunSnapshot(snap);
    setPublishVersionError(null);
    return snap;
  };

  const handleEnterDryRun = () => {
    runDryRunSimulation();
    setStep(3);
  };

  const handleFinalConfirm = () => {
    // 确认发布前重新核对输入版本：名单或规则任一变化即拦截并要求重新试算
    const latestVersions = computeAssignInputVersions({
      stage,
      activeConfig,
      targetTeams,
      selectedPoolIds,
      allPoolExperts,
      draftAssignments,
      deadlineStd: formatDatetimeLocalToStd(deadlineInput),
      expertsPerWork,
      avoidSameSchool,
    });

    if (!dryRunSnapshot || dryRunSnapshot.fingerprint !== latestVersions.fingerprint) {
      setPublishVersionError(
        '检测到名单、拟分配结果或评审规则版本在试算后发生变化，已拦截发布。请先点击【重新试算】核验最新版本后再确认发布！'
      );
      setStep(3);
      return;
    }

    const blockingRuleErrors = dryRunSnapshot.ruleIssues.filter((r) => r.level === 'error');
    if (blockingRuleErrors.length > 0) {
      setPublishVersionError(
        `存在 ${blockingRuleErrors.length} 项阻塞级评分规则问题（如评分维度缺失或分值异常），请先修正规则并重新试算后再发布！`
      );
      setStep(3);
      return;
    }

    const assignmentsByTeamId: Record<string, UnifiedPoolExpert[]> = {};
    targetTeams.forEach((team) => {
      const ids = draftAssignments[team.id] || [];
      assignmentsByTeamId[team.id] = ids
        .map((id) => allPoolExperts.find((e) => e.id === id))
        .filter((e): e is UnifiedPoolExpert => Boolean(e));
    });

    onCommitAssignments({
      assignmentsByTeamId,
      deadline: formatDatetimeLocalToStd(deadlineInput),
      avoidSameSchool,
      expertsPerWork,
      dryRunRuleVersion: dryRunSnapshot.ruleVersion,
      dryRunRosterVersion: dryRunSnapshot.rosterVersion,
    });
  };

  const poolScopeLabel =
    stage === 'school'
      ? adminRole === 'school_admin'
        ? `${adminInstitutionName} 本校已认证专家`
        : '对应高校已认证专家池'
      : '全国公共已认证专家库';

  return (
    <>
      {/* 居中大弹窗主体 */}
      <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-6xl max-h-[92vh] rounded-2xl flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
          {/* 顶部标题栏 */}
          <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 font-bold">
                  {stage === 'school' ? '校内评审' : '全国初赛评审'}
                </span>
                <span className="text-slate-500 truncate">{competitionTitle}</span>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 mt-1 flex items-center gap-2">
                <span>分配评审专家</span>
                <span className="text-xs font-semibold text-slate-500">
                  （待分配作品 {targetTeams.length} 件）
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowOpLogsModal(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <History className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>操作记录</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono-num">
                  {operationLogs.length}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="关闭分配弹窗"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 水平 3 步导航条：基础规则与专家池 -> 智能分配结果与调整 -> 评审试算 */}
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
            <div className="max-w-3xl flex items-center gap-3 text-xs">
              {[
                { n: 1 as const, label: '基础规则与专家池' },
                { n: 2 as const, label: '智能分配结果与调整' },
                { n: 3 as const, label: '评审试算' },
              ].map((s, idx) => {
                const isCurrent = step === s.n;
                const isDone = step > s.n;
                return (
                  <React.Fragment key={s.n}>
                    <div className="flex items-center gap-2 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <span
                          className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-mono-num font-bold ${
                            isCurrent
                              ? 'bg-[#0284C7] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {s.n}
                        </span>
                      )}
                      <span
                        className={
                          isCurrent
                            ? 'font-extrabold text-slate-900'
                            : isDone
                            ? 'font-bold text-emerald-700'
                            : 'font-medium text-slate-400'
                        }
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <div
                        className={`flex-1 h-px ${
                          step > s.n ? 'bg-emerald-300' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* 主体内容区 */}
          <div className="flex-1 overflow-y-auto bg-slate-50/70 p-6">
            {/* ===================== STEP 1：基础规则设定 + 专家池表格 ===================== */}
            {step === 1 && (
              <div className="space-y-5">
                {step1Error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{step1Error}</span>
                  </div>
                )}

                {/* 1. 基础规则设置 */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">1. 基础规则设置</h3>
                    <span className="text-xs text-slate-500">
                      {stage === 'prelim'
                        ? '初赛分配默认强制避开同校专家与指导教师'
                        : '校内评审默认从本校已认证高校专家库指派'}
                      <span className="mx-2 text-slate-300">|</span>
                      待分配作品{' '}
                      <strong className="text-slate-900 font-mono-num">{targetTeams.length}</strong>{' '}
                      件
                    </span>
                  </div>

                  <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    {/* 评审截止时间（两阶段均必填） */}
                    <div className="space-y-1.5">
                      <label className="block font-bold text-slate-700">
                        评审截止时间 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        step="1"
                        value={deadlineInput}
                        onChange={(e) => {
                          setDeadlineInput(e.target.value);
                          if (step1Error) setStep1Error(null);
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono-num text-xs focus:border-[#0284C7] focus:outline-none"
                      />
                      <p className="text-[11px] text-slate-400">
                        精确到秒，截止时间后专家工作台将自动锁定，无法继续打分或提交。
                      </p>
                    </div>

                    {/* 每件作品分配专家数 */}
                    <div className="space-y-1.5">
                      <label className="block font-bold text-slate-700">
                        每件作品分配专家数 <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={expertsPerWork}
                          onChange={(e) =>
                            setExpertsPerWork(
                              Math.max(1, Math.min(10, Number(e.target.value) || 1))
                            )
                          }
                          className="w-28 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono-num font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
                        />
                        <span className="text-slate-600">位专家 / 作品（默认 3）</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        系统将优先按赛道/作品关键词匹配，并自动均衡每位专家的任务负荷。
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. 选择专家池 */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-sm font-extrabold text-slate-900">2. 选择专家池</h3>
                        <span className="text-xs text-slate-500">（{poolScopeLabel}）</span>
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 text-xs font-bold font-mono-num">
                          已选 {selectedPoolIds.length} / {baseStageExperts.length}
                        </span>
                      </div>

                      {selectedPoolIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedPoolIds([])}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-xs text-slate-600 hover:text-red-600 font-semibold cursor-pointer"
                        >
                          清空已选
                        </button>
                      )}
                    </div>

                    {/* 拆分后的专家筛选栏：姓名/职位 + 所属高校带搜索下拉 + 所在单位 + 一二级关键词联动 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={keywordSearch}
                          onChange={(e) => {
                            setKeywordSearch(e.target.value);
                            setStep1Page(1);
                          }}
                          placeholder="搜索专家姓名或职位..."
                          className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                        />
                      </div>

                      <SearchableSchoolSelect
                        value={poolSchoolFilter}
                        onChange={(val) => {
                          setPoolSchoolFilter(val);
                          setStep1Page(1);
                        }}
                        options={poolSchoolOptions}
                        allLabel="全部所属高校"
                        placeholder="搜索所属高校..."
                        compact
                      />

                      <input
                        type="text"
                        value={poolOrgFilter}
                        onChange={(e) => {
                          setPoolOrgFilter(e.target.value);
                          setStep1Page(1);
                        }}
                        placeholder="搜索所在单位..."
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                      />

                      <select
                        value={poolPrimaryKw}
                        onChange={(e) => {
                          setPoolPrimaryKw(e.target.value);
                          setPoolSecondaryKw('all');
                          setStep1Page(1);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                      >
                        <option value="all">全部一级关键词</option>
                        {EXPERT_KEYWORD_TAXONOMY.map((cat) => (
                          <option key={cat.primary} value={cat.primary}>
                            {cat.primary}
                          </option>
                        ))}
                      </select>

                      <select
                        value={poolSecondaryKw}
                        disabled={poolPrimaryKw === 'all'}
                        onChange={(e) => {
                          setPoolSecondaryKw(e.target.value);
                          setStep1Page(1);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        <option value="all">
                          {poolPrimaryKw === 'all' ? '请先选一级关键词' : '全部二级关键词'}
                        </option>
                        {step1SecondaryOptions.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 传统专家池表格（每页 10 条） */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <tr>
                          <th className="py-2.5 px-4 w-11 text-center">
                            <input
                              type="checkbox"
                              checked={allFilteredChecked}
                              onChange={handleToggleSelectAllFiltered}
                              aria-label="全选当前筛选专家"
                              className="rounded accent-[#0284C7] cursor-pointer"
                            />
                          </th>
                          <th className="py-2.5 px-3 whitespace-nowrap">专家姓名</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">所属高校</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">所在单位</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">职位</th>
                          <th className="py-2.5 px-3">擅长关键词 / 研究方向</th>
                          <th className="py-2.5 px-4 text-right whitespace-nowrap">当前任务数</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedStep1Experts.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-slate-400">
                              当前筛选条件下暂无匹配的已认证专家，请调整搜索关键词、高校或单位条件。
                            </td>
                          </tr>
                        ) : (
                          paginatedStep1Experts.map((exp) => {
                            const checked = selectedPoolIds.includes(exp.id);
                            return (
                              <tr
                                key={exp.id}
                                onClick={() => handleToggleSingleExpert(exp.id)}
                                className={`cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-sky-50/45 hover:bg-sky-50/75'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <td
                                  className="py-2.5 px-4 text-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleToggleSingleExpert(exp.id)}
                                    aria-label={`选择专家 ${exp.name}`}
                                    className="rounded accent-[#0284C7] cursor-pointer"
                                  />
                                </td>
                                <td className="py-2.5 px-3 font-extrabold text-slate-900 whitespace-nowrap">
                                  {exp.name}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-[#0369A1] whitespace-nowrap">
                                  {exp.university}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                  {exp.organization}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                  {exp.title}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600">
                                  {exp.keywords.length > 0 ? exp.keywords.join(' / ') : '—'}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-num text-slate-700 whitespace-nowrap">
                                  {exp.existingTaskCount} 件
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Step 1 专家池分页条 */}
                  <div className="px-5 py-2.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      共{' '}
                      <strong className="text-slate-800 font-mono-num">
                        {filteredStep1Experts.length}
                      </strong>{' '}
                      位专家（每页 10 条 · 跨页保留勾选）
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safeStep1Page <= 1}
                        onClick={() => setStep1Page((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                      >
                        上一页
                      </button>
                      <span className="font-mono-num font-bold text-slate-700">
                        {safeStep1Page} / {step1TotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeStep1Page >= step1TotalPages}
                        onClick={() => setStep1Page((p) => Math.min(step1TotalPages, p + 1))}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===================== STEP 2：智能分配结果与调整 ===================== */}
            {step === 2 && (
              <div className="space-y-4">
                {/* 顶部摘要条 */}
                <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600">
                    <span className="font-bold text-emerald-700">智能分配已预填</span>
                    <span className="text-slate-300">|</span>
                    <span>
                      评审截止：
                      <strong className="text-slate-900 font-mono-num ml-1">
                        {formatDatetimeLocalToStd(deadlineInput)}
                      </strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      每件目标 <strong className="text-slate-900">{expertsPerWork}</strong> 人
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      回避规则：
                      <strong className="text-slate-800">
                        {avoidSameSchool ? '强制避开同校专家' : '仅选派本校专家'}
                      </strong>
                    </span>
                    {summaryStats.underTargetWorks > 0 && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          有 {summaryStats.underTargetWorks} 件作品不足 {expertsPerWork} 位专家
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-slate-400">
                    点击左侧作品行切换，右侧调整已分配专家并发布通知
                  </span>
                </div>

                {/* 左右分栏：左侧加宽为水平表格，右侧适度收窄 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* 左侧：待分配作品传统水平表格 */}
                  <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-800">
                        待分配作品列表（{targetTeams.length}）
                      </span>
                      <span className="text-slate-500 font-mono-num">
                        共 {summaryStats.totalSlots} 评审人次
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold">
                          <tr>
                            <th className="py-2.5 px-3 whitespace-nowrap">队伍名称</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">所属院校</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">作品名称</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">命题方向 / 赛道</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">已分配</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paginatedStep2Teams.map((team) => {
                            const assignedCount = (draftAssignments[team.id] || []).length;
                            const isActive = activeTeam?.id === team.id;
                            const isMet = assignedCount >= expertsPerWork;
                            return (
                              <tr
                                key={team.id}
                                onClick={() => {
                                  setActiveTeamId(team.id);
                                  setManualAddError(null);
                                }}
                                className={`cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-sky-50/80'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <td
                                  className={`py-2.5 px-3 font-extrabold whitespace-nowrap border-l-4 ${
                                    isActive
                                      ? 'border-l-[#0284C7] text-[#0369A1]'
                                      : 'border-l-transparent text-slate-900'
                                  }`}
                                >
                                  {team.teamName}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                  {team.university}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 max-w-[190px] truncate" title={team.workTitle}>
                                  {team.workTitle}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                                  {team.propositionDirection || '自由作品赛'}
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-bold ${
                                      isMet
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-amber-50 text-amber-700'
                                    }`}
                                  >
                                    {assignedCount}/{expertsPerWork}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {targetTeams.length > 0 && (
                      <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          第 {safeStep2Page} / {step2TotalPages} 页
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safeStep2Page <= 1}
                            onClick={() => setStep2Page((p) => Math.max(1, p - 1))}
                            className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                          >
                            上一页
                          </button>
                          <button
                            type="button"
                            disabled={safeStep2Page >= step2TotalPages}
                            onClick={() => setStep2Page((p) => Math.min(step2TotalPages, p + 1))}
                            className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                          >
                            下一页
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 右侧：当前选中作品的已分配专家 */}
                  <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {activeTeam ? (
                      <>
                        <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="font-extrabold text-slate-900">
                                {activeTeam.teamName}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="text-[#0369A1] font-semibold">
                                {activeTeam.university}
                              </span>
                            </div>
                            <div className="text-xs text-slate-700 mt-1 truncate" title={activeTeam.workTitle}>
                              {activeTeam.workTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {activeTeam.trackType === '自由作品赛'
                                ? activeTeam.freeTrackKeyword?.primary
                                  ? `自由作品赛（${activeTeam.freeTrackKeyword.primary}/${activeTeam.freeTrackKeyword.secondary}）`
                                  : '自由作品赛'
                                : activeTeam.propositionDirection}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={handleOpenManualAddModal}
                              className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>手动添加</span>
                            </button>
                            <span className="text-[11px] font-mono-num font-bold text-slate-500">
                              已配 {activeAssignedIds.length}/{expertsPerWork} 位
                            </span>
                          </div>
                        </div>

                        <div className="p-4 space-y-2.5">
                          {activeAssignedIds.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                              当前作品暂未分配专家，请点击右上角【+ 手动添加】指派专家。
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {activeAssignedIds.map((eid) => {
                                const exp = allPoolExperts.find((e) => e.id === eid);
                                if (!exp) return null;
                                const liveCount = liveTaskCountMap.get(eid) || 0;
                                const existingRec = (
                                  stage === 'school'
                                    ? activeTeam.schoolAssignedExperts
                                    : activeTeam.prelimAssignedExperts
                                ).find((r) => r.expertId === eid);
                                const isAlreadyScored = existingRec?.status === 'scored';
                                const matchDetail = calcWorksExpertMatchDetail(
                                  exp,
                                  activeTeam,
                                  activeConfig
                                );

                                return (
                                  <div
                                    key={eid}
                                    className="p-3 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-2"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="text-xs font-extrabold text-slate-900">
                                            {exp.name}
                                          </span>
                                          {isAlreadyScored && (
                                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                                              已评分
                                            </span>
                                          )}
                                          {matchDetail.score > 0 && (
                                            <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] text-[10px] font-bold shrink-0">
                                              {matchDetail.label || '高匹配'}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-600 truncate mt-0.5">
                                          {exp.university} · {exp.organization} · {exp.title}
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        disabled={isAlreadyScored}
                                        title={
                                          isAlreadyScored
                                            ? '该专家已完成评分，请在分配详情中更换'
                                            : '移除该专家'
                                        }
                                        onClick={() =>
                                          handleRemoveExpertFromWork(activeTeam.id, eid)
                                        }
                                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                                      <span className="truncate max-w-[200px]">
                                        {exp.keywords.slice(0, 2).join(' / ') || '通用评审'}
                                      </span>
                                      <span className="font-mono-num shrink-0">
                                        总任务{' '}
                                        <strong className="text-[#0284C7]">{liveCount}</strong> 件
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {/* ===================== STEP 3：发布前评审试算（隔离沙箱） ===================== */}
            {step === 3 && dryRunSnapshot && (
              <div className="space-y-4">
                {publishVersionError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{publishVersionError}</span>
                  </div>
                )}
                <WorksReviewDryRunPanel
                  snapshot={dryRunSnapshot}
                  isStale={isDryRunStale}
                  liveRuleVersion={liveVersions.ruleVersion}
                  liveRosterVersion={liveVersions.rosterVersion}
                  onRerun={runDryRunSimulation}
                />
              </div>
            )}
          </div>

          {/* 底部操作栏 */}
          <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div className="text-xs text-slate-500">
              {step === 1 ? (
                <span>
                  已选专家池 <strong className="text-[#0284C7]">{selectedPoolIds.length}</strong> 位 ·
                  待分配作品 <strong className="text-slate-900">{targetTeams.length}</strong> 件
                </span>
              ) : step === 2 ? (
                <span>
                  可点击专家卡片右上角移除按钮或【手动添加】进行微调，完成后请进入【评审试算】核验再发布
                </span>
              ) : (
                <span>
                  试算数据与正式任务及成绩完全隔离；确认发布时将自动重新核对规则与名单版本
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {step === 1 && (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleStartSmartAllocation}
                    className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>开始智能分配</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>返回修改规则</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEnterDryRun}
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>进入评审试算</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {step === 3 && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>返回调整分配</span>
                  </button>
                  <button
                    type="button"
                    onClick={runDryRunSimulation}
                    className="px-4 py-2 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>重新试算</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalConfirm}
                    disabled={isDryRunStale}
                    title={isDryRunStale ? '输入版本已变更，请先点击重新试算' : undefined}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>确认发布并通知专家</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 顶部按钮二次弹窗：简洁分配操作记录 */}
      {showOpLogsModal && (
        <div className="fixed inset-0 z-[75] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl max-h-[80vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#0284C7]" />
                  <span>专家分配操作记录</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {stage === 'school' ? '校内选拔' : '初赛选拔'} ·{' '}
                  <strong className="text-slate-700">
                    {scopeUniversityLabel || (stage === 'school' ? adminInstitutionName : '全部高校')}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOpLogsModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                aria-label="关闭操作记录弹窗"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {operationLogs.length === 0 ? (
                <div className="py-14 text-center text-xs text-slate-400">
                  当前{stage === 'school' ? '院校校内选拔' : '赛事初赛选拔'}暂无专家分配操作记录
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-4 whitespace-nowrap">操作时间</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">操作类型</th>
                      {stage === 'prelim' && (
                        <th className="py-2.5 px-3 whitespace-nowrap">高校范围</th>
                      )}
                      <th className="py-2.5 px-3 whitespace-nowrap">操作人</th>
                      <th className="py-2.5 px-4">操作摘要</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {operationLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                          {log.operatedAt}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#0369A1] whitespace-nowrap">
                          {log.action}
                        </td>
                        {stage === 'prelim' && (
                          <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                            {log.university}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {log.operator}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
              <span className="text-slate-400">共 {operationLogs.length} 条记录（仅保留精简摘要）</span>
              <button
                type="button"
                onClick={() => setShowOpLogsModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 二次弹窗：手动添加专家 */}
      {showManualAddModal && activeTeam && (
        <div className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl max-h-[85vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900">
                  手动添加评审专家（从已选专家池选择）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  当前作品：<strong className="text-slate-800">{activeTeam.teamName}</strong>（
                  {activeTeam.university}） · {activeTeam.workTitle} · 已配{' '}
                  <strong className="text-[#0284C7] font-mono-num">
                    {activeAssignedIds.length}/{expertsPerWork}
                  </strong>{' '}
                  位
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowManualAddModal(false);
                  setManualAddError(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                aria-label="关闭手动添加弹窗"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 bg-white space-y-3 shrink-0">
              {manualAddError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{manualAddError}</span>
                </div>
              )}

              {/* 弹窗筛选条件：初赛支持所属高校带搜索下拉，校赛隐藏所属高校 */}
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  stage === 'prelim' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
                } gap-2.5 text-xs`}
              >
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={manualSearch}
                    onChange={(e) => {
                      setManualSearch(e.target.value);
                      setManualAddError(null);
                    }}
                    placeholder="关键字（姓名/职位）..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                {stage === 'prelim' && (
                  <SearchableSchoolSelect
                    value={manualSchoolFilter}
                    onChange={(val) => {
                      setManualSchoolFilter(val);
                      setManualAddError(null);
                    }}
                    options={manualPoolSchoolOptions}
                    allLabel="全部所属高校"
                    placeholder="搜索所属高校..."
                    compact
                  />
                )}

                <input
                  type="text"
                  value={manualOrgFilter}
                  onChange={(e) => {
                    setManualOrgFilter(e.target.value);
                    setManualAddError(null);
                  }}
                  placeholder="搜索所在单位..."
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                />

                <select
                  value={manualPrimaryKw}
                  onChange={(e) => {
                    setManualPrimaryKw(e.target.value);
                    setManualSecondaryKw('all');
                    setManualAddError(null);
                  }}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                >
                  <option value="all">全部一级关键词</option>
                  {EXPERT_KEYWORD_TAXONOMY.map((cat) => (
                    <option key={cat.primary} value={cat.primary}>
                      {cat.primary}
                    </option>
                  ))}
                </select>

                <select
                  value={manualSecondaryKw}
                  disabled={manualPrimaryKw === 'all'}
                  onChange={(e) => {
                    setManualSecondaryKw(e.target.value);
                    setManualAddError(null);
                  }}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                  <option value="all">
                    {manualPrimaryKw === 'all' ? '请先选一级关键词' : '全部二级关键词'}
                  </option>
                  {manualSecondaryOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-4 whitespace-nowrap">专家姓名</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">所属高校</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">所在单位</th>
                    <th className="py-2.5 px-3">擅长关键词</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">当前任务</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {manualSearchCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        已选专家池中无符合筛选条件的专家
                      </td>
                    </tr>
                  ) : (
                    manualSearchCandidates.map((exp) => {
                      const alreadyIn = activeAssignedIds.includes(exp.id);
                      const isSameSchoolConflict =
                        avoidSameSchool && exp.university === activeTeam.university;
                      const liveCount = liveTaskCountMap.get(exp.id) || 0;

                      return (
                        <tr
                          key={exp.id}
                          className={
                            isSameSchoolConflict
                              ? 'bg-red-50/40'
                              : alreadyIn
                              ? 'bg-slate-50 text-slate-400'
                              : 'hover:bg-sky-50/40'
                          }
                        >
                          <td className="py-2.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                            {exp.name}
                          </td>
                          <td className="py-2.5 px-3 text-[#0369A1] font-semibold whitespace-nowrap">
                            {exp.university}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {exp.organization}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 max-w-[220px] truncate">
                            {exp.keywords.slice(0, 3).join(' / ') || exp.title}
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-600 whitespace-nowrap text-right">
                            {liveCount} 件
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleManualAddExpert(activeTeam, exp)}
                              className={`px-3 py-1 rounded text-[11px] font-bold cursor-pointer ${
                                isSameSchoolConflict
                                  ? 'bg-red-100 text-red-700'
                                  : alreadyIn
                                  ? 'bg-slate-200 text-slate-500'
                                  : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                              }`}
                            >
                              {isSameSchoolConflict
                                ? '同校冲突'
                                : alreadyIn
                                ? '已分配'
                                : '添加'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
              <span className="text-slate-500">
                共匹配{' '}
                <strong className="text-slate-800 font-mono-num">
                  {manualSearchCandidates.length}
                </strong>{' '}
                位专家（支持查重、同校回避及指导教师利益冲突自动拦截）
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowManualAddModal(false);
                  setManualAddError(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
              >
                完成并返回
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
