import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import {
  EXPERT_KEYWORD_TAXONOMY,
  type ExpertCertApplicationRecord,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import {
  INITIAL_WORKS_EXPERTS,
  DEFAULT_DIRECTION_KEYWORD_MAP,
  createFallbackDirectionKeywordTuple,
  type WorksExpertScoreRecord,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
} from '../data/worksCompetitionData';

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
  onClose: () => void;
  onCommitAssignments: (payload: {
    assignmentsByTeamId: Record<string, UnifiedPoolExpert[]>;
    deadline?: string;
    avoidSameSchool: boolean;
    expertsPerWork: number;
  }) => void;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification?: (title: string, desc: string) => void;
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
    list.forEach((rec) => {
      taskCounter.set(rec.expertId, (taskCounter.get(rec.expertId) || 0) + 1);
    });
  });

  const map = new Map<string, UnifiedPoolExpert>();

  INITIAL_WORKS_EXPERTS.forEach((exp) => {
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
      organization: exp.university,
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
        (rec.expertType || 'competition') === (stage === 'school' ? 'school' : 'competition')
    )
    .forEach((rec) => {
      const univ =
        rec.schoolOption && rec.schoolOption !== '其他'
          ? rec.schoolOption
          : rec.organization || '外部科研机构';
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
          organization:
            rec.organization && rec.organization !== univ
              ? `${univ} · ${rec.organization}`
              : univ,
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
 * 1) 按所在赛道/命题方向读取后台配置的 3 组关键词（含自由作品赛）；
 * 2) 严格按第 1 组 → 第 2 组 → 第 3 组顺序匹配；
 * 3) 每组关键词内优先匹配二级关键词，二级未命中时再回退匹配一级关键词；
 * 4) 若为自由作品赛且学生填写了作品领域关键词，同步按“先二级后一级”加权优先。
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

  const dirKey =
    team.trackType === '自由作品赛'
      ? '自由作品赛'
      : team.propositionDirection || '自由作品赛';
  const tuple =
    activeConfig?.directionExpertKeywords?.[dirKey] ||
    DEFAULT_DIRECTION_KEYWORD_MAP[dirKey] ||
    createFallbackDirectionKeywordTuple();

  let score = 0;
  let bestLabel = '';

  // 自由作品赛：优先参考学生填写的作品所属 1 组关键词（先二级，后一级）
  if (team.trackType === '自由作品赛' && team.freeTrackKeyword?.primary) {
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

  // 按第 1 -> 第 2 -> 第 3 组顺序匹配；组内先二级，未命中再匹配一级
  const groupWeights: Array<[number, number]> = [
    [10000, 5000],
    [2000, 1000],
    [400, 200],
  ];

  tuple.forEach((group, idx) => {
    const pri = (group?.primary || '').trim().toLowerCase();
    const sec = (group?.secondary || '').trim().toLowerCase();
    const [secW, priW] = groupWeights[idx] || [400, 200];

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
  onClose,
  onCommitAssignments,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 参数状态
  const [keywordSearch, setKeywordSearch] = useState('');
  const [selectedKeywordTag, setSelectedKeywordTag] = useState<string>('all');
  const [unitSearch, setUnitSearch] = useState<string>('');
  const [step1Page, setStep1Page] = useState<number>(1);
  const [step2Page, setStep2Page] = useState<number>(1);
  const [step3Page, setStep3Page] = useState<number>(1);
  const [deadlineInput, setDeadlineInput] = useState<string>(() =>
    stage === 'prelim'
      ? formatStdToDatetimeLocal(activeConfig.prelimReviewDeadline || '2026-11-18 23:59:59')
      : formatStdToDatetimeLocal(activeConfig.schoolReviewDeadline || '')
  );
  const [expertsPerWork, setExpertsPerWork] = useState<number>(3);
  const [avoidSameSchool, setAvoidSameSchool] = useState<boolean>(stage === 'prelim');
  const [step1Error, setStep1Error] = useState<string | null>(null);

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
    setSelectedPoolIds(baseStageExperts.map((e) => e.id));
    setStep(1);
    setStep1Error(null);
  }, [isOpen, stage, adminRole, adminInstitutionName, baseStageExperts]);

  // 可筛选关键词选项（一级 + 二级专家关键词体系）
  const keywordOptions = useMemo(() => {
    const set = new Set<string>();
    EXPERT_KEYWORD_TAXONOMY.forEach((cat) => {
      set.add(cat.primary);
      cat.secondaries.forEach((s) => set.add(s));
    });
    baseStageExperts.forEach((e) => e.keywords.forEach((k) => set.add(k)));
    return Array.from(set);
  }, [baseStageExperts]);

  // 经过 Step 1 筛选框过滤后的专家列表
  const filteredStep1Experts = useMemo(() => {
    const unitQ = unitSearch.trim().toLowerCase();
    return baseStageExperts.filter((exp) => {
      if (
        unitQ &&
        !exp.university.toLowerCase().includes(unitQ) &&
        !exp.organization.toLowerCase().includes(unitQ)
      ) {
        return false;
      }
      if (
        selectedKeywordTag !== 'all' &&
        !exp.keywords.some(
          (k) =>
            k === selectedKeywordTag ||
            k.includes(selectedKeywordTag) ||
            selectedKeywordTag.includes(k)
        )
      ) {
        return false;
      }
      if (keywordSearch.trim()) {
        const q = keywordSearch.trim().toLowerCase();
        const hit =
          exp.name.toLowerCase().includes(q) ||
          exp.university.toLowerCase().includes(q) ||
          exp.organization.toLowerCase().includes(q) ||
          exp.title.toLowerCase().includes(q) ||
          exp.keywords.some((k) => k.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [baseStageExperts, unitSearch, selectedKeywordTag, keywordSearch]);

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

  // Step 2：智能分配草稿结果（teamId -> expertIds[]）
  const [draftAssignments, setDraftAssignments] = useState<Record<string, string[]>>({});
  const [activeTeamId, setActiveTeamId] = useState<string>(targetTeams[0]?.id || '');
  const [showManualAddBox, setShowManualAddBox] = useState(false);
  const [manualSearch, setManualSearch] = useState('');
  const [manualAddError, setManualAddError] = useState<string | null>(null);

  const selectedPoolExperts = useMemo(
    () => baseStageExperts.filter((e) => selectedPoolIds.includes(e.id)),
    [baseStageExperts, selectedPoolIds]
  );

  // 实时计算每位专家在本次草稿 + 已有任务中的总任务数
  const liveTaskCountMap = useMemo(() => {
    const map = new Map<string, number>();
    allPoolExperts.forEach((e) => map.set(e.id, e.existingTaskCount));
    Object.entries(draftAssignments).forEach(([teamId, expIds]) => {
      const team = targetTeams.find((t) => t.id === teamId);
      const alreadyOnTeam = new Set(
        (stage === 'school' ? team?.schoolAssignedExperts : team?.prelimAssignedExperts)?.map(
          (r) => r.expertId
        ) || []
      );
      expIds.forEach((eid) => {
        if (!alreadyOnTeam.has(eid)) {
          map.set(eid, (map.get(eid) || 0) + 1);
        }
      });
    });
    return map;
  }, [allPoolExperts, draftAssignments, targetTeams, stage]);

  // Step 3 统计汇总
  const summaryStats = useMemo(() => {
    let totalSlots = 0;
    let underTargetWorks = 0;
    const expertBatchMap = new Map<
      string,
      { expert: UnifiedPoolExpert; newCount: number; totalCount: number; teamNames: string[] }
    >();

    targetTeams.forEach((team) => {
      const ids = draftAssignments[team.id] || [];
      totalSlots += ids.length;
      if (ids.length < expertsPerWork) underTargetWorks += 1;

      const existingIds = new Set(
        (stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts).map(
          (r) => r.expertId
        )
      );

      ids.forEach((eid) => {
        const exp = allPoolExperts.find((e) => e.id === eid);
        if (!exp) return;
        const entry = expertBatchMap.get(eid) || {
          expert: exp,
          newCount: 0,
          totalCount: 0,
          teamNames: [],
        };
        entry.totalCount += 1;
        if (!existingIds.has(eid)) {
          entry.newCount += 1;
          entry.teamNames.push(team.teamName);
        }
        expertBatchMap.set(eid, entry);
      });
    });

    return {
      totalSlots,
      underTargetWorks,
      expertRows: Array.from(expertBatchMap.values()).sort(
        (a, b) => b.newCount - a.newCount || b.totalCount - a.totalCount
      ),
    };
  }, [targetTeams, draftAssignments, expertsPerWork, allPoolExperts, stage]);

  // Step 2 手动添加搜索结果（从 Step 1 勾选的专家池里搜索）
  const manualSearchCandidates = useMemo(() => {
    const q = manualSearch.trim().toLowerCase();
    return selectedPoolExperts.filter((exp) => {
      if (!q) return true;
      return (
        exp.name.toLowerCase().includes(q) ||
        exp.university.toLowerCase().includes(q) ||
        exp.organization.toLowerCase().includes(q) ||
        exp.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [selectedPoolExperts, manualSearch]);

  if (!isOpen) return null;

  // Step 1 -> Step 2：执行智能分配算法（方向匹配 + 负载均衡 + 同校回避）
  const handleStartSmartAllocation = () => {
    setStep1Error(null);
    if (targetTeams.length === 0) {
      setStep1Error('当前没有可分配评审专家的参赛作品，请先返回列表确认作品状态。');
      return;
    }
    if (selectedPoolIds.length === 0) {
      setStep1Error('请至少从专家池中勾选 1 位评审专家。');
      return;
    }
    if (stage === 'prelim' && !deadlineInput.trim()) {
      setStep1Error('初赛评审必须设置评审截止时间（精确到秒）。');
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
      const existingRecs: WorksExpertScoreRecord[] =
        stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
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
    setStep3Page(1);
    setShowManualAddBox(false);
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
        `冲突拦截：专家【${expert.name}（${expert.university}）】与参赛队伍【${team.teamName}】同属「${team.university}」，违反同校/同单位回避规则，已禁止添加！`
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
    setManualSearch('');
  };

  const handleFinalConfirm = () => {
    const assignmentsByTeamId: Record<string, UnifiedPoolExpert[]> = {};
    targetTeams.forEach((team) => {
      const ids = draftAssignments[team.id] || [];
      assignmentsByTeamId[team.id] = ids
        .map((id) => allPoolExperts.find((e) => e.id === id))
        .filter((e): e is UnifiedPoolExpert => Boolean(e));
    });

    onCommitAssignments({
      assignmentsByTeamId,
      deadline: deadlineInput.trim() ? formatDatetimeLocalToStd(deadlineInput) : undefined,
      avoidSameSchool,
      expertsPerWork,
    });
  };

  const formattedDeadlineDisplay = deadlineInput.trim()
    ? formatDatetimeLocalToStd(deadlineInput)
    : '不限时（直至管理员手动关闭）';

  const poolScopeLabel =
    stage === 'school'
      ? adminRole === 'school_admin'
        ? `${adminInstitutionName} 本校已认证专家`
        : '对应高校已认证专家池'
      : '全国公共已认证专家库';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-[1280px] h-full flex flex-col shadow-2xl border-l border-slate-200 overflow-hidden">
        {/* 顶部标题栏（简洁清爽政务风） */}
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

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="关闭分配抽屉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 简洁水平 3 步导航条 */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="max-w-3xl flex items-center gap-3 text-xs">
            {[
              { n: 1 as const, label: '基础规则与专家池' },
              { n: 2 as const, label: '智能分配结果与调整' },
              { n: 3 as const, label: '确认发布与通知' },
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

              {/* 1. 分配规则设置 */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">1. 基础规则设置</h3>
                  <span className="text-xs text-slate-500">
                    待分配作品 <strong className="text-slate-900 font-mono-num">{targetTeams.length}</strong> 件
                  </span>
                </div>

                <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  {/* 评审截止时间 */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">
                      评审截止时间
                      {stage === 'prelim' ? (
                        <span className="text-red-500 ml-1">*</span>
                      ) : (
                        <span className="text-slate-400 font-normal ml-1">（选填）</span>
                      )}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        step="1"
                        value={deadlineInput}
                        onChange={(e) => setDeadlineInput(e.target.value)}
                        className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono-num text-xs focus:border-[#0284C7] focus:outline-none"
                      />
                      {stage === 'school' && deadlineInput && (
                        <button
                          type="button"
                          onClick={() => setDeadlineInput('')}
                          className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
                        >
                          清空
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {stage === 'prelim'
                        ? '精确到秒，逾期后专家端将锁定无法打分。'
                        : '留空表示不限时，直至管理员手动关闭。'}
                    </p>
                  </div>

                  {/* 每件作品分配专家数 */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">
                      每件作品分配专家数 <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={expertsPerWork}
                        onChange={(e) =>
                          setExpertsPerWork(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
                        }
                        className="w-24 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono-num font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                      <span className="text-slate-600">位专家 / 作品（默认 3）</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      按擅长方向自动匹配，并均衡每位专家的任务负荷。
                    </p>
                  </div>

                  {/* 回避规则 */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">回避规则</label>
                    <label className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center gap-2 cursor-pointer hover:bg-slate-100/70 transition-colors">
                      <input
                        type="checkbox"
                        checked={avoidSameSchool}
                        onChange={(e) => setAvoidSameSchool(e.target.checked)}
                        className="rounded accent-[#0284C7]"
                      />
                      <span className="font-bold text-slate-800">强制避开同校/同单位专家</span>
                    </label>
                    <p className="text-[11px] text-slate-400">
                      {stage === 'prelim'
                        ? '初赛默认开启：自动分配与人工加人均拦截同校专家。'
                        : '校内评审默认不开启，如需外审回避可手动勾选。'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. 选择专家池（传统表格列表） */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-sm font-extrabold text-slate-900">2. 选择专家池</h3>
                    <span className="text-xs text-slate-500">（{poolScopeLabel}）</span>
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 text-xs font-bold font-mono-num">
                      已选 {selectedPoolIds.length} / {baseStageExperts.length}
                    </span>
                  </div>

                  {/* 简洁单行筛选栏 */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={keywordSearch}
                        onChange={(e) => {
                          setKeywordSearch(e.target.value);
                          setStep1Page(1);
                        }}
                        placeholder="搜索姓名、职位或关键词..."
                        className="w-48 h-8 pl-8 pr-3 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>

                    <input
                      type="text"
                      value={unitSearch}
                      onChange={(e) => {
                        setUnitSearch(e.target.value);
                        setStep1Page(1);
                      }}
                      placeholder="所属高校 / 单位..."
                      className="w-40 h-8 px-2.5 rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                    />

                    <select
                      value={selectedKeywordTag}
                      onChange={(e) => {
                        setSelectedKeywordTag(e.target.value);
                        setStep1Page(1);
                      }}
                      className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer max-w-[180px]"
                    >
                      <option value="all">全部擅长关键词</option>
                      {keywordOptions.map((kw) => (
                        <option key={kw} value={kw}>
                          {kw}
                        </option>
                      ))}
                    </select>

                    {selectedPoolIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPoolIds([])}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 font-semibold cursor-pointer"
                      >
                        清空已选
                      </button>
                    )}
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
                        <th className="py-2.5 px-3 w-[130px]">专家姓名</th>
                        <th className="py-2.5 px-3 w-[210px]">所属高校 / 单位</th>
                        <th className="py-2.5 px-3 w-[150px]">职位</th>
                        <th className="py-2.5 px-3">擅长关键词 / 研究方向</th>
                        <th className="py-2.5 px-4 w-[110px] text-right">当前任务数</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedStep1Experts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-400">
                            当前筛选条件下暂无匹配的已认证专家，请调整搜索关键词或单位条件。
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
                                checked ? 'bg-sky-50/45 hover:bg-sky-50/75' : 'hover:bg-slate-50'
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
                    共 <strong className="text-slate-800 font-mono-num">{filteredStep1Experts.length}</strong> 位专家（每页 10 条 · 跨页保留勾选）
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

          {/* ===================== STEP 2：智能分配与结果预览与调整 ===================== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* 顶部摘要条 */}
              <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-600">
                  <span className="font-bold text-emerald-700">智能分配已预填</span>
                  <span className="text-slate-300">|</span>
                  <span>
                    每件目标 <strong className="text-slate-900">{expertsPerWork}</strong> 人
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>
                    同校回避：
                    <strong className={avoidSameSchool ? 'text-amber-700' : 'text-slate-600'}>
                      {avoidSameSchool ? '已开启' : '未开启'}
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
                  点击左侧切换作品，右侧可调整已分配专家
                </span>
              </div>

              {/* 左右分栏 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* 左侧：待分配作品列表（每页 10 条） */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800">
                      待分配作品（{targetTeams.length}）
                    </span>
                    <span className="text-slate-500 font-mono-num">
                      共 {summaryStats.totalSlots} 人次
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {paginatedStep2Teams.map((team) => {
                      const assignedCount = (draftAssignments[team.id] || []).length;
                      const isActive = activeTeam?.id === team.id;
                      const isMet = assignedCount >= expertsPerWork;
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => {
                            setActiveTeamId(team.id);
                            setShowManualAddBox(false);
                            setManualAddError(null);
                          }}
                          className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-sky-50/70 border-l-4 border-l-[#0284C7]'
                              : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-extrabold text-slate-900 truncate">
                                  {team.teamName}
                                </span>
                                <span className="text-[11px] text-slate-500 shrink-0">
                                  {team.university}
                                </span>
                              </div>
                              <div className="text-xs text-slate-700 mt-1 truncate">
                                {team.workTitle}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                方向：{team.propositionDirection || '自由作品赛'}
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-bold shrink-0 ${
                                isMet
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {assignedCount}/{expertsPerWork}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {targetTeams.length > 0 && (
                    <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                      <span>第 {safeStep2Page} / {step2TotalPages} 页</span>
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
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
                  {activeTeam ? (
                    <>
                      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-extrabold text-slate-900">
                              {activeTeam.teamName}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-[#0369A1] font-semibold">
                              {activeTeam.university}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500">
                              {activeTeam.trackType === '自由作品赛'
                                ? activeTeam.freeTrackKeyword?.primary
                                  ? `自由作品赛（${activeTeam.freeTrackKeyword.primary}/${activeTeam.freeTrackKeyword.secondary}）`
                                  : '自由作品赛'
                                : activeTeam.propositionDirection}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-1 truncate">
                            作品名称：{activeTeam.workTitle}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-mono-num font-bold text-slate-700">
                            {activeAssignedIds.length}/{expertsPerWork} 位
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowManualAddBox((v) => !v);
                              setManualAddError(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{showManualAddBox ? '收起添加' : '手动添加'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-5 space-y-4">
                        {manualAddError && (
                          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <span>{manualAddError}</span>
                          </div>
                        )}

                        {/* 手动添加面板（展开时置顶显示便于操作） */}
                        {showManualAddBox && (
                          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={manualSearch}
                                onChange={(e) => {
                                  setManualSearch(e.target.value);
                                  setManualAddError(null);
                                }}
                                placeholder="从已选专家池中检索姓名、单位或关键词..."
                                className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                              />
                            </div>

                            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                              <table className="w-full text-left border-collapse text-xs">
                                <tbody className="divide-y divide-slate-100">
                                  {manualSearchCandidates.length === 0 ? (
                                    <tr>
                                      <td className="py-5 text-center text-slate-400">
                                        已选专家池中无匹配专家
                                      </td>
                                    </tr>
                                  ) : (
                                    manualSearchCandidates.map((exp) => {
                                      const alreadyIn = activeAssignedIds.includes(exp.id);
                                      const isSameSchoolConflict =
                                        avoidSameSchool &&
                                        exp.university === activeTeam.university;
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
                                          <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                                            {exp.name}
                                          </td>
                                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                            {exp.university}
                                          </td>
                                          <td className="py-2 px-3 text-slate-500 truncate max-w-[180px]">
                                            {exp.keywords.slice(0, 2).join(' / ') || exp.title}
                                          </td>
                                          <td className="py-2 px-3 font-mono-num text-slate-500 whitespace-nowrap text-right">
                                            {liveCount} 件
                                          </td>
                                          <td className="py-2 px-3 text-right whitespace-nowrap">
                                            <button
                                              type="button"
                                              onClick={() => handleManualAddExpert(activeTeam, exp)}
                                              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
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
                          </div>
                        )}

                        {/* 当前作品已分配专家列表（整洁卡片） */}
                        {activeAssignedIds.length === 0 ? (
                          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                            当前作品暂未分配专家，请点击右上角【+ 手动添加】指派专家。
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                  className="p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-2.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-sm font-extrabold text-slate-900 truncate">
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
                                      <div className="text-xs text-slate-600 truncate mt-0.5">
                                        {exp.organization} · {exp.title}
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

                                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                                    <span className="truncate max-w-[180px]">
                                      {exp.keywords.slice(0, 2).join(' / ') || '通用评审'}
                                    </span>
                                    <span className="font-mono-num shrink-0">
                                      当前任务{' '}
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

          {/* ===================== STEP 3：确认发布生效 ===================== */}
          {step === 3 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">分配方案最终核对</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    确认发布后将立即生效，并向下列专家发送评审任务站内通知。
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0">
                  {targetTeams.length} 件作品 / {summaryStats.totalSlots} 评审人次
                </span>
              </div>

              <div className="p-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">评审阶段与截止时间</div>
                    <div className="font-extrabold text-slate-900 mt-1">
                      {stage === 'school' ? '校内评审' : '全国初赛评审'}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#0284C7] mt-0.5">
                      截止：{formattedDeadlineDisplay}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">每件作品目标专家数</div>
                    <div className="font-extrabold text-slate-900 mt-1 font-mono-num">
                      {expertsPerWork} 位专家 / 作品
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {summaryStats.underTargetWorks === 0
                        ? '全部作品均已达到目标人数'
                        : `其中 ${summaryStats.underTargetWorks} 件作品低于目标人数`}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">通知内容预览</div>
                    <div className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span className="truncate">您有新的作品评审任务，请及时处理</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      自动推送给下方全部涉及专家
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-700">
                      专家任务通知清单（共 {summaryStats.expertRows.length} 位专家）
                    </span>
                    <span className="text-slate-500">每页 10 条</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <tr>
                          <th className="py-2.5 px-4">专家姓名</th>
                          <th className="py-2.5 px-4">所属高校 / 单位</th>
                          <th className="py-2.5 px-4">本次新增任务</th>
                          <th className="py-2.5 px-4">总负责作品数</th>
                          <th className="py-2.5 px-4">新增分配队伍</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          const totalP3 = Math.max(
                            1,
                            Math.ceil(summaryStats.expertRows.length / PAGE_SIZE)
                          );
                          const safeP3 = Math.min(step3Page, totalP3);
                          const pageRows = summaryStats.expertRows.slice(
                            (safeP3 - 1) * PAGE_SIZE,
                            safeP3 * PAGE_SIZE
                          );
                          return pageRows.map((row) => (
                            <tr key={row.expert.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                                {row.expert.name}
                              </td>
                              <td className="py-2.5 px-4 text-[#0369A1] font-semibold whitespace-nowrap">
                                {row.expert.university}
                              </td>
                              <td className="py-2.5 px-4 font-mono-num font-bold text-emerald-700 whitespace-nowrap">
                                +{row.newCount} 件
                              </td>
                              <td className="py-2.5 px-4 font-mono-num font-bold text-slate-700 whitespace-nowrap">
                                {row.totalCount} 件
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">
                                {row.teamNames.length > 0
                                  ? row.teamNames.join('、')
                                  : '沿用已有任务（无新增）'}
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                  {summaryStats.expertRows.length > 0 && (() => {
                    const totalP3 = Math.max(
                      1,
                      Math.ceil(summaryStats.expertRows.length / PAGE_SIZE)
                    );
                    const safeP3 = Math.min(step3Page, totalP3);
                    return (
                      <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          共 <strong className="text-slate-800 font-mono-num">{summaryStats.expertRows.length}</strong> 位专家
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safeP3 <= 1}
                            onClick={() => setStep3Page((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                          >
                            上一页
                          </button>
                          <span className="font-mono-num font-bold text-slate-700">
                            {safeP3} / {totalP3}
                          </span>
                          <button
                            type="button"
                            disabled={safeP3 >= totalP3}
                            onClick={() => setStep3Page((p) => Math.min(totalP3, p + 1))}
                            className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold cursor-pointer"
                          >
                            下一页
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部操作栏 */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs text-slate-500">
            {step === 1 && (
              <span>
                已选专家池 <strong className="text-[#0284C7]">{selectedPoolIds.length}</strong> 位 ·
                待分配作品 <strong className="text-slate-900">{targetTeams.length}</strong> 件
              </span>
            )}
            {step === 2 && (
              <span>可点击专家卡片右上角移除按钮或【手动添加】进行微调</span>
            )}
            {step === 3 && (
              <span>确认发布后将同步至专家评审任务列表并写入操作日志</span>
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
                  onClick={() => setStep(3)}
                  className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>下一步：核对确认</span>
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
                  onClick={handleFinalConfirm}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
  );
};
