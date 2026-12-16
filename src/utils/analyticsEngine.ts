import {
  type CompetitionCatalogItem,
  type DivisionRecord,
  INITIAL_DIVISIONS,
  UNIVERSITY_FALLBACK_LOCATION_MAP,
  resolveUniversityLocationAndDivision,
} from '../data/competitionData';
import type {
  CaptainTeamRecord,
  CtfRoleType,
  PlatformDirectoryUser,
} from '../components/TeamRegistrationSystem';
import type { WorksTeamRecord } from '../data/worksCompetitionData';
import type {
  InstitutionRecord,
  ManagedMomentItem,
  ManagedNewsItem,
  ManagedNoticeItem,
} from '../components/InstitutionAndContentManagement';
import type { ExcellentWorkItem } from '../data/excellentWorksData';
import type { AuditLogEntry } from '../components/AuthAndUserCenter';

export type EducationBucket = '专科' | '本科' | '硕士' | '博士及以上';
export type CtfDirectionKey = 'Web' | 'Pwn' | 'Reverse' | 'Crypto' | 'Misc' | '取证';
export type AnalyticsStatusScope = 'all_submitted' | 'school_passed' | 'finalist';
export type AnalyticsTabKey =
  | 'overview'
  | 'trend'
  | 'portrait'
  | 'works_dist'
  | 'heat';

export const CTF_DIRECTION_KEYS: CtfDirectionKey[] = [
  'Web',
  'Pwn',
  'Reverse',
  'Crypto',
  'Misc',
  '取证',
];

export const EDUCATION_BUCKETS: EducationBucket[] = [
  '专科',
  '本科',
  '硕士',
  '博士及以上',
];

export interface NormalizedPersonItem {
  name: string;
  role: '学生' | '指导教师';
  identityLabel: '队长' | '队员' | '指导教师';
  educationLevel: EducationBucket;
  ctfRoles: CtfDirectionKey[];
}

export interface AttachmentSlotSummary {
  docsCount: number;
  docsBytes: number;
  videoCount: number;
  videoBytes: number;
  codeCount: number;
  codeBytes: number;
  otherCount: number;
  otherBytes: number;
  totalCount: number;
  totalBytes: number;
}

export interface NormalizedAnalyticsTeam {
  id: string;
  kind: 'defense' | 'works';
  competitionId: string;
  competitionTitle: string;
  compStartDate: string;
  compEndDate: string;
  teamName: string;
  university: string;
  divisionName: string;
  province: string;
  city: string;
  trackType: '防护赛' | '命题挑战赛' | '自由作品赛';
  trackLabel: string;
  propositionDirection: string;
  statusRaw: string;
  statusLabel: string;
  isSubmitted: boolean;
  isSchoolPassed: boolean;
  isFinalist: boolean;
  submittedAt: string;
  submittedDate: string;
  finalizedAt: string;
  finalizedDate: string;
  contestantsCount: number;
  advisorsCount: number;
  totalPeople: number;
  people: NormalizedPersonItem[];
  ctfDirectionCounts: Record<CtfDirectionKey, number>;
  attachmentsSummary: AttachmentSlotSummary;
}

export interface RegionSelection {
  divisions: string[];
  provinces: string[];
  cities: string[];
}

export interface AnalyticsGlobalFilter {
  category: 'all' | '防护赛' | '作品赛';
  competitionIds: string[];
  trackFilter: string; // 'all' | '自由作品赛' | propositionDirection
  region: RegionSelection;
  regStartDate: string;
  regEndDate: string;
  compStartDate: string;
  compEndDate: string;
  statusScope: AnalyticsStatusScope;
}

export interface RegionHierarchyDivision {
  divisionName: string;
  provinces: {
    province: string;
    cities: string[];
  }[];
}

export interface HeatLeaderboardRow {
  competitionId: string;
  title: string;
  category: '防护赛' | '作品赛';
  detailVisits: number;
  submittedTeams: number;
  finalistTeams: number;
  conversionRate: number;
  heatIndex: number;
}

export interface HeatAnalyticsResult {
  totalVisits: number;
  workPreviewCount: number;
  trendPoints: {
    label: string;
    visits: number;
  }[];
  leaderboard: HeatLeaderboardRow[];
}

export function formatSnapshotDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatBytesReadable(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function normalizeDatePart(dt?: string): string {
  if (!dt) return '';
  const m = dt.match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

function stableHash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function mapCtfRoleToKey(role: CtfRoleType): CtfDirectionKey | null {
  switch (role) {
    case 'Web手':
      return 'Web';
    case 'Pwn手':
      return 'Pwn';
    case '逆向手':
      return 'Reverse';
    case '密码学手':
      return 'Crypto';
    case '杂项手':
      return 'Misc';
    case '取证手':
      return '取证';
    default:
      return null;
  }
}

function resolveEducationBucket(params: {
  name: string;
  phone?: string;
  email?: string;
  university: string;
  isAdvisor: boolean;
  platformUsers: PlatformDirectoryUser[];
  institutions: InstitutionRecord[];
}): EducationBucket {
  const cleanName = (params.name || '').replace(/（.*?）/g, '').trim();
  const matchedUser = params.platformUsers.find(
    (u) =>
      !u.isDeleted &&
      ((params.phone && u.phone === params.phone) ||
        (params.email && u.email?.toLowerCase() === params.email.toLowerCase()) ||
        u.realName === cleanName ||
        u.name.replace(/（.*?）/g, '').trim() === cleanName)
  );
  if (matchedUser?.educationLevel) {
    if (matchedUser.educationLevel === '专科') return '专科';
    if (matchedUser.educationLevel === '本科') return '本科';
    if (matchedUser.educationLevel === '硕士') return '硕士';
    if (matchedUser.educationLevel === '博士及以上') return '博士及以上';
  }
  if (params.isAdvisor) {
    return params.name.includes('副教授') && !params.name.includes('教授') ? '硕士' : '博士及以上';
  }
  const inst = params.institutions.find((i) => i.name === params.university);
  if (inst?.level === '专科') return '专科';
  if (params.name.includes('博')) return '博士及以上';
  if (params.name.includes('硕')) return '硕士';

  // Realistic deterministic academic tier fallback based on member identity hash
  const bucket = stableHash(`${params.university}-${cleanName}`) % 20;
  if (bucket <= 1) return '专科'; // ~10%
  if (bucket <= 12) return '本科'; // ~55%
  if (bucket <= 17) return '硕士'; // ~25%
  return '博士及以上'; // ~10%
}

function createEmptyCtfCounts(): Record<CtfDirectionKey, number> {
  return {
    Web: 0,
    Pwn: 0,
    Reverse: 0,
    Crypto: 0,
    Misc: 0,
    取证: 0,
  };
}

function createEmptyAttachmentSummary(): AttachmentSlotSummary {
  return {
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
  };
}

export function normalizeAllAnalyticsTeams(params: {
  competitions: CompetitionCatalogItem[];
  captainTeams: CaptainTeamRecord[];
  worksTeams: WorksTeamRecord[];
  institutions: InstitutionRecord[];
  divisions: DivisionRecord[];
  platformUsers: PlatformDirectoryUser[];
}): NormalizedAnalyticsTeam[] {
  const { competitions, captainTeams, worksTeams, institutions, divisions, platformUsers } = params;
  const compMap = new Map<string, CompetitionCatalogItem>();
  competitions.forEach((c) => compMap.set(c.id, c));

  const results: NormalizedAnalyticsTeam[] = [];

  captainTeams.forEach((team) => {
    const comp = compMap.get(team.competitionId);
    const loc = resolveUniversityLocationAndDivision(team.university, institutions, divisions);
    const isSubmitted = team.status !== 'draft' && team.status !== 'inviting';
    const isSchoolPassed =
      team.schoolAuditStatus === 'approved' ||
      team.status === 'approved' ||
      team.advancementStatus === 'wait_school_match' ||
      team.advancementStatus === 'pending_secretariat' ||
      team.advancementStatus === 'secretariat_rejected' ||
      team.advancementStatus === 'advanced';
    const isFinalist = team.status === 'approved';

    const ctfCounts = createEmptyCtfCounts();
    const people: NormalizedPersonItem[] = [];

    const capCtfKeys = (team.captainCtfRoles || [])
      .map(mapCtfRoleToKey)
      .filter((k): k is CtfDirectionKey => Boolean(k));
    const effectiveCapKeys: CtfDirectionKey[] =
      capCtfKeys.length > 0 ? capCtfKeys : ['Web'];
    effectiveCapKeys.forEach((k) => {
      ctfCounts[k] += 1;
    });
    people.push({
      name: team.captainName,
      role: '学生',
      identityLabel: '队长',
      educationLevel: resolveEducationBucket({
        name: team.captainName,
        phone: team.captainPhone,
        email: team.captainEmail,
        university: team.university,
        isAdvisor: false,
        platformUsers,
        institutions,
      }),
      ctfRoles: effectiveCapKeys,
    });

    const activeMembers = isSubmitted
      ? team.members.filter((m) => m.confirmStatus === 'accepted')
      : team.members;
    activeMembers.forEach((m, idx) => {
      const mKeys = (m.ctfRoles || [])
        .map(mapCtfRoleToKey)
        .filter((k): k is CtfDirectionKey => Boolean(k));
      const fallbackRole = CTF_DIRECTION_KEYS[(stableHash(m.id || m.name) + idx) % CTF_DIRECTION_KEYS.length];
      const effectiveKeys = mKeys.length > 0 ? mKeys : [fallbackRole];
      effectiveKeys.forEach((k) => {
        ctfCounts[k] += 1;
      });
      people.push({
        name: m.name,
        role: '学生',
        identityLabel: '队员',
        educationLevel: resolveEducationBucket({
          name: m.name,
          phone: m.phone,
          email: m.email,
          university: m.university || team.university,
          isAdvisor: false,
          platformUsers,
          institutions,
        }),
        ctfRoles: effectiveKeys,
      });
    });

    const activeAdvisors = isSubmitted
      ? team.advisors.filter((a) => a.confirmStatus === 'accepted')
      : team.advisors;
    activeAdvisors.forEach((a) => {
      people.push({
        name: a.name,
        role: '指导教师',
        identityLabel: '指导教师',
        educationLevel: resolveEducationBucket({
          name: a.name,
          phone: a.phone,
          email: a.email,
          university: a.university || team.university,
          isAdvisor: true,
          platformUsers,
          institutions,
        }),
        ctfRoles: [],
      });
    });

    const submittedAt = team.createdAt.length === 16 ? `${team.createdAt}:00` : team.createdAt;
    const finalizedAt =
      team.secretariatAuditedAt ||
      team.approvedSnapshot?.approvedAt ||
      (team.updatedAt.length === 16 ? `${team.updatedAt}:00` : team.updatedAt);

    let statusLabel = '待审核';
    if (isFinalist) statusLabel = '报名成功（已入围）';
    else if (team.advancementStatus === 'pending_secretariat') statusLabel = '待秘书处终审';
    else if (team.advancementStatus === 'secretariat_rejected') statusLabel = '秘书处驳回';
    else if (team.advancementStatus === 'not_advanced') statusLabel = '止步校赛';
    else if (team.schoolAuditStatus === 'approved') statusLabel = '高校已通过';
    else if (team.schoolAuditStatus === 'rejected') statusLabel = '高校审核驳回';
    else if (team.status === 'inviting') statusLabel = '邀请中';
    else if (team.status === 'draft') statusLabel = '组建中';

    results.push({
      id: team.id,
      kind: 'defense',
      competitionId: team.competitionId,
      competitionTitle: comp?.title || team.competitionTitle,
      compStartDate: comp?.startDate || '2026-10-15 09:00:00',
      compEndDate: comp?.endDate || '2026-12-20 18:00:00',
      teamName: team.teamName,
      university: team.university,
      divisionName: loc.divisionName,
      province: loc.province,
      city: loc.city,
      trackType: '防护赛',
      trackLabel: team.subTrackName || '防护赛主赛道',
      propositionDirection: '',
      statusRaw: team.status,
      statusLabel,
      isSubmitted,
      isSchoolPassed,
      isFinalist,
      submittedAt,
      submittedDate: normalizeDatePart(submittedAt) || '2026-10-20',
      finalizedAt,
      finalizedDate: normalizeDatePart(finalizedAt) || '2026-10-25',
      contestantsCount: 1 + activeMembers.length,
      advisorsCount: activeAdvisors.length,
      totalPeople: 1 + activeMembers.length + activeAdvisors.length,
      people,
      ctfDirectionCounts: ctfCounts,
      attachmentsSummary: createEmptyAttachmentSummary(),
    });
  });

  worksTeams.forEach((team) => {
    if (team.status === 'disbanded') return;
    const comp = compMap.get(team.competitionId);
    const loc = resolveUniversityLocationAndDivision(team.university, institutions, divisions);
    const isSubmitted = team.status !== 'draft' && team.status !== 'inviting';
    const isSchoolPassed =
      team.status === 'school_reviewing' ||
      team.status === 'pending_promotion' ||
      team.status === 'not_promoted_prelim' ||
      team.status === 'prelim_reviewing' ||
      team.status === 'finalist' ||
      team.status === 'eliminated';
    const isFinalist = team.status === 'finalist';

    const studentMembers = team.members.filter(
      (m) => m.role === 'member' && (!isSubmitted || m.confirmStatus === 'accepted')
    );
    const advisorMembers = team.members.filter(
      (m) => m.role === 'advisor' && (!isSubmitted || m.confirmStatus === 'accepted')
    );

    const people: NormalizedPersonItem[] = [
      {
        name: team.captainName,
        role: '学生',
        identityLabel: '队长',
        educationLevel: resolveEducationBucket({
          name: team.captainName,
          phone: team.captainPhone,
          email: team.captainEmail,
          university: team.university,
          isAdvisor: false,
          platformUsers,
          institutions,
        }),
        ctfRoles: [],
      },
      ...studentMembers.map((m) => ({
        name: m.name,
        role: '学生' as const,
        identityLabel: '队员' as const,
        educationLevel: resolveEducationBucket({
          name: m.name,
          phone: m.phone,
          email: m.email,
          university: m.university || team.university,
          isAdvisor: false,
          platformUsers,
          institutions,
        }),
        ctfRoles: [],
      })),
      ...advisorMembers.map((a) => ({
        name: a.name,
        role: '指导教师' as const,
        identityLabel: '指导教师' as const,
        educationLevel: resolveEducationBucket({
          name: a.name,
          phone: a.phone,
          email: a.email,
          university: a.university || team.university,
          isAdvisor: true,
          platformUsers,
          institutions,
        }),
        ctfRoles: [],
      })),
    ];

    const attSummary = createEmptyAttachmentSummary();
    [...(team.attachments || []), ...(team.finalSupplementAttachments || [])].forEach((att) => {
      attSummary.totalCount += 1;
      attSummary.totalBytes += att.sizeBytes || 0;
      if (att.slot === 'techDoc') {
        attSummary.docsCount += 1;
        attSummary.docsBytes += att.sizeBytes || 0;
      } else if (att.slot === 'demoVideo') {
        attSummary.videoCount += 1;
        attSummary.videoBytes += att.sizeBytes || 0;
      } else if (att.slot === 'codePackage') {
        attSummary.codeCount += 1;
        attSummary.codeBytes += att.sizeBytes || 0;
      } else {
        attSummary.otherCount += 1;
        attSummary.otherBytes += att.sizeBytes || 0;
      }
    });

    const submittedAt = team.submittedAt || team.createdAt;
    const finalizedAt = team.secretariatAuditedAt || team.updatedAt;
    const propDir =
      team.trackType === '自由作品赛' ? '自由作品赛' : team.propositionDirection || '未指定方向';

    const statusLabels: Record<string, string> = {
      draft: '组建中',
      inviting: '邀请中',
      pending_review: '已提交待审',
      school_reviewing: '校内评审中',
      rejected: '资格审核驳回',
      pending_promotion: '待秘书处复核',
      not_promoted_prelim: '未晋级初赛',
      prelim_reviewing: '初赛评审中',
      finalist: '已晋级决赛',
      eliminated: '止步初赛',
    };

    results.push({
      id: team.id,
      kind: 'works',
      competitionId: team.competitionId,
      competitionTitle: comp?.title || team.competitionTitle,
      compStartDate: comp?.startDate || '2026-10-15 09:00:00',
      compEndDate: comp?.endDate || '2026-12-28 18:00:00',
      teamName: team.teamName,
      university: team.university,
      divisionName: loc.divisionName,
      province: loc.province,
      city: loc.city,
      trackType: team.trackType,
      trackLabel: propDir,
      propositionDirection: propDir,
      statusRaw: team.status,
      statusLabel: statusLabels[team.status] || team.status,
      isSubmitted,
      isSchoolPassed,
      isFinalist,
      submittedAt,
      submittedDate: normalizeDatePart(submittedAt) || '2026-10-25',
      finalizedAt,
      finalizedDate: normalizeDatePart(finalizedAt) || '2026-11-12',
      contestantsCount: 1 + studentMembers.length,
      advisorsCount: advisorMembers.length,
      totalPeople: 1 + studentMembers.length + advisorMembers.length,
      people,
      ctfDirectionCounts: createEmptyCtfCounts(),
      attachmentsSummary: attSummary,
    });
  });

  return results;
}

export function buildRegionHierarchy(
  divisions: DivisionRecord[] = INITIAL_DIVISIONS,
  institutions: InstitutionRecord[] = [],
  teams: NormalizedAnalyticsTeam[] = []
): RegionHierarchyDivision[] {
  const provinceCitiesMap = new Map<string, Set<string>>();

  const addProvCity = (prov: string, city: string) => {
    if (!prov) return;
    if (!provinceCitiesMap.has(prov)) {
      provinceCitiesMap.set(prov, new Set());
    }
    if (city) {
      provinceCitiesMap.get(prov)!.add(city);
    }
  };

  institutions.forEach((inst) => addProvCity(inst.province, inst.city || inst.province));
  Object.values(UNIVERSITY_FALLBACK_LOCATION_MAP).forEach((loc) =>
    addProvCity(loc.province, loc.city)
  );
  teams.forEach((t) => addProvCity(t.province, t.city));

  return divisions.map((div) => ({
    divisionName: div.name,
    provinces: div.provinces.map((prov) => {
      const citiesSet = provinceCitiesMap.get(prov);
      const cities =
        citiesSet && citiesSet.size > 0
          ? Array.from(citiesSet).sort((a, b) => a.localeCompare(b, 'zh-CN'))
          : [prov];
      return {
        province: prov,
        cities,
      };
    }),
  }));
}

export function matchesRegionSelection(
  team: { divisionName: string; province: string; city: string },
  region: RegionSelection
): boolean {
  const hasDiv = region.divisions.length > 0;
  const hasProv = region.provinces.length > 0;
  const hasCity = region.cities.length > 0;
  if (!hasDiv && !hasProv && !hasCity) return true;

  if (hasCity && region.cities.includes(team.city)) return true;
  if (hasProv && region.provinces.includes(team.province)) return true;
  if (hasDiv && region.divisions.includes(team.divisionName)) return true;
  return false;
}

export function matchesDateRange(dateStr: string, start: string, end: string): boolean {
  if (!dateStr) return true;
  if (start && dateStr < start) return false;
  if (end && dateStr > end) return false;
  return true;
}

export function buildCumulativeTrendPoints(
  submittedDates: string[],
  finalizedDates: string[]
): {
  date: string;
  dailySubmitted: number;
  dailyFinalist: number;
  cumSubmitted: number;
  cumFinalist: number;
}[] {
  const dateSet = new Set<string>([...submittedDates, ...finalizedDates].filter(Boolean));
  if (dateSet.size === 0) return [];
  const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  const subCount = new Map<string, number>();
  const finCount = new Map<string, number>();
  submittedDates.forEach((d) => {
    if (d) subCount.set(d, (subCount.get(d) || 0) + 1);
  });
  finalizedDates.forEach((d) => {
    if (d) finCount.set(d, (finCount.get(d) || 0) + 1);
  });

  let cumSub = 0;
  let cumFin = 0;
  return sortedDates.map((d) => {
    const ds = subCount.get(d) || 0;
    const df = finCount.get(d) || 0;
    cumSub += ds;
    cumFin += df;
    return {
      date: d,
      dailySubmitted: ds,
      dailyFinalist: df,
      cumSubmitted: cumSub,
      cumFinalist: cumFin,
    };
  });
}

export function computePortraitMetrics(teams: NormalizedAnalyticsTeam[]) {
  const uniMap = new Map<string, { university: string; teams: number; people: number; province: string }>();
  const provMap = new Map<string, { province: string; divisionName: string; teams: number; people: number }>();
  const eduCounts: Record<EducationBucket, number> = {
    专科: 0,
    本科: 0,
    硕士: 0,
    博士及以上: 0,
  };
  let studentCount = 0;
  let advisorCount = 0;

  teams.forEach((t) => {
    const uEntry = uniMap.get(t.university) || {
      university: t.university,
      teams: 0,
      people: 0,
      province: t.province,
    };
    uEntry.teams += 1;
    uEntry.people += t.totalPeople;
    uniMap.set(t.university, uEntry);

    const pEntry = provMap.get(t.province) || {
      province: t.province,
      divisionName: t.divisionName,
      teams: 0,
      people: 0,
    };
    pEntry.teams += 1;
    pEntry.people += t.totalPeople;
    provMap.set(t.province, pEntry);

    t.people.forEach((p) => {
      eduCounts[p.educationLevel] += 1;
      if (p.role === '学生') studentCount += 1;
      else advisorCount += 1;
    });
  });

  const universityRanking = Array.from(uniMap.values()).sort((a, b) =>
    b.teams !== a.teams ? b.teams - a.teams : b.people - a.people
  );
  const provinceRanking = Array.from(provMap.values()).sort((a, b) =>
    b.teams !== a.teams ? b.teams - a.teams : b.people - a.people
  );

  return {
    universityRanking,
    provinceRanking,
    eduCounts,
    studentCount,
    advisorCount,
    totalPeople: studentCount + advisorCount,
  };
}

export function computeHeatAnalytics(params: {
  competitions: CompetitionCatalogItem[];
  filteredTeams: NormalizedAnalyticsTeam[];
  allSubmittedTeams: NormalizedAnalyticsTeam[];
  managedNotices: ManagedNoticeItem[];
  managedNews: ManagedNewsItem[];
  managedMoments: ManagedMomentItem[];
  excellentWorks: ExcellentWorkItem[];
  auditLogs: AuditLogEntry[];
  granularity: 'day' | 'hour';
}): HeatAnalyticsResult {
  const {
    competitions,
    filteredTeams,
    allSubmittedTeams,
    managedNotices,
    managedNews,
    managedMoments,
    excellentWorks,
    auditLogs,
    granularity,
  } = params;

  const compIdsInScope = new Set(
    filteredTeams.length > 0
      ? filteredTeams.map((t) => t.competitionId)
      : competitions.map((c) => c.id)
  );

  const scopedComps = competitions.filter((c) => compIdsInScope.has(c.id));
  const activeComps = scopedComps.length > 0 ? scopedComps : competitions;

  const baseNoticeViews = managedNotices.reduce((acc, n) => acc + (n.viewsCount || 0), 0);
  const baseNewsViews = managedNews.reduce((acc, n) => acc + (n.viewsCount || 0), 0);
  const baseMomentViews = managedMoments.reduce((acc, m) => acc + (m.viewsCount || 0), 0);
  const workPreviewCount = excellentWorks.reduce((acc, w) => acc + (w.viewsCount || 0), 0);

  const leaderboard: HeatLeaderboardRow[] = activeComps
    .map((comp) => {
      const compSubmitted = allSubmittedTeams.filter((t) => t.competitionId === comp.id);
      const compFinalist = compSubmitted.filter((t) => t.isFinalist);
      const seed = stableHash(comp.id + comp.title);
      const detailVisits = 4800 + compSubmitted.length * 420 + (seed % 6500);
      const conversionRate =
        detailVisits > 0
          ? Number(((compSubmitted.length / detailVisits) * 100).toFixed(2))
          : 0;
      const heatIndex = Math.round(detailVisits * 0.5 + compSubmitted.length * 165);
      return {
        competitionId: comp.id,
        title: comp.title,
        category: comp.competitionType || '防护赛',
        detailVisits,
        submittedTeams: compSubmitted.length,
        finalistTeams: compFinalist.length,
        conversionRate,
        heatIndex,
      };
    })
    .sort((a, b) => b.heatIndex - a.heatIndex);

  const compVisitsSum = leaderboard.reduce((acc, r) => acc + r.detailVisits, 0);
  const contentShare =
    activeComps.length === competitions.length
      ? baseNoticeViews + baseNewsViews + baseMomentViews + workPreviewCount
      : Math.round(
          ((baseNoticeViews + baseNewsViews + baseMomentViews + workPreviewCount) *
            activeComps.length) /
            Math.max(1, competitions.length)
        );
  const logBoost = auditLogs.length * 36;
  const totalVisits = compVisitsSum + contentShare + logBoost;

  let trendPoints: { label: string; visits: number }[] = [];
  if (granularity === 'hour') {
    const hourWeights = [
      0.22, 0.14, 0.09, 0.07, 0.08, 0.12, 0.25, 0.48, 0.76, 1.08, 1.24, 1.15,
      0.92, 1.05, 1.32, 1.38, 1.28, 1.06, 0.98, 1.18, 1.35, 1.22, 0.85, 0.48,
    ];
    const unitVisits = Math.max(40, Math.round(totalVisits / 280));
    trendPoints = hourWeights.map((w, hr) => {
      const visits = Math.round(unitVisits * w * (0.92 + ((hr * 7) % 15) * 0.01));
      return {
        label: `${String(hr).padStart(2, '0')}:00`,
        visits,
      };
    });
  } else {
    const dateSet = new Set<string>(
      filteredTeams.map((t) => t.submittedDate).filter(Boolean)
    );
    const dates =
      dateSet.size >= 5
        ? Array.from(dateSet).sort((a, b) => a.localeCompare(b)).slice(-14)
        : [
            '2026-10-16',
            '2026-10-18',
            '2026-10-20',
            '2026-10-22',
            '2026-10-24',
            '2026-10-26',
            '2026-10-28',
            '2026-10-30',
            '2026-11-01',
            '2026-11-03',
          ];
    const teamByDate = new Map<string, number>();
    filteredTeams.forEach((t) => {
      teamByDate.set(t.submittedDate, (teamByDate.get(t.submittedDate) || 0) + 1);
    });
    const baseDaily = Math.max(1200, Math.round(totalVisits / Math.max(1, dates.length * 1.4)));
    trendPoints = dates.map((d, i) => {
      const teamBoost = (teamByDate.get(d) || 0) * 340;
      const wave = 0.78 + ((i * 19 + stableHash(d)) % 45) * 0.01;
      const visits = Math.round(baseDaily * wave + teamBoost);
      return { label: d.slice(5), visits };
    });
  }

  return {
    totalVisits,
    workPreviewCount,
    trendPoints,
    leaderboard,
  };
}
