import * as XLSX from 'xlsx';
import {
  type AnalyticsGlobalFilter,
  type HeatAnalyticsResult,
  type NormalizedAnalyticsTeam,
  CTF_DIRECTION_KEYS,
  EDUCATION_BUCKETS,
  buildCumulativeTrendPoints,
  computePortraitMetrics,
  formatBytesReadable,
} from './analyticsEngine';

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
  return `赛事类别：${catLabel} | 具体赛事：${compLabel} | 赛道：${trackLabel} | 地区：${regionLabel} | 报名时间：${regTimeLabel} | 比赛时间：${compTimeLabel} | 状态口径：${statusLabel}`;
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

  // Sheet 1: 统一查询口径与汇总指标
  const metaSheetRows: (string | number)[][] = [
    ['项目', '内容'],
    ['导出范围', '数据分析全量汇总（综合总览 / 报名趋势 / 参赛画像 / 作品分布 / 赛事热度）'],
    ['快照时间', snapshotTime],
    ['当前查询条件', filterSummary],
    ['当前口径队伍数', scopedTeams.length],
    ['当前口径参赛总人数', totalPeople],
    ['覆盖高校数', uniCount],
    ['平均入围率', `${passRate}%`],
    ['网站总访问量', heatData.totalVisits],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(metaSheetRows), '查询口径与快照');

  // Sheet 2: 报名漏斗转化
  const funnelRows = [
    ['转化阶段', '队伍数量', '占报名提交比例', '说明'],
    ['1. 报名提交', submittedBase.length, '100.0%', '全部已正式提交审核的参赛队伍'],
    [
      '2. 校审/初审通过',
      schoolPassedBase.length,
      `${submittedBase.length > 0 ? ((schoolPassedBase.length / submittedBase.length) * 100).toFixed(1) : '0.0'}%`,
      '通过高校资格审核进入校内选拔/初赛池',
    ],
    [
      '3. 最终入围',
      finalistBase.length,
      `${submittedBase.length > 0 ? ((finalistBase.length / submittedBase.length) * 100).toFixed(1) : '0.0'}%`,
      '防护赛终审通过 / 作品赛晋级决赛队伍',
    ],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(funnelRows), '报名漏斗转化');

  // Sheet 3: 报名趋势明细
  const dateStats = new Map<string, { teams: number; people: number; finalist: number }>();
  scopedTeams.forEach((t) => {
    const entry = dateStats.get(t.submittedDate) || { teams: 0, people: 0, finalist: 0 };
    entry.teams += 1;
    entry.people += t.totalPeople;
    if (t.isFinalist) entry.finalist += 1;
    dateStats.set(t.submittedDate, entry);
  });
  const sortedDates = Array.from(dateStats.keys()).sort((a, b) => a.localeCompare(b));
  let cumTeams = 0;
  let cumPeople = 0;
  const trendRows = [
    ['日期', '新增报名队伍数', '新增参赛人数', '其中最终入围队伍数', '累计队伍数', '累计参赛人数'],
    ...sortedDates.map((d) => {
      const s = dateStats.get(d)!;
      cumTeams += s.teams;
      cumPeople += s.people;
      return [d, s.teams, s.people, s.finalist, cumTeams, cumPeople];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(trendRows), '报名趋势明细');

  // Sheet 4-6: 参赛画像（地区、高校TOP20、学历与角色）
  const portrait = computePortraitMetrics(scopedTeams);
  const provRows = [
    ['省份', '所属赛区', '队伍数', '参赛总人数'],
    ...portrait.provinceRanking.map((p) => [p.province, p.divisionName, p.teams, p.people]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(provRows), '地区分布统计');

  const uniRows = [
    ['排名', '所属高校', '省份', '队伍数', '参赛总人数'],
    ...portrait.universityRanking.slice(0, 20).map((u, idx) => [
      idx + 1,
      u.university,
      u.province,
      u.teams,
      u.people,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(uniRows), '高校排名TOP20');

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
      '学生',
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
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(eduRows), '学历与角色画像');

  // Sheet 7: 作品赛道与附件分布（含作品赛时输出）
  const worksTeams = scopedTeams.filter((t) => t.kind === 'works');
  if (worksTeams.length > 0) {
    const dirStats = new Map<string, { track: string; total: number; finalist: number; docs: number; video: number; code: number; other: number; bytes: number }>();
    worksTeams.forEach((t) => {
      const key = t.trackLabel;
      const cur = dirStats.get(key) || {
        track: t.trackType,
        total: 0,
        finalist: 0,
        docs: 0,
        video: 0,
        code: 0,
        other: 0,
        bytes: 0,
      };
      cur.total += 1;
      if (t.isFinalist) cur.finalist += 1;
      cur.docs += t.attachmentsSummary.docsCount;
      cur.video += t.attachmentsSummary.videoCount;
      cur.code += t.attachmentsSummary.codeCount;
      cur.other += t.attachmentsSummary.otherCount;
      cur.bytes += t.attachmentsSummary.totalBytes;
      dirStats.set(key, cur);
    });
    const distRows = [
      ['赛道类型', '命题方向/赛道', '作品队伍数', '入围决赛数', '晋级率', '文档数', '视频数', '代码包数', '其他材料数', '附件存储占用'],
      ...Array.from(dirStats.entries()).map(([dir, v]) => [
        v.track,
        dir,
        v.total,
        v.finalist,
        `${v.total > 0 ? ((v.finalist / v.total) * 100).toFixed(1) : '0.0'}%`,
        v.docs,
        v.video,
        v.code,
        v.other,
        formatBytesReadable(v.bytes),
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(distRows), '作品赛道与附件分布');
  }

  // Sheet 8-9: 赛事热度排行榜 & 访问量趋势
  const heatRows = [
    ['排名', '赛事名称', '赛制类别', '详情页访问量', '已提交队伍', '报名转化率(%)', '综合热度指数'],
    ...heatData.leaderboard.map((r, i) => [
      i + 1,
      r.title,
      r.category,
      r.detailVisits,
      r.submittedTeams,
      `${r.conversionRate}%`,
      r.heatIndex,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(heatRows), '赛事热度排行榜');

  const visitTrendRows = [
    ['时段', '访问量'],
    ...heatData.trendPoints.map((p) => [p.label, p.visits]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(visitTrendRows), '访问量趋势统计');

  // Sheet 10: 队伍明细（含状态区分）
  const ledgerRows = [
    ['队伍ID', '赛制', '赛事名称', '队伍名称', '所属高校', '赛区', '省份', '赛道/方向', '当前状态（明确区分）', '队员数', '指导教师数', '报名时间'],
    ...scopedTeams.map((t) => [
      t.id,
      t.kind === 'defense' ? '防护赛' : '作品赛',
      t.competitionTitle,
      t.teamName,
      t.university,
      t.divisionName,
      t.province,
      t.trackLabel,
      t.statusLabel,
      t.contestantsCount,
      t.advisorsCount,
      t.submittedAt,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ledgerRows), '队伍明细（含状态区分）');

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
  filterSummary: string;
  scopedTeams: NormalizedAnalyticsTeam[];
  funnelTeamsBase: NormalizedAnalyticsTeam[];
  heatData: HeatAnalyticsResult;
}) {
  const { snapshotTime, filterSummary, scopedTeams, funnelTeamsBase, heatData } = params;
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
    const kpis = [
      { label: '累计报名队伍', val: `${scopedTeams.length} 支`, accent: '#0284C7' },
      { label: '累计参赛人数', val: `${totalPeople} 人`, accent: '#0369A1' },
      { label: '覆盖高校数', val: `${uniCount} 所`, accent: '#16A34A' },
      { label: '平均入围率', val: `${passRate}%`, accent: '#D97706' },
      { label: '网站总访问量', val: heatData.totalVisits.toLocaleString(), accent: '#4F46E5' },
    ];
    const cardW = (W - 80 - 16 * 4) / 5;
    kpis.forEach((k, i) => {
      const x = 40 + i * (cardW + 16);
      const y = 200;
      drawRoundedRect(ctx, x, y, cardW, 118, 12, '#FFFFFF', '#E2E8F0');
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 15px "Noto Sans SC", sans-serif';
      ctx.fillText(k.label, x + 20, y + 38);
      ctx.fillStyle = k.accent;
      ctx.font = 'bold 30px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillText(k.val, x + 20, y + 86);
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

  // Page 2: 报名趋势分析
  const p2 = renderPage((ctx) => {
    const dateMap = new Map<string, { teams: number; people: number }>();
    scopedTeams.forEach((t) => {
      const e = dateMap.get(t.submittedDate) || { teams: 0, people: 0 };
      e.teams += 1;
      e.people += t.totalPeople;
      dateMap.set(t.submittedDate, e);
    });
    const dates = Array.from(dateMap.keys()).sort((a, b) => a.localeCompare(b));
    drawRoundedRect(ctx, 40, 200, W - 80, 560, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('按日报名队伍数与参赛人数变化趋势', 70, 246);

    const chartX = 110;
    const chartY = 290;
    const chartW = W - 200;
    const chartH = 380;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = chartY + (chartH / 4) * g;
      ctx.beginPath();
      ctx.moveTo(chartX, gy);
      ctx.lineTo(chartX + chartW, gy);
      ctx.stroke();
    }

    if (dates.length > 0) {
      const maxPeople = Math.max(1, ...dates.map((d) => dateMap.get(d)!.people));
      const stepX = dates.length > 1 ? chartW / (dates.length - 1) : chartW / 2;

      // People line
      ctx.beginPath();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 3.5;
      dates.forEach((d, idx) => {
        const px = dates.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        const py = chartY + chartH - (dateMap.get(d)!.people / maxPeople) * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Teams line
      ctx.beginPath();
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 3;
      dates.forEach((d, idx) => {
        const px = dates.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        const py = chartY + chartH - (dateMap.get(d)!.teams / maxPeople) * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      dates.forEach((d, idx) => {
        if (dates.length > 12 && idx % Math.ceil(dates.length / 10) !== 0 && idx !== dates.length - 1) {
          return;
        }
        const px = dates.length > 1 ? chartX + idx * stepX : chartX + chartW / 2;
        ctx.fillStyle = '#64748B';
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.slice(5), px, chartY + chartH + 26);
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

    drawRoundedRect(ctx, 40, 780, W - 80, 360, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 18px "Noto Sans SC", sans-serif';
    ctx.fillText('近期日度报名汇总明细（节选前 8 日）', 70, 822);
    dates.slice(-8).forEach((d, idx) => {
      const s = dateMap.get(d)!;
      const ry = 860 + idx * 32;
      ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(70, ry - 20, W - 140, 28);
      ctx.fillStyle = '#334155';
      ctx.font = '14px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillText(`${d}      新增队伍：${s.teams} 支      新增人数：${s.people} 人`, 86, ry);
    });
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
    ctx.fillText('作品赛赛道、命题方向、晋级率与附件存储概览', 70, 246);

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

    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 17px "Noto Sans SC", sans-serif';
    ctx.fillText(
      `命题挑战赛：${challengeCnt} 队   |   自由作品赛：${freeCnt} 队   |   附件总数：${
        attTotals.docs + attTotals.video + attTotals.code + attTotals.other
      } 个（总大小：${formatBytesReadable(attTotals.bytes)}）`,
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

    const dirStats = new Map<string, { total: number; finalist: number }>();
    worksTeams.forEach((t) => {
      const cur = dirStats.get(t.trackLabel) || { total: 0, finalist: 0 };
      cur.total += 1;
      if (t.isFinalist) cur.finalist += 1;
      dirStats.set(t.trackLabel, cur);
    });
    const sortedDirs = Array.from(dirStats.entries()).sort((a, b) => b[1].total - a[1].total);
    const maxDir = Math.max(1, ...sortedDirs.map((d) => d[1].total));

    sortedDirs.slice(0, 10).forEach(([dir, st], idx) => {
      const y = 385 + idx * 68;
      const rate = st.total > 0 ? ((st.finalist / st.total) * 100).toFixed(1) : '0.0';
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 16px "Noto Sans SC", sans-serif';
      ctx.fillText(dir, 70, y + 22);
      drawRoundedRect(ctx, 430, y + 6, 720, 26, 6, '#F1F5F9');
      drawRoundedRect(
        ctx,
        430,
        y + 6,
        Math.max(18, (st.total / maxDir) * 720),
        26,
        6,
        '#4F46E5'
      );
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 15px "JetBrains Mono", sans-serif';
      ctx.fillText(`${st.total} 队（决赛入围 ${st.finalist} 队 · 晋级率 ${rate}%）`, 1170, y + 24);
    });
  }, '作品分布分析', 4);

  // Page 5: 赛事热度分析
  const p5 = renderPage((ctx) => {
    // Top visit summary card
    drawRoundedRect(ctx, 40, 200, W - 80, 110, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 18px "Noto Sans SC", sans-serif';
    ctx.fillText('平台访问量汇总指标', 70, 240);
    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 24px "JetBrains Mono", "Noto Sans SC", sans-serif';
    ctx.fillText(
      `平台总访问量：${heatData.totalVisits.toLocaleString()}   |   往届优秀作品预览：${heatData.workPreviewCount.toLocaleString()} 次`,
      70,
      284
    );

    // Leaderboard
    drawRoundedRect(ctx, 40, 330, W - 80, 810, 14, '#FFFFFF', '#E2E8F0');
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
    ctx.fillText('赛事热度排行榜（详情页访问量 / 已提交队伍 / 报名转化率 / 综合热度）', 70, 378);

    heatData.leaderboard.slice(0, 14).forEach((row, idx) => {
      const y = 432 + idx * 48;
      ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(68, y - 24, W - 136, 40);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px "Noto Sans SC", sans-serif';
      const titleStr = row.title.length > 36 ? `${row.title.slice(0, 35)}…` : row.title;
      ctx.fillText(`${idx + 1}. [${row.category}] ${titleStr}`, 84, y);
      ctx.font = '14px "JetBrains Mono", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#0284C7';
      ctx.fillText(
        `访问量:${row.detailVisits.toLocaleString()}   提交:${row.submittedTeams}队   转化:${row.conversionRate}%   热度:${row.heatIndex.toLocaleString()}`,
        880,
        y
      );
    });
  }, '赛事热度分析', 5);

  const pdfBlob = buildMultiPagePdfFromJpegs([p1, p2, p3, p4, p5]);
  triggerBlobDownload(pdfBlob, `长城杯平台数据分析报告_${snapshotTime.slice(0, 10)}.pdf`);
}
