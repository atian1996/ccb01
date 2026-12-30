import {
  CERTIFICATE_RECORDS,
  type CertificateRecord,
} from './competitionData';

export type CertCompetitionCategory = '防护赛' | '作品赛';
export type CertRecipientType = '参赛院校' | '参赛队伍' | '参赛学生' | '指导教师';
export type CertTemplateStatus = 'enabled' | 'disabled';
export type CertOrientation = 'landscape' | 'portrait';
export type CertBgTheme = 'navy_gold' | 'sky_modern' | 'crimson_honor';
export type CertAntiFakeMethod = 'qrcode' | 'verify_code' | 'both';
export type CertResetCycle = 'yearly' | 'by_event' | 'cumulative';
export type CertYearRule = 'YYYY' | 'YY';
export type CertVerifyAlgorithm = 'SM3-v1' | 'SHA256-v1';

export type CertificateMainStatus = 'pending_send' | 'sent' | 'voided';

export const CERT_STATUS_META: Record<
  CertificateMainStatus,
  { label: string; badgeClass: string; textClass: string }
> = {
  pending_send: {
    label: '待发放',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    textClass: 'text-amber-700',
  },
  sent: {
    label: '已发送',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    textClass: 'text-emerald-700',
  },
  voided: {
    label: '已作废',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    textClass: 'text-red-700',
  },
};

export const CERT_AWARD_PRESETS = [
  '作品赛一等奖',
  '作品赛二等奖',
  '作品赛三等奖',
  '创新价值奖',
  '防护赛一等奖',
  '防护赛二等奖',
  '防护赛三等奖',
  '可信计算挑战奖',
  '创新实践设计奖',
  '优秀组织奖',
  '优秀指导教师奖',
];

export interface CertVariableDefinition {
  key: string;
  label: string;
  required: boolean;
  scope: 'common' | CertRecipientType;
  sampleValue: string;
}

export const COMMON_CERT_VARIABLES: CertVariableDefinition[] = [
  { key: '${奖项名称}', label: '奖项名称', required: true, scope: 'common', sampleValue: '全国一等奖' },
  { key: '${证书编号}', label: '证书编号', required: true, scope: 'common', sampleValue: 'CERT-2026-DEF-000001' },
  { key: '${发证日期}', label: '发证日期', required: true, scope: 'common', sampleValue: '2026年10月18日' },
  { key: '${赛事名称}', label: '赛事名称', required: true, scope: 'common', sampleValue: '2026第五届“XX杯”全国网数智安全大赛' },
  { key: '${赛事类别}', label: '赛事类别', required: false, scope: 'common', sampleValue: '防护赛' },
];

export const RECIPIENT_CERT_VARIABLES: Record<CertRecipientType, CertVariableDefinition[]> = {
  参赛院校: [
    { key: '${院校名称}', label: '院校名称', required: true, scope: '参赛院校', sampleValue: '北京航空航天大学' },
  ],
  参赛队伍: [
    { key: '${队伍名称}', label: '队伍名称', required: true, scope: '参赛队伍', sampleValue: '北航智盾先锋队' },
    { key: '${院校名称}', label: '院校名称', required: true, scope: '参赛队伍', sampleValue: '北京航空航天大学' },
    { key: '${队长姓名}', label: '队长姓名（扩展）', required: false, scope: '参赛队伍', sampleValue: '林远航' },
    { key: '${队员名单}', label: '队员名单（扩展）', required: false, scope: '参赛队伍', sampleValue: '林远航、陈默、周予安' },
  ],
  参赛学生: [
    { key: '${姓名}', label: '学生姓名', required: true, scope: '参赛学生', sampleValue: '林远航' },
    { key: '${院校名称}', label: '院校名称', required: true, scope: '参赛学生', sampleValue: '北京航空航天大学' },
    { key: '${队伍名称}', label: '队伍名称（可选）', required: false, scope: '参赛学生', sampleValue: '北航智盾先锋队' },
  ],
  指导教师: [
    { key: '${姓名}', label: '教师姓名', required: true, scope: '指导教师', sampleValue: '赵振宇' },
    { key: '${院校名称}', label: '院校名称', required: true, scope: '指导教师', sampleValue: '北京航空航天大学' },
    { key: '${队伍名称}', label: '队伍名称（可选）', required: false, scope: '指导教师', sampleValue: '北航智盾先锋队' },
  ],
};

export function getSupportedVariablesForRecipient(
  recipientType: CertRecipientType
): CertVariableDefinition[] {
  return [...COMMON_CERT_VARIABLES, ...RECIPIENT_CERT_VARIABLES[recipientType]];
}

export interface CertTemplateVariablePlacement {
  key: string;
  label: string;
  enabled: boolean;
  xPct: number; // 0~100
  yPct: number; // 0~100
  fontSize: number; // px
  color: string;
  fontWeight: 'normal' | 'semibold' | 'bold' | 'extrabold';
  align: 'left' | 'center' | 'right';
}

export interface CertNumberingRule {
  version: string;
  prefix: string;
  yearRule: CertYearRule;
  categoryCodeDefense: string;
  categoryCodeWorks: string;
  seqDigits: number;
  resetCycle: CertResetCycle;
}

export interface CertTemplateVersionSnapshot {
  version: string;
  numberingRuleVersion: string;
  templateName: string;
  awardName: string;
  competitionCategory: CertCompetitionCategory;
  recipientType: CertRecipientType;
  orientation: CertOrientation;
  bgTheme: CertBgTheme;
  bgImageUrl?: string;
  bgImageMeta?: string;
  sealImageUrl?: string;
  sealLabel: string;
  antiFakeMethod: CertAntiFakeMethod;
  verifyCodeLength: number;
  verifyAlgorithm: CertVerifyAlgorithm;
  numberingRule: CertNumberingRule;
  placements: CertTemplateVariablePlacement[];
  updatedAt: string;
}

export interface CertificateTemplate {
  id: string;
  templateName: string;
  awardName: string;
  competitionCategory: CertCompetitionCategory;
  recipientType: CertRecipientType;
  currentVersion: string;
  status: CertTemplateStatus;
  createdAt: string;
  updatedAt: string;
  currentSnapshot: CertTemplateVersionSnapshot;
  historySnapshots: CertTemplateVersionSnapshot[];
}

export interface ManagedCertificateRecord {
  id: string;
  certNo: string;
  competitionCategory: CertCompetitionCategory;
  competitionId?: string;
  competitionTitle: string;
  awardName: string;
  recipientType: CertRecipientType;
  recipientName: string;
  university: string;
  teamName?: string;
  captainName?: string;
  membersSummary?: string;
  phone?: string;
  idCard?: string;
  issueDate: string; // YYYY-MM-DD
  templateId: string;
  templateName: string;
  templateVersion: string;
  numberingRuleVersion: string;
  templateSnapshot: CertTemplateVersionSnapshot;
  antiFakeMethod: CertAntiFakeMethod;
  verifyCode: string;
  qrVerifyUrl: string;
  status: CertificateMainStatus;
  createdAt: string;
  createdBy: string;
  sentAt?: string;
  sendChannel?: '站内信' | '邮件' | '站内信+邮件';
  sentBy?: string;
  firstViewedAt?: string;
  lastViewedAt?: string;
  downloadCount: number;
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
  reissueNewCertNo?: string;
  sourceTeamId?: string;
  sourceRosterSnapshotType?: 'defense_final' | 'works_finalist' | 'external';
}

export interface CertQueryAuditLog {
  id: string;
  queryTime: string;
  certNoInput: string;
  identityInput: string;
  method: 'dual_match' | 'qr_scan' | 'verify_code';
  result: 'valid' | 'voided' | 'not_found' | 'rate_limited';
  matchedCertId?: string;
  ip: string;
}

export function buildDefaultPlacementsForRecipient(
  recipientType: CertRecipientType,
  orientation: CertOrientation = 'landscape'
): CertTemplateVariablePlacement[] {
  const isLandscape = orientation === 'landscape';
  if (recipientType === '参赛院校') {
    return [
      { key: '${赛事名称}', label: '赛事名称', enabled: true, xPct: 50, yPct: isLandscape ? 25 : 22, fontSize: 16, color: '#1E3A8A', fontWeight: 'bold', align: 'center' },
      { key: '${院校名称}', label: '院校名称', enabled: true, xPct: 50, yPct: isLandscape ? 43 : 40, fontSize: 28, color: '#0F172A', fontWeight: 'extrabold', align: 'center' },
      { key: '${奖项名称}', label: '奖项名称', enabled: true, xPct: 50, yPct: isLandscape ? 58 : 55, fontSize: 24, color: '#B45309', fontWeight: 'extrabold', align: 'center' },
      { key: '${赛事类别}', label: '赛事类别', enabled: false, xPct: 50, yPct: isLandscape ? 67 : 63, fontSize: 12, color: '#475569', fontWeight: 'semibold', align: 'center' },
      { key: '${证书编号}', label: '证书编号', enabled: true, xPct: isLandscape ? 22 : 50, yPct: isLandscape ? 82 : 76, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'left' : 'center' },
      { key: '${发证日期}', label: '发证日期', enabled: true, xPct: isLandscape ? 78 : 50, yPct: isLandscape ? 82 : 82, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'right' : 'center' },
    ];
  }
  if (recipientType === '参赛队伍') {
    return [
      { key: '${赛事名称}', label: '赛事名称', enabled: true, xPct: 50, yPct: isLandscape ? 24 : 21, fontSize: 16, color: '#1E3A8A', fontWeight: 'bold', align: 'center' },
      { key: '${院校名称}', label: '院校名称', enabled: true, xPct: 50, yPct: isLandscape ? 37 : 34, fontSize: 15, color: '#334155', fontWeight: 'bold', align: 'center' },
      { key: '${队伍名称}', label: '队伍名称', enabled: true, xPct: 50, yPct: isLandscape ? 47 : 44, fontSize: 26, color: '#0F172A', fontWeight: 'extrabold', align: 'center' },
      { key: '${奖项名称}', label: '奖项名称', enabled: true, xPct: 50, yPct: isLandscape ? 59 : 55, fontSize: 24, color: '#B45309', fontWeight: 'extrabold', align: 'center' },
      { key: '${队长姓名}', label: '队长姓名（扩展）', enabled: true, xPct: 50, yPct: isLandscape ? 67 : 63, fontSize: 12, color: '#475569', fontWeight: 'semibold', align: 'center' },
      { key: '${队员名单}', label: '队员名单（扩展）', enabled: true, xPct: 50, yPct: isLandscape ? 72 : 68, fontSize: 12, color: '#475569', fontWeight: 'normal', align: 'center' },
      { key: '${赛事类别}', label: '赛事类别', enabled: false, xPct: 50, yPct: 30, fontSize: 12, color: '#475569', fontWeight: 'semibold', align: 'center' },
      { key: '${证书编号}', label: '证书编号', enabled: true, xPct: isLandscape ? 20 : 50, yPct: isLandscape ? 83 : 78, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'left' : 'center' },
      { key: '${发证日期}', label: '发证日期', enabled: true, xPct: isLandscape ? 80 : 50, yPct: isLandscape ? 83 : 83, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'right' : 'center' },
    ];
  }
  return [
    { key: '${赛事名称}', label: '赛事名称', enabled: true, xPct: 50, yPct: isLandscape ? 24 : 21, fontSize: 16, color: '#1E3A8A', fontWeight: 'bold', align: 'center' },
    { key: '${姓名}', label: recipientType === '指导教师' ? '教师姓名' : '学生姓名', enabled: true, xPct: 50, yPct: isLandscape ? 41 : 38, fontSize: 28, color: '#0F172A', fontWeight: 'extrabold', align: 'center' },
    { key: '${院校名称}', label: '院校名称', enabled: true, xPct: 50, yPct: isLandscape ? 51 : 48, fontSize: 14, color: '#334155', fontWeight: 'bold', align: 'center' },
    { key: '${队伍名称}', label: '队伍名称（可选）', enabled: true, xPct: 50, yPct: isLandscape ? 58 : 54, fontSize: 13, color: '#475569', fontWeight: 'semibold', align: 'center' },
    { key: '${奖项名称}', label: '奖项名称', enabled: true, xPct: 50, yPct: isLandscape ? 68 : 64, fontSize: 23, color: '#B45309', fontWeight: 'extrabold', align: 'center' },
    { key: '${赛事类别}', label: '赛事类别', enabled: false, xPct: 50, yPct: 30, fontSize: 12, color: '#475569', fontWeight: 'semibold', align: 'center' },
    { key: '${证书编号}', label: '证书编号', enabled: true, xPct: isLandscape ? 20 : 50, yPct: isLandscape ? 83 : 78, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'left' : 'center' },
    { key: '${发证日期}', label: '发证日期', enabled: true, xPct: isLandscape ? 80 : 50, yPct: isLandscape ? 83 : 83, fontSize: 12, color: '#334155', fontWeight: 'semibold', align: isLandscape ? 'right' : 'center' },
  ];
}

export function formatCertNumberByRule(
  rule: CertNumberingRule,
  category: CertCompetitionCategory,
  seq: number,
  year4 = '2026'
): string {
  const prefix = (rule.prefix || 'CERT').trim().toUpperCase();
  const yr = rule.yearRule === 'YY' ? year4.slice(-2) : year4;
  const catCode =
    category === '防护赛'
      ? (rule.categoryCodeDefense || 'DEF').trim().toUpperCase()
      : (rule.categoryCodeWorks || 'WRK').trim().toUpperCase();
  const digits = Math.max(3, Math.min(10, Number(rule.seqDigits) || 6));
  const seqStr = String(Math.max(1, seq)).padStart(digits, '0');
  return `${prefix}-${yr}-${catCode}-${seqStr}`;
}

export function generateCertVerifyCode(
  certNo: string,
  recipientName: string,
  length = 12,
  algorithm: CertVerifyAlgorithm = 'SM3-v1'
): string {
  const seed = `${algorithm}:${certNo}:${recipientName}:XXCUP-CERT-SEAL`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  const rawHex = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}${((h1 ^ h2) >>> 0).toString(16).padStart(8, '0')}`.toUpperCase();
  const targetLen = Math.max(6, Math.min(24, length || 12));
  const code = rawHex.slice(0, targetLen);
  return `${algorithm === 'SM3-v1' ? 'SM3' : 'SHA256'}:${code}`;
}

export function buildCertQrPayload(certNo: string, verifyCode: string): string {
  return `https://xxcup.edu.cn/?certVerify=${encodeURIComponent(certNo)}&code=${encodeURIComponent(
    verifyCode
  )}`;
}

export function bumpVersionString(version: string): string {
  const m = version.match(/^([A-Za-z]*)(\d+)\.(\d+)$/);
  if (!m) return `${version}.1`;
  const prefix = m[1] || 'V';
  const major = Number(m[2]);
  const minor = Number(m[3]);
  if (minor >= 9) {
    return `${prefix}${major + 1}.0`;
  }
  return `${prefix}${major}.${minor + 1}`;
}

export function formatIssueDateChinese(isoDate: string): string {
  if (!isoDate) return '2026年10月18日';
  if (isoDate.includes('年')) return isoDate;
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[0]}年${parts[1]}月${parts[2]}日`;
  }
  return isoDate;
}

export function maskIdCardSafe(idCard?: string): string {
  if (!idCard) return '-';
  const clean = idCard.trim();
  if (clean.length >= 15) {
    return clean.replace(/^(.{6}).+(.{4})$/, '$1********$2');
  }
  if (clean.length >= 6) {
    return `${clean.slice(0, 2)}****${clean.slice(-2)}`;
  }
  return clean;
}

export function getNowDateTimeStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getTodayIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DEFAULT_RULE_DEF: CertNumberingRule = {
  version: 'R1.0',
  prefix: 'XXCUP',
  yearRule: 'YYYY',
  categoryCodeDefense: 'DEF',
  categoryCodeWorks: 'WRK',
  seqDigits: 5,
  resetCycle: 'yearly',
};

const DEFAULT_RULE_WRK: CertNumberingRule = {
  version: 'R1.0',
  prefix: 'CERT',
  yearRule: 'YYYY',
  categoryCodeDefense: 'DEF',
  categoryCodeWorks: 'WRK',
  seqDigits: 6,
  resetCycle: 'yearly',
};

export function getFixedCertNumberingRule(
  category: CertCompetitionCategory
): CertNumberingRule {
  return category === '作品赛' ? { ...DEFAULT_RULE_WRK } : { ...DEFAULT_RULE_DEF };
}

function makeTemplateSnapshot(params: {
  version: string;
  numberingRuleVersion?: string;
  templateName: string;
  awardName: string;
  competitionCategory: CertCompetitionCategory;
  recipientType: CertRecipientType;
  orientation?: CertOrientation;
  bgTheme?: CertBgTheme;
  antiFakeMethod?: CertAntiFakeMethod;
  verifyCodeLength?: number;
  verifyAlgorithm?: CertVerifyAlgorithm;
  numberingRule?: CertNumberingRule;
  updatedAt: string;
}): CertTemplateVersionSnapshot {
  const orientation = params.orientation || 'landscape';
  return {
    version: params.version,
    numberingRuleVersion: params.numberingRuleVersion || params.numberingRule?.version || 'R1.0',
    templateName: params.templateName,
    awardName: params.awardName,
    competitionCategory: params.competitionCategory,
    recipientType: params.recipientType,
    orientation,
    bgTheme: params.bgTheme || 'navy_gold',
    sealLabel: '“长城杯”网数智安全大赛组委会电子专用章',
    antiFakeMethod: params.antiFakeMethod || 'both',
    verifyCodeLength: params.verifyCodeLength || 12,
    verifyAlgorithm: params.verifyAlgorithm || 'SM3-v1',
    numberingRule: params.numberingRule || { ...DEFAULT_RULE_DEF },
    placements: buildDefaultPlacementsForRecipient(params.recipientType, orientation),
    updatedAt: params.updatedAt,
  };
}

export const INITIAL_CERTIFICATE_TEMPLATES: CertificateTemplate[] = (() => {
  const defs: Array<{
    id: string;
    competitionCategory: CertCompetitionCategory;
    awardName: string;
    recipientType: CertRecipientType;
    templateName: string;
    bgTheme: CertBgTheme;
    orientation?: CertOrientation;
    updatedAt: string;
    createdAt: string;
  }> = [
    // （1）作品赛 6 项预置模板
    {
      id: 'cert-tpl-wrk-1st',
      competitionCategory: '作品赛',
      awardName: '作品赛一等奖',
      recipientType: '参赛队伍',
      templateName: '作品赛-作品赛一等奖-参赛队伍荣誉证书模板',
      bgTheme: 'sky_modern',
      updatedAt: '2026-10-20 10:00:00',
      createdAt: '2026-09-18 10:00:00',
    },
    {
      id: 'cert-tpl-wrk-2nd',
      competitionCategory: '作品赛',
      awardName: '作品赛二等奖',
      recipientType: '参赛队伍',
      templateName: '作品赛-作品赛二等奖-参赛队伍荣誉证书模板',
      bgTheme: 'sky_modern',
      updatedAt: '2026-10-20 10:05:00',
      createdAt: '2026-09-18 10:05:00',
    },
    {
      id: 'cert-tpl-wrk-3rd',
      competitionCategory: '作品赛',
      awardName: '作品赛三等奖',
      recipientType: '参赛队伍',
      templateName: '作品赛-作品赛三等奖-参赛队伍荣誉证书模板',
      bgTheme: 'sky_modern',
      updatedAt: '2026-10-20 10:10:00',
      createdAt: '2026-09-18 10:10:00',
    },
    {
      id: 'cert-tpl-wrk-innov',
      competitionCategory: '作品赛',
      awardName: '创新价值奖',
      recipientType: '参赛队伍',
      templateName: '作品赛-创新价值奖-参赛队伍荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-20 10:15:00',
      createdAt: '2026-09-18 10:15:00',
    },
    {
      id: 'cert-tpl-wrk-org',
      competitionCategory: '作品赛',
      awardName: '优秀组织奖',
      recipientType: '参赛院校',
      templateName: '作品赛-优秀组织奖-参赛院校荣誉证书模板',
      bgTheme: 'crimson_honor',
      updatedAt: '2026-10-20 10:20:00',
      createdAt: '2026-09-18 10:20:00',
    },
    {
      id: 'cert-tpl-wrk-teacher',
      competitionCategory: '作品赛',
      awardName: '优秀指导教师奖',
      recipientType: '指导教师',
      templateName: '作品赛-优秀指导教师奖-指导教师荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-20 10:25:00',
      createdAt: '2026-09-18 10:25:00',
    },
    // （2）防护赛 7 项预置模板
    {
      id: 'cert-tpl-def-1st',
      competitionCategory: '防护赛',
      awardName: '防护赛一等奖',
      recipientType: '参赛队伍',
      templateName: '防护赛-防护赛一等奖-参赛队伍荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-18 09:00:00',
      createdAt: '2026-09-10 09:00:00',
    },
    {
      id: 'cert-tpl-def-2nd',
      competitionCategory: '防护赛',
      awardName: '防护赛二等奖',
      recipientType: '参赛队伍',
      templateName: '防护赛-防护赛二等奖-参赛队伍荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-18 09:05:00',
      createdAt: '2026-09-10 09:05:00',
    },
    {
      id: 'cert-tpl-def-3rd',
      competitionCategory: '防护赛',
      awardName: '防护赛三等奖',
      recipientType: '参赛队伍',
      templateName: '防护赛-防护赛三等奖-参赛队伍荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-18 09:10:00',
      createdAt: '2026-09-10 09:10:00',
    },
    {
      id: 'cert-tpl-def-trust',
      competitionCategory: '防护赛',
      awardName: '可信计算挑战奖',
      recipientType: '参赛队伍',
      templateName: '防护赛-可信计算挑战奖-参赛队伍荣誉证书模板',
      bgTheme: 'sky_modern',
      updatedAt: '2026-10-18 09:15:00',
      createdAt: '2026-09-10 09:15:00',
    },
    {
      id: 'cert-tpl-def-practice',
      competitionCategory: '防护赛',
      awardName: '创新实践设计奖',
      recipientType: '参赛队伍',
      templateName: '防护赛-创新实践设计奖-参赛队伍荣誉证书模板',
      bgTheme: 'sky_modern',
      updatedAt: '2026-10-18 09:20:00',
      createdAt: '2026-09-10 09:20:00',
    },
    {
      id: 'cert-tpl-def-org',
      competitionCategory: '防护赛',
      awardName: '优秀组织奖',
      recipientType: '参赛院校',
      templateName: '防护赛-优秀组织奖-参赛院校荣誉证书模板',
      bgTheme: 'crimson_honor',
      updatedAt: '2026-10-18 09:25:00',
      createdAt: '2026-09-10 09:25:00',
    },
    {
      id: 'cert-tpl-def-teacher',
      competitionCategory: '防护赛',
      awardName: '优秀指导教师奖',
      recipientType: '指导教师',
      templateName: '防护赛-优秀指导教师奖-指导教师荣誉证书模板',
      bgTheme: 'navy_gold',
      updatedAt: '2026-10-18 09:30:00',
      createdAt: '2026-09-10 09:30:00',
    },
  ];

  return defs.map((def) => {
    const fixedRule = getFixedCertNumberingRule(def.competitionCategory);
    const snapshot = makeTemplateSnapshot({
      version: 'V1.0',
      numberingRuleVersion: fixedRule.version,
      templateName: def.templateName,
      awardName: def.awardName,
      competitionCategory: def.competitionCategory,
      recipientType: def.recipientType,
      orientation: def.orientation || 'landscape',
      bgTheme: def.bgTheme,
      numberingRule: fixedRule,
      updatedAt: def.updatedAt,
    });
    return {
      id: def.id,
      templateName: def.templateName,
      awardName: def.awardName,
      competitionCategory: def.competitionCategory,
      recipientType: def.recipientType,
      currentVersion: 'V1.0',
      status: 'enabled' as CertTemplateStatus,
      createdAt: def.createdAt,
      updatedAt: def.updatedAt,
      currentSnapshot: snapshot,
      historySnapshots: [],
    };
  });
})();

function parseChineseDateToIso(dateStr: string): string {
  const m = dateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!m) return '2026-10-18';
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

export const INITIAL_MANAGED_CERTIFICATES: ManagedCertificateRecord[] = (() => {
  const getTpl = (id: string) =>
    INITIAL_CERTIFICATE_TEMPLATES.find((t) => t.id === id) ||
    INITIAL_CERTIFICATE_TEMPLATES[0];

  const buildSampleCert = (params: {
    id: string;
    certNo: string;
    tplId: string;
    competitionId: string;
    competitionTitle: string;
    recipientName: string;
    university: string;
    teamName?: string;
    captainName?: string;
    membersSummary?: string;
    phone?: string;
    idCard?: string;
    issueDate: string;
    createdAt: string;
    createdBy: string;
    status: CertificateMainStatus;
    sentAt?: string;
    sendChannel?: '站内信' | '邮件' | '站内信+邮件';
    voidedAt?: string;
    voidedBy?: string;
    voidReason?: string;
    reissueNewCertNo?: string;
    rosterType: 'defense_final' | 'works_finalist' | 'external';
    recipientType?: CertRecipientType;
  }): ManagedCertificateRecord => {
    const tpl = getTpl(params.tplId);
    const alg: CertVerifyAlgorithm =
      tpl.competitionCategory === '作品赛' ? 'SHA256-v1' : 'SM3-v1';
    const verifyCode = generateCertVerifyCode(params.certNo, params.recipientName, 12, alg);
    return {
      id: params.id,
      certNo: params.certNo,
      competitionCategory: tpl.competitionCategory,
      competitionId: params.competitionId,
      competitionTitle: params.competitionTitle,
      awardName: tpl.awardName,
      recipientType: params.recipientType ?? tpl.recipientType,
      recipientName: params.recipientName,
      university: params.university,
      teamName: params.teamName,
      captainName: params.captainName,
      membersSummary: params.membersSummary,
      phone: params.phone,
      idCard: params.idCard,
      issueDate: params.issueDate,
      templateId: tpl.id,
      templateName: tpl.templateName,
      templateVersion: tpl.currentVersion,
      numberingRuleVersion: tpl.currentSnapshot.numberingRuleVersion,
      templateSnapshot: tpl.currentSnapshot,
      antiFakeMethod: 'both',
      verifyCode,
      qrVerifyUrl: buildCertQrPayload(params.certNo, verifyCode),
      status: params.status,
      createdAt: params.createdAt,
      createdBy: params.createdBy,
      sentAt: params.sentAt,
      sendChannel: params.sendChannel,
      sentBy: params.sentAt ? params.createdBy : undefined,
      downloadCount: params.status === 'sent' ? 1 : 0,
      voidedAt: params.voidedAt,
      voidedBy: params.voidedBy,
      voidReason: params.voidReason,
      reissueNewCertNo: params.reissueNewCertNo,
      sourceRosterSnapshotType: params.rosterType,
    };
  };

  const wrkComp1 = '2026“XX杯”开源操作系统内核与机密计算作品赛';
  const wrkComp2 = '2026“XX杯”车联网与工业互联网内生安全创新作品赛';
  const wrkComp3 = '2026“XX杯”云原生零信任与软件供应链治理作品赛';
  const defComp1 = '2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛';
  const defComp2 = '2026“XX杯”全国网数智安全大赛 · 数据安全与隐私计算专项挑战赛';

  const extraSamples: ManagedCertificateRecord[] = [
    // —— 作品赛示例证书（覆盖全部 6 个预置奖项） ——
    buildSampleCert({
      id: 'cert-rec-wrk-1',
      certNo: 'CERT-2026-WRK-000101',
      tplId: 'cert-tpl-wrk-1st',
      competitionId: 'comp-2026-openharmony-sec',
      competitionTitle: wrkComp1,
      recipientName: '北航灵盾智护创新队',
      university: '北京航空航天大学',
      teamName: '北航灵盾智护创新队',
      captainName: '林远航',
      membersSummary: '林远航、周子轩、陈静怡',
      phone: '13810246921',
      issueDate: '2026-10-28',
      createdAt: '2026-10-28 10:20:00',
      createdBy: '王秘书（秘书处管理员）',
      status: 'sent',
      sentAt: '2026-10-28 14:15:00',
      sendChannel: '站内信+邮件',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-wrk-2',
      certNo: 'CERT-2026-WRK-000102',
      tplId: 'cert-tpl-wrk-2nd',
      competitionId: 'comp-2026-openharmony-sec',
      competitionTitle: wrkComp1,
      recipientName: '清华紫荆安全智算队',
      university: '清华大学',
      teamName: '清华紫荆安全智算队',
      captainName: '陆泽明',
      membersSummary: '陆泽明、王思瑶、赵明宇',
      phone: '13910028831',
      issueDate: '2026-10-27',
      createdAt: '2026-10-27 16:40:00',
      createdBy: '王秘书（秘书处管理员）',
      status: 'pending_send',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-wrk-3',
      certNo: 'CERT-2026-WRK-000103',
      tplId: 'cert-tpl-wrk-3rd',
      competitionId: 'comp-2026-iov-works',
      competitionTitle: wrkComp2,
      recipientName: '交大思源供应链守卫者',
      university: '上海交通大学',
      teamName: '交大思源供应链守卫者',
      captainName: '沈浩天',
      membersSummary: '沈浩天、吴雨辰、许嘉琪',
      phone: '13761280092',
      issueDate: '2026-10-26',
      createdAt: '2026-10-26 15:10:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-26 18:00:00',
      sendChannel: '站内信+邮件',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-wrk-4',
      certNo: 'CERT-2026-WRK-000104',
      tplId: 'cert-tpl-wrk-innov',
      competitionId: 'comp-2026-cloudnative-works',
      competitionTitle: wrkComp3,
      recipientName: '求是云盾零信任战队',
      university: '浙江大学',
      teamName: '求是云盾零信任战队',
      captainName: '顾承宇',
      membersSummary: '顾承宇、宋清岚、何致远',
      phone: '13588421190',
      issueDate: '2026-10-26',
      createdAt: '2026-10-26 11:30:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-26 14:20:00',
      sendChannel: '站内信',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-wrk-5',
      certNo: 'CERT-2026-WRK-000105',
      tplId: 'cert-tpl-wrk-org',
      competitionId: 'comp-2026-openharmony-sec',
      competitionTitle: wrkComp1,
      recipientName: '清华大学',
      university: '清华大学',
      issueDate: '2026-10-25',
      createdAt: '2026-10-25 14:00:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-25 17:30:00',
      sendChannel: '站内信+邮件',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-wrk-6',
      certNo: 'CERT-2026-WRK-000106',
      tplId: 'cert-tpl-wrk-teacher',
      competitionId: 'comp-2026-openharmony-sec',
      competitionTitle: wrkComp1,
      recipientName: '赵振宇',
      university: '北京航空航天大学',
      teamName: '北航灵盾智护创新队',
      phone: '13800138001',
      issueDate: '2026-10-25',
      createdAt: '2026-10-25 14:10:00',
      createdBy: '组委会超级管理员',
      status: 'pending_send',
      rosterType: 'works_finalist',
    }),
    // —— 参赛学生示例证书（覆盖作品赛与防护赛、已发送与待发放状态） ——
    buildSampleCert({
      id: 'cert-rec-stu-wrk-1',
      certNo: 'CERT-2026-WRK-000107',
      tplId: 'cert-tpl-wrk-1st',
      recipientType: '参赛学生',
      competitionId: 'comp-2026-openharmony-sec',
      competitionTitle: wrkComp1,
      recipientName: '林远航',
      university: '北京航空航天大学',
      teamName: '北航灵盾智护创新队',
      phone: '13810246921',
      idCard: '11010820030516421X',
      issueDate: '2026-10-28',
      createdAt: '2026-10-28 11:05:00',
      createdBy: '王秘书（秘书处管理员）',
      status: 'sent',
      sentAt: '2026-10-28 14:30:00',
      sendChannel: '站内信+邮件',
      rosterType: 'works_finalist',
    }),
    buildSampleCert({
      id: 'cert-rec-stu-def-1',
      certNo: 'XXCUP-2026-DEF-00990',
      tplId: 'cert-tpl-def-1st',
      recipientType: '参赛学生',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '周予安',
      university: '北京航空航天大学',
      teamName: '北航智盾先锋队',
      phone: '13610887732',
      idCard: '110108200402091528',
      issueDate: '2026-10-27',
      createdAt: '2026-10-27 10:15:00',
      createdBy: '组委会超级管理员',
      status: 'pending_send',
      rosterType: 'defense_final',
    }),
    // —— 防护赛示例证书（覆盖全部 7 个预置奖项） ——
    buildSampleCert({
      id: 'cert-rec-def-1',
      certNo: 'XXCUP-2026-DEF-00981',
      tplId: 'cert-tpl-def-1st',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '北航智盾先锋队',
      university: '北京航空航天大学',
      teamName: '北航智盾先锋队',
      captainName: '林远航',
      membersSummary: '林远航、陈默、周予安、苏沐宸',
      phone: '13810246921',
      issueDate: '2026-10-27',
      createdAt: '2026-10-27 09:30:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-27 13:45:00',
      sendChannel: '站内信+邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-def-2',
      certNo: 'XXCUP-2026-DEF-00982',
      tplId: 'cert-tpl-def-2nd',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '清华水木云盾队',
      university: '清华大学',
      teamName: '清华水木云盾队',
      captainName: '郑宇凡',
      membersSummary: '郑宇凡、韩雨薇、杨启航',
      phone: '13911220033',
      issueDate: '2026-10-26',
      createdAt: '2026-10-26 10:15:00',
      createdBy: '王秘书（秘书处管理员）',
      status: 'sent',
      sentAt: '2026-10-26 14:50:00',
      sendChannel: '站内信+邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-def-3',
      certNo: 'XXCUP-2026-DEF-00983',
      tplId: 'cert-tpl-def-3rd',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '北邮鸿雁护网一队',
      university: '北京邮电大学',
      teamName: '北邮鸿雁护网一队',
      captainName: '马嘉诚',
      membersSummary: '马嘉诚、徐文博、刘知行',
      phone: '13699881122',
      issueDate: '2026-10-24',
      createdAt: '2026-10-24 16:00:00',
      createdBy: '王秘书（秘书处管理员）',
      status: 'pending_send',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-def-4',
      certNo: 'XXCUP-2026-DEF-00984',
      tplId: 'cert-tpl-def-trust',
      competitionId: 'comp-2026-data',
      competitionTitle: defComp2,
      recipientName: '珞珈密盾创新战队',
      university: '武汉大学',
      teamName: '珞珈密盾创新战队',
      captainName: '邓思远',
      membersSummary: '邓思远、胡若楠、高志恒',
      phone: '13777112244',
      issueDate: '2026-10-24',
      createdAt: '2026-10-24 11:20:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-24 15:30:00',
      sendChannel: '邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-def-5',
      certNo: 'XXCUP-2026-DEF-00985',
      tplId: 'cert-tpl-def-practice',
      competitionId: 'comp-2026-data',
      competitionTitle: defComp2,
      recipientName: '未名湖智能体防御阵线',
      university: '北京大学',
      teamName: '未名湖智能体防御阵线',
      captainName: '黄景行',
      membersSummary: '黄景行、方知夏、谢宇航',
      phone: '13801012233',
      issueDate: '2026-10-23',
      createdAt: '2026-10-23 15:40:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-23 18:10:00',
      sendChannel: '站内信+邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-extra-univ-1',
      certNo: 'XXCUP-2026-DEF-00988',
      tplId: 'cert-tpl-def-org',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '北京航空航天大学',
      university: '北京航空航天大学',
      issueDate: '2026-10-25',
      createdAt: '2026-10-25 11:00:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-25 15:10:00',
      sendChannel: '站内信+邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-def-teacher',
      certNo: 'XXCUP-2026-DEF-00989',
      tplId: 'cert-tpl-def-teacher',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '孙立群',
      university: '清华大学',
      teamName: '清华水木云盾队',
      phone: '13800138002',
      issueDate: '2026-10-25',
      createdAt: '2026-10-25 11:30:00',
      createdBy: '组委会超级管理员',
      status: 'sent',
      sentAt: '2026-10-25 15:20:00',
      sendChannel: '站内信+邮件',
      rosterType: 'defense_final',
    }),
    buildSampleCert({
      id: 'cert-rec-extra-void-1',
      certNo: 'XXCUP-2026-DEF-00801',
      tplId: 'cert-tpl-def-2nd',
      competitionId: 'comp-2026-main',
      competitionTitle: defComp1,
      recipientName: '0ops-Next战队',
      university: '上海交通大学',
      teamName: '0ops-Next战队',
      captainName: '陈默',
      phone: '13918273645',
      idCard: '310104200304128812',
      issueDate: '2026-10-20',
      createdAt: '2026-10-20 09:40:00',
      createdBy: '组委会超级管理员',
      status: 'voided',
      sentAt: '2026-10-20 13:00:00',
      sendChannel: '站内信',
      voidedAt: '2026-10-24 10:15:00',
      voidedBy: '王秘书（秘书处管理员）',
      voidReason: '队员姓名勘误重发（原证作废）',
      reissueNewCertNo: 'XXCUP-2026-DEF-00982',
      rosterType: 'defense_final',
    }),
  ];

  // 兼容前台既有核验日志及历史查询示例记录
  const mappedLegacy: ManagedCertificateRecord[] = CERTIFICATE_RECORDS.slice(0, 3).map(
    (rec: CertificateRecord, idx) => {
      const isTeacher = rec.awardLevel.includes('指导教师');
      const tpl = getTpl(isTeacher ? 'cert-tpl-def-teacher' : 'cert-tpl-def-1st');
      const issueIso = parseChineseDateToIso(rec.issueDate);
      const verifyCode = rec.verifyHash || generateCertVerifyCode(rec.certId, rec.holderName);
      return {
        id: `cert-rec-${idx + 1}`,
        certNo: rec.certId,
        competitionCategory: idx === 1 ? '作品赛' : '防护赛',
        competitionId: 'comp-2026-main',
        competitionTitle: rec.trackTitle,
        awardName:
          idx === 1
            ? '作品赛一等奖'
            : isTeacher
            ? '优秀指导教师奖'
            : '防护赛一等奖',
        recipientType: isTeacher ? '指导教师' : '参赛队伍',
        recipientName: rec.teamName || rec.holderName,
        university: rec.university,
        teamName: rec.teamName,
        captainName: rec.holderName,
        phone: idx === 2 ? '13810246921' : `1380013${String(1000 + idx * 137).slice(-4)}`,
        idCard: rec.idCard,
        issueDate: issueIso,
        templateId: tpl.id,
        templateName: tpl.templateName,
        templateVersion: tpl.currentVersion,
        numberingRuleVersion: tpl.currentSnapshot.numberingRuleVersion,
        templateSnapshot: tpl.currentSnapshot,
        antiFakeMethod: 'both',
        verifyCode,
        qrVerifyUrl: buildCertQrPayload(rec.certId, verifyCode),
        status: 'sent',
        createdAt: `${issueIso} 10:00:00`,
        createdBy: '组委会超级管理员',
        sentAt: `${issueIso} 14:30:00`,
        sendChannel: '站内信+邮件',
        sentBy: '组委会超级管理员',
        downloadCount: 2,
        sourceRosterSnapshotType: idx === 1 ? 'works_finalist' : 'defense_final',
      };
    }
  );

  return [...extraSamples, ...mappedLegacy];
})();

export const INITIAL_CERT_QUERY_LOGS: CertQueryAuditLog[] = [
  {
    id: 'cql-1',
    queryTime: '2026-10-28 14:22:18',
    certNoInput: 'XXCUP-2026-08921',
    identityInput: '张明远',
    method: 'dual_match',
    result: 'valid',
    matchedCertId: 'cert-rec-1',
    ip: '114.242.18.92',
  },
  {
    id: 'cql-2',
    queryTime: '2026-10-28 13:05:44',
    certNoInput: 'XXCUP-2026-DEF-00801',
    identityInput: '陈默',
    method: 'qr_scan',
    result: 'voided',
    matchedCertId: 'cert-rec-extra-void-1',
    ip: '101.86.42.19',
  },
];
