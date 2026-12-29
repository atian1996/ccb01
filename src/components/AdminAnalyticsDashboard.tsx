import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Building2,
  Code2,
  Compass,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  Flame,
  GraduationCap,
  Layers,
  Paperclip,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CompetitionCatalogItem,
  DivisionRecord,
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
import type {
  InstitutionRecord,
  ManagedMomentItem,
  ManagedNewsItem,
  ManagedNoticeItem,
} from './InstitutionAndContentManagement';
import type { ExcellentWorkItem } from '../data/excellentWorksData';
import type { AuditLogEntry } from './AuthAndUserCenter';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import {
  type AnalyticsGlobalFilter,
  type AnalyticsStatusScope,
  type AnalyticsTabKey,
  CTF_DIRECTION_KEYS,
  WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES,
  buildDailyRegistrationTrendSeries,
  buildRegionHierarchy,
  computeHeatAnalytics,
  computePortraitMetrics,
  formatBytesReadable,
  formatSnapshotDateTime,
  matchesDateRange,
  matchesRegionSelection,
  normalizeAllAnalyticsTeams,
  normalizeDatePart,
} from '../utils/analyticsEngine';
import {
  exportAnalyticsDashboardExcel,
  exportAnalyticsPdfReport,
  formatGlobalFilterSummaryText,
} from '../utils/analyticsExport';
import {
  ConversionFunnelChart,
  DonutBreakdownCard,
  DualLineChart,
  HorizontalBarChart,
  RegionCascadeMultiSelect,
  SearchableMultiSelect,
  SearchableSingleSelect,
} from './AnalyticsPrimitives';

export interface AdminAnalyticsDashboardProps {
  adminRole: BackendAdminRoleType;
  competitions: CompetitionCatalogItem[];
  captainTeams: CaptainTeamRecord[];
  worksTeams: WorksTeamRecord[];
  worksConfigs?: WorksRegistrationConfig[];
  institutions: InstitutionRecord[];
  divisions: DivisionRecord[];
  platformUsers: PlatformDirectoryUser[];
  managedNotices: ManagedNoticeItem[];
  managedNews: ManagedNewsItem[];
  managedMoments: ManagedMomentItem[];
  excellentWorks: ExcellentWorkItem[];
  auditLogs: AuditLogEntry[];
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

const DEFAULT_GLOBAL_FILTER: AnalyticsGlobalFilter = {
  category: 'all',
  competitionIds: [],
  trackFilter: 'all',
  region: { divisions: [], provinces: [], cities: [] },
  university: '',
  regStartDate: '',
  regEndDate: '',
  compStartDate: '',
  compEndDate: '',
  statusScope: 'all_submitted',
};

const ANALYTICS_SECTIONS: {
  key: AnalyticsTabKey;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'overview', label: '综合总览', icon: BarChart3 },
  { key: 'trend', label: '报名趋势分析', icon: TrendingUp },
  { key: 'portrait', label: '参赛画像分析', icon: Users },
  { key: 'works_dist', label: '作品分布分析', icon: Layers },
  { key: 'heat', label: '赛事热度分析', icon: Flame },
];

export const AdminAnalyticsDashboard: React.FC<AdminAnalyticsDashboardProps> = ({
  adminRole,
  competitions,
  captainTeams,
  worksTeams,
  worksConfigs = [],
  institutions,
  divisions,
  platformUsers,
  managedNotices,
  managedNews,
  managedMoments,
  excellentWorks,
  auditLogs,
  onToast,
}) => {
  const hasPermission =
    adminRole === 'super_admin' || adminRole === 'secretariat_admin';

  const [activeSection, setActiveSection] = useState<AnalyticsTabKey>('overview');
  const [snapshotTime, setSnapshotTime] = useState<string>(() =>
    formatSnapshotDateTime()
  );
  const [draftFilter, setDraftFilter] =
    useState<AnalyticsGlobalFilter>(DEFAULT_GLOBAL_FILTER);
  const [appliedFilter, setAppliedFilter] =
    useState<AnalyticsGlobalFilter>(DEFAULT_GLOBAL_FILTER);

  const handleJumpToSection = (key: AnalyticsTabKey) => {
    setActiveSection(key);
    const el = document.getElementById(`analytics-section-${key}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (!hasPermission || typeof IntersectionObserver === 'undefined') return;
    const sectionKeys: AnalyticsTabKey[] = ['overview', 'trend', 'portrait', 'works_dist', 'heat'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const matchedKey = visible[0].target.id.replace('analytics-section-', '') as AnalyticsTabKey;
          if (sectionKeys.includes(matchedKey)) {
            setActiveSection(matchedKey);
          }
        }
      },
      { rootMargin: '-140px 0px -55% 0px', threshold: 0.05 }
    );
    sectionKeys.forEach((key) => {
      const el = document.getElementById(`analytics-section-${key}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [hasPermission]);

  // 1. 统一标准化全部报名队伍（防护赛 + 作品赛）
  const allNormalizedTeams = useMemo(
    () =>
      normalizeAllAnalyticsTeams({
        competitions,
        captainTeams,
        worksTeams,
        institutions,
        divisions,
        platformUsers,
      }),
    [competitions, captainTeams, worksTeams, institutions, divisions, platformUsers]
  );

  // 2. 地区层级树
  const regionHierarchy = useMemo(
    () => buildRegionHierarchy(divisions, institutions, allNormalizedTeams),
    [divisions, institutions, allNormalizedTeams]
  );

  // 2b. 所属院校选项（合并院校主数据与报名队伍中的所属高校，去重排序）
  const universityOptions = useMemo(() => {
    const uniSet = new Set<string>();
    institutions.forEach((inst) => {
      if (inst.name && inst.name.trim()) uniSet.add(inst.name.trim());
    });
    allNormalizedTeams.forEach((t) => {
      if (t.university && t.university.trim()) uniSet.add(t.university.trim());
    });
    return Array.from(uniSet).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [institutions, allNormalizedTeams]);

  // 3. 联动可选赛事清单（根据 draftFilter.category）
  const linkedCompetitionOptions = useMemo(() => {
    return competitions
      .filter((c) => {
        if (draftFilter.category === 'all') return true;
        return (c.competitionType || '防护赛') === draftFilter.category;
      })
      .map((c) => ({
        value: c.id,
        label: c.title,
        badge: c.competitionType || '防护赛',
      }));
  }, [competitions, draftFilter.category]);

  // 4. 全部命题方向选项（合并默认方向与配置自定义方向）
  const availablePropositionDirections = useMemo(() => {
    const dirSet = new Set<string>(WORKS_PROPOSITION_DIRECTIONS);
    worksConfigs.forEach((cfg) => {
      (cfg.propositionDirections || []).forEach((d) => {
        if (d) dirSet.add(d);
      });
    });
    worksTeams.forEach((t) => {
      if (t.trackType === '命题挑战赛' && t.propositionDirection) {
        dirSet.add(t.propositionDirection);
      }
    });
    return Array.from(dirSet);
  }, [worksConfigs, worksTeams]);

  const competitionTitleMap = useMemo(() => {
    const m = new Map<string, string>();
    competitions.forEach((c) => m.set(c.id, c.title));
    return m;
  }, [competitions]);

  // 5. 漏斗基准池（已受赛事/赛道/地区/报名时间/比赛时间筛选，但不限状态口径）
  const funnelTeamsBase = useMemo(() => {
    return allNormalizedTeams.filter((t) => {
      if (appliedFilter.category === '防护赛' && t.kind !== 'defense') return false;
      if (appliedFilter.category === '作品赛' && t.kind !== 'works') return false;
      if (
        appliedFilter.competitionIds.length > 0 &&
        !appliedFilter.competitionIds.includes(t.competitionId)
      ) {
        return false;
      }
      if (
        appliedFilter.category !== '防护赛' &&
        appliedFilter.trackFilter !== 'all' &&
        t.kind === 'works'
      ) {
        if (appliedFilter.trackFilter === '自由作品赛' && t.trackType !== '自由作品赛') {
          return false;
        }
        if (
          appliedFilter.trackFilter === '命题挑战赛' &&
          t.trackType !== '命题挑战赛'
        ) {
          return false;
        }
        if (
          appliedFilter.trackFilter !== '自由作品赛' &&
          appliedFilter.trackFilter !== '命题挑战赛' &&
          t.propositionDirection !== appliedFilter.trackFilter
        ) {
          return false;
        }
      }
      if (!matchesRegionSelection(t, appliedFilter.region)) return false;
      if (appliedFilter.university && t.university !== appliedFilter.university) {
        return false;
      }
      if (
        !matchesDateRange(
          t.submittedDate,
          appliedFilter.regStartDate,
          appliedFilter.regEndDate
        )
      ) {
        return false;
      }
      const compDate = t.compStartDate.slice(0, 10);
      if (
        !matchesDateRange(
          compDate,
          appliedFilter.compStartDate,
          appliedFilter.compEndDate
        )
      ) {
        return false;
      }
      return true;
    });
  }, [allNormalizedTeams, appliedFilter]);

  // 6. 应用“状态口径”后的主分析池
  const scopedTeams = useMemo(() => {
    return funnelTeamsBase.filter((t) => {
      if (appliedFilter.statusScope === 'finalist') return t.isFinalist;
      if (appliedFilter.statusScope === 'school_passed') return t.isSchoolPassed;
      return t.isSubmitted;
    });
  }, [funnelTeamsBase, appliedFilter.statusScope]);

  // 7. 全局摘要文本
  const filterSummaryText = useMemo(
    () => formatGlobalFilterSummaryText(appliedFilter, competitionTitleMap),
    [appliedFilter, competitionTitleMap]
  );

  // 8. 各模块核心计算数据
  const submittedAll = useMemo(
    () => funnelTeamsBase.filter((t) => t.isSubmitted),
    [funnelTeamsBase]
  );
  const schoolPassedAll = useMemo(
    () => funnelTeamsBase.filter((t) => t.isSchoolPassed),
    [funnelTeamsBase]
  );
  const finalistAll = useMemo(
    () => funnelTeamsBase.filter((t) => t.isFinalist),
    [funnelTeamsBase]
  );

  const portraitMetrics = useMemo(
    () => computePortraitMetrics(scopedTeams),
    [scopedTeams]
  );

  const heatAnalytics = useMemo(() => {
    const hasTeamLevelFilter =
      appliedFilter.trackFilter !== 'all' ||
      appliedFilter.region.divisions.length > 0 ||
      appliedFilter.region.provinces.length > 0 ||
      appliedFilter.region.cities.length > 0 ||
      Boolean(appliedFilter.regStartDate) ||
      Boolean(appliedFilter.regEndDate) ||
      appliedFilter.statusScope !== 'all_submitted';

    const filteredCompetitions = competitions.filter((c) => {
      if (
        appliedFilter.category !== 'all' &&
        (c.competitionType || '防护赛') !== appliedFilter.category
      ) {
        return false;
      }
      if (
        appliedFilter.competitionIds.length > 0 &&
        !appliedFilter.competitionIds.includes(c.id)
      ) {
        return false;
      }
      const compStart = normalizeDatePart(c.startDate);
      if (
        !matchesDateRange(
          compStart,
          appliedFilter.compStartDate,
          appliedFilter.compEndDate
        )
      ) {
        return false;
      }
      return true;
    });

    return computeHeatAnalytics({
      competitions: filteredCompetitions,
      filteredTeams: scopedTeams,
      allSubmittedTeams: allNormalizedTeams.filter((t) => t.isSubmitted),
      managedNotices,
      managedNews,
      managedMoments,
      excellentWorks,
      auditLogs,
      hasTeamLevelFilter,
      regStartDate: appliedFilter.regStartDate,
      regEndDate: appliedFilter.regEndDate,
      compStartDate: appliedFilter.compStartDate,
      compEndDate: appliedFilter.compEndDate,
    });
  }, [
    competitions,
    appliedFilter.category,
    appliedFilter.competitionIds,
    appliedFilter.trackFilter,
    appliedFilter.region,
    appliedFilter.regStartDate,
    appliedFilter.regEndDate,
    appliedFilter.compStartDate,
    appliedFilter.compEndDate,
    appliedFilter.statusScope,
    scopedTeams,
    allNormalizedTeams,
    managedNotices,
    managedNews,
    managedMoments,
    excellentWorks,
    auditLogs,
  ]);

  // 9. 报名趋势按日序列（默认近一年 365 天，若设置报名时间筛选则按筛选区间按日展开）
  const dailyTrendSeries = useMemo(
    () =>
      buildDailyRegistrationTrendSeries(
        scopedTeams,
        appliedFilter.regStartDate,
        appliedFilter.regEndDate
      ),
    [scopedTeams, appliedFilter.regStartDate, appliedFilter.regEndDate]
  );
  const trendStartDate = dailyTrendSeries[0]?.date || '';
  const trendEndDate = dailyTrendSeries[dailyTrendSeries.length - 1]?.date || '';
  const activeRegistrationDays = useMemo(
    () => dailyTrendSeries.filter((d) => d.teams > 0).length,
    [dailyTrendSeries]
  );

  // 10. 作品分布与命题方向 TOP10 统计
  const worksAnalysis = useMemo(() => {
    const worksScoped = scopedTeams.filter((t) => t.kind === 'works');
    const challengeTeams = worksScoped.filter(
      (t) => t.trackType === '命题挑战赛'
    );
    const freeTeams = worksScoped.filter((t) => t.trackType === '自由作品赛');

    const attTotals = worksScoped.reduce(
      (acc, t) => {
        acc.docsCount += t.attachmentsSummary.docsCount;
        acc.docsBytes += t.attachmentsSummary.docsBytes;
        acc.videoCount += t.attachmentsSummary.videoCount;
        acc.videoBytes += t.attachmentsSummary.videoBytes;
        acc.codeCount += t.attachmentsSummary.codeCount;
        acc.codeBytes += t.attachmentsSummary.codeBytes;
        acc.otherCount += t.attachmentsSummary.otherCount;
        acc.otherBytes += t.attachmentsSummary.otherBytes;
        acc.totalCount += t.attachmentsSummary.totalCount;
        acc.totalBytes += t.attachmentsSummary.totalBytes;
        return acc;
      },
      {
        docsCount: 0,
        docsBytes: 0,
        videoCount: 0,
        videoBytes: 0,
        codeCount: 0,
        codeBytes: 0,
        otherCount: 0,
        otherBytes: 0,
        totalCount: 0,
        totalBytes: 0,
      }
    );

    const dirRankMap = new Map<string, number>();
    worksScoped.forEach((t) => {
      const key =
        t.trackType === '自由作品赛' ? '自由作品赛' : t.trackLabel;
      dirRankMap.set(key, (dirRankMap.get(key) || 0) + 1);
    });
    const directionRanking = Array.from(dirRankMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const storageQuotaBytes = WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES;
    const storageUsagePct =
      storageQuotaBytes > 0
        ? Number(((attTotals.totalBytes / storageQuotaBytes) * 100).toFixed(1))
        : 0;

    return {
      worksScopedCount: worksScoped.length,
      challengeCount: challengeTeams.length,
      freeCount: freeTeams.length,
      attTotals,
      directionRanking,
      storageQuotaBytes,
      storageUsagePct,
      isStorageWarning: storageUsagePct > 60,
    };
  }, [scopedTeams]);

  // 防护赛分布兜底（当仅筛选防护赛时展示）
  const defenseFallbackCtf = useMemo(() => {
    const defTeams = scopedTeams.filter((t) => t.kind === 'defense');
    return CTF_DIRECTION_KEYS.map((k) => ({
      label: k,
      value: defTeams.reduce((acc, t) => acc + t.ctfDirectionCounts[k], 0),
    }));
  }, [scopedTeams]);

  if (!hasPermission) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
        <Shield className="w-10 h-10 text-slate-400 mx-auto" />
        <h3 className="text-base font-extrabold text-slate-900">
          暂无「数据分析」访问权限
        </h3>
        <p className="text-xs text-slate-500">
          该功能仅面向组委会超级管理员与秘书处管理员开放，请在右上角切换对应管理视角后访问。
        </p>
      </div>
    );
  }

  const handleApplyQuery = () => {
    setAppliedFilter(draftFilter);
    setSnapshotTime(formatSnapshotDateTime());
    onToast?.('已按最新查询条件刷新分析数据与快照时间', 'success');
  };

  const handleResetQuery = () => {
    setDraftFilter(DEFAULT_GLOBAL_FILTER);
    setAppliedFilter(DEFAULT_GLOBAL_FILTER);
    setSnapshotTime(formatSnapshotDateTime());
    onToast?.('已重置全部全局筛选条件', 'success');
  };

  const handleExportExcel = () => {
    exportAnalyticsDashboardExcel({
      snapshotTime,
      filter: appliedFilter,
      filterSummary: filterSummaryText,
      scopedTeams,
      funnelTeamsBase,
      heatData: heatAnalytics,
    });
    onToast?.('已生成并下载全量分析 Excel 数据报表', 'success');
  };

  const handleGeneratePdf = () => {
    exportAnalyticsPdfReport({
      snapshotTime,
      filter: appliedFilter,
      filterSummary: filterSummaryText,
      scopedTeams,
      funnelTeamsBase,
      heatData: heatAnalytics,
    });
    onToast?.('已生成并下载 5 页专题 PDF 分析报告', 'success');
  };

  const defenseScopedCount = scopedTeams.filter((t) => t.kind === 'defense').length;
  const worksScopedCount = scopedTeams.filter((t) => t.kind === 'works').length;
  const totalContestants = scopedTeams.reduce(
    (acc, t) => acc + t.contestantsCount,
    0
  );
  const totalAdvisors = scopedTeams.reduce((acc, t) => acc + t.advisorsCount, 0);
  const avgPassRate =
    submittedAll.length > 0
      ? ((finalistAll.length / submittedAll.length) * 100).toFixed(1)
      : '0.0';

  const statusScopeLabelMap: Record<AnalyticsStatusScope, string> = {
    all_submitted: '全部提交队伍',
    school_passed: '校审已通过队伍',
    finalist: '最终入围队伍',
  };

  const dirColors = [
    '#0284C7',
    '#4F46E5',
    '#0D9488',
    '#D97706',
    '#059669',
    '#7C3AED',
    '#E11D48',
  ];

  return (
    <div className="space-y-6 pb-14">
      {/* =====================================================================
          1. 顶部全局筛选 / 导出栏
         ===================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* 赛事类别 */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              赛事类别
            </label>
            <select
              value={draftFilter.category}
              onChange={(e) => {
                const nextCat = e.target.value as 'all' | '防护赛' | '作品赛';
                setDraftFilter((prev) => ({
                  ...prev,
                  category: nextCat,
                  competitionIds: [],
                  trackFilter: nextCat === '防护赛' ? 'all' : prev.trackFilter,
                }));
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all">全部赛事类别</option>
              <option value="防护赛">防护赛</option>
              <option value="作品赛">作品赛</option>
            </select>
          </div>

          {/* 具体赛事（联动多选） */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              具体赛事（多选联动）
            </label>
            <SearchableMultiSelect
              options={linkedCompetitionOptions}
              selectedValues={draftFilter.competitionIds}
              onChange={(nextIds) =>
                setDraftFilter((prev) => ({ ...prev, competitionIds: nextIds }))
              }
              allLabel={
                draftFilter.category === 'all'
                  ? `全部赛事（${linkedCompetitionOptions.length}）`
                  : `全部${draftFilter.category}（${linkedCompetitionOptions.length}）`
              }
              searchPlaceholder="输入赛事名称关键字..."
            />
          </div>

          {/* 赛道（仅当含作品赛时显示） */}
          {draftFilter.category !== '防护赛' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                赛道 / 命题方向（作品赛）
              </label>
              <select
                value={draftFilter.trackFilter}
                onChange={(e) =>
                  setDraftFilter((prev) => ({
                    ...prev,
                    trackFilter: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
              >
                <option value="all">全部赛道 / 方向</option>
                <option value="自由作品赛">自由作品赛</option>
                <option value="命题挑战赛">命题挑战赛（全部方向）</option>
                {availablePropositionDirections.map((d) => (
                  <option key={d} value={d}>
                    命题 · {d}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                赛道 / 命题方向
              </label>
              <div className="px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-400">
                仅防护赛不适用作品赛道
              </div>
            </div>
          )}

          {/* 地区（赛区 / 省 / 市 三级多选） */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              地区（赛区 / 省 / 市多选）
            </label>
            <RegionCascadeMultiSelect
              hierarchy={regionHierarchy}
              value={draftFilter.region}
              onChange={(nextRegion) =>
                setDraftFilter((prev) => ({ ...prev, region: nextRegion }))
              }
            />
          </div>

          {/* 所属院校（带搜索下拉） */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              所属院校
            </label>
            <SearchableSingleSelect
              options={universityOptions}
              value={draftFilter.university}
              onChange={(nextUni) =>
                setDraftFilter((prev) => ({ ...prev, university: nextUni }))
              }
              allLabel={`全部院校（${universityOptions.length}）`}
              searchPlaceholder="搜索院校名称..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* 报名时间范围 */}
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              报名时间范围
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={draftFilter.regStartDate}
                onChange={(e) =>
                  setDraftFilter((prev) => ({
                    ...prev,
                    regStartDate: e.target.value,
                  }))
                }
                className="w-full px-2.5 py-2 text-[11px] font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
              <span className="text-slate-400 text-xs shrink-0">-</span>
              <input
                type="date"
                value={draftFilter.regEndDate}
                onChange={(e) =>
                  setDraftFilter((prev) => ({
                    ...prev,
                    regEndDate: e.target.value,
                  }))
                }
                className="w-full px-2.5 py-2 text-[11px] font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 比赛时间范围 */}
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              比赛时间范围
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={draftFilter.compStartDate}
                onChange={(e) =>
                  setDraftFilter((prev) => ({
                    ...prev,
                    compStartDate: e.target.value,
                  }))
                }
                className="w-full px-2.5 py-2 text-[11px] font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
              <span className="text-slate-400 text-xs shrink-0">-</span>
              <input
                type="date"
                value={draftFilter.compEndDate}
                onChange={(e) =>
                  setDraftFilter((prev) => ({
                    ...prev,
                    compEndDate: e.target.value,
                  }))
                }
                className="w-full px-2.5 py-2 text-[11px] font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 状态口径 */}
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              状态口径
            </label>
            <select
              value={draftFilter.statusScope}
              onChange={(e) =>
                setDraftFilter((prev) => ({
                  ...prev,
                  statusScope: e.target.value as AnalyticsStatusScope,
                }))
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-bold text-[#0369A1] focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              <option value="all_submitted">全部提交队伍</option>
              <option value="school_passed">校审已通过队伍</option>
              <option value="finalist">最终入围队伍</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            当前统计口径：<strong className="text-slate-800">{statusScopeLabelMap[appliedFilter.statusScope]}</strong> · 命中{' '}
            <strong className="font-mono-num text-[#0284C7]">{scopedTeams.length}</strong> 支队伍
          </span>

          {/* 右侧：查询 / 重置 / 导出数据 / 生成报告 */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleApplyQuery}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>查询</span>
            </button>

            <button
              type="button"
              onClick={handleResetQuery}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>

            <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>导出数据</span>
            </button>

            <button
              type="button"
              onClick={handleGeneratePdf}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>生成报告</span>
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. 5 大栏目快速定位导航条（位于顶部筛选区下方，吸顶便于长页快速跳转）
         ===================================================================== */}
      <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-xs px-3 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-400 px-2 hidden sm:inline whitespace-nowrap">
            快速定位：
          </span>
          {ANALYTICS_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => handleJumpToSection(sec.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        <div className="px-2 text-[11px] font-mono-num text-slate-500 flex items-center gap-1.5 whitespace-nowrap">
          <span>快照时间：</span>
          <strong className="text-slate-800">{snapshotTime}</strong>
        </div>
      </div>

      {/* =====================================================================
          栏目 1：综合总览（6 个核心 KPI 指标卡 + 报名漏斗转化图 + 赛区分布）
         ===================================================================== */}
      <section
        id="analytics-section-overview"
        className="scroll-mt-36 space-y-4 pt-1"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0284C7] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">1. 综合总览</h2>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">累计报名队伍</span>
                <Trophy className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {scopedTeams.length.toLocaleString()}
                <span className="text-xs font-semibold text-slate-500 ml-1">支</span>
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                防护赛 {defenseScopedCount} · 作品赛 {worksScopedCount}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">累计参赛人数</span>
                <Users className="w-4 h-4 text-[#0369A1]" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {portraitMetrics.totalPeople.toLocaleString()}
                <span className="text-xs font-semibold text-slate-500 ml-1">人</span>
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                队员 {totalContestants} · 教师 {totalAdvisors}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">覆盖高校数</span>
                <Building2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {portraitMetrics.universityRanking.length}
                <span className="text-xs font-semibold text-slate-500 ml-1">所</span>
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                覆盖 {portraitMetrics.provinceRanking.length} 个省份地区
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">平均入围率</span>
                <Award className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {avgPassRate}
                <span className="text-xs font-semibold text-slate-500 ml-0.5">%</span>
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                最终入围 {finalistAll.length} / 提交 {submittedAll.length} 支
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">网站总访问量</span>
                <Eye className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {heatAnalytics.totalVisits.toLocaleString()}
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                含优秀作品预览 {heatAnalytics.workPreviewCount.toLocaleString()} 次
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs h-full flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold">赛事总访问量</span>
                <Flame className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="mt-2 text-xl xl:text-[22px] 2xl:text-2xl font-extrabold font-mono-num text-slate-900">
                {heatAnalytics.totalCompetitionVisits.toLocaleString()}
              </div>
              <div className="mt-1.5 text-[11px] font-mono-num text-slate-500">
                覆盖 {heatAnalytics.leaderboard.length} 个赛事
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* 中部主图：报名漏斗转化图 */}
            <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    报名漏斗转化分析
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    追踪当前筛选条件下「报名提交 &rarr; 高校审核通过/晋级初赛 &rarr; 最终入围」全链路转化
                  </p>
                </div>
                <span className="text-[11px] font-mono-num px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-bold shrink-0">
                  总入围率 {avgPassRate}%
                </span>
              </div>

              <div className="flex-1 flex flex-col justify-center">
                <ConversionFunnelChart
                  stages={[
                    {
                      label: '1. 报名提交',
                      description: '已正式提交资质审核的队伍总量',
                      count: submittedAll.length,
                      color: '#0284C7',
                    },
                    {
                      label: '2. 高校审核通过 / 晋级初赛',
                      description: '通过校内资格审核及初审选拔池',
                      count: schoolPassedAll.length,
                      color: '#4F46E5',
                    },
                    {
                      label: '3. 最终入围（终审/决赛）',
                      description: '防护赛终审通过与作品赛晋级决赛队伍',
                      count: finalistAll.length,
                      color: '#16A34A',
                    },
                  ]}
                />
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">已提交基数</div>
                  <div className="mt-0.5 font-mono-num font-extrabold text-slate-900">
                    {submittedAll.length} 支
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">校审 / 初赛通过率</div>
                  <div className="mt-0.5 font-mono-num font-extrabold text-[#4F46E5]">
                    {submittedAll.length > 0
                      ? ((schoolPassedAll.length / submittedAll.length) * 100).toFixed(1)
                      : '0.0'}
                    %
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">复选最终入围率</div>
                  <div className="mt-0.5 font-mono-num font-extrabold text-emerald-700">
                    {schoolPassedAll.length > 0
                      ? ((finalistAll.length / schoolPassedAll.length) * 100).toFixed(1)
                      : '0.0'}
                    %
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧：各赛区规模概览 */}
            <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  赛区参赛分布概览
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  按全国七大赛区汇总当前口径队伍分布
                </p>
              </div>
              <div className="flex-1 flex flex-col justify-center">
                <HorizontalBarChart
                  items={divisions.map((div) => {
                    const divTeams = scopedTeams.filter(
                      (t) => t.divisionName === div.name
                    );
                    const divPeople = divTeams.reduce(
                      (acc, t) => acc + t.totalPeople,
                      0
                    );
                    return {
                      label: div.name,
                      value: divTeams.length,
                      secondaryText: `(${divPeople} 人)`,
                    };
                  })}
                  unit=" 队"
                  emptyText="暂无赛区分布数据"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          栏目 2：报名趋势分析（双折线展示每日报名队伍数 & 参赛人数变化）
         ===================================================================== */}
      <section
        id="analytics-section-trend"
        className="scroll-mt-36 space-y-4 pt-2"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0284C7] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">2. 报名趋势分析</h2>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                每日报名队伍数与参赛人数变化趋势
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                双折线同步对比每日新增报名队伍数量与对应参赛总人数（默认统计近一年 365 天，含队长、队员及指导教师）
              </p>
            </div>
            <div className="text-xs font-mono-num text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              {appliedFilter.regStartDate || appliedFilter.regEndDate
                ? `统计区间 ${trendStartDate} ~ ${trendEndDate}（共 ${dailyTrendSeries.length} 天 · 活跃报名日 ${activeRegistrationDays} 天）`
                : `默认近一年 ${dailyTrendSeries.length} 天（${trendStartDate} ~ ${trendEndDate} · 活跃报名日 ${activeRegistrationDays} 天）`}
            </div>
          </div>

          <DualLineChart
            points={dailyTrendSeries.map((d) => ({
              label: d.shortLabel,
              tooltipLabel: d.tooltipLabel,
              seriesA: d.people,
              seriesB: d.teams,
            }))}
            seriesALabel="新增参赛人数"
            seriesBLabel="新增报名队伍数"
            colorA="#0284C7"
            colorB="#16A34A"
            unitA=" 人"
            unitB=" 支"
          />
        </div>
      </section>

      {/* =====================================================================
          栏目 3：参赛画像分析（省市分布 + 高校TOP20 + 学历占比 + 身份比例）
         ===================================================================== */}
      <section
        id="analytics-section-portrait"
        className="scroll-mt-36 space-y-4 pt-2"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0284C7] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">3. 参赛画像分析</h2>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* 省市分布柱状图 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    省份地区分布排行
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    按高校所在省市区统计报名队伍数与总参赛人数
                  </p>
                </div>
                <span className="text-xs font-mono-num text-slate-500 shrink-0">
                  共 {portraitMetrics.provinceRanking.length} 省
                </span>
              </div>
              <div className="h-[390px] overflow-y-auto pr-1.5">
                <HorizontalBarChart
                  items={portraitMetrics.provinceRanking.map((p) => ({
                    label: `${p.province} · ${p.divisionName}`,
                    value: p.teams,
                    secondaryText: `(${p.people} 人)`,
                  }))}
                  unit=" 队"
                  emptyText="暂无省份分布数据"
                />
              </div>
            </div>

            {/* 高校排名 TOP20 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    参赛高校规模排名 TOP20
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    按高校参赛队伍数降序排列（附总参赛人数）
                  </p>
                </div>
                <span className="text-xs font-mono-num text-slate-500 shrink-0">
                  展示前 {Math.min(20, portraitMetrics.universityRanking.length)} 所
                </span>
              </div>
              <div className="h-[390px] overflow-y-auto pr-1.5">
                <HorizontalBarChart
                  items={portraitMetrics.universityRanking.slice(0, 20).map((u) => ({
                    label: u.university,
                    value: u.teams,
                    secondaryText: `(${u.people} 人 · ${u.province})`,
                  }))}
                  unit=" 队"
                  emptyText="暂无高校排行数据"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* 学历层级占比 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    参赛人员学历层次分布
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    按专科、本科、硕士、博士及以上四个学历层级统计
                  </p>
                </div>
                <GraduationCap className="w-5 h-5 text-[#0284C7] shrink-0" />
              </div>

              <div className="flex-1 flex items-center">
                <DonutBreakdownCard
                  centerValue={`${portraitMetrics.totalPeople}`}
                  centerLabel="总人次"
                  segments={[
                    {
                      label: '专科',
                      value: portraitMetrics.eduCounts['专科'],
                      color: '#64748B',
                    },
                    {
                      label: '本科',
                      value: portraitMetrics.eduCounts['本科'],
                      color: '#0284C7',
                    },
                    {
                      label: '硕士',
                      value: portraitMetrics.eduCounts['硕士'],
                      color: '#4F46E5',
                    },
                    {
                      label: '博士及以上',
                      value: portraitMetrics.eduCounts['博士及以上'],
                      color: '#16A34A',
                    },
                  ]}
                />
              </div>
            </div>

            {/* 角色身份画像（学生 vs 指导教师） */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    角色身份比例画像
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    区分参赛学生（队长及队员）与高校指导教师人数占比
                  </p>
                </div>
                <Users className="w-5 h-5 text-emerald-600 shrink-0" />
              </div>

              <div className="flex-1 flex items-center">
                <DonutBreakdownCard
                  centerValue={`${portraitMetrics.totalPeople}`}
                  centerLabel="总人数"
                  segments={[
                    {
                      label: '学生（队长+队员）',
                      value: portraitMetrics.studentCount,
                      color: '#0284C7',
                    },
                    {
                      label: '指导教师',
                      value: portraitMetrics.advisorCount,
                      color: '#D97706',
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          栏目 4：作品分布分析（赛道分布 + 附件规模 + 各命题方向作品数量TOP10）
         ===================================================================== */}
      <section
        id="analytics-section-works_dist"
        className="scroll-mt-36 space-y-4 pt-2"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0284C7] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">4. 作品分布分析</h2>
          </div>
        </div>

        <div className="space-y-5">
          {appliedFilter.category === '防护赛' ||
          worksAnalysis.worksScopedCount === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-[#0369A1]">
                <strong>口径提示：</strong>
                {appliedFilter.category === '防护赛'
                  ? '当前全局筛选类别为「防护赛」，防护赛不涉及作品提交与命题方向；下方同步展示所选防护赛队伍的 CTF 角色方向分布作为参考。'
                  : '当前筛选条件下暂未命中作品赛队伍记录，请调整赛事类别或时间范围后重试。'}
              </div>
              {defenseFallbackCtf.some((c) => c.value > 0) && (
                <div className="space-y-3">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    当前防护赛队伍 CTF 技术方向分布（按人次数）
                  </h4>
                  <HorizontalBarChart
                    items={defenseFallbackCtf.map((c, idx) => ({
                      label: c.label,
                      value: c.value,
                      color: dirColors[idx % dirColors.length],
                    }))}
                    unit=" 人次"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* 左栏：赛道分布 + 作品附件类型及存储大小概览 */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        赛道分布（命题挑战赛 vs 自由作品赛）
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        统计当前作品赛口径下两大核心赛道的参赛数量与占比
                      </p>
                    </div>
                    <Compass className="w-5 h-5 text-[#0284C7] shrink-0" />
                  </div>
                  <DonutBreakdownCard
                    centerValue={`${worksAnalysis.worksScopedCount}`}
                    centerLabel="件作品"
                    segments={[
                      {
                        label: '命题挑战赛',
                        value: worksAnalysis.challengeCount,
                        color: '#4F46E5',
                      },
                      {
                        label: '自由作品赛',
                        value: worksAnalysis.freeCount,
                        color: '#0284C7',
                      },
                    ]}
                  />
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        作品附件类型及存储大小概览
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        按文档、视频、代码包、其他补充材料汇总文件数与存储占用
                      </p>
                    </div>
                    <span className="text-xs font-mono-num font-bold text-[#0284C7] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">
                      合计 {worksAnalysis.attTotals.totalCount} 份 ·{' '}
                      {formatBytesReadable(worksAnalysis.attTotals.totalBytes)}
                    </span>
                  </div>

                  {/* 存储空间占用占比及超过 60% 预警提示 */}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${
                      worksAnalysis.isStorageWarning
                        ? 'bg-amber-50/80 border-amber-200'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-700">
                        已占用存储占比（配额{' '}
                        <span className="font-mono-num">
                          {formatBytesReadable(worksAnalysis.storageQuotaBytes)}
                        </span>
                        ）
                      </span>
                      <div className="flex items-center gap-1.5 font-mono-num font-extrabold">
                        <span
                          className={
                            worksAnalysis.isStorageWarning
                              ? 'text-amber-700'
                              : 'text-[#0284C7]'
                          }
                        >
                          {worksAnalysis.storageUsagePct.toFixed(1)}%
                        </span>
                        {worksAnalysis.isStorageWarning && (
                          <span
                            title="存储占用已超过 60% 阈值，请注意扩容或清理冗余附件"
                            className="inline-flex items-center text-amber-600"
                          >
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/90 border border-slate-200/70 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          worksAnalysis.isStorageWarning
                            ? 'bg-amber-500'
                            : 'bg-[#0284C7]'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, worksAnalysis.storageUsagePct))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs flex-1 content-center">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                        <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                        <span>技术方案文档</span>
                      </div>
                      <div className="mt-2.5 text-lg font-extrabold font-mono-num text-slate-900">
                        {worksAnalysis.attTotals.docsCount} 份
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                        占用 {formatBytesReadable(worksAnalysis.attTotals.docsBytes)}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                        <Film className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>系统演示视频</span>
                      </div>
                      <div className="mt-2.5 text-lg font-extrabold font-mono-num text-slate-900">
                        {worksAnalysis.attTotals.videoCount} 部
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                        占用 {formatBytesReadable(worksAnalysis.attTotals.videoBytes)}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                        <Code2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>源码及工程代码包</span>
                      </div>
                      <div className="mt-2.5 text-lg font-extrabold font-mono-num text-slate-900">
                        {worksAnalysis.attTotals.codeCount} 个
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                        占用 {formatBytesReadable(worksAnalysis.attTotals.codeBytes)}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                        <Paperclip className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>其他补充材料</span>
                      </div>
                      <div className="mt-2.5 text-lg font-extrabold font-mono-num text-slate-900">
                        {worksAnalysis.attTotals.otherCount} 份
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                        占用 {formatBytesReadable(worksAnalysis.attTotals.otherBytes)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 右栏：各命题方向作品数量TOP10 */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 h-full flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      各命题方向作品数量TOP10
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      展示各命题方向申报作品数量前十排行（自由作品赛视作一个命题方向合并统计）
                    </p>
                  </div>
                  <span className="text-xs font-mono-num text-slate-500 shrink-0">
                    展示前 {worksAnalysis.directionRanking.length} 项 · 共 {worksAnalysis.worksScopedCount} 件
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <HorizontalBarChart
                    items={worksAnalysis.directionRanking.map((d, idx) => ({
                      label: d.name,
                      value: d.count,
                      color: dirColors[idx % dirColors.length],
                    }))}
                    unit=" 件"
                    emptyText="暂无命题方向分布数据"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          栏目 5：赛事热度分析（访问量趋势 + 赛事热度排行榜）
         ===================================================================== */}
      <section
        id="analytics-section-heat"
        className="scroll-mt-36 space-y-4 pt-2"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0284C7] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">5. 赛事热度分析</h2>
          </div>
        </div>

        <div className="space-y-5">
          {/* 1. 赛事访问量趋势折线图（默认按日查看近一年 365 天，随报名/比赛时间或二者并集联动） */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  赛事访问量趋势分析
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  统计当前筛选条件下所有赛事详情页的每日访问量变化趋势（默认展示近一年 365 天；设置报名或比赛时间时按对应区间或并集展示）
                </p>
              </div>
              <div className="text-xs font-mono-num text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
                {heatAnalytics.trendRangeMode === 'default_365'
                  ? `按日统计 · 默认近一年 ${heatAnalytics.trendPoints.length} 天（${heatAnalytics.trendRangeLabel}）`
                  : heatAnalytics.trendRangeMode === 'reg_range'
                  ? `按日统计 · 报名时间范围（${heatAnalytics.trendRangeLabel} · 共 ${heatAnalytics.trendPoints.length} 天）`
                  : heatAnalytics.trendRangeMode === 'comp_range'
                  ? `按日统计 · 比赛时间范围（${heatAnalytics.trendRangeLabel} · 共 ${heatAnalytics.trendPoints.length} 天）`
                  : `按日统计 · 报名与比赛时间并集（${heatAnalytics.trendRangeLabel} · 共 ${heatAnalytics.trendPoints.length} 天）`}
              </div>
            </div>

            <DualLineChart
              points={heatAnalytics.trendPoints.map((p) => ({
                label: p.label,
                tooltipLabel: p.date,
                seriesA: p.visits,
              }))}
              seriesALabel="赛事详情页访问量"
              colorA="#0284C7"
            />
          </div>

          {/* 2. 赛事热度排行榜 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  赛事热度排行榜
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  依据赛事详情页访问量由高到低排名，同步展示已报名队伍数与报名转化率
                </p>
              </div>
              <span className="text-xs font-mono-num text-slate-500 shrink-0">
                共 {heatAnalytics.leaderboard.length} 项赛事
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-3 px-4 w-16 whitespace-nowrap">排名</th>
                    <th className="py-3 px-4 min-w-[260px]">赛事名称</th>
                    <th className="py-3 px-4 w-28 whitespace-nowrap">赛制</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">赛事访问量</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">已报名队伍</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">报名转化率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {heatAnalytics.leaderboard.map((row, idx) => (
                    <tr key={row.competitionId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span
                          className={`w-6 h-6 rounded-md font-mono-num font-bold inline-flex items-center justify-center ${
                            idx === 0
                              ? 'bg-amber-500 text-white'
                              : idx === 1
                              ? 'bg-[#0284C7] text-white'
                              : idx === 2
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {row.title}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                            row.category === '作品赛'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-sky-50 text-[#0284C7] border border-sky-200'
                          }`}
                        >
                          {row.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                        {row.detailVisits.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700 whitespace-nowrap">
                        {row.submittedTeams} 支
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0284C7] whitespace-nowrap">
                        {row.conversionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
