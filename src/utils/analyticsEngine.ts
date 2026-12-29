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
  university: string;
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
}

export type VisitTrendRangeMode =
  | 'default_365'
  | 'reg_range'
  | 'comp_range'
  | 'union_range';

export interface HeatAnalyticsResult {
  totalVisits: number;
  totalCompetitionVisits: number;
  workPreviewCount: number;
  trendRangeMode: VisitTrendRangeMode;
  trendRangeLabel: string;
  trendPoints: {
    date: string;
    label: string;
    visits: number;
  }[];
  leaderboard: HeatLeaderboardRow[];
}

export interface DailyRegistrationTrendPoint {
  date: string;
  shortLabel: string;
  tooltipLabel: string;
  teams: number;
  people: number;
  finalist: number;
  cumTeams: number;
  cumPeople: number;
}

export function formatSnapshotDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export const WORKS_ATTACHMENT_STORAGE_QUOTA_BYTES = 5 * 1024 * 1024 * 1024; // 5.00 GB 平台作品附件存储配额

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

function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mon = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mon - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== mon - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

function formatLocalDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function resolveSingleDateInterval(
  startDate?: string,
  endDate?: string
): { start: Date; end: Date } | null {
  const parsedStart = parseLocalDate(startDate);
  const parsedEnd = parseLocalDate(endDate);
  if (!parsedStart && !parsedEnd) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let endObj: Date;
  let startObj: Date;

  if (parsedStart && parsedEnd) {
    startObj = new Date(parsedStart);
    endObj = new Date(parsedEnd);
  } else if (parsedStart) {
    startObj = new Date(parsedStart);
    endObj =
      parsedStart.getTime() > today.getTime()
        ? new Date(parsedStart)
        : new Date(today);
  } else {
    endObj = new Date(parsedEnd!);
    startObj = new Date(endObj);
    startObj.setDate(startObj.getDate() - 364);
  }

  if (startObj.getTime() > endObj.getTime()) {
    const tmp = startObj;
    startObj = endObj;
    endObj = tmp;
  }

  const minAllowedStart = new Date(endObj);
  minAllowedStart.setDate(minAllowedStart.getDate() - 1095);
  if (startObj.getTime() < minAllowedStart.getTime()) {
    startObj = minAllowedStart;
  }

  return { start: startObj, end: endObj };
}

export function resolveTrendDateRange(
  startDate?: string,
  endDate?: string
): { start: string; end: string; dates: string[] } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const single = resolveSingleDateInterval(startDate, endDate);

  let startObj: Date;
  let endObj: Date;
  if (single) {
    startObj = single.start;
    endObj = single.end;
  } else {
    endObj = new Date(today);
    startObj = new Date(endObj);
    startObj.setDate(startObj.getDate() - 364);
  }

  const dates: string[] = [];
  const cursor = new Date(startObj);
  while (cursor.getTime() <= endObj.getTime()) {
    dates.push(formatLocalDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    start: formatLocalDate(startObj),
    end: formatLocalDate(endObj),
    dates,
  };
}

export function resolveUnionTrendDateRange(params: {
  regStartDate?: string;
  regEndDate?: string;
  compStartDate?: string;
  compEndDate?: string;
}): {
  mode: VisitTrendRangeMode;
  rangeLabel: string;
  dates: string[];
} {
  const regInterval = resolveSingleDateInterval(params.regStartDate, params.regEndDate);
  const compInterval = resolveSingleDateInterval(params.compStartDate, params.compEndDate);

  if (!regInterval && !compInterval) {
    const def = resolveTrendDateRange();
    return {
      mode: 'default_365',
      rangeLabel: `${def.start} ~ ${def.end}`,
      dates: def.dates,
    };
  }

  let mode: VisitTrendRangeMode;
  let rawIntervals: { start: Date; end: Date }[];

  if (regInterval && compInterval) {
    mode = 'union_range';
    rawIntervals = [regInterval, compInterval];
  } else if (regInterval) {
    mode = 'reg_range';
    rawIntervals = [regInterval];
  } else {
    mode = 'comp_range';
    rawIntervals = [compInterval!];
  }

  rawIntervals.sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: { start: Date; end: Date }[] = [];
  rawIntervals.forEach((iv) => {
    if (merged.length === 0) {
      merged.push({ start: new Date(iv.start), end: new Date(iv.end) });
      return;
    }
    const prev = merged[merged.length - 1];
    const nextAfterPrev = new Date(prev.end);
    nextAfterPrev.setDate(nextAfterPrev.getDate() + 1);
    if (iv.start.getTime() <= nextAfterPrev.getTime()) {
      if (iv.end.getTime() > prev.end.getTime()) {
        prev.end = new Date(iv.end);
      }
    } else {
      merged.push({ start: new Date(iv.start), end: new Date(iv.end) });
    }
  });

  const allDates: string[] = [];
  merged.forEach((iv) => {
    const cursor = new Date(iv.start);
    while (cursor.getTime() <= iv.end.getTime()) {
      allDates.push(formatLocalDate(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  });

  const dates = allDates.length > 1096 ? allDates.slice(-1096) : allDates;
  const rangeLabel = merged
    .map((iv) => `${formatLocalDate(iv.start)} ~ ${formatLocalDate(iv.end)}`)
    .join(' ∪ ');

  return { mode, rangeLabel, dates };
}

export function buildDailyRegistrationTrendSeries(
  teams: NormalizedAnalyticsTeam[],
  startDate?: string,
  endDate?: string
): DailyRegistrationTrendPoint[] {
  const { dates } = resolveTrendDateRange(startDate, endDate);
  const map = new Map<string, { teams: number; people: number; finalist: number }>();

  teams.forEach((t) => {
    if (!t.submittedDate) return;
    const cur = map.get(t.submittedDate) || {
      teams: 0,
      people: 0,
      finalist: 0,
    };
    cur.teams += 1;
    cur.people += t.totalPeople;
    if (t.isFinalist) cur.finalist += 1;
    map.set(t.submittedDate, cur);
  });

  let cumTeams = 0;
  let cumPeople = 0;
  return dates.map((d) => {
    const s = map.get(d) || { teams: 0, people: 0, finalist: 0 };
    cumTeams += s.teams;
    cumPeople += s.people;
    return {
      date: d,
      shortLabel: d.slice(2),
      tooltipLabel: d,
      teams: s.teams,
      people: s.people,
      finalist: s.finalist,
      cumTeams,
      cumPeople,
    };
  });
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
  hasTeamLevelFilter?: boolean;
  regStartDate?: string;
  regEndDate?: string;
  compStartDate?: string;
  compEndDate?: string;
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
    hasTeamLevelFilter = false,
    regStartDate,
    regEndDate,
    compStartDate,
    compEndDate,
  } = params;

  const compIdsInFilteredTeams = new Set(filteredTeams.map((t) => t.competitionId));
  const activeComps = hasTeamLevelFilter
    ? competitions.filter((c) => compIdsInFilteredTeams.has(c.id))
    : competitions;

  const baseNoticeViews = managedNotices.reduce((acc, n) => acc + (n.viewsCount || 0), 0);
  const baseNewsViews = managedNews.reduce((acc, n) => acc + (n.viewsCount || 0), 0);
  const baseMomentViews = managedMoments.reduce((acc, m) => acc + (m.viewsCount || 0), 0);
  const workPreviewCount = excellentWorks.reduce((acc, w) => acc + (w.viewsCount || 0), 0);

  const compMetaMap = new Map<string, { start: string; end: string }>();
  activeComps.forEach((c) => {
    compMetaMap.set(c.id, {
      start: normalizeDatePart(c.startDate),
      end: normalizeDatePart(c.endDate),
    });
  });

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
      return {
        competitionId: comp.id,
        title: comp.title,
        category: comp.competitionType || '防护赛',
        detailVisits,
        submittedTeams: compSubmitted.length,
        finalistTeams: compFinalist.length,
        conversionRate,
      };
    })
    .sort((a, b) =>
      b.detailVisits !== a.detailVisits
        ? b.detailVisits - a.detailVisits
        : b.submittedTeams - a.submittedTeams
    );

  const compVisitsSum = leaderboard.reduce((acc, r) => acc + r.detailVisits, 0);
  const contentShare =
    activeComps.length === 0
      ? 0
      : activeComps.length === competitions.length
      ? baseNoticeViews + baseNewsViews + baseMomentViews + workPreviewCount
      : Math.round(
          ((baseNoticeViews + baseNewsViews + baseMomentViews + workPreviewCount) *
            activeComps.length) /
            Math.max(1, competitions.length)
        );
  const logBoost = activeComps.length > 0 ? auditLogs.length * 36 : 0;

  const { mode, rangeLabel, dates } = resolveUnionTrendDateRange({
    regStartDate,
    regEndDate,
    compStartDate,
    compEndDate,
  });

  const teamsForBoost = hasTeamLevelFilter ? filteredTeams : allSubmittedTeams;
  const compTeamByDate = new Map<string, number>();
  teamsForBoost.forEach((t) => {
    if (t.submittedDate) {
      const k = `${t.competitionId}::${t.submittedDate}`;
      compTeamByDate.set(k, (compTeamByDate.get(k) || 0) + 1);
    }
  });

  const trendPoints = dates.map((d) => {
    let dayDetailVisits = 0;
    leaderboard.forEach((row) => {
      const compBaseDaily = Math.max(12, Math.round(row.detailVisits / 365));
      const meta = compMetaMap.get(row.competitionId);
      const inCompWindow =
        meta && meta.start && meta.end && d >= meta.start && d <= meta.end;
      const windowFactor = inCompWindow ? 1.28 : 0.92;
      const wave = 0.72 + (stableHash(`${row.competitionId}::${d}`) % 56) * 0.01;
      const teamBoost = (compTeamByDate.get(`${row.competitionId}::${d}`) || 0) * 180;
      dayDetailVisits += Math.round(compBaseDaily * windowFactor * wave + teamBoost);
    });
    return { date: d, label: d.slice(2), visits: dayDetailVisits };
  });

  const totalCompetitionVisits = trendPoints.reduce((acc, p) => acc + p.visits, 0);
  const adjustedTotalVisits =
    activeComps.length > 0
      ? Math.max(compVisitsSum, totalCompetitionVisits) + contentShare + logBoost
      : 0;

  return {
    totalVisits: adjustedTotalVisits,
    totalCompetitionVisits,
    workPreviewCount,
    trendRangeMode: mode,
    trendRangeLabel: rangeLabel,
    trendPoints,
    leaderboard,
  };
}
