import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Square,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import type { AuditLogEntry } from './AuthAndUserCenter';
import type { ExpertCertApplicationRecord } from '../data/expertAndReviewData';
import {
  INITIAL_WORKS_EXPERTS,
  WORKS_PROPOSITION_DIRECTIONS,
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
    map.set(exp.id, {
      id: exp.id,
      name: exp.name,
      university: exp.university,
      organization: exp.university,
      title: exp.title,
      keywords: [...exp.directions],
      existingTaskCount: taskCounter.get(exp.id) || 0,
      source: 'preset',
    });
  });

  expertCertRecords
    .filter((rec) => rec.status === 'approved' || rec.status === 'change_pending')
    .forEach((rec) => {
      const univ =
        rec.schoolOption && rec.schoolOption !== '其他'
          ? rec.schoolOption
          : rec.organization || '外部科研机构';
      const kwSet = new Set<string>();
      if (rec.specialty) kwSet.add(rec.specialty);
      rec.keywordRows.forEach((r) => {
        if (r.primary) kwSet.add(r.primary);
        if (r.secondary) kwSet.add(r.secondary);
      });
      rec.customKeywords.forEach((k) => {
        if (k.trim()) kwSet.add(k.trim());
      });

      // 避免与预设专家重名冲突
      const existingSame = Array.from(map.values()).find(
        (e) => e.name.startsWith(rec.realName) && e.university === univ
      );
      if (existingSame) {
        const mergedKw = Array.from(new Set([...existingSame.keywords, ...Array.from(kwSet)]));
        existingSame.keywords = mergedKw;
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
          existingTaskCount: taskCounter.get(rec.id) || 0,
          source: 'certified',
        });
      }
    });

  return Array.from(map.values());
}

/** 计算专家关键词与作品方向/标题的匹配度分值 */
function calcMatchScore(expert: UnifiedPoolExpert, team: WorksTeamRecord): number {
  const dir = (team.propositionDirection || '').toLowerCase();
  const title = (team.workTitle || '').toLowerCase();
  let score = 0;

  expert.keywords.forEach((kw) => {
    const low = kw.toLowerCase();
    if (dir && (low.includes(dir) || dir.includes(low))) {
      score += 10;
    } else if (dir) {
      // 关键词词元匹配（如“大模型”、“Web”、“隐私”、“密码”、“云原生”、“物联网”、“供应链”）
      const tokens = ['人工智能', '大模型', 'ai', 'web', '漏洞', '数据', '隐私', '密码', '量子', '云原生', '容器', '零信任', '供应链', '车联网', '物联网', '固件', '反诈', '情报'];
      tokens.forEach((tok) => {
        if (dir.includes(tok) && low.includes(tok)) score += 5;
      });
    }
    if (title && low.length >= 2 && title.includes(low.slice(0, 3))) {
      score += 3;
    }
  });

  return score;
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
  const [unitFilter, setUnitFilter] = useState<string>('all');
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
      // 超级管理员/秘书处在校赛视角下，默认加载涉及高校或全部已认证专家
      const teamSchools = new Set(targetTeams.map((t) => t.university));
      const matched = allPoolExperts.filter((e) => teamSchools.has(e.university));
      return matched.length > 0 ? matched : allPoolExperts;
    }
    return allPoolExperts;
  }, [allPoolExperts, stage, adminRole, adminInstitutionName, targetTeams]);

  // Step 1 已勾选专家池 ID（默认全选基础池）
  const [selectedPoolIds, setSelectedPoolIds] = useState<string[]>(() =>
    baseStageExperts.map((e) => e.id)
  );

  // 可筛选关键词选项（聚合自当前基础专家池 + 命题方向）
  const keywordOptions = useMemo(() => {
    const set = new Set<string>();
    WORKS_PROPOSITION_DIRECTIONS.forEach((d) => set.add(d));
    baseStageExperts.forEach((e) => e.keywords.forEach((k) => set.add(k)));
    return Array.from(set).slice(0, 14);
  }, [baseStageExperts]);

  // 可筛选单位选项（初赛必有，超管多校校赛也支持）
  const unitOptions = useMemo(() => {
    const set = new Set<string>();
    baseStageExperts.forEach((e) => set.add(e.university));
    return Array.from(set);
  }, [baseStageExperts]);

  // 经过 Step 1 筛选框过滤后的专家列表
  const filteredStep1Experts = useMemo(() => {
    return baseStageExperts.filter((exp) => {
      if (unitFilter !== 'all' && exp.university !== unitFilter) return false;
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
  }, [baseStageExperts, unitFilter, selectedKeywordTag, keywordSearch]);

  // Step 2：智能分配草稿结果（teamId -> expertIds[]）
  const [draftAssignments, setDraftAssignments] = useState<Record<string, string[]>>({});
  const [activeTeamId, setActiveTeamId] = useState<string>(targetTeams[0]?.id || '');
  const [showManualAddBox, setShowManualAddBox] = useState(false);
  const [manualSearch, setManualSearch] = useState('');
  const [manualAddError, setManualAddError] = useState<string | null>(null);

  const selectedPoolExperts = useMemo(
    () => allPoolExperts.filter((e) => selectedPoolIds.includes(e.id)),
    [allPoolExperts, selectedPoolIds]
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

    const pool = allPoolExperts.filter((e) => selectedPoolIds.includes(e.id));
    const workingLoad = new Map<string, number>();
    pool.forEach((e) => workingLoad.set(e.id, e.existingTaskCount));

    const nextDraft: Record<string, string[]> = {};

    targetTeams.forEach((team) => {
      const existingRecs: WorksExpertScoreRecord[] =
        stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
      // 保留该作品已有的已评分专家，未评专家也可以保留避免丢失
      const assignedIds: string[] = existingRecs.map((r) => r.expertId);
      const assignedSet = new Set(assignedIds);

      const advisorNames = new Set(
        team.members.filter((m) => m.role === 'advisor').map((m) => m.name.trim())
      );

      while (assignedIds.length < expertsPerWork) {
        const candidates = pool.filter((exp) => {
          if (assignedSet.has(exp.id)) return false;
          if (avoidSameSchool && exp.university === team.university) return false;
          if (advisorNames.has(exp.name.replace(/\s.*$/, ''))) return false;
          return true;
        });

        if (candidates.length === 0) break;

        // 综合打分：方向匹配度优先 + 负载均衡（当前任务数越少越优先）
        candidates.sort((a, b) => {
          const scoreA = calcMatchScore(a, team) - (workingLoad.get(a.id) || 0) * 3.5;
          const scoreB = calcMatchScore(b, team) - (workingLoad.get(b.id) || 0) * 3.5;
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
    setShowManualAddBox(false);
    setManualSearch('');
    setManualAddError(null);
    setStep(2);
  };

  const activeTeam = targetTeams.find((t) => t.id === activeTeamId) || targetTeams[0] || null;
  const activeAssignedIds = activeTeam ? draftAssignments[activeTeam.id] || [] : [];

  // Step 2：移除某专家
  const handleRemoveExpertFromWork = (teamId: string, expertId: string) => {
    setManualAddError(null);
    setDraftAssignments((prev) => ({
      ...prev,
      [teamId]: (prev[teamId] || []).filter((id) => id !== expertId),
    }));
  };

  // Step 2：手动添加专家（智能查重 + 同校冲突校验）
  const handleManualAddExpert = (team: WorksTeamRecord, expert: UnifiedPoolExpert) => {
    setManualAddError(null);
    const currentIds = draftAssignments[team.id] || [];

    // 1. 重复校验
    if (currentIds.includes(expert.id)) {
      setManualAddError(
        `查重拦截：专家【${expert.name}】已在该作品的分配名单中，禁止重复添加！`
      );
      return;
    }

    // 2. 同校/同单位冲突校验（初赛强制拦截；若开启同校回避同样立即红字拦截）
    if (avoidSameSchool && expert.university === team.university) {
      setManualAddError(
        `冲突拦截：专家【${expert.name}（${expert.university}）】与参赛队伍【${team.teamName}】同属「${team.university}」，违反同校/同单位回避规则，已禁止添加！`
      );
      return;
    }

    // 3. 指导教师利益冲突校验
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

  // Step 3 最终提交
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-[1380px] h-full flex flex-col shadow-2xl border-l border-slate-200 overflow-hidden">
        {/* 顶部标题栏与三步进度条 */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0369A1] text-white shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-sky-100 font-semibold">
                <span className="px-2 py-0.5 rounded bg-white/15 border border-white/25">
                  {stage === 'school' ? '校内评审智能分配' : '全国初赛跨校智能分配'}
                </span>
                <span className="truncate">{competitionTitle}</span>
              </div>
              <h2 className="text-lg font-extrabold tracking-tight mt-1">
                分配评审专家（待分配作品 {targetTeams.length} 件）
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              aria-label="关闭分配抽屉"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3步走进度条 */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              { n: 1, title: 'Step 1：基础规则设定', desc: '勾选专家池、设置截止时间与分配参数' },
              {
                n: 2,
                title: 'Step 2：智能分配与结果预览',
                desc: '左右分栏核查结果、手动删减/添加与冲突校验',
              },
              {
                n: 3,
                title: 'Step 3：确认发布生效',
                desc: '核对任务总量、正式生效并向专家发送评审通知',
              },
            ].map((s) => {
              const isCurrent = step === s.n;
              const isDone = step > s.n;
              return (
                <div
                  key={s.n}
                  className={`px-3.5 py-2.5 rounded-xl border transition-all ${
                    isCurrent
                      ? 'bg-white text-slate-900 border-white shadow-sm'
                      : isDone
                      ? 'bg-emerald-500/20 text-white border-emerald-300/40'
                      : 'bg-white/10 text-sky-100 border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <span
                        className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-mono-num shrink-0 ${
                          isCurrent
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        {s.n}
                      </span>
                    )}
                    <span className="truncate">{s.title}</span>
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      isCurrent ? 'text-slate-500' : 'text-sky-100/80'
                    }`}
                  >
                    {s.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 主体内容区 */}
        <div className="flex-1 overflow-y-auto bg-slate-50/70 p-6">
          {/* ===================== STEP 1：基础规则设定 ===================== */}
          {step === 1 && (
            <div className="max-w-6xl mx-auto space-y-5">
              {step1Error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{step1Error}</span>
                </div>
              )}

              {/* 参数配置卡片：截止时间 + 每件作品专家数 + 回避规则 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0284C7]" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      分配规则与截止时间设置
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    本次分配目标：<strong className="text-[#0284C7]">{targetTeams.length}</strong>{' '}
                    件作品
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  {/* 设置截止时间 */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>
                        设置评审截止时间
                        {stage === 'prelim' ? (
                          <span className="text-red-500 ml-1">*（必填，精确到秒）</span>
                        ) : (
                          <span className="text-slate-400 font-normal ml-1">（选填）</span>
                        )}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        step="1"
                        value={deadlineInput}
                        onChange={(e) => setDeadlineInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono-num text-xs focus:border-[#0284C7] focus:outline-none"
                      />
                      {stage === 'school' && deadlineInput && (
                        <button
                          type="button"
                          onClick={() => setDeadlineInput('')}
                          className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold cursor-pointer"
                        >
                          清空
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {stage === 'prelim'
                        ? '精确到秒（YYYY-MM-DD HH:mm:ss），逾期后专家端将自动锁定无法打分。'
                        : '留空表示不限时，直到高校管理员手动关闭评审通道。'}
                    </p>
                  </div>

                  {/* 每件作品分配专家数 */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>
                        每件作品分配专家数 <span className="text-red-500">*</span>
                      </span>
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
                        className="w-28 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono-num font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                      <span className="text-slate-600 font-semibold">位专家 / 作品（默认 3）</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      智能算法将优先匹配命题方向关键词，并自动均衡每位专家的任务总量。
                    </p>
                  </div>

                  {/* 强制同校回避 */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>利益冲突与回避规则</span>
                    </label>
                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={avoidSameSchool}
                        onChange={(e) => setAvoidSameSchool(e.target.checked)}
                        className="mt-0.5 rounded accent-[#0284C7]"
                      />
                      <div>
                        <div className="font-extrabold text-amber-900">
                          强制避开同校/同单位专家
                        </div>
                        <div className="text-[11px] text-amber-800/90 mt-0.5">
                          {stage === 'prelim'
                            ? '初赛默认勾选：系统自动分配与人工加人时均严格拦截同校专家。'
                            : '校内评审默认不勾选（使用本校专家）；若启用跨校/外审回避可勾选。'}
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* 选择专家池 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#0284C7]" />
                      <span>
                        选择专家池（
                        {stage === 'school'
                          ? adminRole === 'school_admin'
                            ? `已自动加载 ${adminInstitutionName} 本校已认证专家`
                            : '已加载对应高校已认证专家池'
                          : '全国公共已认证专家库'}
                        ）
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      支持按“擅长关键词”{stage === 'prelim' ? '与“专家单位”' : ''}快速筛选勾选，Step 2 人工添加也将从已选专家池中检索。
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0284C7] border border-sky-200 font-extrabold">
                      已勾选 {selectedPoolIds.length} / {baseStageExperts.length} 位专家
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPoolIds(
                          Array.from(
                            new Set([
                              ...selectedPoolIds,
                              ...filteredStep1Experts.map((e) => e.id),
                            ])
                          )
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                    >
                      全选当前结果
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPoolIds([])}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 text-slate-600 hover:text-red-600 font-bold cursor-pointer"
                    >
                      清空已选
                    </button>
                  </div>
                </div>

                {/* 筛选工具栏 */}
                <div className="flex flex-col md:flex-row gap-3 text-xs">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={keywordSearch}
                      onChange={(e) => setKeywordSearch(e.target.value)}
                      placeholder="搜索专家姓名、职称、擅长关键词或单位..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  {(stage === 'prelim' || unitOptions.length > 1) && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                      <select
                        value={unitFilter}
                        onChange={(e) => setUnitFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                      >
                        <option value="all">全部专家单位（{unitOptions.length} 家）</option>
                        {unitOptions.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* 擅长关键词快速筛选条 */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500 font-bold mr-1">
                    <Tag className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>擅长关键词：</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedKeywordTag('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                      selectedKeywordTag === 'all'
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    全部
                  </button>
                  {keywordOptions.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() =>
                        setSelectedKeywordTag((prev) => (prev === kw ? 'all' : kw))
                      }
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                        selectedKeywordTag === kw
                          ? 'bg-[#0284C7] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-[#0284C7]'
                      }`}
                    >
                      {kw}
                    </button>
                  ))}
                </div>

                {/* 专家池网格 */}
                {filteredStep1Experts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    当前筛选条件下暂无匹配的已认证专家，请放宽关键词或单位条件。
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
                    {filteredStep1Experts.map((exp) => {
                      const checked = selectedPoolIds.includes(exp.id);
                      return (
                        <button
                          key={exp.id}
                          type="button"
                          onClick={() =>
                            setSelectedPoolIds((prev) =>
                              prev.includes(exp.id)
                                ? prev.filter((id) => id !== exp.id)
                                : [...prev, exp.id]
                            )
                          }
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            checked
                              ? 'bg-sky-50/80 border-[#0284C7] shadow-2xs'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="mt-0.5 text-[#0284C7] shrink-0">
                                {checked ? (
                                  <CheckSquare className="w-4 h-4" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-900 truncate">
                                  {exp.name}
                                </div>
                                <div className="text-[11px] font-bold text-[#0369A1] truncate mt-0.5">
                                  {exp.university}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {exp.title}
                                </div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono-num font-bold shrink-0">
                              已有 {exp.existingTaskCount} 项任务
                            </span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {exp.keywords.slice(0, 4).map((kw) => (
                              <span
                                key={kw}
                                className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-600 font-medium"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== STEP 2：智能分配与结果预览与调整 ===================== */}
          {step === 2 && (
            <div className="max-w-7xl mx-auto space-y-4">
              {/* 顶部提示栏 */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>智能分配已完成预填（方向匹配 + 负载均衡）</span>
                  </span>
                  <span className="text-slate-600">
                    每件作品目标：<strong className="text-slate-900">{expertsPerWork} 人</strong>
                  </span>
                  <span className="text-slate-600">
                    同校回避：
                    <strong className={avoidSameSchool ? 'text-amber-700' : 'text-slate-500'}>
                      {avoidSameSchool ? '已开启（红字拦截）' : '未开启（允许本校）'}
                    </strong>
                  </span>
                  {summaryStats.underTargetWorks > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        有 {summaryStats.underTargetWorks} 件作品不足 {expertsPerWork} 位专家，请人工补充
                      </span>
                    </span>
                  )}
                </div>

                <span className="text-slate-500 font-semibold">
                  左侧切换作品 · 右侧支持【×】移除与【+ 手动添加】
                </span>
              </div>

              {/* 左右分栏主体 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* 左侧：待分配作品列表 */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800">
                      待分配作品列表（{targetTeams.length}）
                    </span>
                    <span className="text-slate-500 font-mono-num">
                      共 {summaryStats.totalSlots} 人次
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                    {targetTeams.map((team) => {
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
                          className={`w-full text-left p-4 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-sky-50/90 border-l-4 border-l-[#0284C7]'
                              : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-slate-900 truncate">
                                  {team.teamName}
                                </span>
                                <span className="text-[11px] font-bold text-[#0369A1] shrink-0">
                                  {team.university}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-slate-700 mt-1 line-clamp-2">
                                {team.workTitle}
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                                  {team.propositionDirection || '自由作品赛'}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-mono-num font-extrabold border shrink-0 ${
                                isMet
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {assignedCount}/{expertsPerWork} 人
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 右侧：当前选中作品的已分配专家卡片与人工干预 */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  {activeTeam ? (
                    <>
                      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-extrabold text-slate-900">
                              {activeTeam.teamName}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200 font-bold text-[11px]">
                              {activeTeam.university}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                              {activeTeam.propositionDirection || '自由作品赛'}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-600 mt-1 truncate">
                            作品名称：{activeTeam.workTitle}
                          </div>
                        </div>
                        <span className="text-xs font-mono-num font-extrabold text-[#0284C7]">
                          已分配 {activeAssignedIds.length} / 目标 {expertsPerWork} 位专家
                        </span>
                      </div>

                      <div className="p-5 space-y-4">
                        {/* 红字冲突/查重拦截报错区 */}
                        {manualAddError && (
                          <div className="p-3.5 rounded-xl bg-red-50 border-2 border-red-300 text-xs font-extrabold text-red-700 flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <span>{manualAddError}</span>
                          </div>
                        )}

                        {/* 已分配专家卡片列表 */}
                        {activeAssignedIds.length === 0 ? (
                          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                            当前作品暂未分配专家，请点击下方【+ 手动添加】按钮指派评审专家。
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
                              const matchScore = calcMatchScore(exp, activeTeam);

                              return (
                                <div
                                  key={eid}
                                  className="relative p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#0284C7]/60 transition-all shadow-2xs"
                                >
                                  {/* 右上角移除按钮 [×] */}
                                  <button
                                    type="button"
                                    disabled={isAlreadyScored}
                                    title={
                                      isAlreadyScored
                                        ? '该专家已完成评分，请在分配详情页执行作废/更换操作'
                                        : '移除该专家'
                                    }
                                    onClick={() => handleRemoveExpertFromWork(activeTeam.id, eid)}
                                    className="absolute top-2.5 right-2.5 w-6 h-6 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>

                                  <div className="pr-7">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-extrabold text-slate-900">
                                        {exp.name}
                                      </span>
                                      {isAlreadyScored && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                          已评分
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs font-bold text-[#0369A1] mt-1">
                                      {exp.organization}
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      {exp.title}
                                    </div>
                                  </div>

                                  <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                                      <Clock className="w-3 h-3 text-[#0284C7]" />
                                      <span>
                                        当前任务数：
                                        <strong className="font-mono-num text-[#0284C7]">
                                          {liveCount}
                                        </strong>{' '}
                                        件
                                      </span>
                                    </span>
                                    {matchScore > 0 && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                        方向高匹配
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* 下方【+ 手动添加】按钮与弹出搜索框 */}
                        <div className="pt-2 border-t border-slate-100 space-y-3">
                          <button
                            type="button"
                            onClick={() => {
                              setShowManualAddBox((v) => !v);
                              setManualAddError(null);
                            }}
                            className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>+ 手动添加专家（从 Step 1 专家池检索）</span>
                          </button>

                          {showManualAddBox && (
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                              <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  value={manualSearch}
                                  onChange={(e) => {
                                    setManualSearch(e.target.value);
                                    setManualAddError(null);
                                  }}
                                  placeholder="输入专家姓名、高校/单位或擅长关键词检索..."
                                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:border-[#0284C7] focus:outline-none"
                                />
                              </div>

                              <div className="max-h-52 overflow-y-auto divide-y divide-slate-200/70 rounded-xl border border-slate-200 bg-white">
                                {manualSearchCandidates.length === 0 ? (
                                  <div className="py-6 text-center text-xs text-slate-400">
                                    Step 1 已选专家池中无匹配专家
                                  </div>
                                ) : (
                                  manualSearchCandidates.map((exp) => {
                                    const alreadyIn = activeAssignedIds.includes(exp.id);
                                    const isSameSchoolConflict =
                                      avoidSameSchool && exp.university === activeTeam.university;
                                    const liveCount = liveTaskCountMap.get(exp.id) || 0;

                                    return (
                                      <button
                                        key={exp.id}
                                        type="button"
                                        onClick={() => handleManualAddExpert(activeTeam, exp)}
                                        className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer ${
                                          isSameSchoolConflict
                                            ? 'bg-red-50/50 hover:bg-red-50'
                                            : alreadyIn
                                            ? 'bg-slate-50 text-slate-400'
                                            : 'hover:bg-sky-50/70'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="font-extrabold text-slate-900 flex items-center gap-2">
                                            <span>{exp.name}</span>
                                            <span className="text-[#0369A1] font-bold">
                                              （{exp.university}）
                                            </span>
                                          </div>
                                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                            {exp.title} · 擅长：{exp.keywords.slice(0, 3).join(' / ')}
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className="text-[11px] font-mono-num text-slate-500">
                                            任务 {liveCount}
                                          </span>
                                          {isSameSchoolConflict ? (
                                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 text-[10px] font-extrabold">
                                              同校冲突（禁加）
                                            </span>
                                          ) : alreadyIn ? (
                                            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold">
                                              已分配
                                            </span>
                                          ) : (
                                            <span className="px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-[11px] font-bold">
                                              点击加入
                                            </span>
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {/* ===================== STEP 3：确认发布生效 ===================== */}
          {step === 3 && (
            <div className="max-w-5xl mx-auto space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      分配方案最终核对与通知预览
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      点击右下角【确认发布并通知专家】后，分配结果将正式生效并同步至各位专家的【作品评审】待评任务清单。
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold shrink-0">
                    共涉及 {targetTeams.length} 件作品 / {summaryStats.totalSlots} 评审人次
                  </span>
                </div>

                {/* 核心规则摘要 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">评审阶段与截止时间</div>
                    <div className="font-extrabold text-slate-900 mt-1">
                      {stage === 'school' ? '校内评审' : '全国初赛评审'}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#0284C7] mt-0.5">
                      截止：{formattedDeadlineDisplay}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">每件作品目标专家数</div>
                    <div className="font-extrabold text-slate-900 mt-1 font-mono-num">
                      {expertsPerWork} 位专家 / 作品
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {summaryStats.underTargetWorks === 0
                        ? '全部作品均已满足目标人数'
                        : `其中 ${summaryStats.underTargetWorks} 件作品低于目标人数`}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">站内信 / 通知内容预览</div>
                    <div className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                      <span>您有新的作品评审任务，请及时处理</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      自动推送给下方全部涉及专家
                    </div>
                  </div>
                </div>

                {/* 按专家维度任务负荷汇总表 */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700">
                    专家任务通知清单（共 {summaryStats.expertRows.length} 位专家）
                  </div>
                  <div className="overflow-x-auto max-h-72 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold">
                          <th className="py-2.5 px-4">专家姓名</th>
                          <th className="py-2.5 px-4">所属高校 / 单位</th>
                          <th className="py-2.5 px-4">本次新增任务</th>
                          <th className="py-2.5 px-4">本批次总负责数</th>
                          <th className="py-2.5 px-4">新增分配队伍</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summaryStats.expertRows.map((row) => (
                          <tr key={row.expert.id} className="hover:bg-sky-50/30">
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
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部操作栏 */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs text-slate-500">
            {step === 1 && (
              <span>
                已选专家池 <strong className="text-[#0284C7]">{selectedPoolIds.length}</strong> 位 ·
                待分配作品 <strong className="text-slate-900">{targetTeams.length}</strong> 件
              </span>
            )}
            {step === 2 && (
              <span>
                智能分配结果预览中 · 支持点击专家卡片右上角【×】移除或点击【+ 手动添加】人工调配
              </span>
            )}
            {step === 3 && (
              <span>
                发布后将自动向相关专家发送系统通知“您有新的作品评审任务，请及时处理”并写入审计日志
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step === 1 && (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleStartSmartAllocation}
                  className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>开始智能分配</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回修改规则</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span>下一步：核对并确认生效</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}

            {step === 3 && (
              <>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回调整分配</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinalConfirm}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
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
