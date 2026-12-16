import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Download,
  RefreshCw,
  Search,
  X,
  Users,
  Trophy,
  Building2,
  MapPin,
  FileText,
  Film,
  Code2,
  Paperclip,
  Shield,
  Layers,
} from 'lucide-react';
import {
  type CompetitionCatalogItem,
  type DivisionRecord,
} from '../data/competitionData';
import type {
  CaptainTeamRecord,
  PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import {
  WORKS_PROPOSITION_DIRECTIONS,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
} from '../data/worksCompetitionData';
import type { InstitutionRecord } from './InstitutionAndContentManagement';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import {
  CTF_DIRECTION_KEYS,
  EDUCATION_BUCKETS,
  type RegionSelection,
  buildCumulativeTrendPoints,
  buildRegionHierarchy,
  computePortraitMetrics,
  formatBytesReadable,
  formatSnapshotDateTime,
  matchesDateRange,
  matchesRegionSelection,
  normalizeAllAnalyticsTeams,
} from '../utils/analyticsEngine';
import { exportRegistrationStatsExcel } from '../utils/analyticsExport';
import {
  ComboTrendChart,
  DonutBreakdownCard,
  HorizontalBarChart,
  RegionCascadeMultiSelect,
  SearchableSchoolCombo,
} from './AnalyticsPrimitives';

export interface RegistrationStatsWindowProps {
  kind: 'defense' | 'works';
  competitionId: string;
  competitionTitle: string;
  adminRole: BackendAdminRoleType;
  competitions: CompetitionCatalogItem[];
  captainTeams: CaptainTeamRecord[];
  worksTeams: WorksTeamRecord[];
  worksConfigs?: WorksRegistrationConfig[];
  institutions: InstitutionRecord[];
  divisions: DivisionRecord[];
  platformUsers: PlatformDirectoryUser[];
  onClose: () => void;
}

interface StatsDraftFilter {
  regStartDate: string;
  regEndDate: string;
  finalStartDate: string;
  finalEndDate: string;
  region: RegionSelection;
  trackFilter: string;
  schoolKeyword: string;
}

const EMPTY_DRAFT_FILTER: StatsDraftFilter = {
  regStartDate: '',
  regEndDate: '',
  finalStartDate: '',
  finalEndDate: '',
  region: { divisions: [], provinces: [], cities: [] },
  trackFilter: 'all',
  schoolKeyword: '',
};

export const RegistrationStatsPage: React.FC<RegistrationStatsWindowProps> = ({
  kind,
  competitionId,
  competitionTitle,
  adminRole,
  competitions,
  captainTeams,
  worksTeams,
  worksConfigs = [],
  institutions,
  divisions,
  platformUsers,
  onClose,
}) => {
  // 权限守卫：仅超级管理员、秘书处管理员可查看
  const hasPermission =
    adminRole === 'super_admin' || adminRole === 'secretariat_admin';

  const [snapshotTime, setSnapshotTime] = useState<string>(() =>
    formatSnapshotDateTime()
  );
  const [draftFilter, setDraftFilter] = useState<StatsDraftFilter>(EMPTY_DRAFT_FILTER);
  const [appliedFilter, setAppliedFilter] =
    useState<StatsDraftFilter>(EMPTY_DRAFT_FILTER);
  const [worksDistChartMode, setWorksDistChartMode] = useState<'donut' | 'bar'>(
    'donut'
  );

  // 标准化本赛事所有队伍（用于累计报名趋势与最终名单对比）
  const eventAllTeams = useMemo(() => {
    const all = normalizeAllAnalyticsTeams({
      competitions,
      captainTeams,
      worksTeams,
      institutions,
      divisions,
      platformUsers,
    });
    return all.filter(
      (t) => t.kind === kind && t.competitionId === competitionId
    );
  }, [
    competitions,
    captainTeams,
    worksTeams,
    institutions,
    divisions,
    platformUsers,
    kind,
    competitionId,
  ]);

  const finalRosterBaseTeams = useMemo(
    () => eventAllTeams.filter((t) => t.isFinalist),
    [eventAllTeams]
  );

  const regionHierarchy = useMemo(
    () => buildRegionHierarchy(divisions, institutions, eventAllTeams),
    [divisions, institutions, eventAllTeams]
  );

  const availableSchools = useMemo(() => {
    const set = new Set<string>();
    finalRosterBaseTeams.forEach((t) => set.add(t.university));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [finalRosterBaseTeams]);

  const worksDirectionOptions = useMemo(() => {
    const cfg = worksConfigs.find((c) => c.eventId === competitionId);
    const dirs =
      cfg?.propositionDirections && cfg.propositionDirections.length > 0
        ? cfg.propositionDirections
        : WORKS_PROPOSITION_DIRECTIONS;
    return dirs;
  }, [worksConfigs, competitionId]);

  // 过滤最终入围/参赛队伍
  const filteredFinalTeams = useMemo(() => {
    const kw = appliedFilter.schoolKeyword.trim().toLowerCase();
    return finalRosterBaseTeams.filter((t) => {
      if (
        !matchesDateRange(
          t.submittedDate,
          appliedFilter.regStartDate,
          appliedFilter.regEndDate
        )
      ) {
        return false;
      }
      if (
        !matchesDateRange(
          t.finalizedDate,
          appliedFilter.finalStartDate,
          appliedFilter.finalEndDate
        )
      ) {
        return false;
      }
      if (!matchesRegionSelection(t, appliedFilter.region)) return false;
      if (
        kind === 'works' &&
        appliedFilter.trackFilter !== 'all' &&
        t.trackLabel !== appliedFilter.trackFilter
      ) {
        return false;
      }
      if (kw && !t.university.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [finalRosterBaseTeams, appliedFilter, kind]);

  // 同条件（不含终审/申报时间与高校）过滤所有提交队伍，用于对比“累计报名提交 vs 累计最终入围”趋势
  const filteredSubmittedForTrend = useMemo(() => {
    const kw = appliedFilter.schoolKeyword.trim().toLowerCase();
    return eventAllTeams.filter((t) => {
      if (!t.isSubmitted) return false;
      if (
        !matchesDateRange(
          t.submittedDate,
          appliedFilter.regStartDate,
          appliedFilter.regEndDate
        )
      ) {
        return false;
      }
      if (!matchesRegionSelection(t, appliedFilter.region)) return false;
      if (
        kind === 'works' &&
        appliedFilter.trackFilter !== 'all' &&
        t.trackLabel !== appliedFilter.trackFilter
      ) {
        return false;
      }
      if (kw && !t.university.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [eventAllTeams, appliedFilter, kind]);

  const trendPoints = useMemo(() => {
    return buildCumulativeTrendPoints(
      filteredSubmittedForTrend.map((t) => t.submittedDate),
      filteredFinalTeams.map((t) => t.finalizedDate)
    );
  }, [filteredSubmittedForTrend, filteredFinalTeams]);

  const portrait = useMemo(
    () => computePortraitMetrics(filteredFinalTeams),
    [filteredFinalTeams]
  );

  // 核心指标卡
  const totalTeams = filteredFinalTeams.length;
  const totalContestants = filteredFinalTeams.reduce(
    (acc, t) => acc + t.contestantsCount,
    0
  );
  const totalAdvisors = filteredFinalTeams.reduce(
    (acc, t) => acc + t.advisorsCount,
    0
  );
  const totalPeople = totalContestants + totalAdvisors;
  const coveredUniversities = portrait.universityRanking.length;
  const coveredProvinces = portrait.provinceRanking.length;

  // 防护赛 CTF 方向人次数 & 队伍覆盖率
  const defenseCtfStats = useMemo(() => {
    return CTF_DIRECTION_KEYS.map((key) => {
      const personTimes = filteredFinalTeams.reduce(
        (acc, t) => acc + (t.ctfDirectionCounts[key] || 0),
        0
      );
      const coveredTeams = filteredFinalTeams.filter(
        (t) => (t.ctfDirectionCounts[key] || 0) > 0
      ).length;
      const coveragePct =
        totalTeams > 0 ? ((coveredTeams / totalTeams) * 100).toFixed(1) : '0.0';
      return {
        key,
        personTimes,
        coveredTeams,
        coveragePct,
      };
    });
  }, [filteredFinalTeams, totalTeams]);

  // 作品赛赛道与方向分布 + 附件概览
  const worksDirectionStats = useMemo(() => {
    const dirMap = new Map<string, number>();
    let challengeCount = 0;
    let freeCount = 0;
    let docsCount = 0;
    let docsBytes = 0;
    let videoCount = 0;
    let videoBytes = 0;
    let codeCount = 0;
    let codeBytes = 0;
    let otherCount = 0;
    let otherBytes = 0;

    filteredFinalTeams.forEach((t) => {
      dirMap.set(t.trackLabel, (dirMap.get(t.trackLabel) || 0) + 1);
      if (t.trackType === '命题挑战赛') challengeCount += 1;
      else freeCount += 1;

      docsCount += t.attachmentsSummary.docsCount;
      docsBytes += t.attachmentsSummary.docsBytes;
      videoCount += t.attachmentsSummary.videoCount;
      videoBytes += t.attachmentsSummary.videoBytes;
      codeCount += t.attachmentsSummary.codeCount;
      codeBytes += t.attachmentsSummary.codeBytes;
      otherCount += t.attachmentsSummary.otherCount;
      otherBytes += t.attachmentsSummary.otherBytes;
    });

    const directionItems = Array.from(dirMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      directionItems,
      challengeCount,
      freeCount,
      docsCount,
      docsBytes,
      videoCount,
      videoBytes,
      codeCount,
      codeBytes,
      otherCount,
      otherBytes,
      totalFiles: docsCount + videoCount + codeCount + otherCount,
      totalBytes: docsBytes + videoBytes + codeBytes + otherBytes,
    };
  }, [filteredFinalTeams]);

  const filterSummaryText = useMemo(() => {
    const parts: string[] = [];
    if (appliedFilter.regStartDate || appliedFilter.regEndDate) {
      parts.push(
        `报名提交:${appliedFilter.regStartDate || '不限'}~${
          appliedFilter.regEndDate || '不限'
        }`
      );
    }
    if (appliedFilter.finalStartDate || appliedFilter.finalEndDate) {
      parts.push(
        `${kind === 'defense' ? '终审通过' : '申报决赛'}:${
          appliedFilter.finalStartDate || '不限'
        }~${appliedFilter.finalEndDate || '不限'}`
      );
    }
    if (
      appliedFilter.region.divisions.length +
        appliedFilter.region.provinces.length +
        appliedFilter.region.cities.length >
      0
    ) {
      parts.push(
        `地区已选(${
          appliedFilter.region.divisions.length +
          appliedFilter.region.provinces.length +
          appliedFilter.region.cities.length
        }项)`
      );
    }
    if (kind === 'works' && appliedFilter.trackFilter !== 'all') {
      parts.push(`赛道:${appliedFilter.trackFilter}`);
    }
    if (appliedFilter.schoolKeyword.trim()) {
      parts.push(`高校:${appliedFilter.schoolKeyword.trim()}`);
    }
    return parts.length > 0 ? parts.join(' | ') : '全部最终入围数据（无附加过滤）';
  }, [appliedFilter, kind]);

  const handleApplyQuery = () => {
    setAppliedFilter({
      ...draftFilter,
      region: {
        divisions: [...draftFilter.region.divisions],
        provinces: [...draftFilter.region.provinces],
        cities: [...draftFilter.region.cities],
      },
    });
    setSnapshotTime(formatSnapshotDateTime());
  };

  const handleResetFilters = () => {
    setDraftFilter(EMPTY_DRAFT_FILTER);
    setAppliedFilter(EMPTY_DRAFT_FILTER);
    setSnapshotTime(formatSnapshotDateTime());
  };

  if (!hasPermission) {
    return (
      <div className="fixed inset-0 z-[70] bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-8 text-center space-y-4">
          <div className="text-base font-extrabold text-slate-900">
            无权访问报名统计视图
          </div>
          <p className="text-xs text-slate-500">
            报名统计页面仅对组委会超级管理员及秘书处管理员开放。
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#0284C7] text-white text-xs font-bold cursor-pointer"
          >
            关闭窗口
          </button>
        </div>
      </div>
    );
  }

  const directionColors = [
    '#0284C7',
    '#4F46E5',
    '#16A34A',
    '#D97706',
    '#0EA5E9',
    '#7C3AED',
    '#DC2626',
    '#0D9488',
    '#64748B',
    '#2563EB',
  ];

  return (
    <div className="fixed inset-0 z-[70] bg-[#F8FAFC] text-slate-900 flex flex-col overflow-hidden">
      {/* 独立窗口顶部控制栏 */}
      <div className="h-14 bg-[#0F172A] text-white px-5 flex items-center justify-between gap-4 shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0284C7] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold truncate flex items-center gap-2">
              <span>
                {kind === 'defense' ? '防护赛报名统计' : '作品赛报名统计'}
              </span>
              <span className="text-[11px] font-medium text-sky-300 bg-slate-800 px-2 py-0.5 rounded">
                独立统计窗口
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSnapshotTime(formatSnapshotDateTime())}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>刷新快照</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportRegistrationStatsExcel({
                kind,
                eventTitle: competitionTitle,
                snapshotTime,
                filterSummary: filterSummaryText,
                teams: filteredFinalTeams,
                allSubmittedCountForTrend: filteredSubmittedForTrend.length,
                trendPoints,
              })
            }
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出统计 (Excel)</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>关闭窗口</span>
          </button>
        </div>
      </div>

      {/* 主体滚动容器：口径说明栏 -> 筛选区 -> 核心指标卡 -> 图表区 */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 space-y-5">
          {/* (1) 口径说明栏（固定展示） */}
          <section className="bg-white rounded-xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs">
              <div className="flex items-center gap-2">
                {kind === 'defense' ? (
                  <Shield className="w-4 h-4 text-[#0284C7]" />
                ) : (
                  <Layers className="w-4 h-4 text-[#0284C7]" />
                )}
                <span className="text-slate-500 font-semibold">统计赛事：</span>
                <span className="font-extrabold text-slate-900">
                  {competitionTitle}（{kind === 'defense' ? '防护赛' : '作品赛'}）
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-emerald-600" />
                <span className="text-slate-500 font-semibold">数据基准：</span>
                <span className="font-extrabold text-emerald-700">
                  {kind === 'defense' ? '最终参赛队伍清单' : '最终决赛名单'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono-num text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>快照时间：{snapshotTime}</span>
            </div>
          </section>

          {/* (2) 筛选区（按赛制适配） */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div
              className={`grid grid-cols-1 md:grid-cols-2 ${
                kind === 'works' ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
              } gap-3.5`}
            >
              {/* 报名提交时间 */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  报名提交时间范围
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    value={draftFilter.regStartDate}
                    onChange={(e) =>
                      setDraftFilter((p) => ({
                        ...p,
                        regStartDate: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  <input
                    type="date"
                    value={draftFilter.regEndDate}
                    onChange={(e) =>
                      setDraftFilter((p) => ({
                        ...p,
                        regEndDate: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              {/* 终审通过时间 / 申报决赛时间 */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {kind === 'defense' ? '终审通过时间范围' : '申报决赛时间范围'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    value={draftFilter.finalStartDate}
                    onChange={(e) =>
                      setDraftFilter((p) => ({
                        ...p,
                        finalStartDate: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  <input
                    type="date"
                    value={draftFilter.finalEndDate}
                    onChange={(e) =>
                      setDraftFilter((p) => ({
                        ...p,
                        finalEndDate: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              {/* 地区（赛区、省市三级下拉多选） */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  地区（赛区 / 省 / 市三级多选）
                </label>
                <RegionCascadeMultiSelect
                  hierarchy={regionHierarchy}
                  value={draftFilter.region}
                  onChange={(nextRegion) =>
                    setDraftFilter((p) => ({ ...p, region: nextRegion }))
                  }
                />
              </div>

              {/* 作品赛专属：赛道筛选 */}
              {kind === 'works' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    赛道 / 命题方向
                  </label>
                  <select
                    value={draftFilter.trackFilter}
                    onChange={(e) =>
                      setDraftFilter((p) => ({
                        ...p,
                        trackFilter: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                  >
                    <option value="all">全部赛道与方向</option>
                    <option value="自由作品赛">自由作品赛</option>
                    {worksDirectionOptions.map((dir) => (
                      <option key={dir} value={dir}>
                        命题挑战赛 · {dir}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 所属高校（带搜索下拉 / 模糊输入） */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  所属高校（搜索下拉 / 模糊输入）
                </label>
                <SearchableSchoolCombo
                  options={availableSchools}
                  value={draftFilter.schoolKeyword}
                  onChange={(val) =>
                    setDraftFilter((p) => ({ ...p, schoolKeyword: val }))
                  }
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500">
                当前生效条件：<span className="font-semibold text-slate-700">{filterSummaryText}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>重置</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyQuery}
                  className="px-4 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>查询统计</span>
                </button>
              </div>
            </div>
          </section>

          {/* (3) 核心指标卡（4个） */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  {kind === 'defense' ? '最终参赛队伍数' : '最终入围队伍数'}
                </span>
                <Trophy className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-slate-900">
                {totalTeams.toLocaleString()}
                <span className="text-sm font-semibold text-slate-500 ml-1">支</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 font-mono-num">
                占全部提交队伍（{filteredSubmittedForTrend.length} 支）比例{' '}
                {filteredSubmittedForTrend.length > 0
                  ? ((totalTeams / filteredSubmittedForTrend.length) * 100).toFixed(1)
                  : '0.0'}
                %
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  {kind === 'defense' ? '最终参赛总人数' : '最终决赛总人数'}
                </span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-slate-900">
                {totalPeople.toLocaleString()}
                <span className="text-sm font-semibold text-slate-500 ml-1">人</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-600 font-mono-num">
                参赛队员 {totalContestants} 人 · 指导教师 {totalAdvisors} 人
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>覆盖高校数</span>
                <Building2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-slate-900">
                {coveredUniversities.toLocaleString()}
                <span className="text-sm font-semibold text-slate-500 ml-1">所</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 font-mono-num">
                校均入围{' '}
                {coveredUniversities > 0
                  ? (totalTeams / coveredUniversities).toFixed(1)
                  : '0.0'}{' '}
                支队伍
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>覆盖省份数</span>
                <MapPin className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-slate-900">
                {coveredProvinces.toLocaleString()}
                <span className="text-sm font-semibold text-slate-500 ml-1">个</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 font-mono-num">
                覆盖{' '}
                {
                  new Set(filteredFinalTeams.map((t) => t.divisionName)).size
                }{' '}
                个分赛区
              </div>
            </div>
          </section>

          {/* (4) 图表区（2×2 栅格） */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 象限 1：报名趋势分析 */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    报名趋势分析
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    按日展示报名提交队伍数与
                    {kind === 'defense' ? '最终入围队伍数' : '最终入围决赛队伍数'}
                    的累计趋势（折线+柱状组合）
                  </p>
                </div>
              </div>
              <ComboTrendChart
                data={trendPoints}
                finalistLabel={
                  kind === 'defense' ? '最终入围队伍数' : '最终入围决赛队伍数'
                }
              />
            </div>

            {/* 象限 2：参赛高校分布 TOP10 */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    参赛画像分析 · 高校分布 TOP10
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    按最终{kind === 'defense' ? '参赛' : '入围决赛'}
                    队伍数排序展示前 10 所高校及参赛人数
                  </p>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500">
                  共 {coveredUniversities} 所高校
                </span>
              </div>
              <HorizontalBarChart
                items={portrait.universityRanking.slice(0, 10).map((u) => ({
                  label: u.university,
                  value: u.teams,
                  secondaryText: `队 · ${u.people} 人`,
                }))}
                unit=" 支"
                emptyText="当前筛选条件下暂无高校分布数据"
              />
            </div>

            {/* 象限 3：参赛画像分析 · 学历与身份构成 */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900">
                  参赛画像分析 · 学历层次与身份构成
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  统计全部入围人员的学历结构（专科/本科/硕士/博士及以上）及学生与指导教师人数占比
                </p>
              </div>

              <DonutBreakdownCard
                centerValue={`${portrait.totalPeople}`}
                centerLabel="总人次"
                segments={[
                  {
                    label: '本科',
                    value: portrait.eduCounts['本科'],
                    color: '#0284C7',
                  },
                  {
                    label: '硕士',
                    value: portrait.eduCounts['硕士'],
                    color: '#4F46E5',
                  },
                  {
                    label: '博士及以上',
                    value: portrait.eduCounts['博士及以上'],
                    color: '#16A34A',
                  },
                  {
                    label: '专科',
                    value: portrait.eduCounts['专科'],
                    color: '#D97706',
                  },
                ]}
              />

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    身份构成（学生 vs 指导教师）
                  </span>
                  <span className="font-mono-num text-slate-600">
                    学生 {portrait.studentCount} 人（
                    {portrait.totalPeople > 0
                      ? ((portrait.studentCount / portrait.totalPeople) * 100).toFixed(1)
                      : '0.0'}
                    %） / 教师 {portrait.advisorCount} 人（
                    {portrait.totalPeople > 0
                      ? ((portrait.advisorCount / portrait.totalPeople) * 100).toFixed(1)
                      : '0.0'}
                    %）
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    className="h-full bg-[#0284C7]"
                    style={{
                      width: `${
                        portrait.totalPeople > 0
                          ? (portrait.studentCount / portrait.totalPeople) * 100
                          : 0
                      }%`,
                    }}
                  />
                  <div
                    className="h-full bg-emerald-600"
                    style={{
                      width: `${
                        portrait.totalPeople > 0
                          ? (portrait.advisorCount / portrait.totalPeople) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 象限 4：按赛制适配（防护赛CTF方向 vs 作品赛方向与附件概览） */}
            {kind === 'defense' ? (
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      防护赛技术方向分布分析
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      队内 CTF 角色覆盖率统计（Web / Pwn / Reverse / Crypto / Misc / 取证，按人次数统计）
                    </p>
                  </div>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    总角色人次{' '}
                    {defenseCtfStats.reduce((a, b) => a + b.personTimes, 0)}
                  </span>
                </div>

                <HorizontalBarChart
                  items={defenseCtfStats.map((d, i) => ({
                    label: `${d.key} 方向`,
                    value: d.personTimes,
                    secondaryText: `人次 · 覆盖 ${d.coveredTeams} 队 (${d.coveragePct}%)`,
                    color: directionColors[i % directionColors.length],
                  }))}
                  unit=""
                  emptyText="暂无队内CTF角色分布数据"
                />
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      作品方向分布与附件存储概览
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      按赛道及命题方向统计入围作品分布，并汇总技术文档、演示视频与源码包容量
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setWorksDistChartMode('donut')}
                      className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                        worksDistChartMode === 'donut'
                          ? 'bg-white text-[#0284C7] shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      占比图
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorksDistChartMode('bar')}
                      className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                        worksDistChartMode === 'bar'
                          ? 'bg-white text-[#0284C7] shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      柱状排行
                    </button>
                  </div>
                </div>

                {worksDistChartMode === 'donut' ? (
                  <DonutBreakdownCard
                    centerValue={`${totalTeams}`}
                    centerLabel="入围作品"
                    segments={worksDirectionStats.directionItems
                      .slice(0, 6)
                      .map((d, i) => ({
                        label: d.name,
                        value: d.count,
                        color: directionColors[i % directionColors.length],
                      }))}
                  />
                ) : (
                  <HorizontalBarChart
                    items={worksDirectionStats.directionItems.map((d, i) => ({
                      label: d.name,
                      value: d.count,
                      color: directionColors[i % directionColors.length],
                    }))}
                    unit=" 项"
                    emptyText="暂无作品方向分布数据"
                  />
                )}

                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <FileText className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>技术文档</span>
                    </div>
                    <div className="mt-1 font-mono-num font-bold text-slate-900">
                      {worksDirectionStats.docsCount} 份
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-500">
                      {formatBytesReadable(worksDirectionStats.docsBytes)}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Film className="w-3.5 h-3.5 text-indigo-600" />
                      <span>演示视频</span>
                    </div>
                    <div className="mt-1 font-mono-num font-bold text-slate-900">
                      {worksDirectionStats.videoCount} 部
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-500">
                      {formatBytesReadable(worksDirectionStats.videoBytes)}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Code2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>代码压缩包</span>
                    </div>
                    <div className="mt-1 font-mono-num font-bold text-slate-900">
                      {worksDirectionStats.codeCount} 个
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-500">
                      {formatBytesReadable(worksDirectionStats.codeBytes)}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#0369A1]">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>总存储概览</span>
                    </div>
                    <div className="mt-1 font-mono-num font-bold text-[#0284C7]">
                      {worksDirectionStats.totalFiles} 份附件
                    </div>
                    <div className="text-[10px] font-mono-num text-[#0369A1]">
                      共 {formatBytesReadable(worksDirectionStats.totalBytes)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
