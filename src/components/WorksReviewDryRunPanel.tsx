import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type {
  WorksRegistrationConfig,
  WorksScoringDimension,
  WorksTeamRecord,
} from '../data/worksCompetitionData';
import type { UnifiedPoolExpert } from './WorksExpertAssignDrawer';

export interface DryRunUnassignableItem {
  teamId: string;
  teamName: string;
  university: string;
  workTitle: string;
  assignedCount: number;
  targetCount: number;
  reason: string;
}

export interface DryRunConflictItem {
  teamId: string;
  teamName: string;
  university: string;
  expertName: string;
  expertUniversity: string;
  conflictType: 'same_school' | 'advisor' | 'cross_school_in_school_stage' | 'duplicate' | 'missing_expert';
  message: string;
}

export interface DryRunExpertLoadItem {
  expertId: string;
  expertName: string;
  university: string;
  existingCount: number;
  draftNewCount: number;
  draftTotalCount: number;
  projectedTotal: number;
  diffFromAvg: number;
}

export interface DryRunRuleIssue {
  level: 'error' | 'warning';
  field: string;
  message: string;
}

export interface DryRunSnapshot {
  snapshotId: string;
  generatedAt: string;
  ruleVersion: string;
  rosterVersion: string;
  fingerprint: string;
  workCount: number;
  expertPoolCount: number;
  totalSlots: number;
  unassignable: DryRunUnassignableItem[];
  conflicts: DryRunConflictItem[];
  expertLoads: DryRunExpertLoadItem[];
  loadMin: number;
  loadMax: number;
  loadAvg: number;
  loadSpread: number;
  ruleIssues: DryRunRuleIssue[];
  dimensionsSnapshot: WorksScoringDimension[];
  totalMaxScore: number;
  scoreDiffThreshold: number;
}

/** 轻量稳定哈希，用于生成输入版本指纹（规则 + 名单 + 拟分配明细） */
function fnv1aHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function computeAssignInputVersions(params: {
  stage: 'school' | 'prelim';
  activeConfig: WorksRegistrationConfig;
  targetTeams: WorksTeamRecord[];
  selectedPoolIds: string[];
  allPoolExperts: UnifiedPoolExpert[];
  draftAssignments: Record<string, string[]>;
  deadlineStd: string;
  expertsPerWork: number;
  avoidSameSchool: boolean;
}): {
  ruleVersion: string;
  rosterVersion: string;
  fingerprint: string;
} {
  const {
    stage,
    activeConfig,
    targetTeams,
    selectedPoolIds,
    allPoolExperts,
    draftAssignments,
    deadlineStd,
    expertsPerWork,
    avoidSameSchool,
  } = params;

  const dimsSig = (activeConfig.scoringDimensions || []).map((d) => ({
    id: d.id,
    name: d.name,
    maxScore: d.maxScore,
  }));

  const rulePayload = JSON.stringify({
    stage,
    configUpdatedAt: activeConfig.updatedAt,
    enableBlindReview: Boolean(activeConfig.enableBlindReview),
    scoreDiffThreshold: activeConfig.scoreDiffThreshold,
    dimsSig,
    deadlineStd,
    expertsPerWork,
    avoidSameSchool,
  });

  const sortedTeams = [...targetTeams]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((t) => ({
      id: t.id,
      u: t.university,
      advisors: t.members
        .filter((m) => m.role === 'advisor')
        .map((m) => m.name.trim())
        .sort(),
      assigned: [...(draftAssignments[t.id] || [])].sort(),
    }));

  const poolSig = [...selectedPoolIds]
    .sort()
    .map((id) => {
      const exp = allPoolExperts.find((e) => e.id === id);
      return exp ? `${exp.id}:${exp.university}:${exp.name}` : id;
    });

  const rosterPayload = JSON.stringify({
    teams: sortedTeams,
    pool: poolSig,
  });

  const ruleHash = fnv1aHash(rulePayload);
  const rosterHash = fnv1aHash(rosterPayload);
  const fingerprint = `${ruleHash}-${rosterHash}`;

  return {
    ruleVersion: `RULE-${ruleHash.slice(0, 6)}`,
    rosterVersion: `LIST-${rosterHash.slice(0, 6)}`,
    fingerprint,
  };
}

export function buildDryRunSnapshot(params: {
  stage: 'school' | 'prelim';
  activeConfig: WorksRegistrationConfig;
  targetTeams: WorksTeamRecord[];
  selectedPoolIds: string[];
  allPoolExperts: UnifiedPoolExpert[];
  draftAssignments: Record<string, string[]>;
  deadlineStd: string;
  expertsPerWork: number;
  avoidSameSchool: boolean;
}): DryRunSnapshot {
  const {
    stage,
    activeConfig,
    targetTeams,
    selectedPoolIds,
    allPoolExperts,
    draftAssignments,
    deadlineStd,
    expertsPerWork,
    avoidSameSchool,
  } = params;

  const { ruleVersion, rosterVersion, fingerprint } = computeAssignInputVersions(params);
  const poolSet = new Set(selectedPoolIds);
  const poolExperts = allPoolExperts.filter((e) => poolSet.has(e.id));
  const expertMap = new Map(allPoolExperts.map((e) => [e.id, e]));

  const unassignable: DryRunUnassignableItem[] = [];
  const conflicts: DryRunConflictItem[] = [];
  const draftCountByExpert = new Map<string, number>();
  const draftNewCountByExpert = new Map<string, number>();

  poolExperts.forEach((e) => {
    draftCountByExpert.set(e.id, 0);
    draftNewCountByExpert.set(e.id, 0);
  });

  let totalSlots = 0;

  targetTeams.forEach((team) => {
    const ids = draftAssignments[team.id] || [];
    totalSlots += ids.length;

    const existingActiveIds = new Set(
      (stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts)
        .filter((r) => !r.isVoided)
        .map((r) => r.expertId)
    );
    const advisorNames = new Set(
      team.members.filter((m) => m.role === 'advisor').map((m) => m.name.trim())
    );

    const seenOnTeam = new Set<string>();
    ids.forEach((eid) => {
      const exp = expertMap.get(eid);
      if (!exp) {
        conflicts.push({
          teamId: team.id,
          teamName: team.teamName,
          university: team.university,
          expertName: eid,
          expertUniversity: '未知',
          conflictType: 'missing_expert',
          message: '所选专家已不在当前可用专家池中（可能已停用或被删除）',
        });
        return;
      }

      if (seenOnTeam.has(eid)) {
        conflicts.push({
          teamId: team.id,
          teamName: team.teamName,
          university: team.university,
          expertName: exp.name,
          expertUniversity: exp.university,
          conflictType: 'duplicate',
          message: '同一专家在同一作品中被重复分配',
        });
      } else {
        seenOnTeam.add(eid);
      }

      if (stage === 'school' && exp.university !== team.university) {
        conflicts.push({
          teamId: team.id,
          teamName: team.teamName,
          university: team.university,
          expertName: exp.name,
          expertUniversity: exp.university,
          conflictType: 'cross_school_in_school_stage',
          message: `校内评审仅允许本校专家，该专家属于「${exp.university}」`,
        });
      }

      if (avoidSameSchool && exp.university === team.university) {
        conflicts.push({
          teamId: team.id,
          teamName: team.teamName,
          university: team.university,
          expertName: exp.name,
          expertUniversity: exp.university,
          conflictType: 'same_school',
          message: `违反初赛同校回避规则（同属「${team.university}」）`,
        });
      }

      const expBaseName = exp.name.replace(/\s.*$/, '');
      if (advisorNames.has(exp.name) || advisorNames.has(expBaseName)) {
        conflicts.push({
          teamId: team.id,
          teamName: team.teamName,
          university: team.university,
          expertName: exp.name,
          expertUniversity: exp.university,
          conflictType: 'advisor',
          message: '该专家与队伍指导教师同名，存在利益冲突',
        });
      }

      draftCountByExpert.set(eid, (draftCountByExpert.get(eid) || 0) + 1);
      if (!existingActiveIds.has(eid)) {
        draftNewCountByExpert.set(eid, (draftNewCountByExpert.get(eid) || 0) + 1);
      }
    });

    if (ids.length < expertsPerWork) {
      const eligibleCount = poolExperts.filter((exp) => {
        if (stage === 'school' && exp.university !== team.university) return false;
        if (avoidSameSchool && exp.university === team.university) return false;
        if (advisorNames.has(exp.name) || advisorNames.has(exp.name.replace(/\s.*$/, ''))) {
          return false;
        }
        return true;
      }).length;

      let reason = '';
      if (eligibleCount === 0) {
        reason =
          stage === 'school'
            ? `专家池中无「${team.university}」可用非回避专家`
            : '排除同校与指导教师回避后，无可用专家';
      } else if (eligibleCount < expertsPerWork) {
        reason = `排除回避后仅 ${eligibleCount} 位可用专家，少于目标 ${expertsPerWork} 位`;
      } else {
        reason = `当前手动调整后仅分配 ${ids.length} 位，低于目标 ${expertsPerWork} 位`;
      }

      unassignable.push({
        teamId: team.id,
        teamName: team.teamName,
        university: team.university,
        workTitle: team.workTitle,
        assignedCount: ids.length,
        targetCount: expertsPerWork,
        reason,
      });
    }
  });

  // 分配数量差异（统计所有本次涉及专家及已选池专家）
  const relevantIds = Array.from(
    new Set([...selectedPoolIds, ...Array.from(draftCountByExpert.keys())])
  );
  const rawLoads = relevantIds
    .map((id) => {
      const exp = expertMap.get(id);
      if (!exp) return null;
      const draftTotalCount = draftCountByExpert.get(id) || 0;
      const draftNewCount = draftNewCountByExpert.get(id) || 0;
      return {
        expertId: exp.id,
        expertName: exp.name,
        university: exp.university,
        existingCount: exp.existingTaskCount,
        draftNewCount,
        draftTotalCount,
        projectedTotal: exp.existingTaskCount + draftNewCount,
        diffFromAvg: 0,
      };
    })
    .filter((item): item is DryRunExpertLoadItem => Boolean(item));

  const counts = rawLoads.map((i) => i.draftTotalCount);
  const loadMin = counts.length > 0 ? Math.min(...counts) : 0;
  const loadMax = counts.length > 0 ? Math.max(...counts) : 0;
  const loadAvg =
    counts.length > 0
      ? Number((counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(2))
      : 0;
  const loadSpread = loadMax - loadMin;

  const expertLoads = rawLoads
    .map((item) => ({
      ...item,
      diffFromAvg: Number((item.draftTotalCount - loadAvg).toFixed(2)),
    }))
    .sort((a, b) => b.draftTotalCount - a.draftTotalCount || b.projectedTotal - a.projectedTotal);

  // 规则问题清单
  const dims = activeConfig.scoringDimensions || [];
  const ruleIssues: DryRunRuleIssue[] = [];
  const totalMaxScore = dims.reduce((acc, d) => acc + (Number(d.maxScore) || 0), 0);

  if (dims.length === 0) {
    ruleIssues.push({
      level: 'error',
      field: '评分维度',
      message: '未配置任何评分维度，专家工作台将无法打分与汇总成绩。',
    });
  } else {
    const nameSeen = new Set<string>();
    dims.forEach((d) => {
      const cleanName = (d.name || '').trim();
      if (!cleanName) {
        ruleIssues.push({
          level: 'error',
          field: '评分维度名称',
          message: `存在未命名的评分维度（ID: ${d.id}）。`,
        });
      } else if (nameSeen.has(cleanName)) {
        ruleIssues.push({
          level: 'warning',
          field: '评分维度名称',
          message: `评分维度「${cleanName}」存在重名，建议区分名称避免汇总歧义。`,
        });
      } else {
        nameSeen.add(cleanName);
      }

      if (!Number.isFinite(d.maxScore) || d.maxScore <= 0) {
        ruleIssues.push({
          level: 'error',
          field: `维度分值 · ${cleanName || d.id}`,
          message: `满分值必须大于 0（当前为 ${d.maxScore}）。`,
        });
      }
    });

    if (Math.abs(totalMaxScore - 100) > 0.001) {
      ruleIssues.push({
        level: 'warning',
        field: '权重/满分合计',
        message: `当前各维度满分合计为 ${totalMaxScore} 分（非 100 分制），请确认汇总与晋级阈值口径一致。`,
      });
    }
  }

  if (!deadlineStd.trim()) {
    ruleIssues.push({
      level: 'error',
      field: '评审截止时间',
      message: '未设置评审截止时间，无法锁定评分窗口。',
    });
  }

  const diffThreshold = Number(activeConfig.scoreDiffThreshold ?? 0);
  if (!Number.isFinite(diffThreshold) || diffThreshold < 0) {
    ruleIssues.push({
      level: 'error',
      field: '分差提醒阈值',
      message: `分差阈值不能为负数（当前为 ${activeConfig.scoreDiffThreshold}）。`,
    });
  } else if (totalMaxScore > 0 && diffThreshold >= totalMaxScore) {
    ruleIssues.push({
      level: 'warning',
      field: '分差提醒阈值',
      message: `分差阈值（${diffThreshold} 分）不小于满分（${totalMaxScore} 分），预警永远不会触发。`,
    });
  }

  if (loadSpread >= 3 && expertLoads.length >= 2) {
    ruleIssues.push({
      level: 'warning',
      field: '分配均衡度',
      message: `本次试算单专家任务数极差达 ${loadSpread} 件（最少 ${loadMin} / 最多 ${loadMax}），建议检查负荷分布。`,
    });
  }

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const generatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  return {
    snapshotId: `DRYRUN-${Date.now()}`,
    generatedAt,
    ruleVersion,
    rosterVersion,
    fingerprint,
    workCount: targetTeams.length,
    expertPoolCount: poolExperts.length,
    totalSlots,
    unassignable,
    conflicts,
    expertLoads,
    loadMin,
    loadMax,
    loadAvg,
    loadSpread,
    ruleIssues,
    dimensionsSnapshot: dims.map((d) => ({ ...d })),
    totalMaxScore,
    scoreDiffThreshold: diffThreshold,
  };
}

interface WorksReviewDryRunPanelProps {
  snapshot: DryRunSnapshot;
  isStale: boolean;
  liveRuleVersion: string;
  liveRosterVersion: string;
  onRerun: () => void;
}

type TestScenario = 'balanced' | 'upper_bound' | 'lower_bound' | 'overflow_diff';

function buildScenarioMatrix(
  dims: WorksScoringDimension[],
  scenario: TestScenario
): number[][] {
  // 模拟 3 位专家对同一件测试作品的分维度打分（隔离沙箱）
  if (scenario === 'upper_bound') {
    return [0, 1, 2].map(() => dims.map((d) => d.maxScore));
  }
  if (scenario === 'lower_bound') {
    return [0, 1, 2].map(() => dims.map(() => 0));
  }
  if (scenario === 'overflow_diff') {
    return [
      dims.map((d, i) => (i === 0 ? d.maxScore + 3 : Math.round(d.maxScore * 0.94))),
      dims.map((d, i) => (i === 1 ? -1 : Math.round(d.maxScore * 0.58))),
      dims.map((d) => Math.round(d.maxScore * 0.8)),
    ];
  }
  // balanced
  return [
    dims.map((d) => Math.round(d.maxScore * 0.88)),
    dims.map((d) => Math.round(d.maxScore * 0.82)),
    dims.map((d) => Math.round(d.maxScore * 0.85)),
  ];
}

export const WorksReviewDryRunPanel: React.FC<WorksReviewDryRunPanelProps> = ({
  snapshot,
  isStale,
  liveRuleVersion,
  liveRosterVersion,
  onRerun,
}) => {
  const [activeIssueTab, setActiveIssueTab] = useState<
    'unassignable' | 'conflicts' | 'loads' | 'rules'
  >(() => {
    if (snapshot.conflicts.length > 0) return 'conflicts';
    if (snapshot.unassignable.length > 0) return 'unassignable';
    if (snapshot.ruleIssues.length > 0) return 'rules';
    return 'loads';
  });

  const [scenario, setScenario] = useState<TestScenario>('balanced');
  const [testScores, setTestScores] = useState<number[][]>(() =>
    buildScenarioMatrix(snapshot.dimensionsSnapshot, 'balanced')
  );

  const handleApplyScenario = (next: TestScenario) => {
    setScenario(next);
    setTestScores(buildScenarioMatrix(snapshot.dimensionsSnapshot, next));
  };

  const handleScoreInputChange = (expIdx: number, dimIdx: number, raw: string) => {
    const val = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(val)) return;
    setTestScores((prev) =>
      prev.map((row, ri) =>
        ri === expIdx ? row.map((cell, ci) => (ci === dimIdx ? val : cell)) : row
      )
    );
  };

  // 测试评分边界、权重与汇总结果验算
  const scoreVerification = useMemo(() => {
    const dims = snapshot.dimensionsSnapshot;
    const totalMax = snapshot.totalMaxScore || 1;
    const boundaryErrors: string[] = [];

    const expertResults = [0, 1, 2].map((expIdx) => {
      const row = testScores[expIdx] || dims.map(() => 0);
      let rawSum = 0;
      let clampedSum = 0;
      let weightedRatioSum = 0;
      const cellChecks = dims.map((d, dimIdx) => {
        const val = row[dimIdx] ?? 0;
        const belowMin = val < 0;
        const aboveMax = val > d.maxScore;
        const clamped = Math.max(0, Math.min(d.maxScore, val));
        const weightPct = Number(((d.maxScore / totalMax) * 100).toFixed(1));
        if (belowMin) {
          boundaryErrors.push(
            `模拟专家${expIdx + 1} · ${d.name}：输入 ${val} 低于下界 0，正式评分将拦截（沙箱按 0 折算）`
          );
        }
        if (aboveMax) {
          boundaryErrors.push(
            `模拟专家${expIdx + 1} · ${d.name}：输入 ${val} 超过满分 ${d.maxScore}，正式评分将拦截（沙箱按 ${d.maxScore} 折算）`
          );
        }
        rawSum += val;
        clampedSum += clamped;
        weightedRatioSum += d.maxScore > 0 ? (clamped / d.maxScore) * weightPct : 0;
        return { val, clamped, belowMin, aboveMax, weightPct };
      });

      return {
        label: `模拟专家 ${expIdx + 1}`,
        rawSum: Number(rawSum.toFixed(2)),
        clampedSum: Number(clampedSum.toFixed(2)),
        weightedRatioSum: Number(weightedRatioSum.toFixed(2)),
        cellChecks,
      };
    });

    const clampedTotals = expertResults.map((r) => r.clampedSum);
    const avgScore =
      clampedTotals.length > 0
        ? Number((clampedTotals.reduce((a, b) => a + b, 0) / clampedTotals.length).toFixed(2))
        : 0;
    const minTotal = clampedTotals.length > 0 ? Math.min(...clampedTotals) : 0;
    const maxTotal = clampedTotals.length > 0 ? Math.max(...clampedTotals) : 0;
    const diff = Number((maxTotal - minTotal).toFixed(2));
    const triggersDiffAlert = diff >= snapshot.scoreDiffThreshold && snapshot.scoreDiffThreshold >= 0;

    return {
      expertResults,
      boundaryErrors,
      avgScore,
      minTotal,
      maxTotal,
      diff,
      triggersDiffAlert,
    };
  }, [snapshot.dimensionsSnapshot, snapshot.totalMaxScore, snapshot.scoreDiffThreshold, testScores]);

  const errorRuleCount = snapshot.ruleIssues.filter((r) => r.level === 'error').length;

  return (
    <div className="space-y-4 text-xs">
      {/* 顶部：隔离沙箱声明 + 输入版本核对 */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
          isStale
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-indigo-50/70 border-indigo-200 text-indigo-950'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          {isStale ? (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <FlaskConical className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <div className="font-extrabold flex flex-wrap items-center gap-2">
              <span>
                {isStale
                  ? '输入版本已变更，当前试算结果已失效，请重新试算后再发布'
                  : '发布前评审试算沙箱（与正式任务及选手成绩完全隔离）'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-num font-bold ${
                  isStale
                    ? 'bg-white text-red-700 border-red-300'
                    : 'bg-white text-emerald-700 border-emerald-200'
                }`}
              >
                {isStale ? '版本不一致' : '版本已锁定校验'}
              </span>
            </div>
            <div className="text-[11px] opacity-80 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span>
                试算规则版本：<strong className="font-mono-num">{snapshot.ruleVersion}</strong>
                {isStale && liveRuleVersion !== snapshot.ruleVersion && (
                  <span className="ml-1 font-bold text-red-700">→ 当前 {liveRuleVersion}</span>
                )}
              </span>
              <span>
                试算名单版本：<strong className="font-mono-num">{snapshot.rosterVersion}</strong>
                {isStale && liveRosterVersion !== snapshot.rosterVersion && (
                  <span className="ml-1 font-bold text-red-700">→ 当前 {liveRosterVersion}</span>
                )}
              </span>
              <span>
                试算时间：<strong className="font-mono-num">{snapshot.generatedAt}</strong>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRerun}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
            isStale
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>重新试算</span>
        </button>
      </div>

      {/* 四大试算核查 KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveIssueTab('unassignable')}
          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
            activeIssueTab === 'unassignable'
              ? 'ring-2 ring-[#0284C7]/40 border-[#0284C7] bg-white'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>不可分配 / 未达标作品</span>
            <AlertTriangle
              className={`w-3.5 h-3.5 ${
                snapshot.unassignable.length > 0 ? 'text-amber-500' : 'text-emerald-500'
              }`}
            />
          </div>
          <div
            className={`text-xl font-black font-mono-num mt-1 ${
              snapshot.unassignable.some((u) => u.assignedCount === 0)
                ? 'text-red-600'
                : snapshot.unassignable.length > 0
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            {snapshot.unassignable.length}
            <span className="text-xs font-semibold text-slate-400 ml-1">/ {snapshot.workCount} 件</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveIssueTab('conflicts')}
          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
            activeIssueTab === 'conflicts'
              ? 'ring-2 ring-[#0284C7]/40 border-[#0284C7] bg-white'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>回避冲突清单</span>
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                snapshot.conflicts.length > 0 ? 'text-red-500' : 'text-emerald-500'
              }`}
            />
          </div>
          <div
            className={`text-xl font-black font-mono-num mt-1 ${
              snapshot.conflicts.length > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {snapshot.conflicts.length}
            <span className="text-xs font-semibold text-slate-400 ml-1">项</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveIssueTab('loads')}
          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
            activeIssueTab === 'loads'
              ? 'ring-2 ring-[#0284C7]/40 border-[#0284C7] bg-white'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>分配数量差异（极差）</span>
            <Users className="w-3.5 h-3.5 text-[#0284C7]" />
          </div>
          <div
            className={`text-xl font-black font-mono-num mt-1 ${
              snapshot.loadSpread >= 3 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {snapshot.loadSpread}
            <span className="text-xs font-semibold text-slate-400 ml-1">
              件（{snapshot.loadMin}~{snapshot.loadMax}）
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveIssueTab('rules')}
          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
            activeIssueTab === 'rules'
              ? 'ring-2 ring-[#0284C7]/40 border-[#0284C7] bg-white'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>规则问题清单</span>
            <SlidersHorizontal
              className={`w-3.5 h-3.5 ${
                errorRuleCount > 0
                  ? 'text-red-500'
                  : snapshot.ruleIssues.length > 0
                  ? 'text-amber-500'
                  : 'text-emerald-500'
              }`}
            />
          </div>
          <div
            className={`text-xl font-black font-mono-num mt-1 ${
              errorRuleCount > 0
                ? 'text-red-600'
                : snapshot.ruleIssues.length > 0
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            {snapshot.ruleIssues.length}
            <span className="text-xs font-semibold text-slate-400 ml-1">
              项{errorRuleCount > 0 ? `（阻塞 ${errorRuleCount}）` : ''}
            </span>
          </div>
        </button>
      </div>

      {/* 问题清单明细面板 */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'unassignable', label: `不可分配作品 (${snapshot.unassignable.length})` },
                { key: 'conflicts', label: `回避冲突 (${snapshot.conflicts.length})` },
                { key: 'loads', label: `分配数量差异 (${snapshot.expertLoads.length})` },
                { key: 'rules', label: `规则问题 (${snapshot.ruleIssues.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveIssueTab(tab.key)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  activeIssueTab === tab.key
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-400">
            总评审人次 <strong className="font-mono-num text-slate-700">{snapshot.totalSlots}</strong> · 均值{' '}
            <strong className="font-mono-num text-slate-700">{snapshot.loadAvg}</strong> 件/人
          </span>
        </div>

        <div className="max-h-56 overflow-y-auto">
          {activeIssueTab === 'unassignable' &&
            (snapshot.unassignable.length === 0 ? (
              <div className="py-8 text-center text-emerald-700 font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>全部 {snapshot.workCount} 件作品均已满足目标专家分配数，无不可分配作品。</span>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold sticky top-0">
                  <tr>
                    <th className="py-2 px-4 whitespace-nowrap">队伍名称</th>
                    <th className="py-2 px-3 whitespace-nowrap">所属院校</th>
                    <th className="py-2 px-3 whitespace-nowrap">作品名称</th>
                    <th className="py-2 px-3 whitespace-nowrap">已配 / 目标</th>
                    <th className="py-2 px-4">原因说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {snapshot.unassignable.map((item) => (
                    <tr key={item.teamId} className="hover:bg-amber-50/40">
                      <td className="py-2 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {item.teamName}
                      </td>
                      <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{item.university}</td>
                      <td className="py-2 px-3 text-slate-700 max-w-[180px] truncate">{item.workTitle}</td>
                      <td className="py-2 px-3 font-mono-num font-bold whitespace-nowrap">
                        <span className={item.assignedCount === 0 ? 'text-red-600' : 'text-amber-700'}>
                          {item.assignedCount} / {item.targetCount}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-slate-600">{item.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeIssueTab === 'conflicts' &&
            (snapshot.conflicts.length === 0 ? (
              <div className="py-8 text-center text-emerald-700 font-bold flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>未检测到同校回避、指导教师同名、重复指派或跨校指派冲突。</span>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold sticky top-0">
                  <tr>
                    <th className="py-2 px-4 whitespace-nowrap">队伍（院校）</th>
                    <th className="py-2 px-3 whitespace-nowrap">专家（院校）</th>
                    <th className="py-2 px-4">冲突说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {snapshot.conflicts.map((c, idx) => (
                    <tr key={`${c.teamId}-${idx}`} className="bg-red-50/30">
                      <td className="py-2 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {c.teamName}
                        <span className="text-slate-400 font-normal ml-1">({c.university})</span>
                      </td>
                      <td className="py-2 px-3 font-semibold text-red-700 whitespace-nowrap">
                        {c.expertName}
                        <span className="text-slate-500 font-normal ml-1">({c.expertUniversity})</span>
                      </td>
                      <td className="py-2 px-4 text-red-700 font-semibold">{c.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeIssueTab === 'loads' && (
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold sticky top-0">
                <tr>
                  <th className="py-2 px-4 whitespace-nowrap">专家姓名</th>
                  <th className="py-2 px-3 whitespace-nowrap">所属高校</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">本次试算分配</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">较均值偏差</th>
                  <th className="py-2 px-4 text-right whitespace-nowrap">含存量总负荷</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshot.expertLoads.map((row) => (
                  <tr key={row.expertId} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {row.expertName}
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{row.university}</td>
                    <td className="py-2 px-3 text-right font-mono-num font-bold text-[#0284C7] whitespace-nowrap">
                      {row.draftTotalCount} 件
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num whitespace-nowrap">
                      <span
                        className={
                          Math.abs(row.diffFromAvg) >= 1.5
                            ? 'text-amber-700 font-bold'
                            : 'text-slate-500'
                        }
                      >
                        {row.diffFromAvg > 0 ? `+${row.diffFromAvg}` : row.diffFromAvg}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-right font-mono-num text-slate-700 whitespace-nowrap">
                      {row.projectedTotal} 件
                      {row.existingCount > 0 && (
                        <span className="text-[10px] text-slate-400 ml-1">
                          （存量 {row.existingCount}）
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeIssueTab === 'rules' &&
            (snapshot.ruleIssues.length === 0 ? (
              <div className="py-8 text-center text-emerald-700 font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>评分维度、权重合计（{snapshot.totalMaxScore} 分）、分差阈值与截止时间校验均通过。</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {snapshot.ruleIssues.map((issue, i) => (
                  <div
                    key={i}
                    className={`px-4 py-2.5 flex items-start gap-2 ${
                      issue.level === 'error' ? 'bg-red-50/40 text-red-800' : 'bg-amber-50/35 text-amber-900'
                    }`}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 border ${
                        issue.level === 'error'
                          ? 'bg-red-100 text-red-700 border-red-200'
                          : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {issue.level === 'error' ? '阻塞' : '提醒'}
                    </span>
                    <span className="font-bold shrink-0">{issue.field}：</span>
                    <span>{issue.message}</span>
                  </div>
                ))}
              </div>
            ))}
        </div>
      </div>

      {/* 测试评分边界、权重与汇总结果验算（纯沙箱，绝不影响正式成绩） */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-indigo-600" />
            <span className="font-extrabold text-slate-900">
              测试评分验算（边界、权重与汇总校验 · 仅沙箱计算）
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'balanced', label: '标准均衡' },
                { key: 'upper_bound', label: '满分上界' },
                { key: 'lower_bound', label: '零分下界' },
                { key: 'overflow_diff', label: '越界与高分差' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.key}
                type="button"
                onClick={() => handleApplyScenario(sc.key)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${
                  scenario === sc.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-2 px-3 whitespace-nowrap">模拟专家</th>
                  {snapshot.dimensionsSnapshot.map((d) => {
                    const weightPct =
                      snapshot.totalMaxScore > 0
                        ? ((d.maxScore / snapshot.totalMaxScore) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <th key={d.id} className="py-2 px-3 whitespace-nowrap">
                        <div>{d.name}</div>
                        <div className="text-[10px] font-normal text-slate-400 font-mono-num">
                          0~{d.maxScore}分 · 权重 {weightPct}%
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-2 px-3 text-right whitespace-nowrap">原始合计</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">边界折算总分</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scoreVerification.expertResults.map((res, expIdx) => (
                  <tr key={res.label}>
                    <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">
                      {res.label}
                    </td>
                    {snapshot.dimensionsSnapshot.map((d, dimIdx) => {
                      const cell = res.cellChecks[dimIdx];
                      const invalid = cell?.belowMin || cell?.aboveMax;
                      return (
                        <td key={d.id} className="py-2 px-3 whitespace-nowrap">
                          <input
                            type="number"
                            value={cell?.val ?? 0}
                            onChange={(e) =>
                              handleScoreInputChange(expIdx, dimIdx, e.target.value)
                            }
                            className={`w-20 h-7 px-2 rounded border font-mono-num font-bold text-xs focus:outline-none ${
                              invalid
                                ? 'border-red-400 bg-red-50 text-red-700'
                                : 'border-slate-300 bg-white text-slate-900 focus:border-[#0284C7]'
                            }`}
                          />
                        </td>
                      );
                    })}
                    <td className="py-2 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                      {res.rawSum}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num font-extrabold text-[#0284C7] whitespace-nowrap">
                      {res.clampedSum}
                      <span className="text-[10px] text-slate-400 font-normal ml-1">
                        / {snapshot.totalMaxScore}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span>
                汇总规则：<strong className="text-slate-800">有效专家算术平均</strong>
              </span>
              <span>
                试算均分：
                <strong className="font-mono-num text-[#0284C7] text-sm ml-1">
                  {scoreVerification.avgScore} 分
                </strong>
              </span>
              <span>
                最高/最低分差：
                <strong
                  className={`font-mono-num ml-1 ${
                    scoreVerification.triggersDiffAlert ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {scoreVerification.diff} 分
                </strong>
                <span className="text-slate-400 ml-1">
                  （阈值 {snapshot.scoreDiffThreshold} 分 ·{' '}
                  {scoreVerification.triggersDiffAlert ? '触发分差预警' : '未触发预警'}）
                </span>
              </span>
            </div>
            <span className="text-[11px] font-bold text-slate-500">
              {scoreVerification.boundaryErrors.length > 0
                ? `已拦截 ${scoreVerification.boundaryErrors.length} 处越界输入`
                : '分值边界与权重汇总校验通过'}
            </span>
          </div>

          {scoreVerification.boundaryErrors.length > 0 && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700 space-y-0.5">
              {scoreVerification.boundaryErrors.map((msg, i) => (
                <div key={i} className="font-semibold">
                  • {msg}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
