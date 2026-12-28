// ============================================================================
// 后台【通知管理】模块数据模型与预置默认数据
// 包含：15 个系统预置独立邮件模板（全业务类别均按“防护赛 / 作品赛”彻底拆分，含新增“评审提醒”）、
//       分赛制/模板变量校验与渲染工具、邮箱脱敏工具、发送队列数据结构（含“已跳过”）与示例数据
// ============================================================================

export type MailCompetitionType = '防护赛' | '作品赛';

export const MAIL_COMPETITION_TYPES: MailCompetitionType[] = ['防护赛', '作品赛'];

export type MailTemplateCategory =
  | '报名提交确认'
  | '资格审核结果'
  | '赛前提醒'
  | '评审提醒'
  | '结果告知';

export const MAIL_TEMPLATE_CATEGORIES: MailTemplateCategory[] = [
  '报名提交确认',
  '资格审核结果',
  '赛前提醒',
  '评审提醒',
  '结果告知',
];

export type MailTemplateCode =
  // 一、报名提交确认（2）
  | 'MAIL_DEF_SUBMIT_CONFIRM'
  | 'MAIL_WRK_SUBMIT_CONFIRM'
  // 二、资格审核结果（4）
  | 'MAIL_DEF_SCHOOL_AUDIT_PASS'
  | 'MAIL_DEF_SCHOOL_AUDIT_REJECT'
  | 'MAIL_WRK_SCHOOL_AUDIT_PASS'
  | 'MAIL_WRK_SCHOOL_AUDIT_REJECT'
  // 三、赛前提醒（2）
  | 'MAIL_DEF_PRE_MATCH_REMIND'
  | 'MAIL_WRK_PRE_MATCH_REMIND'
  // 四、评审提醒（1）
  | 'MAIL_REVIEW_ASSIGN_REMIND'
  // 五、结果告知（6）
  | 'MAIL_DEF_RESULT_NOT_ADVANCED'
  | 'MAIL_DEF_RESULT_PASS'
  | 'MAIL_WRK_RESULT_SCHOOL_FAIL'
  | 'MAIL_WRK_RESULT_PRELIM_PASS'
  | 'MAIL_WRK_RESULT_PRELIM_FAIL'
  | 'MAIL_WRK_RESULT_FINAL_PASS';

export interface MailTemplateVariableSpec {
  key: string;
  placeholder: string;
  label: string;
  desc: string;
  scopes: MailCompetitionType[];
  templateCodes?: MailTemplateCode[];
  required?: boolean;
  sampleDefense: string;
  sampleWorks: string;
}

export const MAIL_TEMPLATE_VARIABLES: MailTemplateVariableSpec[] = [
  {
    key: '姓名',
    placeholder: '{姓名}',
    label: '收件人姓名',
    desc: '队长、队员或指导教师真实姓名',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '林远航',
    sampleWorks: '周思语',
  },
  {
    key: '队伍名称',
    placeholder: '{队伍名称}',
    label: '参赛队伍名称',
    desc: '队伍全称',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '北航天枢攻防战队',
    sampleWorks: '北航灵盾智护创新队',
  },
  {
    key: '赛事名称',
    placeholder: '{赛事名称}',
    label: '关联赛事名称',
    desc: '具体赛事完整标题',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛',
    sampleWorks: '2026“XX杯”开源操作系统内核与机密计算作品赛',
  },
  {
    key: '作品名称',
    placeholder: '{作品名称}',
    label: '作品名称',
    desc: '作品赛提交的作品完整标题',
    scopes: ['作品赛'],
    sampleDefense: '',
    sampleWorks: 'LLM-GuardMesh：面向多智能体协同系统的轻量化内生安全围栏平台',
  },
  {
    key: '提交编号',
    placeholder: '{提交编号}',
    label: '作品提交编号',
    desc: '作品赛唯一正式提交回执编号',
    scopes: ['作品赛'],
    sampleDefense: '',
    sampleWorks: 'WRK-SUB-20261028-0018',
  },
  {
    key: '报名状态',
    placeholder: '{报名状态}',
    label: '当前报名状态',
    desc: '防护赛：已提交/高校已通过/已驳回/未晋级/报名成功；作品赛：已提交/校内评审中/已驳回/未晋级初赛/初赛评审中/止步初赛/已晋级决赛',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '高校已通过',
    sampleWorks: '校内评审中',
  },
  {
    key: '驳回原因',
    placeholder: '{驳回原因}',
    label: '驳回原因',
    desc: '高校资格审核驳回时填写的具体说明',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '队伍简介中未注明所依托的学院实验室安全合规备案号，且指导教师信息需补充确认。',
    sampleWorks: '技术方案文档缺少系统架构图与核心创新点对比说明，演示视频未展示端侧实测数据。',
  },
  {
    key: '提醒事项',
    placeholder: '{提醒事项}',
    label: '提醒事项',
    desc: '如：报名提交、作品提交、决赛作品修改等',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '报名提交',
    sampleWorks: '作品提交',
  },
  {
    key: '截止时间',
    placeholder: '{截止时间}',
    label: '截止时间',
    desc: '精确到秒的截止时间字符串',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: '2026-11-15 23:59:59',
    sampleWorks: '2026-11-18 23:59:59',
  },
  {
    key: '跳转链接',
    placeholder: '{跳转链接}',
    label: '平台跳转链接',
    desc: '对应前台个人中心、处理页面或后台评审工作台 URL',
    scopes: ['防护赛', '作品赛'],
    sampleDefense: 'https://contest.example.edu.cn/user-center?tab=registrations',
    sampleWorks: 'https://contest.example.edu.cn/user-center?tab=registrations&type=works',
  },
  // === 评审提醒专属变量 ===
  {
    key: '专家姓名',
    placeholder: '{专家姓名}',
    label: '专家姓名',
    desc: '专家真实姓名',
    scopes: ['作品赛'],
    templateCodes: ['MAIL_REVIEW_ASSIGN_REMIND'],
    required: true,
    sampleDefense: '',
    sampleWorks: '张三',
  },
  {
    key: '评审阶段',
    placeholder: '{评审阶段}',
    label: '评审阶段',
    desc: '校内评审 / 初赛评审',
    scopes: ['作品赛'],
    templateCodes: ['MAIL_REVIEW_ASSIGN_REMIND'],
    required: true,
    sampleDefense: '',
    sampleWorks: '校内评审',
  },
  {
    key: '待评作品数',
    placeholder: '{待评作品数}',
    label: '待评作品数',
    desc: '本次分配的待评作品数量（同一批次多件自动聚合为 1 封邮件）',
    scopes: ['作品赛'],
    templateCodes: ['MAIL_REVIEW_ASSIGN_REMIND'],
    required: true,
    sampleDefense: '',
    sampleWorks: '3',
  },
  {
    key: '评审截止时间',
    placeholder: '{评审截止时间}',
    label: '评审截止时间',
    desc: '评审截止时间，精确到秒',
    scopes: ['作品赛'],
    templateCodes: ['MAIL_REVIEW_ASSIGN_REMIND'],
    required: true,
    sampleDefense: '',
    sampleWorks: '2026-12-31 23:59:59',
  },
];

export const REVIEW_ASSIGN_REQUIRED_VAR_KEYS = [
  '专家姓名',
  '赛事名称',
  '评审阶段',
  '待评作品数',
  '评审截止时间',
  '跳转链接',
] as const;

/** 按模板所属赛制与模板编码获取适用变量说明列表 */
export function getVariablesForCompetitionType(
  competitionType: MailCompetitionType,
  templateCode?: MailTemplateCode
): MailTemplateVariableSpec[] {
  if (templateCode === 'MAIL_REVIEW_ASSIGN_REMIND') {
    return REVIEW_ASSIGN_REQUIRED_VAR_KEYS.map((key) => {
      const found = MAIL_TEMPLATE_VARIABLES.find((v) => v.key === key)!;
      if (key === '赛事名称') {
        return {
          ...found,
          required: true,
          sampleWorks: '2026“XX杯”作品赛',
        };
      }
      if (key === '跳转链接') {
        return {
          ...found,
          required: true,
          desc: '后台【作品评审】工作台直达链接',
          sampleWorks: 'https://contest.example.edu.cn/admin?menu=works-review',
        };
      }
      return { ...found, required: true };
    });
  }
  return MAIL_TEMPLATE_VARIABLES.filter(
    (v) => !v.templateCodes && v.scopes.includes(competitionType)
  );
}

export interface MailTemplateItem {
  id: string;
  code: MailTemplateCode;
  name: string;
  competitionType: MailCompetitionType;
  category: MailTemplateCategory;
  triggerNode: string;
  recipientsDesc: string;
  enabled: boolean;
  isPreset: boolean;
  subject: string;
  body: string;
  defaultSubject: string;
  defaultBody: string;
  supportedVariables: string[];
  updatedAt: string;
  updatedBy: string;
}

export const INITIAL_MAIL_TEMPLATES: MailTemplateItem[] = [
  // ==================== 一、报名提交确认（2） ====================
  {
    id: 'mail-tpl-def-submit',
    code: 'MAIL_DEF_SUBMIT_CONFIRM',
    name: '防护赛报名提交确认',
    competitionType: '防护赛',
    category: '报名提交确认',
    triggerNode: '防护赛队伍正式提交高校资格审核（队伍状态更新为“已提交”）',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '报名提交成功确认 - {赛事名称}',
    body: `尊敬的 {姓名}：

您好！您所在的队伍【{队伍名称}】已正式提交【{赛事名称}】报名。

当前报名状态：{报名状态}。请及时登录平台关注后续高校资格审核结果。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '报名提交成功确认 - {赛事名称}',
    defaultBody: `尊敬的 {姓名}：

您好！您所在的队伍【{队伍名称}】已正式提交【{赛事名称}】报名。

当前报名状态：{报名状态}。请及时登录平台关注后续高校资格审核结果。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-submit',
    code: 'MAIL_WRK_SUBMIT_CONFIRM',
    name: '作品赛报名提交确认',
    competitionType: '作品赛',
    category: '报名提交确认',
    triggerNode: '作品赛队伍正式提交作品与报名审核（队伍状态更新为“已提交”）',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '报名提交成功确认 - {赛事名称}',
    body: `尊敬的 {姓名}：

您好！您所在的队伍【{队伍名称}】已正式提交【{赛事名称}】作品赛报名，作品名称：《{作品名称}》，提交编号：{提交编号}。

当前报名状态：{报名状态}。审核期间作品信息与附件已锁定，请及时登录平台关注后续高校资格审核结果。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '报名提交成功确认 - {赛事名称}',
    defaultBody: `尊敬的 {姓名}：

您好！您所在的队伍【{队伍名称}】已正式提交【{赛事名称}】作品赛报名，作品名称：《{作品名称}》，提交编号：{提交编号}。

当前报名状态：{报名状态}。审核期间作品信息与附件已锁定，请及时登录平台关注后续高校资格审核结果。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '作品名称', '提交编号', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },

  // ==================== 二、资格审核结果（4） ====================
  {
    id: 'mail-tpl-def-audit-pass',
    code: 'MAIL_DEF_SCHOOL_AUDIT_PASS',
    name: '防护赛资格审核 - 通过',
    competitionType: '防护赛',
    category: '资格审核结果',
    triggerNode: '防护赛高校资格审核通过，队伍状态更新为“高校已通过”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】防护赛资格审核通过通知 - {队伍名称}',
    body: `尊敬的 {姓名}：

祝贺！您所在的队伍【{队伍名称}】已通过【{赛事名称}】高校资格审核，当前报名状态更新为：{报名状态}。

待本校校内选拔赛结束后，将由高校管理员将晋级名单上报至大赛秘书处。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】防护赛资格审核通过通知 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

祝贺！您所在的队伍【{队伍名称}】已通过【{赛事名称}】高校资格审核，当前报名状态更新为：{报名状态}。

待本校校内选拔赛结束后，将由高校管理员将晋级名单上报至大赛秘书处。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-def-audit-reject',
    code: 'MAIL_DEF_SCHOOL_AUDIT_REJECT',
    name: '防护赛资格审核 - 驳回',
    competitionType: '防护赛',
    category: '资格审核结果',
    triggerNode: '防护赛高校资格审核驳回，队伍状态更新为“已驳回”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】防护赛资格审核驳回通知，请修改重提 - {队伍名称}',
    body: `尊敬的 {姓名}：

您所在的队伍【{队伍名称}】在【{赛事名称}】高校资格审核中未通过，当前报名状态更新为：{报名状态}。

驳回原因：{驳回原因}

系统已解锁队伍编辑权限，请队长登录平台修改报名信息后重新提交审核。

查看并修改：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】防护赛资格审核驳回通知，请修改重提 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

您所在的队伍【{队伍名称}】在【{赛事名称}】高校资格审核中未通过，当前报名状态更新为：{报名状态}。

驳回原因：{驳回原因}

系统已解锁队伍编辑权限，请队长登录平台修改报名信息后重新提交审核。

查看并修改：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '报名状态', '驳回原因', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-audit-pass',
    code: 'MAIL_WRK_SCHOOL_AUDIT_PASS',
    name: '作品赛资格审核 - 通过',
    competitionType: '作品赛',
    category: '资格审核结果',
    triggerNode: '作品赛高校资格审核通过，队伍状态更新为“校内评审中”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】作品赛资格审核通过通知 - {队伍名称}',
    body: `尊敬的 {姓名}：

祝贺！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）已通过【{赛事名称}】高校资格审核，当前报名状态更新为：{报名状态}。

待本校校内评审结束后，将由高校管理员将推荐晋级初赛名单上报至大赛秘书处。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】作品赛资格审核通过通知 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

祝贺！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）已通过【{赛事名称}】高校资格审核，当前报名状态更新为：{报名状态}。

待本校校内评审结束后，将由高校管理员将推荐晋级初赛名单上报至大赛秘书处。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-audit-reject',
    code: 'MAIL_WRK_SCHOOL_AUDIT_REJECT',
    name: '作品赛资格审核 - 驳回',
    competitionType: '作品赛',
    category: '资格审核结果',
    triggerNode: '作品赛高校资格审核驳回，队伍状态更新为“已驳回”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】作品赛资格审核驳回通知，请修改重提 - {队伍名称}',
    body: `尊敬的 {姓名}：

您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】高校资格审核中未通过，当前报名状态更新为：{报名状态}。

驳回原因：{驳回原因}

系统已解锁作品信息与附件编辑权限，请队长登录平台补充修改后重新提交审核。

查看并修改：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】作品赛资格审核驳回通知，请修改重提 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】高校资格审核中未通过，当前报名状态更新为：{报名状态}。

驳回原因：{驳回原因}

系统已解锁作品信息与附件编辑权限，请队长登录平台补充修改后重新提交审核。

查看并修改：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '驳回原因', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },

  // ==================== 三、赛前提醒（2） ====================
  {
    id: 'mail-tpl-def-remind',
    code: 'MAIL_DEF_PRE_MATCH_REMIND',
    name: '防护赛赛前/截止提醒',
    competitionType: '防护赛',
    category: '赛前提醒',
    triggerNode: '防护赛报名截止或校赛/开赛节点临近前提醒',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】防护赛重要提醒：{赛事名称} {提醒事项}临近截止',
    body: `尊敬的 {姓名}：

温馨提醒：您参与的防护赛【{赛事名称}】队伍【{队伍名称}】，{提醒事项}将于 {截止时间} 截止。

请尽快完成队员确认并提交高校资格审核，逾期系统将自动关闭对应入口。

前往处理：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】防护赛重要提醒：{赛事名称} {提醒事项}临近截止',
    defaultBody: `尊敬的 {姓名}：

温馨提醒：您参与的防护赛【{赛事名称}】队伍【{队伍名称}】，{提醒事项}将于 {截止时间} 截止。

请尽快完成队员确认并提交高校资格审核，逾期系统将自动关闭对应入口。

前往处理：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '赛事名称', '队伍名称', '提醒事项', '截止时间', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-remind',
    code: 'MAIL_WRK_PRE_MATCH_REMIND',
    name: '作品赛赛前/截止提醒',
    competitionType: '作品赛',
    category: '赛前提醒',
    triggerNode: '作品赛作品提交截止、决赛作品修改截止或评审截止前提醒',
    recipientsDesc: '队长、队员、指导教师（或按实际提醒对象）',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】作品赛重要提醒：{赛事名称} {提醒事项}临近截止',
    body: `尊敬的 {姓名}：

温馨提醒：您参与的作品赛【{赛事名称}】队伍【{队伍名称}】（作品：《{作品名称}》），{提醒事项}将于 {截止时间} 截止。

请提前核对 4 类作品附件格式、数量与总大小配额并完成提交，逾期系统将自动关闭对应入口。

前往处理：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】作品赛重要提醒：{赛事名称} {提醒事项}临近截止',
    defaultBody: `尊敬的 {姓名}：

温馨提醒：您参与的作品赛【{赛事名称}】队伍【{队伍名称}】（作品：《{作品名称}》），{提醒事项}将于 {截止时间} 截止。

请提前核对 4 类作品附件格式、数量与总大小配额并完成提交，逾期系统将自动关闭对应入口。

前往处理：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '赛事名称', '队伍名称', '作品名称', '提醒事项', '截止时间', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },

  // ==================== 四、结果告知（6） ====================
  {
    id: 'mail-tpl-def-res-fail',
    code: 'MAIL_DEF_RESULT_NOT_ADVANCED',
    name: '防护赛结果告知 - 未晋级',
    competitionType: '防护赛',
    category: '结果告知',
    triggerNode: '防护赛中高校未提报晋级名单，队伍状态更新为“未晋级”',
    recipientsDesc: '队长、队员',
    enabled: false,
    isPreset: true,
    subject: '【XX杯】校赛结果通知（未晋级） - {队伍名称}',
    body: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。贵校管理员已完成本校晋级名单提报，您所在的队伍【{队伍名称}】未在本次晋级推荐名单内，当前报名状态：{报名状态}。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】校赛结果通知（未晋级） - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。贵校管理员已完成本校晋级名单提报，您所在的队伍【{队伍名称}】未在本次晋级推荐名单内，当前报名状态：{报名状态}。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-21 15:30:00',
    updatedBy: '组委会超级管理员',
  },
  {
    id: 'mail-tpl-def-res-pass',
    code: 'MAIL_DEF_RESULT_PASS',
    name: '防护赛结果告知 - 报名成功',
    competitionType: '防护赛',
    category: '结果告知',
    triggerNode: '防护赛中高校提报晋级且秘书处终审通过，队伍状态更新为“报名成功”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】结果告知：恭喜报名成功 - {队伍名称}',
    body: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】在【{赛事名称}】中已通过高校资格审核、高校晋级提报及大赛秘书处终审，当前状态：{报名状态}。

已同步载入个人中心【我的竞赛】与最终参赛队伍清单，请及时登录平台查看参赛回执与后续赛程安排。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】结果告知：恭喜报名成功 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】在【{赛事名称}】中已通过高校资格审核、高校晋级提报及大赛秘书处终审，当前状态：{报名状态}。

已同步载入个人中心【我的竞赛】与最终参赛队伍清单，请及时登录平台查看参赛回执与后续赛程安排。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-res-school-fail',
    code: 'MAIL_WRK_RESULT_SCHOOL_FAIL',
    name: '作品赛结果告知 - 未晋级初赛',
    competitionType: '作品赛',
    category: '结果告知',
    triggerNode: '作品赛中高校未提报进入初赛，队伍状态更新为“未晋级初赛”',
    recipientsDesc: '队长、队员',
    enabled: false,
    isPreset: true,
    subject: '【XX杯】校内选拔结果通知（未晋级初赛） - {队伍名称}',
    body: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。贵校管理员已完成本校推荐晋级初赛名单申报，您所在的队伍【{队伍名称}】（作品：《{作品名称}》）未在本次推荐晋级名单内，当前报名状态：{报名状态}。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】校内选拔结果通知（未晋级初赛） - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。贵校管理员已完成本校推荐晋级初赛名单申报，您所在的队伍【{队伍名称}】（作品：《{作品名称}》）未在本次推荐晋级名单内，当前报名状态：{报名状态}。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-res-prelim-pass',
    code: 'MAIL_WRK_RESULT_PRELIM_PASS',
    name: '作品赛结果告知 - 进入初赛评审',
    competitionType: '作品赛',
    category: '结果告知',
    triggerNode: '作品赛中高校提报进入初赛且秘书处初审通过，队伍状态更新为“初赛评审中”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】结果告知：已进入全国初赛评审 - {队伍名称}',
    body: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】中已通过高校推荐及大赛秘书处初审，当前状态更新为：{报名状态}。

您的作品已进入全国初赛专家评审池，请静候总决赛晋级名单公布。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】结果告知：已进入全国初赛评审 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】中已通过高校推荐及大赛秘书处初审，当前状态更新为：{报名状态}。

您的作品已进入全国初赛专家评审池，请静候总决赛晋级名单公布。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-res-prelim-fail',
    code: 'MAIL_WRK_RESULT_PRELIM_FAIL',
    name: '作品赛结果告知 - 止步初赛',
    competitionType: '作品赛',
    category: '结果告知',
    triggerNode: '作品赛中秘书处未提报进入决赛，队伍状态更新为“止步初赛”',
    recipientsDesc: '队长、队员',
    enabled: false,
    isPreset: true,
    subject: '【XX杯】全国初赛结果通知（止步初赛） - {队伍名称}',
    body: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。大赛秘书处已完成全国初赛评审与决赛晋级名单公布，您所在的队伍【{队伍名称}】（作品：《{作品名称}》）未入选全国总决赛，当前报名状态：{报名状态}。

感谢您的精彩参与与付出，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】全国初赛结果通知（止步初赛） - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

感谢您参与【{赛事名称}】。大赛秘书处已完成全国初赛评审与决赛晋级名单公布，您所在的队伍【{队伍名称}】（作品：《{作品名称}》）未入选全国总决赛，当前报名状态：{报名状态}。

感谢您的精彩参与与付出，后续可继续关注平台其他赛事。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  {
    id: 'mail-tpl-wrk-res-final-pass',
    code: 'MAIL_WRK_RESULT_FINAL_PASS',
    name: '作品赛结果告知 - 已晋级决赛',
    competitionType: '作品赛',
    category: '结果告知',
    triggerNode: '作品赛中秘书处提报进入决赛，队伍状态更新为“已晋级决赛”',
    recipientsDesc: '队长、队员、指导教师',
    enabled: true,
    isPreset: true,
    subject: '【XX杯】结果告知：恭喜晋级全国决赛 - {队伍名称}',
    body: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】中通过全国初赛专家评审，成功晋级全国总决赛，当前状态：{报名状态}。

已同步载入个人中心【我的竞赛】与最终决赛名单，您可在决赛作品修改截止时间（{截止时间}）前按需补充微调材料。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '【XX杯】结果告知：恭喜晋级全国决赛 - {队伍名称}',
    defaultBody: `尊敬的 {姓名}：

恭喜！您所在的队伍【{队伍名称}】（作品：《{作品名称}》）在【{赛事名称}】中通过全国初赛专家评审，成功晋级全国总决赛，当前状态：{报名状态}。

已同步载入个人中心【我的竞赛】与最终决赛名单，您可在决赛作品修改截止时间（{截止时间}）前按需补充微调材料。

查看详情：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: ['姓名', '队伍名称', '作品名称', '赛事名称', '报名状态', '截止时间', '跳转链接'],
    updatedAt: '2026-10-20 10:00:00',
    updatedBy: '系统预置',
  },
  // ==================== 五、评审提醒（1） ====================
  {
    id: 'mail-tpl-review-assign-remind',
    code: 'MAIL_REVIEW_ASSIGN_REMIND',
    name: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    triggerNode: '分配校内/初赛评审专家发布生效（含批量发布聚合与分配详情手动增派）',
    recipientsDesc: '高校专家（校内评审）/ 大赛专家（初赛评审）',
    enabled: true,
    isPreset: true,
    subject: '作品评审任务提醒 - {赛事名称}（{评审阶段}）',
    body: `尊敬的 {专家姓名}：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：{赛事名称}
评审阶段：{评审阶段}
待评作品数：{待评作品数} 件
评审截止时间：{评审截止时间}

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    defaultSubject: '作品评审任务提醒 - {赛事名称}（{评审阶段}）',
    defaultBody: `尊敬的 {专家姓名}：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：{赛事名称}
评审阶段：{评审阶段}
待评作品数：{待评作品数} 件
评审截止时间：{评审截止时间}

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：{跳转链接}

本邮件由系统自动发送，请勿直接回复。`,
    supportedVariables: [
      '专家姓名',
      '赛事名称',
      '评审阶段',
      '待评作品数',
      '评审截止时间',
      '跳转链接',
    ],
    updatedAt: '2026-10-28 10:00:00',
    updatedBy: '系统预置',
  },
];

/** 按模板所属赛制与编码校验主题与正文中的占位符是否合法 */
export function validateMailTemplateVariables(
  text: string,
  competitionType: MailCompetitionType,
  templateCode?: MailTemplateCode
): {
  valid: boolean;
  invalidVars: string[];
  usedVars: string[];
} {
  const allowedKeys = new Set(
    getVariablesForCompetitionType(competitionType, templateCode).map((v) => v.key)
  );
  const matches = text.match(/\{([^{}]+)\}/g) || [];
  const invalidSet = new Set<string>();
  const usedSet = new Set<string>();

  for (const token of matches) {
    const key = token.slice(1, -1).trim();
    if (!key || !allowedKeys.has(key)) {
      invalidSet.add(token);
    } else {
      usedSet.add(key);
    }
  }

  return {
    valid: invalidSet.size === 0,
    invalidVars: Array.from(invalidSet),
    usedVars: Array.from(usedSet),
  };
}

/** 校验特定模板必须包含的必填占位符（主题 + 正文合计检查） */
export function findMissingRequiredMailVariables(
  subject: string,
  body: string,
  competitionType: MailCompetitionType,
  templateCode?: MailTemplateCode
): string[] {
  const requiredSpecs = getVariablesForCompetitionType(
    competitionType,
    templateCode
  ).filter((v) => v.required);
  if (requiredSpecs.length === 0) return [];
  const combined = `${subject}\n${body}`;
  return requiredSpecs
    .filter((spec) => !combined.includes(spec.placeholder))
    .map((spec) => spec.placeholder);
}

/** 渲染邮件主题/正文（纯变量替换，无混合条件语法） */
export function renderMailContent(
  templateText: string,
  values: Record<string, string>
): string {
  return templateText.replace(/\{([^{}]+)\}/g, (raw, key: string) => {
    const trimmed = key.trim();
    if (trimmed in values) {
      return values[trimmed] ?? '';
    }
    return raw;
  });
}

/** 生成用于预览与测试发送的示例变量字典（严格按模板所属赛制与业务状态回填） */
export function buildSampleMailVariables(
  competitionType: MailCompetitionType,
  templateCode?: MailTemplateCode,
  overrides?: Partial<Record<string, string>>
): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const item of getVariablesForCompetitionType(competitionType, templateCode)) {
    vars[item.key] =
      competitionType === '作品赛' ? item.sampleWorks : item.sampleDefense;
  }

  // 根据模板编码精确匹配默认报名状态示例值
  if (templateCode === 'MAIL_DEF_SUBMIT_CONFIRM' || templateCode === 'MAIL_WRK_SUBMIT_CONFIRM') {
    vars['报名状态'] = '已提交';
  } else if (templateCode === 'MAIL_DEF_SCHOOL_AUDIT_PASS') {
    vars['报名状态'] = '高校已通过';
  } else if (templateCode === 'MAIL_WRK_SCHOOL_AUDIT_PASS') {
    vars['报名状态'] = '校内评审中';
  } else if (
    templateCode === 'MAIL_DEF_SCHOOL_AUDIT_REJECT' ||
    templateCode === 'MAIL_WRK_SCHOOL_AUDIT_REJECT'
  ) {
    vars['报名状态'] = '已驳回';
  } else if (templateCode === 'MAIL_DEF_RESULT_NOT_ADVANCED') {
    vars['报名状态'] = '未晋级';
  } else if (templateCode === 'MAIL_DEF_RESULT_PASS') {
    vars['报名状态'] = '报名成功';
  } else if (templateCode === 'MAIL_WRK_RESULT_SCHOOL_FAIL') {
    vars['报名状态'] = '未晋级初赛';
  } else if (templateCode === 'MAIL_WRK_RESULT_PRELIM_PASS') {
    vars['报名状态'] = '初赛评审中';
  } else if (templateCode === 'MAIL_WRK_RESULT_PRELIM_FAIL') {
    vars['报名状态'] = '止步初赛';
  } else if (templateCode === 'MAIL_WRK_RESULT_FINAL_PASS') {
    vars['报名状态'] = '已晋级决赛';
    vars['截止时间'] = '2026-11-30 23:59:59';
  } else if (templateCode === 'MAIL_REVIEW_ASSIGN_REMIND') {
    vars['专家姓名'] = '张三';
    vars['赛事名称'] = '2026“XX杯”作品赛';
    vars['评审阶段'] = '校内评审';
    vars['待评作品数'] = '3';
    vars['评审截止时间'] = '2026-12-31 23:59:59';
    vars['跳转链接'] = 'https://contest.example.edu.cn/admin?menu=works-review';
  }

  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      if (v !== undefined) {
        vars[k] = v;
      }
    }
  }
  return vars;
}

/** 脱敏邮箱地址（例如 li***@buaa.edu.cn） */
export function maskEmailAddress(email?: string): string {
  if (!email) return '-';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex);
  if (local.length <= 2) {
    return `${local[0]}*${domain}`;
  }
  return `${local.slice(0, 2)}***${domain}`;
}

/** 校验邮箱基本格式 */
export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// ============================================================================
// 发送队列数据结构与示例数据
// ============================================================================

export type MailQueueStatus =
  | '待发送'
  | '发送中'
  | '发送成功'
  | '发送失败'
  | '已退信'
  | '已跳过';

export const MAIL_QUEUE_STATUS_OPTIONS: ('全部' | MailQueueStatus)[] = [
  '全部',
  '待发送',
  '发送中',
  '发送成功',
  '发送失败',
  '已退信',
  '已跳过',
];

export interface MailSendTraceItem {
  id: string;
  time: string;
  stage: '入队' | '发送尝试' | '发送成功' | '发送失败' | '退信回调' | '手动重试' | '跳过发送';
  status: 'info' | 'success' | 'warning' | 'error';
  detail: string;
}

export interface MailQueueRecord {
  id: string;
  templateCode: MailTemplateCode;
  templateName: string;
  competitionType: MailCompetitionType;
  category: MailTemplateCategory;
  recipientName: string;
  recipientEmail: string;
  relatedObject: string;
  status: MailQueueStatus;
  retryCount: number;
  maxRetries: number;
  errorReason?: string;
  bounceTime?: string;
  createdAt: string;
  lastSentAt?: string;
  subjectSnapshot: string;
  bodySnapshot: string;
  traces: MailSendTraceItem[];
  isTest?: boolean;
  skipReason?: string;
}

export const INITIAL_MAIL_QUEUE: MailQueueRecord[] = [
  // === 新增：评审提醒示例队列记录（含批量聚合、手动增派单件、无邮箱跳过、失败/退信） ===
  {
    id: 'MQ-20261028-0020',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '陈建国',
    recipientEmail: 'chenjg@buaa.edu.cn',
    relatedObject: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛 · 校内评审（聚合 3 件作品）',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-28 17:12:05',
    lastSentAt: '2026-10-28 17:12:09',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛（校内评审）',
    bodySnapshot: `尊敬的 陈建国：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛
评审阶段：校内评审
待评作品数：3 件
评审截止时间：2026-12-31 23:59:59

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：https://contest.example.edu.cn/admin?menu=works-review

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-20-1',
        time: '2026-10-28 17:12:05',
        stage: '入队',
        status: 'info',
        detail: '高校管理员发布【校内评审】专家分配，同批次 3 件作品聚合为 1 封邮件并冻结快照入队（模板 MAIL_REVIEW_ASSIGN_REMIND）。',
      },
      {
        id: 'tr-20-2',
        time: '2026-10-28 17:12:09',
        stage: '发送成功',
        status: 'success',
        detail: '邮件服务商已接收并完成投递（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0019',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '王海涛',
    recipientEmail: 'wanght@tsinghua.edu.cn',
    relatedObject: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛 · 初赛评审（聚合 4 件作品）',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-28 17:08:30',
    lastSentAt: '2026-10-28 17:08:33',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛（初赛评审）',
    bodySnapshot: `尊敬的 王海涛：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛
评审阶段：初赛评审
待评作品数：4 件
评审截止时间：2026-12-31 23:59:59

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：https://contest.example.edu.cn/admin?menu=works-review

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-19-1',
        time: '2026-10-28 17:08:30',
        stage: '入队',
        status: 'info',
        detail: '秘书处管理员发布【初赛评审】专家分配，同批次 4 件作品聚合为 1 封邮件并冻结快照入队。',
      },
      {
        id: 'tr-19-2',
        time: '2026-10-28 17:08:33',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0018',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '赵振宇',
    recipientEmail: 'zhaozy@buaa.edu.cn',
    relatedObject: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛 · 校内评审（手动增派单件：北航灵盾智护创新队）',
    status: '待发送',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-28 17:02:14',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛（校内评审）',
    bodySnapshot: `尊敬的 赵振宇：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛
评审阶段：校内评审
待评作品数：1 件
评审截止时间：2026-12-31 23:59:59

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：https://contest.example.edu.cn/admin?menu=works-review

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-18-1',
        time: '2026-10-28 17:02:14',
        stage: '入队',
        status: 'info',
        detail: '管理员在【分配详情】手动增派 1 件作品，已生成单件评审提醒邮件并冻结快照入队。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0017',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '李明哲',
    recipientEmail: '',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 校内评审（聚合 2 件作品）',
    status: '已跳过',
    retryCount: 0,
    maxRetries: 0,
    errorReason: '跳过原因：无邮箱',
    skipReason: '跳过原因：无邮箱',
    createdAt: '2026-10-28 16:56:40',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”开源操作系统内核与机密计算作品赛（校内评审）',
    bodySnapshot: '该专家账号未绑定有效邮箱，已跳过邮件投递；站内评审任务通知已正常发送。',
    traces: [
      {
        id: 'tr-17-1',
        time: '2026-10-28 16:56:40',
        stage: '跳过发送',
        status: 'warning',
        detail: '跳过原因：无邮箱（专家账号未绑定邮箱地址，未执行 SMTP 投递，站内消息已照常生成）。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0016',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '林晓峰',
    recipientEmail: 'linxf@zju.edu.cn',
    relatedObject: '2026“XX杯”云原生零信任与软件供应链治理作品赛 · 初赛评审（聚合 2 件作品）',
    status: '发送失败',
    retryCount: 3,
    maxRetries: 3,
    errorReason: '451 4.7.1 SMTP 网关连接超时（已达最大自动重试次数）',
    createdAt: '2026-10-28 16:50:12',
    lastSentAt: '2026-10-28 16:55:20',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”云原生零信任与软件供应链治理作品赛（初赛评审）',
    bodySnapshot: `尊敬的 林晓峰：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：2026“XX杯”云原生零信任与软件供应链治理作品赛
评审阶段：初赛评审
待评作品数：2 件
评审截止时间：2026-12-20 23:59:59

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：https://contest.example.edu.cn/admin?menu=works-review

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-16-1',
        time: '2026-10-28 16:50:12',
        stage: '入队',
        status: 'info',
        detail: '秘书处发布【初赛评审】专家分配，同批次 2 件作品聚合为 1 封邮件入队。',
      },
      {
        id: 'tr-16-2',
        time: '2026-10-28 16:55:20',
        stage: '发送失败',
        status: 'error',
        detail: '第 3 次重试失败：451 4.7.1 SMTP 网关连接超时。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0015',
    templateCode: 'MAIL_REVIEW_ASSIGN_REMIND',
    templateName: '作品评审任务提醒',
    competitionType: '作品赛',
    category: '评审提醒',
    recipientName: '周文渊',
    recipientEmail: 'zhouwy@sjtu.edu.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 初赛评审（聚合 3 件作品）',
    status: '已退信',
    retryCount: 0,
    maxRetries: 3,
    errorReason: '550 5.1.1 收件人邮箱暂时拒收（建议核实后手动重试）',
    bounceTime: '2026-10-28 16:48:03',
    createdAt: '2026-10-28 16:45:10',
    lastSentAt: '2026-10-28 16:45:15',
    subjectSnapshot: '作品评审任务提醒 - 2026“XX杯”开源操作系统内核与机密计算作品赛（初赛评审）',
    bodySnapshot: `尊敬的 周文渊：

您好！您有新的作品评审任务待处理，具体信息如下：

赛事名称：2026“XX杯”开源操作系统内核与机密计算作品赛
评审阶段：初赛评审
待评作品数：3 件
评审截止时间：2026-12-25 23:59:59

系统已按专业方向与回避规则完成分配。请您在截止时间前登录后台【作品评审】工作台完成盲评打分；如您尚未配置赛事关键词，请先前往个人中心【专家认证】完成配置，否则将无法进入评审台。

前往评审工作台：https://contest.example.edu.cn/admin?menu=works-review

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-15-1',
        time: '2026-10-28 16:45:10',
        stage: '入队',
        status: 'info',
        detail: '秘书处发布【初赛评审】专家分配，同批次 3 件作品聚合为 1 封邮件入队。',
      },
      {
        id: 'tr-15-2',
        time: '2026-10-28 16:45:15',
        stage: '发送成功',
        status: 'success',
        detail: '已移交邮件服务商发信通道。',
      },
      {
        id: 'tr-15-3',
        time: '2026-10-28 16:48:03',
        stage: '退信回调',
        status: 'error',
        detail: '收到退信回调：550 5.1.1 收件人邮箱暂时拒收。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0014',
    templateCode: 'MAIL_WRK_SUBMIT_CONFIRM',
    templateName: '作品赛报名提交确认',
    competitionType: '作品赛',
    category: '报名提交确认',
    recipientName: '周思语',
    recipientEmail: 'zhousiyu@buaa.edu.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 北航星核Rust安全组',
    status: '待发送',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-28 16:42:18',
    subjectSnapshot: '报名提交成功确认 - 2026“XX杯”开源操作系统内核与机密计算作品赛',
    bodySnapshot: `尊敬的 周思语：

您好！您所在的队伍【北航星核Rust安全组】已正式提交【2026“XX杯”开源操作系统内核与机密计算作品赛】作品赛报名，作品名称：《RustTEE-Micro：基于 Rust 的轻量级可信执行环境隔离微内核框架》，提交编号：WRK-SUB-20261028-0018。

当前报名状态：已提交。审核期间作品信息与附件已锁定，请及时登录平台关注后续高校资格审核结果。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-14-1',
        time: '2026-10-28 16:42:18',
        stage: '入队',
        status: 'info',
        detail: '作品赛队伍正式提交作品与报名，已按模板 MAIL_WRK_SUBMIT_CONFIRM 冻结快照入队。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0013',
    templateCode: 'MAIL_DEF_PRE_MATCH_REMIND',
    templateName: '防护赛赛前/截止提醒',
    competitionType: '防护赛',
    category: '赛前提醒',
    recipientName: '陆景川',
    recipientEmail: 'lujingchuan@buaa.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 北航星辰二进制战队',
    status: '发送中',
    retryCount: 1,
    maxRetries: 3,
    createdAt: '2026-10-28 16:30:00',
    lastSentAt: '2026-10-28 16:31:15',
    subjectSnapshot: '【XX杯】防护赛重要提醒：2026第五届“XX杯”全国网数智安全大赛 报名提交临近截止',
    bodySnapshot: `尊敬的 陆景川：

温馨提醒：您参与的防护赛【2026第五届“XX杯”全国网数智安全大赛】队伍【北航星辰二进制战队】，报名提交将于 2026-11-15 23:59:59 截止。

请尽快完成队员确认并提交高校资格审核，逾期系统将自动关闭对应入口。

前往处理：https://contest.example.edu.cn/user-center?tab=registrations

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-13-1',
        time: '2026-10-28 16:30:00',
        stage: '入队',
        status: 'info',
        detail: '防护赛定时截止提醒触发入队。',
      },
      {
        id: 'tr-13-2',
        time: '2026-10-28 16:30:08',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 1 次异步投递遇到 SMTP 临时连接超时（421），已安排 1 分钟后自动重试。',
      },
      {
        id: 'tr-13-3',
        time: '2026-10-28 16:31:15',
        stage: '发送尝试',
        status: 'info',
        detail: '第 2 次异步投递进行中，正在等待邮件网关响应。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0012',
    templateCode: 'MAIL_DEF_SCHOOL_AUDIT_PASS',
    templateName: '防护赛资格审核 - 通过',
    competitionType: '防护赛',
    category: '资格审核结果',
    recipientName: '林远航',
    recipientEmail: 'linyuanhang@buaa.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 北航零日防御先锋队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-28 15:18:22',
    lastSentAt: '2026-10-28 15:18:25',
    subjectSnapshot: '【XX杯】防护赛资格审核通过通知 - 北航零日防御先锋队',
    bodySnapshot: `尊敬的 林远航：

祝贺！您所在的队伍【北航零日防御先锋队】已通过【2026第五届“XX杯”全国网数智安全大赛】高校资格审核，当前报名状态更新为：高校已通过。

待本校校内选拔赛结束后，将由高校管理员将晋级名单上报至大赛秘书处。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-12-1',
        time: '2026-10-28 15:18:22',
        stage: '入队',
        status: 'info',
        detail: '防护赛高校资格审核通过触发入队（模板：MAIL_DEF_SCHOOL_AUDIT_PASS）。',
      },
      {
        id: 'tr-12-2',
        time: '2026-10-28 15:18:25',
        stage: '发送成功',
        status: 'success',
        detail: '邮件服务商已接收并完成投递（250 OK，耗时 284ms）。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0011',
    templateCode: 'MAIL_WRK_SCHOOL_AUDIT_REJECT',
    templateName: '作品赛资格审核 - 驳回',
    competitionType: '作品赛',
    category: '资格审核结果',
    recipientName: '杜子恒',
    recipientEmail: 'duziheng@buaa.edu.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 北航深眸语音鉴伪小组',
    status: '发送失败',
    retryCount: 3,
    maxRetries: 3,
    errorReason: 'SMTP 554 连接被远端邮件网关拒绝（连续重试 3 次均失败）',
    createdAt: '2026-10-28 13:05:10',
    lastSentAt: '2026-10-28 13:26:18',
    subjectSnapshot: '【XX杯】作品赛资格审核驳回通知，请修改重提 - 北航深眸语音鉴伪小组',
    bodySnapshot: `尊敬的 杜子恒：

您所在的队伍【北航深眸语音鉴伪小组】（作品：《VoiceShield-Lite》）在【2026“XX杯”开源操作系统内核与机密计算作品赛】高校资格审核中未通过，当前报名状态更新为：已驳回。

驳回原因：技术方案文档缺少系统架构图与核心创新点对比说明，且演示视频中未完整展示端侧推理延迟实测数据。

系统已解锁作品信息与附件编辑权限，请队长登录平台补充修改后重新提交审核。

查看并修改：https://contest.example.edu.cn/user-center?tab=registrations&type=works

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-11-1',
        time: '2026-10-28 13:05:10',
        stage: '入队',
        status: 'info',
        detail: '作品赛高校资格审核驳回触发入队（模板：MAIL_WRK_SCHOOL_AUDIT_REJECT）。',
      },
      {
        id: 'tr-11-2',
        time: '2026-10-28 13:05:14',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 1 次尝试失败：SMTP 554 Connection refused，1 分钟后自动重试。',
      },
      {
        id: 'tr-11-3',
        time: '2026-10-28 13:06:16',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 2 次尝试失败：SMTP 554 Connection refused，5 分钟后自动重试。',
      },
      {
        id: 'tr-11-4',
        time: '2026-10-28 13:11:17',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 3 次尝试失败：SMTP 554 Connection refused，15 分钟后自动重试。',
      },
      {
        id: 'tr-11-5',
        time: '2026-10-28 13:26:18',
        stage: '发送失败',
        status: 'error',
        detail: '已达最大自动重试次数（3/3），任务标记为【发送失败】，等待管理员手动重试。',
      },
    ],
  },
  {
    id: 'MQ-20261028-0010',
    templateCode: 'MAIL_WRK_RESULT_FINAL_PASS',
    templateName: '作品赛结果告知 - 已晋级决赛',
    competitionType: '作品赛',
    category: '结果告知',
    recipientName: '陈明哲',
    recipientEmail: 'chenmz_old@invalid-mail.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 北航灵盾智护创新队',
    status: '已退信',
    retryCount: 0,
    maxRetries: 3,
    errorReason: '550 User unknown：收件邮箱不存在或已注销',
    bounceTime: '2026-10-28 11:46:02',
    createdAt: '2026-10-28 11:42:30',
    lastSentAt: '2026-10-28 11:42:34',
    subjectSnapshot: '【XX杯】结果告知：恭喜晋级全国决赛 - 北航灵盾智护创新队',
    bodySnapshot: `尊敬的 陈明哲：

恭喜！您所在的队伍【北航灵盾智护创新队】（作品：《LLM-GuardMesh》）在【2026“XX杯”开源操作系统内核与机密计算作品赛】中通过全国初赛专家评审，成功晋级全国总决赛，当前状态：已晋级决赛。

已同步载入个人中心【我的竞赛】与最终决赛名单，您可在决赛作品修改截止时间（2026-11-30 23:59:59）前按需补充微调材料。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-10-1',
        time: '2026-10-28 11:42:30',
        stage: '入队',
        status: 'info',
        detail: '作品赛初赛晋级决赛结果公布触发入队。',
      },
      {
        id: 'tr-10-2',
        time: '2026-10-28 11:42:34',
        stage: '发送成功',
        status: 'success',
        detail: '已提交至邮件服务商异步投递。',
      },
      {
        id: 'tr-10-3',
        time: '2026-10-28 11:46:02',
        stage: '退信回调',
        status: 'error',
        detail: '收到服务商退信回调：550 User unknown（收件邮箱不存在或已注销）。',
      },
    ],
  },
  {
    id: 'MQ-20261027-0009',
    templateCode: 'MAIL_WRK_RESULT_PRELIM_PASS',
    templateName: '作品赛结果告知 - 进入初赛评审',
    competitionType: '作品赛',
    category: '结果告知',
    recipientName: '王立新',
    recipientEmail: 'wanglixin@buaa.edu.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 北航灵盾智护创新队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-27 18:20:05',
    lastSentAt: '2026-10-27 18:20:08',
    subjectSnapshot: '【XX杯】结果告知：已进入全国初赛评审 - 北航灵盾智护创新队',
    bodySnapshot: `尊敬的 王立新：

恭喜！您所在的队伍【北航灵盾智护创新队】（作品：《LLM-GuardMesh》）在【2026“XX杯”开源操作系统内核与机密计算作品赛】中已通过高校推荐及大赛秘书处初审，当前状态更新为：初赛评审中。

您的作品已进入全国初赛专家评审池，请静候总决赛晋级名单公布。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-09-1',
        time: '2026-10-27 18:20:05',
        stage: '入队',
        status: 'info',
        detail: '作品赛秘书处初审通过触发指导教师邮箱入队。',
      },
      {
        id: 'tr-09-2',
        time: '2026-10-27 18:20:08',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261027-0008',
    templateCode: 'MAIL_WRK_RESULT_PRELIM_FAIL',
    templateName: '作品赛结果告知 - 止步初赛',
    competitionType: '作品赛',
    category: '结果告知',
    recipientName: '姜文轩',
    recipientEmail: 'jiangwenxuan@buaa.edu.cn',
    relatedObject: '2026“XX杯”车联网与工业互联网内生安全创新作品赛 · 北航车控总线认证小组',
    status: '发送失败',
    retryCount: 3,
    maxRetries: 3,
    errorReason: '邮件服务商配额临时超限（452 Insufficient storage）',
    createdAt: '2026-10-27 14:12:44',
    lastSentAt: '2026-10-27 14:33:50',
    subjectSnapshot: '【XX杯】全国初赛结果通知（止步初赛） - 北航车控总线认证小组',
    bodySnapshot: `尊敬的 姜文轩：

感谢您参与【2026“XX杯”车联网与工业互联网内生安全创新作品赛】。大赛秘书处已完成全国初赛评审与决赛晋级名单公布，您所在的队伍【北航车控总线认证小组】未入选全国总决赛，当前报名状态：止步初赛。

感谢您的精彩参与与付出，后续可继续关注平台其他赛事。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-08-1',
        time: '2026-10-27 14:12:44',
        stage: '入队',
        status: 'info',
        detail: '初赛结果公布触发止步初赛通知入队。',
      },
      {
        id: 'tr-08-2',
        time: '2026-10-27 14:12:49',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 1 次失败：452 Insufficient storage，1 分钟后自动重试。',
      },
      {
        id: 'tr-08-3',
        time: '2026-10-27 14:13:50',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 2 次失败：452 Insufficient storage，5 分钟后自动重试。',
      },
      {
        id: 'tr-08-4',
        time: '2026-10-27 14:18:50',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 3 次失败：452 Insufficient storage，15 分钟后自动重试。',
      },
      {
        id: 'tr-08-5',
        time: '2026-10-27 14:33:50',
        stage: '发送失败',
        status: 'error',
        detail: '达到最大重试次数（3/3），标记为【发送失败】。',
      },
    ],
  },
  {
    id: 'MQ-20261026-0007',
    templateCode: 'MAIL_DEF_SCHOOL_AUDIT_REJECT',
    templateName: '防护赛资格审核 - 驳回',
    competitionType: '防护赛',
    category: '资格审核结果',
    recipientName: '宋云泽',
    recipientEmail: 'songyunze@tsinghua.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 清华紫荆防线战队',
    status: '发送成功',
    retryCount: 1,
    maxRetries: 3,
    createdAt: '2026-10-26 17:08:11',
    lastSentAt: '2026-10-26 17:09:16',
    subjectSnapshot: '【XX杯】防护赛资格审核驳回通知，请修改重提 - 清华紫荆防线战队',
    bodySnapshot: `尊敬的 宋云泽：

您所在的队伍【清华紫荆防线战队】在【2026第五届“XX杯”全国网数智安全大赛】高校资格审核中未通过，当前报名状态更新为：已驳回。

驳回原因：队伍简介中未注明所依托的学院实验室安全合规备案号，请补全后重提。

系统已解锁队伍编辑权限，请队长登录平台修改报名信息后重新提交审核。

查看并修改：https://contest.example.edu.cn/user-center?tab=registrations`,
    traces: [
      {
        id: 'tr-07-1',
        time: '2026-10-26 17:08:11',
        stage: '入队',
        status: 'info',
        detail: '防护赛高校资格审核驳回触发入队。',
      },
      {
        id: 'tr-07-2',
        time: '2026-10-26 17:08:15',
        stage: '发送尝试',
        status: 'warning',
        detail: '第 1 次尝试超时，1 分钟后自动重试。',
      },
      {
        id: 'tr-07-3',
        time: '2026-10-26 17:09:16',
        stage: '发送成功',
        status: 'success',
        detail: '第 2 次投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261026-0006',
    templateCode: 'MAIL_DEF_SUBMIT_CONFIRM',
    templateName: '防护赛报名提交确认',
    competitionType: '防护赛',
    category: '报名提交确认',
    recipientName: '赵振宇',
    recipientEmail: 'zhaozhenyu@buaa.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 北航猎鹰固件逆向组',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-26 11:20:33',
    lastSentAt: '2026-10-26 11:20:36',
    subjectSnapshot: '报名提交成功确认 - 2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛',
    bodySnapshot: `尊敬的 赵振宇：

您好！您所在的队伍【北航猎鹰固件逆向组】已正式提交【2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛】报名。

当前报名状态：已提交。请及时登录平台关注后续高校资格审核结果。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations

本邮件由系统自动发送，请勿直接回复。`,
    traces: [
      {
        id: 'tr-06-1',
        time: '2026-10-26 11:20:33',
        stage: '入队',
        status: 'info',
        detail: '防护赛报名提审触发指导教师邮件通知入队。',
      },
      {
        id: 'tr-06-2',
        time: '2026-10-26 11:20:36',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261025-0005',
    templateCode: 'MAIL_WRK_PRE_MATCH_REMIND',
    templateName: '作品赛赛前/截止提醒',
    competitionType: '作品赛',
    category: '赛前提醒',
    recipientName: '彭思源',
    recipientEmail: 'pengsiyuan@sjtu.edu.cn',
    relatedObject: '2026“XX杯”云原生零信任与软件供应链治理作品赛 · 交大思源供应链守卫者',
    status: '已退信',
    retryCount: 0,
    maxRetries: 3,
    errorReason: '552 Mailbox full：对方邮箱空间已满',
    bounceTime: '2026-10-25 09:34:18',
    createdAt: '2026-10-25 09:30:00',
    lastSentAt: '2026-10-25 09:30:06',
    subjectSnapshot: '【XX杯】作品赛重要提醒：2026“XX杯”云原生零信任与软件供应链治理作品赛 作品提交临近截止',
    bodySnapshot: `尊敬的 彭思源：

温馨提醒：您参与的作品赛【2026“XX杯”云原生零信任与软件供应链治理作品赛】队伍【交大思源供应链守卫者】（作品：《ModelSBOM-Guard》），作品提交将于 2026-11-18 23:59:59 截止。

请提前核对 4 类作品附件格式、数量与总大小配额并完成提交，逾期系统将自动关闭对应入口。

前往处理：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-05-1',
        time: '2026-10-25 09:30:00',
        stage: '入队',
        status: 'info',
        detail: '作品赛截止提醒定时任务触发入队。',
      },
      {
        id: 'tr-05-2',
        time: '2026-10-25 09:30:06',
        stage: '发送成功',
        status: 'success',
        detail: '已移交邮件服务商发信通道。',
      },
      {
        id: 'tr-05-3',
        time: '2026-10-25 09:34:18',
        stage: '退信回调',
        status: 'error',
        detail: '收到退信回调：552 Mailbox full（对方邮箱空间已满）。',
      },
    ],
  },
  {
    id: 'MQ-20261024-0004',
    templateCode: 'MAIL_DEF_RESULT_PASS',
    templateName: '防护赛结果告知 - 报名成功',
    competitionType: '防护赛',
    category: '结果告知',
    recipientName: '秦昊天',
    recipientEmail: 'qinhaotian@buaa.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 北航智盾先锋队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-24 19:05:12',
    lastSentAt: '2026-10-24 19:05:14',
    subjectSnapshot: '【XX杯】结果告知：恭喜报名成功 - 北航智盾先锋队',
    bodySnapshot: `尊敬的 秦昊天：

恭喜！您所在的队伍【北航智盾先锋队】在【2026第五届“XX杯”全国网数智安全大赛】中已通过高校资格审核、高校晋级提报及大赛秘书处终审，当前状态：报名成功。

已同步载入个人中心【我的竞赛】与最终参赛队伍清单，请及时登录平台查看参赛回执与后续赛程安排。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations`,
    traces: [
      {
        id: 'tr-04-1',
        time: '2026-10-24 19:05:12',
        stage: '入队',
        status: 'info',
        detail: '防护赛秘书处终审通过触发入队。',
      },
      {
        id: 'tr-04-2',
        time: '2026-10-24 19:05:14',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261024-0003',
    templateCode: 'MAIL_DEF_RESULT_NOT_ADVANCED',
    templateName: '防护赛结果告知 - 未晋级',
    competitionType: '防护赛',
    category: '结果告知',
    recipientName: '方晓宇',
    recipientEmail: 'fangxiaoyu@buaa.edu.cn',
    relatedObject: '2026第五届“XX杯”全国网数智安全大赛 · 北航星火二进制青训队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-24 15:20:00',
    lastSentAt: '2026-10-24 15:20:03',
    subjectSnapshot: '【XX杯】校赛结果通知（未晋级） - 北航星火二进制青训队',
    bodySnapshot: `尊敬的 方晓宇：

感谢您参与【2026第五届“XX杯”全国网数智安全大赛】。贵校管理员已完成本校晋级名单提报，您所在的队伍【北航星火二进制青训队】未在本次晋级推荐名单内，当前报名状态：未晋级。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations`,
    traces: [
      {
        id: 'tr-03-1',
        time: '2026-10-24 15:20:00',
        stage: '入队',
        status: 'info',
        detail: '防护赛高校未提报晋级名单触发入队。',
      },
      {
        id: 'tr-03-2',
        time: '2026-10-24 15:20:03',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261023-0002',
    templateCode: 'MAIL_WRK_RESULT_SCHOOL_FAIL',
    templateName: '作品赛结果告知 - 未晋级初赛',
    competitionType: '作品赛',
    category: '结果告知',
    recipientName: '徐晨阳',
    recipientEmail: 'xuchenyang@buaa.edu.cn',
    relatedObject: '2026“XX杯”开源操作系统内核与机密计算作品赛 · 北航知微RAG防线队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-23 16:10:00',
    lastSentAt: '2026-10-23 16:10:04',
    subjectSnapshot: '【XX杯】校内选拔结果通知（未晋级初赛） - 北航知微RAG防线队',
    bodySnapshot: `尊敬的 徐晨阳：

感谢您参与【2026“XX杯”开源操作系统内核与机密计算作品赛】。贵校管理员已完成本校推荐晋级初赛名单申报，您所在的队伍【北航知微RAG防线队】（作品：《RAG-Sentinel》）未在本次推荐晋级名单内，当前报名状态：未晋级初赛。

感谢您的投入与支持，后续可继续关注平台其他赛事。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-02-1',
        time: '2026-10-23 16:10:00',
        stage: '入队',
        status: 'info',
        detail: '作品赛高校未提报进入初赛触发入队。',
      },
      {
        id: 'tr-02-2',
        time: '2026-10-23 16:10:04',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
  {
    id: 'MQ-20261023-0001',
    templateCode: 'MAIL_WRK_SCHOOL_AUDIT_PASS',
    templateName: '作品赛资格审核 - 通过',
    competitionType: '作品赛',
    category: '资格审核结果',
    recipientName: '韩明轩',
    recipientEmail: 'hanmingxuan@zju.edu.cn',
    relatedObject: '2026“XX杯”云原生零信任与软件供应链治理作品赛 · 求是云盾零信任战队',
    status: '发送成功',
    retryCount: 0,
    maxRetries: 3,
    createdAt: '2026-10-23 14:40:20',
    lastSentAt: '2026-10-23 14:40:23',
    subjectSnapshot: '【XX杯】作品赛资格审核通过通知 - 求是云盾零信任战队',
    bodySnapshot: `尊敬的 韩明轩：

祝贺！您所在的队伍【求是云盾零信任战队】（作品：《eBPF-LLMShield》）已通过【2026“XX杯”云原生零信任与软件供应链治理作品赛】高校资格审核，当前报名状态更新为：校内评审中。

待本校校内评审结束后，将由高校管理员将推荐晋级初赛名单上报至大赛秘书处。

查看详情：https://contest.example.edu.cn/user-center?tab=registrations&type=works`,
    traces: [
      {
        id: 'tr-01-1',
        time: '2026-10-23 14:40:20',
        stage: '入队',
        status: 'info',
        detail: '作品赛高校资格审核通过触发入队。',
      },
      {
        id: 'tr-01-2',
        time: '2026-10-23 14:40:23',
        stage: '发送成功',
        status: 'success',
        detail: '投递成功（250 OK）。',
      },
    ],
  },
];

/** 格式化当前时间戳 YYYY-MM-DD HH:mm:ss */
export function formatNowDateTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 根据站内通知内容精准匹配 15 套独立邮件模板编码 */
export function matchMailTemplateCodeFromNotification(
  title: string,
  desc: string
): MailTemplateCode | null {
  const text = `${title} ${desc}`;
  const isWorks = /作品赛|作品/.test(text);

  if (/已正式提交|提交高校资格审核/.test(text)) {
    return isWorks ? 'MAIL_WRK_SUBMIT_CONFIRM' : 'MAIL_DEF_SUBMIT_CONFIRM';
  }
  if (/高校资格审核.*通过|已通过【高校资格审核】|校内评审中/.test(text)) {
    return isWorks || /校内评审中/.test(text)
      ? 'MAIL_WRK_SCHOOL_AUDIT_PASS'
      : 'MAIL_DEF_SCHOOL_AUDIT_PASS';
  }
  if (/高校资格审核.*驳回/.test(text)) {
    return isWorks ? 'MAIL_WRK_SCHOOL_AUDIT_REJECT' : 'MAIL_DEF_SCHOOL_AUDIT_REJECT';
  }
  if (/临近提醒|即将截止|截止时间/.test(text)) {
    return isWorks ? 'MAIL_WRK_PRE_MATCH_REMIND' : 'MAIL_DEF_PRE_MATCH_REMIND';
  }
  if (/未晋级初赛/.test(text)) {
    return 'MAIL_WRK_RESULT_SCHOOL_FAIL';
  }
  if (/止步初赛/.test(text)) {
    return 'MAIL_WRK_RESULT_PRELIM_FAIL';
  }
  if (/未晋级/.test(text)) {
    return 'MAIL_DEF_RESULT_NOT_ADVANCED';
  }
  if (/初赛评审中|通过秘书处初审|秘书处初审已通过/.test(text)) {
    return 'MAIL_WRK_RESULT_PRELIM_PASS';
  }
  if (/已晋级决赛/.test(text)) {
    return 'MAIL_WRK_RESULT_FINAL_PASS';
  }
  if (/终审通过.*报名成功|报名成功/.test(text) && !/未晋级|止步/.test(text)) {
    return 'MAIL_DEF_RESULT_PASS';
  }
  return null;
}

/** 当站内通知触发时，如对应邮件模板启用则自动渲染快照并生成待发送队列项 */
export function createAutoEnqueuedMailRecord(params: {
  template: MailTemplateItem;
  recipientName: string;
  recipientEmail: string;
  relatedObject: string;
  variables: Record<string, string>;
  seqNo: number;
  reasonDetail?: string;
}): MailQueueRecord | null {
  if (!params.template.enabled) return null;
  const now = formatNowDateTime();
  const datePart = now.slice(0, 10).replace(/-/g, '');
  const id = `MQ-${datePart}-${String(params.seqNo).padStart(4, '0')}`;
  const subjectSnapshot = renderMailContent(
    params.template.subject,
    params.variables
  );
  const bodySnapshot = renderMailContent(params.template.body, params.variables);
  return {
    id,
    templateCode: params.template.code,
    templateName: params.template.name,
    competitionType: params.template.competitionType,
    category: params.template.category,
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    relatedObject: params.relatedObject,
    status: '待发送',
    retryCount: 0,
    maxRetries: 3,
    createdAt: now,
    subjectSnapshot,
    bodySnapshot,
    traces: [
      {
        id: `tr-${Date.now()}`,
        time: now,
        stage: '入队',
        status: 'info',
        detail:
          params.reasonDetail ||
          `站内消息自动触发，检测到模板 ${params.template.code} 已启用，已冻结主题与正文快照并写入待发送队列。`,
      },
    ],
  };
}

/** 构造作品评审任务聚合邮件入队记录（邮箱缺失时生成“已跳过”审计记录） */
export function createReviewAssignMailRecord(params: {
  template: MailTemplateItem;
  expertName: string;
  expertEmail?: string;
  competitionTitle: string;
  reviewStageLabel: '校内评审' | '初赛评审';
  workCount: number;
  deadlineText: string;
  isExtraAdd?: boolean;
  extraTeamName?: string;
  seqNo: number;
}): MailQueueRecord | null {
  if (!params.template.enabled) return null;
  const now = formatNowDateTime();
  const datePart = now.slice(0, 10).replace(/-/g, '');
  const id = `MQ-${datePart}-${String(params.seqNo).padStart(4, '0')}`;
  const cleanEmail = (params.expertEmail || '').trim();
  const deadlineFormatted = params.deadlineText
    ? params.deadlineText.length === 10
      ? `${params.deadlineText} 23:59:59`
      : params.deadlineText.length === 16
      ? `${params.deadlineText}:00`
      : params.deadlineText
    : '2026-12-31 23:59:59';
  const variables: Record<string, string> = {
    专家姓名: params.expertName,
    赛事名称: params.competitionTitle,
    评审阶段: params.reviewStageLabel,
    待评作品数: String(params.workCount),
    评审截止时间: deadlineFormatted,
    跳转链接: 'https://contest.example.edu.cn/admin?menu=works-review',
  };
  const relatedObject = params.isExtraAdd
    ? `${params.competitionTitle} · ${params.reviewStageLabel}（手动增派单件${
        params.extraTeamName ? `：${params.extraTeamName}` : ''
      }）`
    : `${params.competitionTitle} · ${params.reviewStageLabel}（聚合 ${params.workCount} 件作品）`;
  const subjectSnapshot = renderMailContent(params.template.subject, variables);

  if (!cleanEmail || !isValidEmailAddress(cleanEmail)) {
    return {
      id,
      templateCode: params.template.code,
      templateName: params.template.name,
      competitionType: params.template.competitionType,
      category: params.template.category,
      recipientName: params.expertName,
      recipientEmail: '',
      relatedObject,
      status: '已跳过',
      retryCount: 0,
      maxRetries: 0,
      errorReason: '跳过原因：无邮箱',
      skipReason: '跳过原因：无邮箱',
      createdAt: now,
      subjectSnapshot,
      bodySnapshot: '该专家账号未绑定有效邮箱，已跳过邮件投递；站内评审任务通知已正常发送。',
      traces: [
        {
          id: `tr-skip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: now,
          stage: '跳过发送',
          status: 'warning',
          detail: '跳过原因：无邮箱（专家账号未绑定有效邮箱地址，站内消息已照常生成）。',
        },
      ],
    };
  }

  const bodySnapshot = renderMailContent(params.template.body, variables);
  return {
    id,
    templateCode: params.template.code,
    templateName: params.template.name,
    competitionType: params.template.competitionType,
    category: params.template.category,
    recipientName: params.expertName,
    recipientEmail: cleanEmail,
    relatedObject,
    status: '待发送',
    retryCount: 0,
    maxRetries: 3,
    createdAt: now,
    subjectSnapshot,
    bodySnapshot,
    traces: [
      {
        id: `tr-rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: now,
        stage: '入队',
        status: 'info',
        detail: params.isExtraAdd
          ? `管理员在【分配详情】手动增派 1 件作品，已生成单件评审提醒邮件并冻结快照入队（模板 ${params.template.code}）。`
          : `发布【${params.reviewStageLabel}】专家分配，同批次 ${params.workCount} 件作品已聚合为 1 封邮件并冻结快照入队（模板 ${params.template.code}）。`,
      },
    ],
  };
}
