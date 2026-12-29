import * as XLSX from 'xlsx';
import {
  type AnalyticsGlobalFilter,
  type HeatAnalyticsResult,
  type NormalizedAnalyticsTeam,
  CTF_DIRECTION_KEYS,
  EDUCATION_BUCKETS,
  WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES,
  buildCumulativeTrendPoints,
  buildDailyRegistrationTrendSeries,
  computePortraitMetrics,
  formatBytesReadable,
} from './analyticsEngine';

function applySheetCols(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
  return ws;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function formatGlobalFilterSummaryText(
  filter: AnalyticsGlobalFilter,
  competitionTitleMap: Map<string, string>
): string {
  const catLabel =
    filter.category === 'all' ? '全部赛制' : filter.category;
  const compLabel =
    filter.competitionIds.length === 0
      ? '全部赛事'
      : filter.competitionIds
          .map((id) => competitionTitleMap.get(id) || id)
          .slice(0, 2)
          .join('、') +
        (filter.competitionIds.length > 2
          ? ` 等${filter.competitionIds.length}项`
          : '');
  const trackLabel =
    filter.category === '防护赛'
      ? '不适用（防护赛）'
      : filter.trackFilter === 'all'
      ? '全部赛道/方向'
      : filter.trackFilter;
  const regParts: string[] = [];
  if (filter.region.divisions.length > 0)
    regParts.push(`赛区:${filter.region.divisions.join('/')}`);
  if (filter.region.provinces.length > 0)
    regParts.push(`省:${filter.region.provinces.join('/')}`);
  if (filter.region.cities.length > 0)
    regParts.push(`市:${filter.region.cities.join('/')}`);
  const regionLabel = regParts.length > 0 ? regParts.join('；') : '全国全部地区';
  const universityLabel = filter.university || '全部院校';
  const regTimeLabel =
    filter.regStartDate || filter.regEndDate
      ? `${filter.regStartDate || '不限'} ~ ${filter.regEndDate || '不限'}`
      : '全部报名时段';
  const compTimeLabel =
    filter.compStartDate || filter.compEndDate
      ? `${filter.compStartDate || '不限'} ~ ${filter.compEndDate || '不限'}`
      : '全部比赛时段';
  const statusLabel =
    filter.statusScope === 'finalist'
      ? '最终入围队伍'
      : filter.statusScope === 'school_passed'
      ? '校审已通过队伍'
      : '全部提交队伍';
  return `赛事类别：${catLabel} | 具体赛事：${compLabel} | 赛道：${trackLabel} | 地区：${regionLabel} | 所属院校：${universityLabel} | 报名时间：${regTimeLabel} | 比赛时间：${compTimeLabel} | 状态口径：${statusLabel}`;
}

export function exportRegistrationStatsExcel(params: {
  kind: 'defense' | 'works';
  eventTitle: string;
  snapshotTime: string;
  filterSummary: string;
  teams: NormalizedAnalyticsTeam[];
  allSubmittedCountForTrend: number;
  trendPoints: ReturnType<typeof buildCumulativeTrendPoints>;
}) {
  const { kind, eventTitle, snapshotTime, filterSummary, teams, trendPoints } = params;
  const portrait = computePortraitMetrics(teams);
  const uniSet = new Set(teams.map((t) => t.university));
  const provSet = new Set(teams.map((t) => t.province));
  const totalContestants = teams.reduce((acc, t) => acc + t.contestantsCount, 0);
  const totalAdvisors = teams.reduce((acc, t) => acc + t.advisorsCount, 0);
  const totalPeople = totalContestants + totalAdvisors;

  const wb = XLSX.utils.book_new();

  // Sheet 1: 统计口径与核心指标
  const summaryRows = [
    ['统计指标 / 口径项', '数值 / 说明'],
    ['统计赛事', `${eventTitle}（${kind === 'defense' ? '防护赛' : '作品赛'}）`],
    ['数据基准', kind === 'defense' ? '最终参赛队伍清单' : '最终决赛名单'],
    ['快照时间', snapshotTime],
    ['当前查询条件', filterSummary],
    [kind === 'defense' ? '最终参赛队伍数' : '最终入围队伍数', teams.length],
    [kind === 'defense' ? '最终参赛总人数' : '最终决赛总人数', totalPeople],
    ['其中：参赛队员（含队长）', totalContestants],
    ['其中：指导教师', totalAdvisors],
    ['覆盖高校数', uniSet.size],
    ['覆盖省份数', provSet.size],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, '口径与核心指标');

  // Sheet 2: 最终队伍明细（明确区分状态）
  const teamHeader = [
    '队伍ID',
    '队伍名称',
    '所属高校',
    '所在赛区',
    '省份',
    '城市',
    kind === 'defense' ? '参赛赛道' : '赛道/命题方向',
    '队伍状态',
    '参赛队员数',
    '指导教师数',
    '总人数',
    '报名提交时间',
    kind === 'defense' ? '终审通过时间' : '申报/晋级决赛时间',
  ];
  const teamRows = teams.map((t) => [
    t.id,
    t.teamName,
    t.university,
    t.divisionName,
    t.province,
    t.city,
    t.trackLabel,
    t.statusLabel,
    t.contestantsCount,
    t.advisorsCount,
    t.totalPeople,
    t.submittedAt,
    t.finalizedAt,
  ]);
  const wsTeams = XLSX.utils.aoa_to_sheet([teamHeader, ...teamRows]);
  XLSX.utils.book_append_sheet(wb, wsTeams, '入围队伍明细');

  // Sheet 3: 趋势与高校分布
  const trendRows = [
    ['日期', '当日报名提交队伍数', '当日最终入围队伍数', '累计报名提交队伍数', '累计最终入围队伍数'],
    ...trendPoints.map((p) => [
      p.date,
      p.dailySubmitted,
      p.dailyFinalist,
      p.cumSubmitted,
      p.cumFinalist,
    ]),
  ];
  const wsTrend = XLSX.utils.aoa_to_sheet(trendRows);
  XLSX.utils.book_append_sheet(wb, wsTrend, '报名趋势统计');

  const portraitRows: (string | number)[][] = [
    ['维度', '分类项', '数值', '占比'],
    ...portrait.universityRanking.slice(0, 15).map((u, i) => [
      `高校TOP${i + 1}`,
      u.university,
      u.teams,
      `${teams.length > 0 ? ((u.teams / teams.length) * 100).toFixed(1) : '0.0'}%`,
    ]),
    ...EDUCATION_BUCKETS.map((lvl) => [
      '学历层次',
      lvl,
      portrait.eduCounts[lvl],
      `${portrait.totalPeople > 0 ? ((portrait.eduCounts[lvl] / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ]),
    [
      '身份构成',
      '学生（队长+队员）',
      portrait.studentCount,
      `${portrait.totalPeople > 0 ? ((portrait.studentCount / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ],
    [
      '身份构成',
      '指导教师',
      portrait.advisorCount,
      `${portrait.totalPeople > 0 ? ((portrait.advisorCount / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ],
  ];
  if (kind === 'defense') {
    const ctfTotals = CTF_DIRECTION_KEYS.map((k) => ({
      key: k,
      count: teams.reduce((acc, t) => acc + t.ctfDirectionCounts[k], 0),
    }));
    const ctfSum = ctfTotals.reduce((acc, c) => acc + c.count, 0);
    ctfTotals.forEach((c) => {
      portraitRows.push([
        'CTF技术方向(人次)',
        c.key,
        c.count,
        `${ctfSum > 0 ? ((c.count / ctfSum) * 100).toFixed(1) : '0.0'}%`,
      ]);
    });
  } else {
    const dirMap = new Map<string, number>();
    teams.forEach((t) => dirMap.set(t.trackLabel, (dirMap.get(t.trackLabel) || 0) + 1));
    Array.from(dirMap.entries()).forEach(([dir, cnt]) => {
      portraitRows.push([
        '作品赛道/方向',
        dir,
        cnt,
        `${teams.length > 0 ? ((cnt / teams.length) * 100).toFixed(1) : '0.0'}%`,
      ]);
    });
    const totalFiles = teams.reduce((acc, t) => acc + t.attachmentsSummary.totalCount, 0);
    const totalBytes = teams.reduce((acc, t) => acc + t.attachmentsSummary.totalBytes, 0);
    portraitRows.push(['作品附件概览', '附件总数量(个)', totalFiles, '-']);
    portraitRows.push(['作品附件概览', '附件存储总大小', formatBytesReadable(totalBytes), '-']);
  }
  const wsPortrait = XLSX.utils.aoa_to_sheet(portraitRows);
  XLSX.utils.book_append_sheet(wb, wsPortrait, '画像与方向分布');

  const safeTitle = eventTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 32);
  XLSX.writeFile(wb, `${safeTitle}_${kind === 'defense' ? '防护赛' : '作品赛'}报名统计_${snapshotTime.slice(0, 10)}.xlsx`);
}

export function exportAnalyticsDashboardExcel(params: {
  snapshotTime: string;
  filter: AnalyticsGlobalFilter;
  filterSummary: string;
  scopedTeams: NormalizedAnalyticsTeam[];
  funnelTeamsBase: NormalizedAnalyticsTeam[];
  heatData: HeatAnalyticsResult;
}) {
  const {
    snapshotTime,
    filter,
    filterSummary,
    scopedTeams,
    funnelTeamsBase,
    heatData,
  } = params;

  const wb = XLSX.utils.book_new();

  const submittedBase = funnelTeamsBase.filter((t) => t.isSubmitted);
  const schoolPassedBase = funnelTeamsBase.filter((t) => t.isSchoolPassed);
  const finalistBase = funnelTeamsBase.filter((t) => t.isFinalist);
  const totalPeople = scopedTeams.reduce((acc, t) => acc + t.totalPeople, 0);
  const uniCount = new Set(scopedTeams.map((t) => t.university)).size;
  const passRate =
    submittedBase.length > 0
      ? Number(((finalistBase.length / submittedBase.length) * 100).toFixed(1))
      : 0;

  const defenseCount = scopedTeams.filter((t) => t.kind === 'defense').length;
  const worksCount = scopedTeams.filter((t) => t.kind === 'works').length;
  const totalContestants = scopedTeams.reduce((acc, t) => acc + t.contestantsCount, 0);
  const totalAdvisors = scopedTeams.reduce((acc, t) => acc + t.advisorsCount, 0);
  const portrait = computePortraitMetrics(scopedTeams);
  const dailyTrend = buildDailyRegistrationTrendSeries(
    scopedTeams,
    filter.regStartDate,
    filter.regEndDate
  );

  // Sheet 1: 统一查询口径与汇总指标
  const visitModeDescMap = {
    default_365: '默认近一年 365 天',
    reg_range: '按报名时间范围',
    comp_range: '按比赛时间范围',
    union_range: '按报名与比赛时间并集',
  };
  const regTrendNote =
    filter.regStartDate || filter.regEndDate
      ? `报名趋势按筛选报名时间（${dailyTrend[0]?.date || ''} ~ ${dailyTrend[dailyTrend.length - 1]?.date || ''}，${dailyTrend.length} 天）`
      : `报名趋势默认近一年 365 天（${dailyTrend[0]?.date || ''} ~ ${dailyTrend[dailyTrend.length - 1]?.date || ''}）`;
  const visitTrendNote = `赛事访问量趋势统计筛选条件下所有赛事详情页访问量，${visitModeDescMap[heatData.trendRangeMode]}（${heatData.trendRangeLabel}，共 ${heatData.trendPoints.length} 天）`;
  const trendScopeNote = `${regTrendNote}；${visitTrendNote}；其余核心指标、画像、作品分布及热度排行榜为全量数据`;
  const metaSheetRows: (string | number)[][] = [
    ['项目', '内容'],
    ['导出范围', '数据分析全量汇总（综合总览 / 报名趋势 / 参赛画像 / 作品分布 / 赛事热度）'],
    ['快照时间', snapshotTime],
    ['当前查询条件', filterSummary],
    ['趋势图时间口径', trendScopeNote],
    ['当前口径队伍数', scopedTeams.length],
    ['其中：赛制分布', `防护赛 ${defenseCount} 支 / 作品赛 ${worksCount} 支`],
    ['当前口径参赛总人数', totalPeople],
    ['其中：人员构成', `参赛学生 ${totalContestants} 人 / 指导教师 ${totalAdvisors} 人`],
    ['覆盖高校数', uniCount],
    ['覆盖省份数', portrait.provinceRanking.length],
    ['平均入围率', `${passRate}%`],
    ['网站总访问量', heatData.totalVisits],
    ['赛事总访问量（趋势汇总）', heatData.totalCompetitionVisits],
    ['赛事总访问量覆盖赛事数', `覆盖 ${heatData.leaderboard.length} 个赛事`],
    ['往届优秀作品预览', `${heatData.workPreviewCount} 次`],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(metaSheetRows), [26, 108]),
    '查询口径与快照'
  );

  // Sheet 2: 报名漏斗转化
  const schoolStepRate =
    submittedBase.length > 0
      ? `${((schoolPassedBase.length / submittedBase.length) * 100).toFixed(1)}%`
      : '0.0%';
  const finalStepRate =
    schoolPassedBase.length > 0
      ? `${((finalistBase.length / schoolPassedBase.length) * 100).toFixed(1)}%`
      : '0.0%';
  const funnelRows = [
    ['转化阶段', '队伍数量', '占报名提交比例', '环节转化率', '说明'],
    ['1. 报名提交', submittedBase.length, '100.0%', '100.0%', '全部已正式提交审核的参赛队伍'],
    [
      '2. 高校审核通过 / 晋级初赛',
      schoolPassedBase.length,
      schoolStepRate,
      schoolStepRate,
      '通过高校资格审核进入校内选拔/初赛池',
    ],
    [
      '3. 最终入围（终审/决赛）',
      finalistBase.length,
      `${submittedBase.length > 0 ? ((finalistBase.length / submittedBase.length) * 100).toFixed(1) : '0.0'}%`,
      finalStepRate,
      '防护赛终审通过 / 作品赛晋级决赛队伍',
    ],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(funnelRows), [28, 12, 16, 14, 42]),
    '报名漏斗转化'
  );

  // Sheet 3: 报名趋势明细（默认近一年 365 天按日连续明细）
  const trendRows = [
    ['日期', '新增报名队伍数', '新增参赛人数', '其中最终入围队伍数', '区间累计队伍数', '区间累计参赛人数'],
    ...dailyTrend.map((d) => [
      d.date,
      d.teams,
      d.people,
      d.finalist,
      d.cumTeams,
      d.cumPeople,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(trendRows), [14, 16, 16, 20, 16, 18]),
    '报名趋势明细'
  );

  // Sheet 4-6: 参赛画像（地区、高校TOP20、学历与角色）
  const provRows = [
    ['排名', '省份', '所属赛区', '队伍数', '队伍占比', '参赛总人数'],
    ...portrait.provinceRanking.map((p, idx) => [
      idx + 1,
      p.province,
      p.divisionName,
      p.teams,
      `${scopedTeams.length > 0 ? ((p.teams / scopedTeams.length) * 100).toFixed(1) : '0.0'}%`,
      p.people,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(provRows), [8, 16, 14, 12, 12, 14]),
    '地区分布统计'
  );

  const uniRows = [
    ['排名', '所属高校', '省份', '队伍数', '队伍占比', '参赛总人数'],
    ...portrait.universityRanking.slice(0, 20).map((u, idx) => [
      idx + 1,
      u.university,
      u.province,
      u.teams,
      `${scopedTeams.length > 0 ? ((u.teams / scopedTeams.length) * 100).toFixed(1) : '0.0'}%`,
      u.people,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(uniRows), [8, 30, 14, 12, 12, 14]),
    '高校排名TOP20'
  );

  const eduRows = [
    ['维度', '类别', '人数', '占比'],
    ...EDUCATION_BUCKETS.map((lvl) => [
      '学历层次',
      lvl,
      portrait.eduCounts[lvl],
      `${portrait.totalPeople > 0 ? ((portrait.eduCounts[lvl] / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ]),
    [
      '角色身份',
      '学生（队长+队员）',
      portrait.studentCount,
      `${portrait.totalPeople > 0 ? ((portrait.studentCount / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ],
    [
      '角色身份',
      '指导教师',
      portrait.advisorCount,
      `${portrait.totalPeople > 0 ? ((portrait.advisorCount / portrait.totalPeople) * 100).toFixed(1) : '0.0'}%`,
    ],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(eduRows), [14, 22, 12, 12]),
    '学历与角色画像'
  );

  // Sheet 7-8: 作品分布分析（各命题方向作品数量TOP10 + 赛道与附件大小概览；若无作品赛则输出防护赛CTF方向分布）
  const worksTeams = scopedTeams.filter((t) => t.kind === 'works');
  if (worksTeams.length > 0) {
    const dirStats = new Map<
      string,
      { track: string; total: number; docs: number; video: number; code: number; other: number; bytes: number }
    >();
    let challengeCount = 0;
    let freeCount = 0;
    let totalDocs = 0;
    let totalDocsBytes = 0;
    let totalVideo = 0;
    let totalVideoBytes = 0;
    let totalCode = 0;
    let totalCodeBytes = 0;
    let totalOther = 0;
    let totalOtherBytes = 0;
    let totalFiles = 0;
    let totalBytes = 0;

    worksTeams.forEach((t) => {
      if (t.trackType === '命题挑战赛') challengeCount += 1;
      else freeCount += 1;

      totalDocs += t.attachmentsSummary.docsCount;
      totalDocsBytes += t.attachmentsSummary.docsBytes;
      totalVideo += t.attachmentsSummary.videoCount;
      totalVideoBytes += t.attachmentsSummary.videoBytes;
      totalCode += t.attachmentsSummary.codeCount;
      totalCodeBytes += t.attachmentsSummary.codeBytes;
      totalOther += t.attachmentsSummary.otherCount;
      totalOtherBytes += t.attachmentsSummary.otherBytes;
      totalFiles += t.attachmentsSummary.totalCount;
      totalBytes += t.attachmentsSummary.totalBytes;

      const key = t.trackType === '自由作品赛' ? '自由作品赛' : t.trackLabel;
      const cur = dirStats.get(key) || {
        track: t.trackType,
        total: 0,
        docs: 0,
        video: 0,
        code: 0,
        other: 0,
        bytes: 0,
      };
      cur.total += 1;
      cur.docs += t.attachmentsSummary.docsCount;
      cur.video += t.attachmentsSummary.videoCount;
      cur.code += t.attachmentsSummary.codeCount;
      cur.other += t.attachmentsSummary.otherCount;
      cur.bytes += t.attachmentsSummary.totalBytes;
      dirStats.set(key, cur);
    });

    const top10Directions = Array.from(dirStats.entries())
      .map(([dir, v]) => ({ dir, ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    const top10Rows = [
      ['排名', '命题方向（含自由作品赛）', '所属赛道类型', '作品数量', '占作品总数比例', '技术方案文档(份)', '演示视频(部)', '源码包(个)', '其他材料(份)', '附件存储占用'],
      ...top10Directions.map((v, idx) => [
        idx + 1,
        v.dir,
        v.track,
        v.total,
        `${worksTeams.length > 0 ? ((v.total / worksTeams.length) * 100).toFixed(1) : '0.0'}%`,
        v.docs,
        v.video,
        v.code,
        v.other,
        formatBytesReadable(v.bytes),
      ]),
    ];
    XLSX.utils.book_append_sheet(
      wb,
      applySheetCols(XLSX.utils.aoa_to_sheet(top10Rows), [8, 30, 16, 12, 16, 18, 14, 12, 14, 16]),
      '各命题方向作品数量TOP10'
    );

    const storageUsagePct = Number(
      ((totalBytes / WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES) * 100).toFixed(1)
    );
    const overviewRows: (string | number)[][] = [
      ['统计板块', '分类项', '数量', '占比 / 存储占用'],
      ['赛道分布', '命题挑战赛', challengeCount, `${((challengeCount / worksTeams.length) * 100).toFixed(1)}%`],
      ['赛道分布', '自由作品赛', freeCount, `${((freeCount / worksTeams.length) * 100).toFixed(1)}%`],
      ['赛道分布', '作品赛合计', worksTeams.length, '100.0%'],
      ['附件概览', '技术方案文档（份）', totalDocs, formatBytesReadable(totalDocsBytes)],
      ['附件概览', '系统演示视频（部）', totalVideo, formatBytesReadable(totalVideoBytes)],
      ['附件概览', '源码及工程代码包（个）', totalCode, formatBytesReadable(totalCodeBytes)],
      ['附件概览', '其他补充材料（份）', totalOther, formatBytesReadable(totalOtherBytes)],
      ['附件概览', '附件总计（份）', totalFiles, formatBytesReadable(totalBytes)],
      [
        '附件概览',
        `已占用存储占比（总配额 ${formatBytesReadable(WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES)}）`,
        `${storageUsagePct}%`,
        storageUsagePct > 60 ? '超过60%预警' : '正常（未超60%）',
      ],
    ];
    XLSX.utils.book_append_sheet(
      wb,
      applySheetCols(XLSX.utils.aoa_to_sheet(overviewRows), [14, 34, 12, 22]),
      '作品赛道与附件概览'
    );
  } else {
    const defTeams = scopedTeams.filter((t) => t.kind === 'defense');
    const ctfTotals = CTF_DIRECTION_KEYS.map((k) => ({
      key: k,
      count: defTeams.reduce((acc, t) => acc + t.ctfDirectionCounts[k], 0),
    }));
    const ctfSum = ctfTotals.reduce((acc, c) => acc + c.count, 0);
    const ctfRows = [
      ['CTF技术方向', '覆盖人次数', '占比'],
      ...ctfTotals.map((c) => [
        c.key,
        c.count,
        `${ctfSum > 0 ? ((c.count / ctfSum) * 100).toFixed(1) : '0.0'}%`,
      ]),
    ];
    XLSX.utils.book_append_sheet(
      wb,
      applySheetCols(XLSX.utils.aoa_to_sheet(ctfRows), [18, 14, 12]),
      '防护赛CTF方向分布'
    );
  }

  // Sheet: 赛事热度排行榜 & 访问量趋势
  const heatRows = [
    ['排名', '赛事名称', '赛制类别', '赛事访问量', '已报名队伍', '报名转化率'],
    ...heatData.leaderboard.map((r, i) => [
      i + 1,
      r.title,
      r.category,
      r.detailVisits,
      r.submittedTeams,
      `${r.conversionRate}%`,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(heatRows), [8, 36, 12, 14, 14, 14]),
    '赛事热度排行榜'
  );

  let cumVisits = 0;
  const visitTrendRows = [
    ['日期', '赛事详情页日访问量', '区间累计访问量'],
    ...heatData.trendPoints.map((p) => {
      cumVisits += p.visits;
      return [p.date, p.visits, cumVisits];
    }),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(visitTrendRows), [14, 20, 18]),
    '赛事访问量趋势统计'
  );

  // Sheet: 队伍明细（含状态区分）
  const ledgerRows = [
    ['队伍ID', '赛制', '赛事名称', '队伍名称', '所属高校', '赛区', '省份', '城市', '赛道/方向', '当前状态（明确区分）', '队员数', '指导教师数', '总人数', '报名时间'],
    ...scopedTeams.map((t) => [
      t.id,
      t.kind === 'defense' ? '防护赛' : '作品赛',
      t.competitionTitle,
      t.teamName,
      t.university,
      t.divisionName,
      t.province,
      t.city,
      t.trackLabel,
      t.statusLabel,
      t.contestantsCount,
      t.advisorsCount,
      t.totalPeople,
      t.submittedAt,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    applySheetCols(XLSX.utils.aoa_to_sheet(ledgerRows), [16, 10, 32, 22, 24, 12, 12, 12, 24, 18, 10, 12, 10, 20]),
    '队伍明细（含状态区分）'
  );

  XLSX.writeFile(wb, `长城杯数据分析_全量汇总_${snapshotTime.slice(0, 10)}.xlsx`);
}

// ============================================================================
// Pure TypeScript Multi-Page A4 Landscape PDF Generator (Zero External Fonts)
// Renders 5 crisp pages via Canvas (2x high-DPI) and encodes JPEG DCTDecode PDF
// ============================================================================

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildMultiPagePdfFromJpegs(
  pages: { jpegBytes: Uint8Array; width: number; height: number }[]
): Blob {
  const encoder = new TextEncoder();
  const chunks: ArrayBuffer[] = [];
  let offset = 0;
  const xrefOffsets: number[] = [0]; // obj 0 free

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr.slice().buffer);
    offset += arr.length;
  };
  const pushStr = (s: string) => {
    pushBytes(encoder.encode(s));
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Obj 1: Catalog, Obj 2: Pages
  // Each page uses 3 objects: Page (3*i + 3), Content stream (3*i + 4), Image XObject (3*i + 5)
  const pageObjIds = pages.map((_, idx) => 3 + idx * 3);

  // Obj 1: Catalog
  xrefOffsets.push(offset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  xrefOffsets.push(offset);
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${
      pages.length
    } >>\nendobj\n`
  );

  // A4 Landscape in points: 841.89 x 595.28
  const ptW = 841.89;
  const ptH = 595.28;

  pages.forEach((pg, idx) => {
    const pageId = 3 + idx * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const imgName = `Im${idx + 1}`;

    // Page object
    xrefOffsets.push(offset);
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /${imgName} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    // Content stream
    const streamStr = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/${imgName} Do\nQ\n`;
    const streamBytes = encoder.encode(streamStr);
    xrefOffsets.push(offset);
    pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('\nendstream\nendobj\n');

    // Image XObject
    xrefOffsets.push(offset);
    pushStr(
      `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(pg.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefStart = offset;
  const totalObjs = xrefOffsets.length;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(xrefOffsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawPdfPageHeader(
  ctx: CanvasRenderingContext2D,
  W: number,
  pageTitle: string,
  pageNumber: number,
  snapshotTime: string,
  filterSummary: string
) {
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, 1188);

  // Header band
  drawRoundedRect(ctx, 40, 28, W - 80, 96, 12, '#0F172A');
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 15px "Noto Sans SC", "PingFang SC", sans-serif';
  ctx.fillText('“长城杯”网数智安全大赛 · 数据分析专题报告', 64, 58);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px "Noto Sans SC", "PingFang SC", sans-serif';
  ctx.fillText(`${pageNumber}. ${pageTitle}`, 64, 96);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(`快照时间：${snapshotTime}   |   第 ${pageNumber} 页 / 共 5 页`, W - 64, 62);
  ctx.textAlign = 'left';

  // Query condition strip
  drawRoundedRect(ctx, 40, 134, W - 80, 44, 8, '#EFF6FF', '#BFDBFE');
  ctx.fillStyle = '#1E3A8A';
  ctx.font = '600 13px "Noto Sans SC", "PingFang SC", sans-serif';
  const truncatedFilter =
    filterSummary.length > 125 ? `${filterSummary.slice(0, 124)}…` : filterSummary;
  ctx.fillText(`当前查询条件：${truncatedFilter}`, 56, 161);
}

export function exportAnalyticsPdfReport(params: {
  snapshotTime: string;
  filter?: AnalyticsGlobalFilter;
  filterSummary: string;
  scopedTeams: NormalizedAnalyticsTeam[];
  funnelTeamsBase: NormalizedAnalyticsTeam[];
  heatData: HeatAnalyticsResult;
}) {
  const { snapshotTime, filter, filterSummary, scopedTeams, funnelTeamsBase, heatData } = params;
  const W = 1680;
  const H = 1188;

  const renderPage = (drawBody: (ctx: CanvasRenderingContext2D) => void, title: string, num: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    drawPdfPageHeader(ctx, W, title, num, snapshotTime, filterSummary);
    drawBody(ctx);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const b64 = dataUrl.split(',')[1];
    return {
      jpegBytes: base64ToUint8Array(b64),
      width: W,
      height: H,
    };
  };

  const submittedBase = funnelTeamsBase.filter((t) => t.isSubmitted);
  const schoolPassedBase = funnelTeamsBase.filter((t) => t.isSchoolPassed);
  const finalistBase = funnelTeamsBase.filter((t) => t.isFinalist);
  const totalPeople = scopedTeams.reduce((acc, t) => acc + t.totalPeople, 0);
  const uniCount = new Set(scopedTeams.map((t) => t.university)).size;
  const passRate =
    submittedBase.length > 0
      ? ((finalistBase.length / submittedBase.length) * 100).toFixed(1)
      : '0.0';

  const portrait = computePortraitMetrics(scopedTeams);

  // Page 1: 综合总览
  const p1 = renderPage((ctx) => {
    const kpis: { label: string; val: string; sub: string; accent: string }[] = [
      {
        label: '累计报名队伍',
        val: `${scopedTeams.length} 支`,
        sub: `已提交 ${submittedBase.length} 支`,
        accent: '#0284C7',
      },
      {
        label: '累计参赛人数',
        val: `${totalPeople} 人`,
        sub: `学生 ${portrait.studentCount} · 教师 ${portrait.advisorCount}`,
        accent: '#0369A1',
      },
      {
        label: '覆盖高校数',
        val: `${uniCount} 所`,
        sub: `覆盖 ${portrait.provinceRanking.length} 个省份`,
        accent: '#16A34A',
      },
      {
        label: '平均入围率',
        val: `${passRate}%`,
        sub: `入围 ${finalistBase.length} / 提交 ${submittedBase.length}`,
        accent: '#D97706',
      },
      {
        label: '网站总访问量',
        val: heatData.totalVisits.toLocaleString(),
        sub: `作品预览 ${heatData.workPreviewCount.toLocaleString()} 次`,
        accent: '#4F46E5',
      },
      {
        label: '赛事总访问量',
        val: heatData.totalCompetitionVisits.toLocaleString(),
        sub: `覆盖 ${heatData.leaderboard.length} 个赛事`,
        accent: '#0284C7',
      },
    ];
    const gap = 14;
    const cardW = (W - 80 - gap * (kpis.length - 1)) / kpis.length;
    kpis.forEach((k, i) => {
      const x = 40 + i * (cardW + gap);
      const y = 200;
      drawRoundedRect(ctx, x, y, cardW, 124, 12, '#FFFFFF', '#E2E8F0');
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
      ctx.fillText(k.label, x + 18, y + 34);
      ctx.fillStyle = k.accent;
      ctx.font = 'bold 26px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillText(k.val, x + 18, y + 76);
      ctx.fillStyle = '#64748B';
      ctx.font = '12px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillText(k.sub, x + 18, y + 106);
    });

    // Funnel card
    drawRoundedRect(ctx, 40, 342, W - 80, 794, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('报名漏斗转化分析（报名提交 → 校审通过 → 最终入围）', 70, 392);

    const stages = [
      { name: '1. 报名提交队伍', count: submittedBase.length, color: '#0284C7' },
      { name: '2. 高校通过 / 晋级初赛队伍', count: schoolPassedBase.length, color: '#4F46E5' },
      { name: '3. 最终入围决赛队伍', count: finalistBase.length, color: '#16A34A' },
    ];
    const maxCnt = Math.max(1, stages[0].count);
    stages.forEach((st, idx) => {
      const y = 450 + idx * 175;
      const ratio = ((st.count / maxCnt) * 100).toFixed(1);
      const barMaxW = 980;
      const barW = Math.max(120, (st.count / maxCnt) * barMaxW);
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 17px "Noto Sans SC", sans-serif';
      ctx.fillText(st.name, 70, y + 26);

      drawRoundedRect(ctx, 70, y + 42, barMaxW, 52, 10, '#F1F5F9');
      drawRoundedRect(ctx, 70, y + 42, barW, 52, 10, st.color);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 22px "JetBrains Mono", sans-serif';
      ctx.fillText(`${st.count} 支  (${ratio}%)`, 1080, y + 76);
    });

    ctx.fillStyle = '#475569';
    ctx.font = '15px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `说明：学生 ${portrait.studentCount} 人、指导教师 ${portrait.advisorCount} 人；覆盖全国 ${portrait.provinceRanking.length} 个省市区。`,
      70,
      1075
    );
  }, '综合总览', 1);

  // Page 2: 报名趋势分析（默认近一年 365 天按日走势）
  const p2 = renderPage((ctx) => {
    const dailyTrend = buildDailyRegistrationTrendSeries(
      scopedTeams,
      filter?.regStartDate,
      filter?.regEndDate
    );
    const hasCustomRegDate = Boolean(filter?.regStartDate || filter?.regEndDate);
    const rangeStart = dailyTrend[0]?.date || '';
    const rangeEnd = dailyTrend[dailyTrend.length - 1]?.date || '';

    drawRoundedRect(ctx, 40, 200, W - 80, 560, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `按日报名队伍数与参赛人数变化趋势（${hasCustomRegDate ? '筛选区间' : '默认近一年 365 天'}：${rangeStart} ~ ${rangeEnd}）`,
      70,
      246
    );

    const chartX = 110;
    const chartY = 290;
    const chartW = W - 200;
    const chartH = 380;
    const maxPeople = Math.max(1, ...dailyTrend.map((d) => Math.max(d.people, d.teams)));

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = chartY + (chartH / 4) * g;
      ctx.beginPath();
      ctx.moveTo(chartX, gy);
      ctx.lineTo(chartX + chartW, gy);
      ctx.stroke();

      const yVal = Math.round(maxPeople * (1 - g / 4));
      ctx.fillStyle = '#94A3B8';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(yVal.toLocaleString(), chartX - 10, gy + 4);
    }
    ctx.textAlign = 'left';

    if (dailyTrend.length > 0) {
      const stepX = dailyTrend.length > 1 ? chartW / (dailyTrend.length - 1) : chartW / 2;

      // People line
      ctx.beginPath();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2.6;
      dailyTrend.forEach((d, idx) => {
        const px = dailyTrend.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        const py = chartY + chartH - (d.people / maxPeople) * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Teams line
      ctx.beginPath();
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 2.2;
      dailyTrend.forEach((d, idx) => {
        const px = dailyTrend.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        const py = chartY + chartH - (d.teams / maxPeople) * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const tickStep = Math.max(1, Math.ceil(dailyTrend.length / 8));
      dailyTrend.forEach((d, idx) => {
        const isLast = idx === dailyTrend.length - 1;
        const shouldDraw =
          dailyTrend.length <= 12 ||
          isLast ||
          (idx % tickStep === 0 && dailyTrend.length - 1 - idx >= Math.ceil(tickStep * 0.55));
        if (!shouldDraw) return;
        const px = dailyTrend.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        ctx.fillStyle = '#64748B';
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.shortLabel, px, chartY + chartH + 26);
      });
      ctx.textAlign = 'left';
    }

    // Legend & table
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(70, 710, 18, 6);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
    ctx.fillText('新增参赛人数', 98, 718);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(230, 710, 18, 6);
    ctx.fillStyle = '#0F172A';
    ctx.fillText('新增报名队伍数', 258, 718);

    const activeDays = dailyTrend.filter((d) => d.teams > 0);
    drawRoundedRect(ctx, 40, 780, W - 80, 360, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 18px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `近期活跃报名日汇总明细（近一年内共 ${activeDays.length} 个活跃报名日，节选最近 8 日）`,
      70,
      822
    );
    if (activeDays.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '14px "Noto Sans SC", sans-serif';
      ctx.fillText('当前统计时间区间内暂无新增报名记录。', 86, 872);
    } else {
      activeDays.slice(-8).forEach((s, idx) => {
        const ry = 860 + idx * 32;
        ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        ctx.fillRect(70, ry - 20, W - 140, 28);
        ctx.fillStyle = '#334155';
        ctx.font = '14px "JetBrains Mono", "Noto Sans SC", sans-serif';
        ctx.fillText(
          `${s.date}      新增队伍：${s.teams} 支      新增人数：${s.people} 人      区间累计队伍：${s.cumTeams} 支`,
          86,
          ry
        );
      });
    }
  }, '报名趋势分析', 2);

  // Page 3: 参赛画像分析
  const p3 = renderPage((ctx) => {
    // Left: TOP10 Universities
    drawRoundedRect(ctx, 40, 200, 790, 940, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('高校参赛规模 TOP15（队伍数 / 参赛人数）', 70, 246);
    const topUnis = portrait.universityRanking.slice(0, 15);
    const maxUniTeams = Math.max(1, ...topUnis.map((u) => u.teams));
    topUnis.forEach((u, idx) => {
      const y = 290 + idx * 54;
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
      ctx.fillText(`${idx + 1}. ${u.university}`, 70, y + 18);
      drawRoundedRect(ctx, 320, y + 4, 330, 20, 6, '#F1F5F9');
      drawRoundedRect(
        ctx,
        320,
        y + 4,
        Math.max(16, (u.teams / maxUniTeams) * 330),
        20,
        6,
        '#0284C7'
      );
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px "JetBrains Mono", sans-serif';
      ctx.fillText(`${u.teams} 队 / ${u.people} 人`, 665, y + 19);
    });

    // Right Top: Education
    drawRoundedRect(ctx, 850, 200, 790, 455, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('参赛人员学历层次分布', 880, 246);
    const eduColors = ['#64748B', '#0284C7', '#4F46E5', '#16A34A'];
    EDUCATION_BUCKETS.forEach((lvl, idx) => {
      const cnt = portrait.eduCounts[lvl];
      const pct = portrait.totalPeople > 0 ? ((cnt / portrait.totalPeople) * 100).toFixed(1) : '0.0';
      const y = 296 + idx * 78;
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 16px "Noto Sans SC", sans-serif';
      ctx.fillText(`${lvl}`, 880, y + 22);
      drawRoundedRect(ctx, 1020, y + 6, 400, 26, 6, '#F1F5F9');
      drawRoundedRect(
        ctx,
        1020,
        y + 6,
        Math.max(12, portrait.totalPeople > 0 ? (cnt / portrait.totalPeople) * 400 : 12),
        26,
        6,
        eduColors[idx]
      );
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 15px "JetBrains Mono", sans-serif';
      ctx.fillText(`${cnt} 人 (${pct}%)`, 1440, y + 24);
    });

    // Right Bottom: Identity + Province top
    drawRoundedRect(ctx, 850, 675, 790, 465, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('角色身份比例与省域TOP8分布', 880, 721);
    const stuPct =
      portrait.totalPeople > 0
        ? ((portrait.studentCount / portrait.totalPeople) * 100).toFixed(1)
        : '0.0';
    const advPct =
      portrait.totalPeople > 0
        ? ((portrait.advisorCount / portrait.totalPeople) * 100).toFixed(1)
        : '0.0';
    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 18px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `学生（队长+队员）：${portrait.studentCount} 人（${stuPct}%）   |   指导教师：${portrait.advisorCount} 人（${advPct}%）`,
      880,
      768
    );

    portrait.provinceRanking.slice(0, 8).forEach((p, idx) => {
      const y = 812 + idx * 38;
      ctx.fillStyle = '#334155';
      ctx.font = '15px "Noto Sans SC", sans-serif';
      ctx.fillText(`${idx + 1}. ${p.province}（${p.divisionName}）`, 880, y);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 15px "JetBrains Mono", sans-serif';
      ctx.fillText(`${p.teams} 队 · ${p.people} 人`, 1360, y);
    });
  }, '参赛画像分析', 3);

  // Page 4: 作品分布分析
  const p4 = renderPage((ctx) => {
    const worksTeams = scopedTeams.filter((t) => t.kind === 'works');
    drawRoundedRect(ctx, 40, 200, W - 80, 940, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('作品赛赛道、各命题方向TOP10与附件存储概览', 70, 246);

    if (worksTeams.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '18px "Noto Sans SC", sans-serif';
      ctx.fillText('当前筛选条件下暂无作品赛队伍数据（若仅筛选防护赛，此处展示防护赛CTF方向分布）。', 70, 320);
      CTF_DIRECTION_KEYS.forEach((k, idx) => {
        const cnt = scopedTeams.reduce((acc, t) => acc + t.ctfDirectionCounts[k], 0);
        const y = 380 + idx * 54;
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 16px "Noto Sans SC", sans-serif';
        ctx.fillText(`CTF 方向 · ${k}：${cnt} 人次`, 70, y);
      });
      return;
    }

    const challengeCnt = worksTeams.filter((t) => t.trackType === '命题挑战赛').length;
    const freeCnt = worksTeams.filter((t) => t.trackType === '自由作品赛').length;
    const attTotals = worksTeams.reduce(
      (acc, t) => {
        acc.docs += t.attachmentsSummary.docsCount;
        acc.video += t.attachmentsSummary.videoCount;
        acc.code += t.attachmentsSummary.codeCount;
        acc.other += t.attachmentsSummary.otherCount;
        acc.bytes += t.attachmentsSummary.totalBytes;
        return acc;
      },
      { docs: 0, video: 0, code: 0, other: 0, bytes: 0 }
    );

    const storageUsagePct = Number(
      ((attTotals.bytes / WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES) * 100).toFixed(1)
    );
    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 17px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `命题挑战赛：${challengeCnt} 队   |   自由作品赛：${freeCnt} 队   |   附件总数：${
        attTotals.docs + attTotals.video + attTotals.code + attTotals.other
      } 个（${formatBytesReadable(attTotals.bytes)} / ${formatBytesReadable(
        WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES
      )}，已占用 ${storageUsagePct}%${storageUsagePct > 60 ? ' ⚠ 超60%预警' : ''}）`,
      70,
      292
    );

    ctx.fillStyle = '#475569';
    ctx.font = '15px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `附件类型明细：技术方案文档 ${attTotals.docs} 份 · 演示视频 ${attTotals.video} 部 · 代码包 ${attTotals.code} 个 · 其他材料 ${attTotals.other} 份`,
      70,
      328
    );

    const dirStats = new Map<string, number>();
    worksTeams.forEach((t) => {
      const key = t.trackType === '自由作品赛' ? '自由作品赛' : t.trackLabel;
      dirStats.set(key, (dirStats.get(key) || 0) + 1);
    });
    const sortedDirs = Array.from(dirStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const maxDir = Math.max(1, ...sortedDirs.map((d) => d[1]));

    sortedDirs.forEach(([dir, cnt], idx) => {
      const y = 385 + idx * 68;
      const share = worksTeams.length > 0 ? ((cnt / worksTeams.length) * 100).toFixed(1) : '0.0';
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 16px "Noto Sans SC", sans-serif';
      ctx.fillText(`${idx + 1}. ${dir}`, 70, y + 22);
      drawRoundedRect(ctx, 430, y + 6, 760, 26, 6, '#F1F5F9');
      drawRoundedRect(
        ctx,
        430,
        y + 6,
        Math.max(18, (cnt / maxDir) * 760),
        26,
        6,
        '#4F46E5'
      );
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 15px "JetBrains Mono", sans-serif';
      ctx.fillText(`${cnt} 件（占比 ${share}%）`, 1210, y + 24);
    });
  }, '作品分布分析', 4);

  // Page 5: 赛事热度分析（汇总指标 + 赛事访问量趋势分析 + 全量赛事热度排行榜）
  const p5 = renderPage((ctx) => {
    const visitModeLabelMap = {
      default_365: '默认近一年 365 天',
      reg_range: '报名时间范围',
      comp_range: '比赛时间范围',
      union_range: '报名与比赛时间并集',
    };
    const visitModeLabel = visitModeLabelMap[heatData.trendRangeMode];

    // 1. Top visit summary card
    drawRoundedRect(ctx, 40, 196, W - 80, 86, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 17px "Noto Sans SC", sans-serif';
    ctx.fillText('赛事与网站访问量汇总指标（全量口径）', 70, 228);
    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 20px "JetBrains Mono", "Noto Sans SC", sans-serif';
    ctx.fillText(
      `网站总访问量：${heatData.totalVisits.toLocaleString()}   |   赛事总访问量：${heatData.totalCompetitionVisits.toLocaleString()}（覆盖 ${heatData.leaderboard.length} 个赛事）   |   往届优秀作品预览：${heatData.workPreviewCount.toLocaleString()} 次`,
      70,
      264
    );

    // 2. Middle daily competition detail-page visit trend chart
    drawRoundedRect(ctx, 40, 298, W - 80, 304, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `赛事访问量趋势分析（按日 · ${visitModeLabel}：${heatData.trendRangeLabel}）`,
      70,
      336
    );

    const chartX = 110;
    const chartY = 358;
    const chartW = W - 180;
    const chartH = 196;
    const visitPoints = heatData.trendPoints;
    const maxVisit = Math.max(1, ...visitPoints.map((p) => p.visits));

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = chartY + (chartH / 4) * g;
      ctx.beginPath();
      ctx.moveTo(chartX, gy);
      ctx.lineTo(chartX + chartW, gy);
      ctx.stroke();

      const yVal = Math.round(maxVisit * (1 - g / 4));
      ctx.fillStyle = '#94A3B8';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(yVal.toLocaleString(), chartX - 10, gy + 4);
    }
    ctx.textAlign = 'left';

    if (visitPoints.length > 0) {
      const stepX = visitPoints.length > 1 ? chartW / (visitPoints.length - 1) : chartW / 2;
      ctx.beginPath();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2.4;
      visitPoints.forEach((p, idx) => {
        const px = visitPoints.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        const py = chartY + chartH - (p.visits / maxVisit) * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const tickStep = Math.max(1, Math.ceil(visitPoints.length / 8));
      visitPoints.forEach((p, idx) => {
        const isLast = idx === visitPoints.length - 1;
        const shouldDraw =
          visitPoints.length <= 12 ||
          isLast ||
          (idx % tickStep === 0 && visitPoints.length - 1 - idx >= Math.ceil(tickStep * 0.55));
        if (!shouldDraw) return;
        const px = visitPoints.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        ctx.fillStyle = '#64748B';
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, px, chartY + chartH + 24);
      });
      ctx.textAlign = 'left';
    }

    // 3. Leaderboard (full-volume)
    drawRoundedRect(ctx, 40, 618, W - 80, 524, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px "Noto Sans SC", sans-serif';
    ctx.fillText('赛事热度排行榜（全量口径 · 按赛事访问量排行：赛事访问量 / 已报名队伍 / 报名转化率）', 70, 658);

    heatData.leaderboard.slice(0, 10).forEach((row, idx) => {
      const y = 706 + idx * 42;
      ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(68, y - 22, W - 136, 34);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
      const titleStr = row.title.length > 38 ? `${row.title.slice(0, 37)}…` : row.title;
      ctx.fillText(`${idx + 1}. [${row.category}] ${titleStr}`, 84, y);
      ctx.font = '14px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#0284C7';
      ctx.fillText(
        `赛事访问量:${row.detailVisits.toLocaleString()}   已报名队伍:${row.submittedTeams}支   报名转化率:${row.conversionRate}%`,
        940,
        y
      );
    });
  }, '赛事热度分析', 5);

  const pdfBlob = buildMultiPagePdfFromJpegs([p1, p2, p3, p4, p5]);
  triggerBlobDownload(pdfBlob, `长城杯平台数据分析报告_${snapshotTime.slice(0, 10)}.pdf`);
}
