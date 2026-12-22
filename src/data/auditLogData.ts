import type {
  AuditBehaviorType,
  AuditDiffItem,
  AuditLogEntry,
  AuditOperatorRole,
} from '../components/AuthAndUserCenter';
import type { PlatformDirectoryUser } from '../components/TeamRegistrationSystem';

export type AuditResultStandard = '成功' | '失败' | '异常';

export const AUDIT_OPERATOR_ROLE_OPTIONS: ('全部' | AuditOperatorRole)[] = [
  '全部',
  '普通用户',
  '学生',
  '教师',
  '高校专家',
  '大赛专家',
  '高校管理员',
  '秘书处',
  '超级管理员',
  '系统',
];

export const AUDIT_BEHAVIOR_TYPE_OPTIONS: ('全部' | AuditBehaviorType)[] = [
  '全部',
  '用户登录',
  '密码变更',
  '用户报名',
  '团队审核',
  '作品提交',
  '作品审核',
  '评分',
  '权限与配置变更',
  '数据导入导出',
  '系统异常',
];

export const AUDIT_RESULT_OPTIONS: ('全部' | AuditResultStandard)[] = [
  '全部',
  '成功',
  '失败',
  '异常',
];

export const AUDIT_LOG_DEFAULT_START = '2026-10-22 00:00:00';
export const AUDIT_LOG_DEFAULT_END = '2026-10-28 23:59:59';
export const AUDIT_LOG_MAX_SPAN_DAYS = 365;

/** 严格脱敏敏感文本（身份证号、手机号、邮箱、密码/Token/密钥） */
export function maskSensitiveAuditText(input: string): string {
  if (!input) return '';
  let text = String(input);
  // 1. 密码/Token/密钥键值对脱敏
  text = text.replace(
    /(password|passwd|pwd|secret|token|apikey|api_key|密码|口令|密钥)\s*[:=：]\s*([^\s,，;；]+)/gi,
    '$1: ******'
  );
  // 2. 18位/15位身份证号脱敏
  text = text.replace(/\b(\d{4})\d{10}(\d{3}[\dXx])\b/g, '$1**********$2');
  text = text.replace(/\b(\d{4})\d{7}(\d{4})\b/g, '$1*******$2');
  // 3. 11位大陆手机号脱敏
  text = text.replace(/(?<!\d)(1[3-9]\d)\d{4}(\d{4})(?!\d)/g, '$1****$2');
  // 4. 邮箱脱敏
  text = text.replace(
    /\b([A-Za-z0-9._%+-])([A-Za-z0-9._%+-]*)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    (_, first: string, rest: string, domain: string) =>
      `${first}${rest.length > 1 ? '***' : '*'}${domain}`
  );
  return text;
}

export function maskPhoneNumber(phone?: string): string {
  if (!phone) return '';
  const cleaned = phone.trim();
  if (/^1[3-9]\d{9}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)}****${cleaned.slice(7)}`;
  }
  return maskSensitiveAuditText(cleaned);
}

export function mapAuditResultToStandard(
  result: AuditLogEntry['result']
): AuditResultStandard {
  if (result === '成功') return '成功';
  if (result === '异常' || result === '风控拦截') return '异常';
  return '失败';
}

export function inferBehaviorTypeFromEntry(entry: AuditLogEntry): AuditBehaviorType {
  if (entry.behaviorType) return entry.behaviorType;
  const text = `${entry.action} ${entry.detail}`.toLowerCase();

  if (
    entry.result === '异常' ||
    entry.result === '风控拦截' ||
    /异常|越权|防刷|限频|转码失败|打包失败|超时|报错|拦截/.test(text)
  ) {
    return '系统异常';
  }
  if (/导出|导入|excel|csv|模板下载/.test(text)) {
    return '数据导入导出';
  }
  if (/密码|重置口令|找回密码/.test(text)) {
    return '密码变更';
  }
  if (/登录|登出|退出|2fa|双因子|锁定|单点下线/.test(text)) {
    return '用户登录';
  }
  if (/打分|评分|暂存评分|作废评分|评审开关|分配.*专家|增派专家|移除专家/.test(text)) {
    return '评分';
  }
  if (/作品提交|补充修改|版本升级|附件|作品暂存/.test(text)) {
    return '作品提交';
  }
  if (/作品审核|作品合规|作品赛.*资格审核/.test(text)) {
    return '作品审核';
  }
  if (/审核|驳回|终审|复核|晋级名单|认证通过|驳回.*认证/.test(text)) {
    return '团队审核';
  }
  if (
    /建队|报名|暂存|邀请|同意加入|拒绝邀请|移除成员|解散队伍|撤回提报|重新提交/.test(
      text
    )
  ) {
    return '用户报名';
  }
  return '权限与配置变更';
}

export function inferOperatorRoleFromEntry(
  entry: AuditLogEntry,
  matchedUser?: PlatformDirectoryUser
): AuditOperatorRole {
  if (entry.operatorRole) return entry.operatorRole;
  const op = `${entry.operator} ${entry.action}`.toLowerCase();
  if (op === '系统' || op.includes('系统自动') || op.includes('定时任务')) {
    return '系统';
  }
  if (op.includes('超级管理员') || op.includes('组委会超级管理员') || op === 'admin') {
    return '超级管理员';
  }
  if (op.includes('秘书处')) {
    return '秘书处';
  }
  if (op.includes('高校管理员') || op.includes('tsinghua_admin') || op.includes('buaa_admin')) {
    return '高校管理员';
  }
  if (op.includes('高校专家') || op.includes('school_expert')) {
    return '高校专家';
  }
  if (op.includes('大赛专家') || op.includes('comp_expert') || op.includes('competition_expert') || op.includes('专家') || op.includes('expert')) {
    return '大赛专家';
  }
  if (matchedUser) {
    if (matchedUser.tags?.includes('超级管理员') || matchedUser.username === 'admin') {
      return '超级管理员';
    }
    if (
      matchedUser.extendedRoles?.includes('秘书处') ||
      matchedUser.tags?.includes('秘书处管理员')
    ) {
      return '秘书处';
    }
    if (
      matchedUser.extendedRoles?.includes('高校管理员') ||
      matchedUser.tags?.includes('高校管理员')
    ) {
      return '高校管理员';
    }
    if (
      matchedUser.extendedRoles?.includes('高校专家') ||
      matchedUser.tags?.includes('高校专家')
    ) {
      return '高校专家';
    }
    if (
      matchedUser.extendedRoles?.includes('大赛专家') ||
      matchedUser.tags?.includes('大赛专家')
    ) {
      return '大赛专家';
    }
    if (matchedUser.baseRole === '教师') return '教师';
    if (matchedUser.baseRole === '学生') return '学生';
    return '普通用户';
  }
  if (op.includes('教师') || op.includes('老师')) return '教师';
  if (op.includes('学生') || op.includes('学籍')) return '学生';
  return '普通用户';
}

export function inferBusinessObjectFromEntry(entry: AuditLogEntry): string {
  if (entry.businessObject) return maskSensitiveAuditText(entry.businessObject);
  if (entry.relatedWork) return maskSensitiveAuditText(entry.relatedWork);
  if (entry.relatedTeam) return maskSensitiveAuditText(entry.relatedTeam);
  if (entry.relatedCompetition) return maskSensitiveAuditText(entry.relatedCompetition);
  if (entry.configModule) return maskSensitiveAuditText(entry.configModule);
  if (entry.relatedUser) return maskSensitiveAuditText(entry.relatedUser);

  const matchAngle = entry.detail.match(/《([^》]+)》/);
  if (matchAngle) return maskSensitiveAuditText(matchAngle[1]);
  const matchBracket = entry.detail.match(/【([^】]+)】/);
  if (matchBracket) return maskSensitiveAuditText(matchBracket[1]);
  const matchColon = entry.detail.match(/(?:赛事|队伍|作品|用户|申请人|目标账号)[：:]\s*([^\n,，;；]+)/);
  if (matchColon) return maskSensitiveAuditText(matchColon[1]);
  return maskSensitiveAuditText(entry.action);
}

export interface NormalizedAuditLogRecord {
  raw: AuditLogEntry;
  id: string;
  logNo: string;
  time: string;
  operatorDisplay: string;
  operatorName: string;
  operatorAccount: string;
  operatorPhoneMasked: string;
  operatorPhoneRawForSearch: string;
  operatorRole: AuditOperatorRole;
  ip: string;
  location: string;
  device: string;
  behaviorType: AuditBehaviorType;
  actionSummary: string;
  businessObject: string;
  businessId: string;
  standardResult: AuditResultStandard;
  failureReason: string;
  detailText: string;
  relatedCompetition?: string;
  relatedTeam?: string;
  relatedWork?: string;
  relatedUser?: string;
  configModule?: string;
  versionInfo?: string;
  diffSnapshots?: AuditDiffItem[];
  dataTransferMeta?: AuditLogEntry['dataTransferMeta'];
  exceptionMeta?: AuditLogEntry['exceptionMeta'];
}

export function normalizeAuditLogRecord(
  entry: AuditLogEntry,
  fallbackIndex: number,
  platformUsers: PlatformDirectoryUser[] = []
): NormalizedAuditLogRecord {
  const opStr = (entry.operator || '').trim();
  const parenMatch = opStr.match(/^(.+?)[（(]([^()（）]+)[）)]$/);
  const parsedName = entry.operatorName || (parenMatch ? parenMatch[1].trim() : '');
  const parsedAcc =
    entry.operatorAccount || (parenMatch ? parenMatch[2].trim() : opStr);

  const matchedUser = platformUsers.find(
    (u) =>
      !u.isDeleted &&
      ((parsedAcc && (u.username || '').toLowerCase() === parsedAcc.toLowerCase()) ||
        (parsedName && (u.realName || u.name) === parsedName) ||
        (opStr && (u.username || '').toLowerCase() === opStr.toLowerCase()))
  );

  const operatorRole = inferOperatorRoleFromEntry(entry, matchedUser);
  const isSystem = operatorRole === '系统' || opStr === '系统';

  const operatorName = isSystem
    ? '系统'
    : parsedName || matchedUser?.realName || matchedUser?.name || opStr || '未知用户';
  const operatorAccount = isSystem
    ? 'system'
    : matchedUser?.username || parsedAcc || opStr || '-';

  const rawPhone = entry.operatorPhone || matchedUser?.phone || '';
  const operatorPhoneMasked = maskPhoneNumber(rawPhone);

  const operatorDisplay = isSystem
    ? '系统'
    : operatorName !== operatorAccount && operatorAccount !== '-'
    ? `${operatorName} (${operatorAccount})`
    : operatorName;

  const datePart = (entry.time || '2026-10-28').slice(0, 10).replace(/-/g, '');
  const logNo =
    entry.logNo || `AUD-${datePart}-${String(fallbackIndex + 1).padStart(4, '0')}`;

  const behaviorType = inferBehaviorTypeFromEntry(entry);
  const standardResult = mapAuditResultToStandard(entry.result);
  const actionSummary = maskSensitiveAuditText(entry.action);
  const detailText = maskSensitiveAuditText(entry.detail);
  const businessObject = inferBusinessObjectFromEntry(entry);

  let failureReason = entry.failureReason ? maskSensitiveAuditText(entry.failureReason) : '';
  if (!failureReason && standardResult !== '成功') {
    const reasonMatch = detailText.match(/(?:原因|理由|错误|异常)[：:]\s*([^\n]+)/);
    failureReason = reasonMatch ? reasonMatch[1].trim() : detailText;
  }

  return {
    raw: entry,
    id: entry.id,
    logNo,
    time: entry.time,
    operatorDisplay,
    operatorName,
    operatorAccount,
    operatorPhoneMasked,
    operatorPhoneRawForSearch: rawPhone,
    operatorRole,
    ip: isSystem ? '' : entry.ip || '',
    location: maskSensitiveAuditText(entry.location || ''),
    device: maskSensitiveAuditText(entry.device || ''),
    behaviorType,
    actionSummary,
    businessObject,
    businessId: entry.businessId || '-',
    standardResult,
    failureReason,
    detailText,
    relatedCompetition: entry.relatedCompetition
      ? maskSensitiveAuditText(entry.relatedCompetition)
      : undefined,
    relatedTeam: entry.relatedTeam ? maskSensitiveAuditText(entry.relatedTeam) : undefined,
    relatedWork: entry.relatedWork ? maskSensitiveAuditText(entry.relatedWork) : undefined,
    relatedUser: entry.relatedUser ? maskSensitiveAuditText(entry.relatedUser) : undefined,
    configModule: entry.configModule ? maskSensitiveAuditText(entry.configModule) : undefined,
    versionInfo: entry.versionInfo ? maskSensitiveAuditText(entry.versionInfo) : undefined,
    diffSnapshots: entry.diffSnapshots?.map((d) => ({
      field: d.field,
      before: maskSensitiveAuditText(d.before),
      after: maskSensitiveAuditText(d.after),
    })),
    dataTransferMeta: entry.dataTransferMeta
      ? {
          ...entry.dataTransferMeta,
          filterSummary: maskSensitiveAuditText(entry.dataTransferMeta.filterSummary),
        }
      : undefined,
    exceptionMeta: entry.exceptionMeta
      ? {
          ...entry.exceptionMeta,
          stackSummary: maskSensitiveAuditText(entry.exceptionMeta.stackSummary),
          affectedObject: maskSensitiveAuditText(entry.exceptionMeta.affectedObject),
        }
      : undefined,
  };
}

/** 预置全量行为审计日志示例（严格覆盖 10 大行为类别全部事件、全部细化角色、成败及异常场景） */
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  // ===================== 1. 权限与配置变更（8条全场景） =====================
  {
    id: 'log-cfg-01',
    logNo: 'AUD-20261028-0068',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-28 16:50:12',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '修改作品赛报名配置（附件上传规则与评分维度权重）',
    businessObject: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    result: '成功',
    detail: '调整作品附件总大小上限为 6 GB，评分维度权重合计 100%。',
  },
  {
    id: 'log-cfg-02',
    logNo: 'AUD-20261028-0067',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-28 16:35:04',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '修改防护赛报名配置（截止时间与单校晋级名额上限）',
    businessObject: '2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛',
    result: '成功',
    detail: '调整报名截止时间与高校晋级推荐上限配置。',
  },
  {
    id: 'log-cfg-03',
    logNo: 'AUD-20261027-0066',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-27 17:05:48',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '批量停用高校专家与大赛专家库账号',
    businessObject: '王志强 (expert_wangzq) 等 2 名专家',
    result: '成功',
    detail: '将到期未续聘评审专家状态由“在用”调整为“停用”。',
  },
  {
    id: 'log-cfg-04',
    logNo: 'AUD-20261027-0065',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-27 15:18:22',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '授予高校管理员与高校专家扩展角色权限',
    businessObject: '赵振宇 (zhaozhenyu) · 北京航空航天大学',
    result: '成功',
    detail: '为用户授权本校高校管理员与高校专家扩展身份。',
  },
  {
    id: 'log-cfg-05',
    logNo: 'AUD-20261026-0064',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-26 11:42:00',
    device: 'macOS / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '新增并启用作品赛/防护赛荣誉证书模板',
    businessObject: '作品赛-作品赛一等奖-参赛队伍荣誉证书模板',
    result: '成功',
    detail: '预置作品赛 6 项及防护赛 7 项荣誉证书模板并设为启用。',
  },
  {
    id: 'log-cfg-06',
    logNo: 'AUD-20261025-0063',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-25 14:15:00',
    device: 'macOS / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '正式签发并批量发送电子证书',
    businessObject: 'CERT-2026-WRK-000101 等 6 张证书',
    result: '成功',
    detail: '通过站内信+邮件推送获奖证书发放通知。',
  },
  {
    id: 'log-cfg-07',
    logNo: 'AUD-20261024-0062',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-24 10:15:00',
    device: 'macOS / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '作废已发电子证书（队员姓名勘误重发）',
    businessObject: 'XXCUP-2026-DEF-00801（0ops-Next战队）',
    result: '成功',
    detail: '作废原证并关联补办新证 XXCUP-2026-DEF-00982。',
  },
  {
    id: 'log-cfg-08',
    logNo: 'AUD-20261023-0061',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-23 09:30:00',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '权限与配置变更',
    action: '更新首页往届回顾内容与平台公告置顶配置',
    businessObject: '首页配置 / 往届回顾（2021-2025）',
    result: '成功',
    detail: '发布五届赛事发展历程与历届获奖名单图文详情。',
  },

  // ===================== 2. 评分（7条全场景） =====================
  {
    id: 'log-score-01',
    logNo: 'AUD-20261028-0060',
    operator: '陈思远 (comp_expert_chen)',
    operatorName: '陈思远',
    operatorAccount: 'comp_expert_chen',
    operatorPhone: '13911223344',
    operatorRole: '大赛专家',
    ip: '114.242.18.67',
    location: '北京市朝阳区',
    time: '2026-10-28 16:20:05',
    device: 'macOS 15.0 / Chrome 130.0',
    behaviorType: '评分',
    action: '初赛评审修改并重新提交作品评分',
    businessObject: 'LLM-GuardMesh（北航灵盾智护创新队）',
    result: '成功',
    detail: '总评分由 88.5 分调整为 91.0 分。',
  },
  {
    id: 'log-score-02',
    logNo: 'AUD-20261028-0059',
    operator: '孙立群 (sunliqun)',
    operatorName: '孙立群',
    operatorAccount: 'sunliqun',
    operatorPhone: '13800138002',
    operatorRole: '大赛专家',
    ip: '166.111.4.88',
    location: '北京市海淀区',
    time: '2026-10-28 15:52:10',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '评分',
    action: '初赛评审正式提交作品评分',
    businessObject: 'ZK-ModelProof（清华紫荆安全智算队）',
    result: '成功',
    detail: '完成各维度打分并提交正式初赛评语，总分 89.5 分。',
  },
  {
    id: 'log-score-03',
    logNo: 'AUD-20261027-0058',
    operator: '赵振宇 (zhaozhenyu)',
    operatorName: '赵振宇',
    operatorAccount: 'zhaozhenyu',
    operatorPhone: '13800138001',
    operatorRole: '高校专家',
    ip: '202.112.128.77',
    location: '北京市海淀区',
    time: '2026-10-27 19:22:14',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '评分',
    action: '校内评审暂存作品评分草稿',
    businessObject: 'OmniWatermark（北航极光鉴伪实验室）',
    result: '成功',
    detail: '暂存试打分草稿，作品保持未评状态。',
  },
  {
    id: 'log-score-04',
    logNo: 'AUD-20261027-0057',
    operator: '赵振宇 (zhaozhenyu)',
    operatorName: '赵振宇',
    operatorAccount: 'zhaozhenyu',
    operatorPhone: '13800138001',
    operatorRole: '高校专家',
    ip: '202.112.128.77',
    location: '北京市海淀区',
    time: '2026-10-27 19:45:02',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '评分',
    action: '校内评审正式提交作品评分',
    businessObject: 'RAG-Sentinel（北航知微RAG防线队）',
    result: '成功',
    detail: '校内评审提交正式评分，总分 86.0 分。',
  },
  {
    id: 'log-score-05',
    logNo: 'AUD-20261026-0056',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-26 14:10:33',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '评分',
    action: '校内评审分配高校专家至参赛作品',
    businessObject: 'RustTEE-Micro 等 4 项本校作品',
    result: '成功',
    detail: '按学科关键词避嫌分配 3 名在用高校专家。',
  },
  {
    id: 'log-score-06',
    logNo: 'AUD-20261025-0055',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-25 16:00:18',
    device: 'macOS / Chrome 130.0',
    behaviorType: '评分',
    action: '初赛评审增派并移除回避大赛专家',
    businessObject: 'ModelSBOM-Guard（交大思源供应链守卫者）',
    result: '成功',
    detail: '因同校回避移除 1 名大赛专家并增派 1 名替代专家。',
  },
  {
    id: 'log-score-07',
    logNo: 'AUD-20261024-0054',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-24 18:00:00',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '评分',
    action: '开启作品赛初赛评审评分通道开关并作废异常分差评分',
    businessObject: '2026“XX杯”开源操作系统内核与机密计算作品赛',
    result: '成功',
    detail: '开启初赛专家评审开关，并标记 1 条异常分差评分为待复评。',
  },

  // ===================== 3. 作品审核（9条全场景：覆盖作品赛与防护赛全部审核事件） =====================
  {
    id: 'log-waud-01',
    logNo: 'AUD-20261028-0053',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-28 15:25:10',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛高校报名资格与作品合规审核通过',
    businessObject: 'LLM-GuardMesh（北航灵盾智护创新队）',
    result: '成功',
    detail: '核验队伍学籍与 4 类作品附件齐全合规，准予进入校内评审。',
  },
  {
    id: 'log-waud-02',
    logNo: 'AUD-20261028-0052',
    operator: '李明哲 (tsinghua_admin)',
    operatorName: '李明哲',
    operatorAccount: 'tsinghua_admin',
    operatorPhone: '13900001002',
    operatorRole: '高校管理员',
    ip: '166.111.4.100',
    location: '北京市海淀区',
    time: '2026-10-28 14:32:18',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛高校报名资格与作品合规审核驳回',
    businessObject: '紫荆云网态势感知系统（紫荆算网战队）',
    result: '失败',
    failureReason: '演示视频缺少关键模块实机运行录屏，且技术方案未附系统架构图',
    detail: '退回队伍补充材料后重新提报。',
  },
  {
    id: 'log-waud-03',
    logNo: 'AUD-20261028-0051',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-28 13:50:44',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛高校批量资格审核通过（3 支队伍）',
    businessObject: '北航知微RAG防线队、北航星核Rust安全组 等 3 队',
    result: '成功',
    detail: '批量核验通过 3 支作品赛报名队伍。',
  },
  {
    id: 'log-waud-04',
    logNo: 'AUD-20261027-0050',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-27 16:40:12',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛高校推荐晋级名单提报至秘书处',
    businessObject: '北航灵盾智护创新队、北航极光鉴伪实验室',
    result: '成功',
    detail: '依据校内评审均分排名提报 2 支推荐晋级队伍并附盖章证明。',
  },
  {
    id: 'log-waud-05',
    logNo: 'AUD-20261027-0049',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-27 16:42:08',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛高校标记未晋级队伍（校内淘汰）',
    businessObject: 'VoiceShield-Lite（北航深眸语音鉴伪小组）',
    result: '成功',
    detail: '受单校推荐名额上限限制标记为校内未晋级。',
  },
  {
    id: 'log-waud-06',
    logNo: 'AUD-20261027-0048',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-27 11:20:30',
    device: 'macOS / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛秘书处晋级名单复核通过（批量审核）',
    businessObject: '清华大学、北京航空航天大学 作品赛晋级名单',
    result: '成功',
    detail: '复核通过并进入最终决赛名单。',
  },
  {
    id: 'log-waud-07',
    logNo: 'AUD-20261026-0047',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-26 17:15:40',
    device: 'macOS / Chrome 130.0',
    behaviorType: '作品审核',
    action: '作品赛秘书处晋级名单复核驳回',
    businessObject: '华中科技大学 作品赛晋级提报批次',
    result: '失败',
    failureReason: '推荐表缺少校内评审均分公示截图及学院盖章件',
    detail: '退回高校管理员补充盖章公示材料后重报。',
  },
  {
    id: 'log-waud-08',
    logNo: 'AUD-20261025-0046',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-25 14:48:21',
    device: 'macOS / Chrome 130.0',
    behaviorType: '作品审核',
    action: '防护赛赛后WP解题报告与复盘材料合规审核通过',
    businessObject: '北航智盾先锋队（2026防护赛WP报告）',
    result: '成功',
    detail: '核验防护赛决赛题解报告完整性与无抄袭异常，予以通过。',
  },
  {
    id: 'log-waud-09',
    logNo: 'AUD-20261024-0045',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-24 16:05:19',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品审核',
    action: '防护赛复盘报告审核驳回（附件加密无法查阅）',
    businessObject: '0ops-Next战队（2026防护赛WP报告）',
    result: '失败',
    failureReason: '提交的 PDF 报告设置了打开口令且缺少关键截图证明',
    detail: '退回队伍重新上传无密码标准版 PDF 报告。',
  },

  // ===================== 4. 团队审核（8条全场景：覆盖防护赛与认证审核） =====================
  {
    id: 'log-taud-01',
    logNo: 'AUD-20261028-0044',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-28 12:18:44',
    device: 'macOS / Chrome 130.0',
    behaviorType: '团队审核',
    action: '防护赛秘书处终审通过（批量审核 2 所高校）',
    businessObject: '北京航空航天大学、清华大学 晋级申报批次',
    result: '成功',
    detail: '复核通过 7 支晋级队伍并纳入最终参赛队伍清单。',
  },
  {
    id: 'log-taud-02',
    logNo: 'AUD-20261027-0043',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-27 10:15:30',
    device: 'macOS / Chrome 130.0',
    behaviorType: '团队审核',
    action: '防护赛秘书处终审退回高校晋级提报单',
    businessObject: '北京航空航天大学 防护赛晋级提报批次',
    result: '失败',
    failureReason: '上传的校赛成绩证明 PDF 未加盖学院或教务部门公章',
    detail: '已通知高校管理员补充盖章件后重新提报。',
  },
  {
    id: 'log-taud-03',
    logNo: 'AUD-20261026-0042',
    operator: '李明哲 (tsinghua_admin)',
    operatorName: '李明哲',
    operatorAccount: 'tsinghua_admin',
    operatorPhone: '13900001002',
    operatorRole: '高校管理员',
    ip: '166.111.4.100',
    location: '北京市海淀区',
    time: '2026-10-26 15:20:00',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '团队审核',
    action: '防护赛高校资格审核通过参赛队伍',
    businessObject: '清华水木云盾队',
    result: '成功',
    detail: '全队学籍与指导教师资质核验有效，通过资格审核。',
  },
  {
    id: 'log-taud-04',
    logNo: 'AUD-20261026-0041',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-26 10:11:18',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '团队审核',
    action: '防护赛高校资格审核驳回参赛队伍',
    businessObject: '北航凌云密算战队',
    result: '失败',
    failureReason: '队伍简介未注明学院实验室安全合规备案号',
    detail: '已解锁队伍编辑权限，退回队长修改重报。',
  },
  {
    id: 'log-taud-05',
    logNo: 'AUD-20261025-0040',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-25 18:05:12',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '团队审核',
    action: '防护赛高校晋级队伍名单提报（含撤销后重提）',
    businessObject: '北航智盾先锋队 等 3 支队伍',
    result: '成功',
    detail: '上传校赛成绩单并提交至秘书处终审队列。',
  },
  {
    id: 'log-taud-06',
    logNo: 'AUD-20261024-0039',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-24 14:22:09',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '团队审核',
    action: '审核通过本校学生学籍与指导教师资格认证',
    businessObject: '林远航 (linyuanhang) / 赵振宇 (zhaozhenyu)',
    result: '成功',
    detail: '核验学生证与教工在职证明材料有效。',
  },
  {
    id: 'log-taud-07',
    logNo: 'AUD-20261023-0038',
    operator: '李明哲 (tsinghua_admin)',
    operatorName: '李明哲',
    operatorAccount: 'tsinghua_admin',
    operatorPhone: '13900001002',
    operatorRole: '高校管理员',
    ip: '166.111.4.100',
    location: '北京市海淀区',
    time: '2026-10-23 11:30:45',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '团队审核',
    action: '高校专家认证审核通过',
    businessObject: '刘教授 (buaa_expert_liu)',
    result: '成功',
    detail: '纳入校内评审高校专家库，初始状态“在用”。',
  },
  {
    id: 'log-taud-08',
    logNo: 'AUD-20261022-0037',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-22 17:40:00',
    device: 'macOS / Chrome 130.0',
    behaviorType: '团队审核',
    action: '大赛专家认证审核驳回',
    businessObject: '张明辉 (exp_apply_09)',
    result: '失败',
    failureReason: '未上传加盖单位公章的评审资质证明材料',
    detail: '退回申请人补充证明后重新提交认证。',
  },

  // ===================== 5. 作品提交（5条全场景） =====================
  {
    id: 'log-wsub-01',
    logNo: 'AUD-20261028-0036',
    operator: '林远航 (linyuanhang)',
    operatorName: '林远航',
    operatorAccount: 'linyuanhang',
    operatorPhone: '13810246921',
    operatorRole: '学生',
    ip: '202.112.128.45',
    location: '北京市海淀区',
    time: '2026-10-28 15:48:33',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '作品提交',
    action: '作品正式提交并升级版本快照（V2.0）',
    businessObject: 'LLM-GuardMesh（北航灵盾智护创新队）',
    result: '成功',
    detail: '替换代码包附件并正式提交至高校资格审核。',
  },
  {
    id: 'log-wsub-02',
    logNo: 'AUD-20261027-0035',
    operator: '林远航 (linyuanhang)',
    operatorName: '林远航',
    operatorAccount: 'linyuanhang',
    operatorPhone: '13810246921',
    operatorRole: '学生',
    ip: '202.112.128.45',
    location: '北京市海淀区',
    time: '2026-10-27 14:12:08',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '作品提交',
    action: '暂存作品赛报名与作品简介草稿',
    businessObject: 'OmniWatermark（北航极光鉴伪实验室）',
    result: '成功',
    detail: '已暂存技术方案摘要与拟邀队员信息。',
  },
  {
    id: 'log-wsub-03',
    logNo: 'AUD-20261026-0034',
    operator: '陆泽明 (luzeming_thu)',
    operatorName: '陆泽明',
    operatorAccount: 'luzeming_thu',
    operatorPhone: '13910028831',
    operatorRole: '学生',
    ip: '166.111.4.55',
    location: '北京市海淀区',
    time: '2026-10-26 20:15:27',
    device: 'macOS / Chrome 130.0',
    behaviorType: '作品提交',
    action: '补充修改已驳回作品并上传新版演示视频与文档',
    businessObject: 'ZK-ModelProof（清华紫荆安全智算队）',
    result: '成功',
    detail: '补全系统架构图与实机录屏后重新提报审核。',
  },
  {
    id: 'log-wsub-04',
    logNo: 'AUD-20261025-0033',
    operator: '沈浩天 (shenht_sjtu)',
    operatorName: '沈浩天',
    operatorAccount: 'shenht_sjtu',
    operatorPhone: '13761280092',
    operatorRole: '学生',
    ip: '202.120.2.101',
    location: '上海市闵行区',
    time: '2026-10-25 19:08:50',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '作品提交',
    action: '首次上传作品 4 类附件（方案/视频/代码包/补充材料）',
    businessObject: 'ModelSBOM-Guard（交大思源供应链守卫者）',
    result: '成功',
    detail: '共上传 6 个附件（合计 428.5 MB），均通过格式与容量校验。',
  },
  {
    id: 'log-wsub-05',
    logNo: 'AUD-20261024-0032',
    operator: '顾承宇 (gucy_zju)',
    operatorName: '顾承宇',
    operatorAccount: 'gucy_zju',
    operatorPhone: '13588421190',
    operatorRole: '学生',
    ip: '210.32.15.88',
    location: '浙江省杭州市',
    time: '2026-10-24 13:44:16',
    device: 'macOS / Safari 18.0',
    behaviorType: '作品提交',
    action: '撤销作品提交申请并退回草稿编辑态',
    businessObject: 'eBPF-LLMShield（求是云盾零信任战队）',
    result: '成功',
    detail: '审核前主动撤回以更新代码包依赖声明文档。',
  },

  // ===================== 6. 用户报名（7条全场景：建队/暂存/邀请/接受/拒绝/移出/解散） =====================
  {
    id: 'log-reg-01',
    logNo: 'AUD-20261028-0031',
    operator: '周明 (zhouming_stu)',
    operatorName: '周明',
    operatorAccount: 'zhouming_stu',
    operatorPhone: '13522334455',
    operatorRole: '学生',
    ip: '219.224.132.18',
    location: '北京市海淀区',
    time: '2026-10-28 11:08:51',
    device: 'Windows 10 / Firefox 131.0',
    behaviorType: '用户报名',
    action: '发起防护赛组队报名并邀请 3 名同校队员与指导教师',
    businessObject: '北航红蓝先锋一队',
    result: '成功',
    detail: '已向受邀队员及指导教师推送站内组队邀请通知。',
  },
  {
    id: 'log-reg-02',
    logNo: 'AUD-20261028-0030',
    operator: '林远航 (linyuanhang)',
    operatorName: '林远航',
    operatorAccount: 'linyuanhang',
    operatorPhone: '13810246921',
    operatorRole: '学生',
    ip: '202.112.128.45',
    location: '北京市海淀区',
    time: '2026-10-28 09:15:02',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '用户报名',
    action: '完成学籍核验并同步参赛报名资格',
    businessObject: '林远航 (linyuanhang)',
    result: '成功',
    detail: '教育部学籍验证通过，解锁防护赛与作品赛组队报名权限。',
  },
  {
    id: 'log-reg-03',
    logNo: 'AUD-20261027-0029',
    operator: '苏沐宸 (sumuchen)',
    operatorName: '苏沐宸',
    operatorAccount: 'sumuchen',
    operatorPhone: '13611002299',
    operatorRole: '学生',
    ip: '202.112.128.52',
    location: '北京市海淀区',
    time: '2026-10-27 16:05:40',
    device: 'macOS / Safari 18.0',
    behaviorType: '用户报名',
    action: '同意接受队伍入队邀请',
    businessObject: '北航天枢攻防战队（防护赛）',
    result: '成功',
    detail: '确认加入队伍担任参赛队员。',
  },
  {
    id: 'log-reg-04',
    logNo: 'AUD-20261026-0028',
    operator: '孙立伟 (sunliwei)',
    operatorName: '孙立伟',
    operatorAccount: 'sunliwei',
    operatorPhone: '13811990022',
    operatorRole: '教师',
    ip: '202.112.128.80',
    location: '北京市海淀区',
    time: '2026-10-26 11:28:15',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '用户报名',
    action: '拒绝指导教师入队邀请',
    businessObject: '北航隐私计算先锋队（作品赛）',
    result: '成功',
    detail: '因本学期指导名额已满拒绝邀请并通知队长。',
  },
  {
    id: 'log-reg-05',
    logNo: 'AUD-20261025-0027',
    operator: '陈思远 (chensiyuan)',
    operatorName: '陈思远',
    operatorAccount: 'chensiyuan',
    operatorPhone: '13788221100',
    operatorRole: '学生',
    ip: '202.112.128.61',
    location: '北京市海淀区',
    time: '2026-10-25 17:45:10',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '用户报名',
    action: '队长移除队伍成员并调整队内角色标签',
    businessObject: '北航固件狩猎二队（防护赛）',
    result: '成功',
    detail: '提交前调整队员阵容并向被移出成员发送通知。',
  },
  {
    id: 'log-reg-06',
    logNo: 'AUD-20261024-0026',
    operator: '韩子墨 (hanzimo)',
    operatorName: '韩子墨',
    operatorAccount: 'hanzimo',
    operatorPhone: '13922003388',
    operatorRole: '学生',
    ip: '202.112.128.99',
    location: '北京市海淀区',
    time: '2026-10-24 20:10:00',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '用户报名',
    action: '队长主动解散未提审参赛队伍',
    businessObject: '北航星云二进制攻防队',
    result: '成功',
    detail: '终止全部待确认邀请并同步通知受邀队员与指导教师。',
  },
  {
    id: 'log-reg-07',
    logNo: 'AUD-20261023-0025',
    operator: '林远航 (linyuanhang)',
    operatorName: '林远航',
    operatorAccount: 'linyuanhang',
    operatorPhone: '13810246921',
    operatorRole: '学生',
    ip: '202.112.128.45',
    location: '北京市海淀区',
    time: '2026-10-23 14:02:18',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '用户报名',
    action: '撤回已提交报名申请并重新提交作品赛报名',
    businessObject: '北航极光鉴伪实验室（作品赛）',
    result: '成功',
    detail: '完善队员分工与队名核验后重新提审。',
  },

  // ===================== 7. 数据导入导出（6条全场景） =====================
  {
    id: 'log-io-01',
    logNo: 'AUD-20261028-0024',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-28 15:10:40',
    device: 'macOS / Safari 18.0',
    behaviorType: '数据导入导出',
    action: '导出电子证书发放台账 Excel',
    businessObject: '电子证书发放台账（全部状态 · 17 条）',
    result: '成功',
    detail: '导出脱敏台账文件《长城杯电子证书台账_2026-10-28.xlsx》。',
  },
  {
    id: 'log-io-02',
    logNo: 'AUD-20261027-0023',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-27 18:10:05',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '数据导入导出',
    action: '导出系统审计日志 Excel（脱敏）',
    businessObject: '系统审计日志（近7天筛选结果）',
    result: '成功',
    detail: '敏感字段均已按脱敏规则处理后导出。',
  },
  {
    id: 'log-io-03',
    logNo: 'AUD-20261026-0022',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-26 16:40:22',
    device: 'Windows 11 / Edge 129.0',
    behaviorType: '数据导入导出',
    action: '批量导入大赛专家库信息（Excel 模板校验失败）',
    businessObject: '大赛专家标准导入模板_202610.xlsx',
    result: '失败',
    failureReason: '第 4 行手机号重复，第 7 行身份证号校验位不合法',
    detail: '原子校验失败中止入库，未写入脏数据。',
  },
  {
    id: 'log-io-04',
    logNo: 'AUD-20261025-0021',
    operator: '冯文博 (fengwenbo)',
    operatorName: '冯文博',
    operatorAccount: 'fengwenbo',
    operatorPhone: '13800138005',
    operatorRole: '高校管理员',
    ip: '202.112.128.60',
    location: '北京市海淀区',
    time: '2026-10-25 10:25:14',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '数据导入导出',
    action: '批量导入本校高校专家库信息成功',
    businessObject: '高校专家导入模板_北航_202610.xlsx',
    result: '成功',
    detail: '成功导入 5 名在用高校专家账号与资料。',
  },
  {
    id: 'log-io-05',
    logNo: 'AUD-20261024-0020',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-24 15:40:18',
    device: 'macOS / Chrome 130.0',
    behaviorType: '数据导入导出',
    action: '导出防护赛与作品赛最终参赛名单 Excel',
    businessObject: '2026全国总决赛入围名单汇总.xlsx',
    result: '成功',
    detail: '共导出 64 支入围队伍与指导教师脱敏信息。',
  },
  {
    id: 'log-io-06',
    logNo: 'AUD-20261023-0019',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-23 17:02:33',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '数据导入导出',
    action: '导出平台数据分析专题 PDF 报告',
    businessObject: '长城杯数据分析专题报告（5 页完整版）.pdf',
    result: '成功',
    detail: '包含综合总览、趋势、画像、作品分布及存储占用预警。',
  },

  // ===================== 8. 系统异常（6条全场景） =====================
  {
    id: 'log-err-01',
    logNo: 'AUD-20261028-0018',
    operator: '系统',
    operatorName: '系统',
    operatorAccount: 'system',
    operatorRole: '系统',
    ip: '',
    location: '后台异步网关节点 #02',
    time: '2026-10-28 13:55:09',
    device: 'Linux TaskWorker',
    behaviorType: '系统异常',
    action: '作品演示视频异步转码任务失败',
    businessObject: '跨域联邦威胁情报共享平台（demo_preview.mkv）',
    result: '异常',
    failureReason: 'ERR_MEDIA_CODEC_UNSUPPORTED：HEVC 10bit 音轨帧头损坏',
    detail: '自动重试 3 次失败，已保留原文件并通知运维排查。',
  },
  {
    id: 'log-err-02',
    logNo: 'AUD-20261028-0017',
    operator: '陈思远 (user_9081)',
    operatorName: '陈思远',
    operatorAccount: 'user_9081',
    operatorPhone: '13755667788',
    operatorRole: '普通用户',
    ip: '183.14.92.111',
    location: '广东省深圳市',
    time: '2026-10-28 11:42:03',
    device: 'Automated Client',
    behaviorType: '系统异常',
    action: '首页获奖证书查询触发60秒限频防刷拦截',
    businessObject: '公开证书查询接口 (/api/cert/verify)',
    result: '异常',
    failureReason: 'ERR_RATE_LIMIT_EXCEEDED：60 秒内超过 10 次查询请求',
    detail: '防遍历策略已自动拦截高频请求。',
  },
  {
    id: 'log-err-03',
    logNo: 'AUD-20261027-0016',
    operator: '李明哲 (tsinghua_admin)',
    operatorName: '李明哲',
    operatorAccount: 'tsinghua_admin',
    operatorPhone: '13900001002',
    operatorRole: '高校管理员',
    ip: '166.111.4.100',
    location: '北京市海淀区',
    time: '2026-10-27 14:11:36',
    device: 'macOS / Chrome 130.0',
    behaviorType: '系统异常',
    action: '越权访问【系统管理 -> 日志审计】页面被系统拦截',
    businessObject: '后台菜单：系统管理 / 日志审计',
    result: '异常',
    failureReason: 'ERR_FORBIDDEN_ROLE：日志审计仅限超级管理员与秘书处管理员访问',
    detail: '路由权限守卫已拦截非授权角色访问请求。',
  },
  {
    id: 'log-err-04',
    logNo: 'AUD-20261026-0015',
    operator: '系统',
    operatorName: '系统',
    operatorAccount: 'system',
    operatorRole: '系统',
    ip: '',
    location: '定时任务调度中心',
    time: '2026-10-26 02:00:00',
    device: 'CronJob',
    behaviorType: '系统异常',
    action: '凌晨定时数据快照归档任务执行异常',
    businessObject: '平台访问量日快照归档作业',
    result: '异常',
    failureReason: 'ERR_SNAPSHOT_LOCK_TIMEOUT：只读副本同步延迟超 30 秒',
    detail: '已于 02:15 自动触发补偿作业补齐快照。',
  },
  {
    id: 'log-err-05',
    logNo: 'AUD-20261025-0014',
    operator: '系统',
    operatorName: '系统',
    operatorAccount: 'system',
    operatorRole: '系统',
    ip: '',
    location: '对象存储打包节点 #01',
    time: '2026-10-25 09:20:41',
    device: 'ArchiveWorker',
    behaviorType: '系统异常',
    action: '作品附件批量打包下载超时失败',
    businessObject: '作品赛初赛附件压缩包（Batch-20261025）',
    result: '异常',
    failureReason: 'ERR_ZIP_STREAM_TIMEOUT：大文件流式归档超时',
    detail: '建议缩小筛选批次后重新发起下载。',
  },
  {
    id: 'log-err-06',
    logNo: 'AUD-20261024-0013',
    operator: '吴雨辰 (wuyuchen_stu)',
    operatorName: '吴雨辰',
    operatorAccount: 'wuyuchen_stu',
    operatorPhone: '13633445566',
    operatorRole: '学生',
    ip: '202.120.2.84',
    location: '上海市闵行区',
    time: '2026-10-24 19:50:12',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '系统异常',
    action: '上传作品附件超过总容量上限被拦截',
    businessObject: '演示视频_高清原片.mov（6.8 GB）',
    result: '异常',
    failureReason: 'ERR_QUOTA_EXCEEDED：超过当前赛事总附件大小上限 6 GB',
    detail: '已提示用户压缩后重新上传。',
  },

  // ===================== 9. 密码变更（3条全场景） =====================
  {
    id: 'log-pwd-01',
    logNo: 'AUD-20261028-0012',
    operator: '张伟 (admin)',
    operatorName: '张伟',
    operatorAccount: 'admin',
    operatorPhone: '13800000001',
    operatorRole: '超级管理员',
    ip: '10.28.104.22',
    location: '北京市海淀区',
    time: '2026-10-28 10:35:29',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '密码变更',
    action: '管理员重置用户登录密码',
    businessObject: '赵雪 (buaa_sec_09)',
    result: '成功',
    detail: '已强制下线旧会话并下发首次登录改密提醒。',
  },
  {
    id: 'log-pwd-02',
    logNo: 'AUD-20261026-0011',
    operator: '赵振宇 (zhaozhenyu)',
    operatorName: '赵振宇',
    operatorAccount: 'zhaozhenyu',
    operatorPhone: '13800138001',
    operatorRole: '高校专家',
    ip: '202.112.128.77',
    location: '北京市海淀区',
    time: '2026-10-26 14:15:32',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '密码变更',
    action: '通过绑定手机短信验证码找回并重置密码',
    businessObject: '赵振宇 (zhaozhenyu)',
    result: '成功',
    detail: '校验不与近 5 次历史密码重复后更新成功。',
  },
  {
    id: 'log-pwd-03',
    logNo: 'AUD-20261023-0010',
    operator: '陈思远 (comp_expert_chen)',
    operatorName: '陈思远',
    operatorAccount: 'comp_expert_chen',
    operatorPhone: '13911223344',
    operatorRole: '大赛专家',
    ip: '114.242.18.67',
    location: '北京市朝阳区',
    time: '2026-10-23 10:05:42',
    device: 'macOS 15.0 / Chrome 130.0',
    behaviorType: '密码变更',
    action: '用户个人中心主动修改登录密码',
    businessObject: '陈思远 (comp_expert_chen)',
    result: '成功',
    detail: '通过原密码+短信验证码验证后完成更新。',
  },

  // ===================== 10. 用户登录（6条全场景：成功/失败/锁定/异地/单点下线/退出） =====================
  {
    id: 'log-login-01',
    logNo: 'AUD-20261028-0009',
    operator: '李明哲 (tsinghua_admin)',
    operatorName: '李明哲',
    operatorAccount: 'tsinghua_admin',
    operatorPhone: '13900001002',
    operatorRole: '高校管理员',
    ip: '166.111.4.100',
    location: '北京市海淀区',
    time: '2026-10-28 08:40:19',
    device: 'macOS / Safari 18.0',
    behaviorType: '用户登录',
    action: '高校管理员双因子(2FA)登录成功',
    businessObject: '李明哲 (tsinghua_admin)',
    result: '成功',
    detail: '绑定院校：清华大学。',
  },
  {
    id: 'log-login-02',
    logNo: 'AUD-20261027-0008',
    operator: '周明 (zhouming_exp)',
    operatorName: '周明',
    operatorAccount: 'zhouming_exp',
    operatorPhone: '13800138003',
    operatorRole: '高校专家',
    ip: '202.112.128.91',
    location: '北京市海淀区',
    time: '2026-10-27 19:02:11',
    device: 'Windows 11 / Chrome 130.0',
    behaviorType: '用户登录',
    action: '登录失败（账号已过期停用）',
    businessObject: '周明 (zhouming_exp)',
    result: '失败',
    failureReason: '账号有效期已于 2026-05-01 截止，已自动转为停用状态',
    detail: '请联系管理员续期启用。',
  },
  {
    id: 'log-login-03',
    logNo: 'AUD-20261025-0007',
    operator: '赵雪 (buaa_sec_09)',
    operatorName: '赵雪',
    operatorAccount: 'buaa_sec_09',
    operatorPhone: '13855443322',
    operatorRole: '学生',
    ip: '202.112.128.91',
    location: '北京市海淀区',
    time: '2026-10-25 21:14:07',
    device: 'iOS 18 / Safari Mobile',
    behaviorType: '用户登录',
    action: '账号密码连续输入错误 5 次触发安全锁定',
    businessObject: '赵雪 (buaa_sec_09)',
    result: '失败',
    failureReason: '连续输错密码达上限（5/5），账号安全锁定 30 分钟',
    detail: '已发送安全预警通知。',
  },
  {
    id: 'log-login-04',
    logNo: 'AUD-20261024-0006',
    operator: '林远航 (linyuanhang)',
    operatorName: '林远航',
    operatorAccount: 'linyuanhang',
    operatorPhone: '13810246921',
    operatorRole: '学生',
    ip: '120.244.88.15',
    location: '广东省广州市',
    time: '2026-10-24 22:30:18',
    device: 'Android 15 / Chrome Mobile',
    behaviorType: '用户登录',
    action: '异地登录检测提醒并完成二次验证',
    businessObject: '林远航 (linyuanhang)',
    result: '成功',
    detail: '与上次登录地（北京市）不一致，已触发异地登录站内弹窗提醒。',
  },
  {
    id: 'log-login-05',
    logNo: 'AUD-20261023-0005',
    operator: '陈思远 (comp_expert_chen)',
    operatorName: '陈思远',
    operatorAccount: 'comp_expert_chen',
    operatorPhone: '13911223344',
    operatorRole: '大赛专家',
    ip: '114.242.18.67',
    location: '北京市朝阳区',
    time: '2026-10-23 16:22:09',
    device: 'macOS / Chrome 130.0',
    behaviorType: '用户登录',
    action: '新设备登录触发旧会话单点下线',
    businessObject: '陈思远 (comp_expert_chen)',
    result: '成功',
    detail: '已自动注销原浏览器端在线令牌。',
  },
  {
    id: 'log-login-06',
    logNo: 'AUD-20261022-0004',
    operator: '王秘书 (secretariat_wang)',
    operatorName: '王秘书',
    operatorAccount: 'secretariat_wang',
    operatorPhone: '13688881122',
    operatorRole: '秘书处',
    ip: '10.28.104.35',
    location: '北京市西城区',
    time: '2026-10-22 18:30:00',
    device: 'macOS / Chrome 130.0',
    behaviorType: '用户登录',
    action: '用户主动退出登录',
    businessObject: '王秘书 (secretariat_wang)',
    result: '成功',
    detail: '主动注销后台会话并清空令牌。',
  },
];
