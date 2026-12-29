import type { VerificationAttachmentItem } from '../components/InstitutionAndContentManagement';

// ============================================================================
// 一、专家认证两级赛事关键词体系（5大一级分类 + 完整二级关键词）
// ============================================================================

export interface ExpertKeywordCategory {
  primary: string;
  secondaries: string[];
}

export const EXPERT_KEYWORD_TAXONOMY: ExpertKeywordCategory[] = [
  {
    primary: '应用安全',
    secondaries: [
      'Web漏洞挖掘',
      'API安全',
      '代码审计',
      '移动端安全',
      '业务逻辑漏洞',
      'Web框架与中间件安全',
    ],
  },
  {
    primary: '数据安全',
    secondaries: [
      '隐私计算',
      '数据脱敏与水印溯源',
      '数据跨境与合规',
      '数据库安全',
      '防爬虫与反欺诈',
    ],
  },
  {
    primary: '系统安全',
    secondaries: [
      '二进制漏洞挖掘与利用',
      '软件逆向工程',
      '恶意代码分析',
      '操作系统内核安全',
      '固件安全与硬件安全',
      '容器与虚拟化安全',
    ],
  },
  {
    primary: '网络与密码安全',
    secondaries: [
      '网络流量分析',
      '网络协议安全',
      '无线与无线电安全',
      '传统密码学',
      '后量子密码与格密码',
      '侧信道攻击',
      '国密算法应用',
    ],
  },
  {
    primary: '新技术安全',
    secondaries: [
      '人工智能安全',
      '大模型安全',
      '区块链与智能合约安全',
      '物联网安全',
      '工控系统安全',
      '车联网安全',
    ],
  },
];

// ============================================================================
// 二、专家认证状态机、表单资料、变更对比、关联评审任务与历史快照数据结构
// ============================================================================

/**
 * 前台专家认证 4 状态：
 * - unverified: 状态 A - 未认证
 * - pending: 状态 B - 审核中（首次申请、驳回重提或资料修改复核）
 * - rejected: 状态 C - 验证失败（驳回）
 * - verified: 状态 D - 验证成功（正常态）
 */
export type FrontendExpertCertStatus =
  | 'unverified'
  | 'pending'
  | 'rejected'
  | 'verified';

/**
 * 后台【认证管理 -> 专家认证】3大 Tab 状态
 */
export type AdminExpertCertTabStatus =
  | 'pending' // 待审核
  | 'approved' // 已通过（专家库）
  | 'rejected'; // 已驳回

export interface ExpertKeywordRow {
  primary: string;
  secondary: string;
}

export interface ExpertProfilePayload {
  /** 所属院校（必须选择所属或毕业高校） */
  schoolOption: string;
  /** 所在单位（必填，填写所属学院/实验室或当前供职企事业单位全称） */
  organization: string;
  /** 职位 */
  position: string;
  /** 专业领域（限20字以内） */
  specialty: string;
  /** 专家简介（限500字以内） */
  bio: string;
  /** 证明材料（最多10个） */
  attachments: VerificationAttachmentItem[];
}

export interface ExpertActiveReviewTask {
  id: string;
  competitionId: string;
  competitionName: string;
  reviewRound: '校内评审' | '初赛评审' | '决赛评审';
  remainingCount: number;
  deadline: string;
}

export interface ExpertHistoricalSnapshot {
  id: string;
  competitionName: string;
  reviewRound: '校内评审' | '初赛评审' | '决赛评审';
  snapshotOrg: string;
  snapshotSpecialty: string;
  usedAt: string;
}

export type ExpertCertCategory = 'school' | 'competition';

export interface ExpertCertAuditRecord {
  id: string;
  time: string;
  operator: string;
  action: string;
  result: 'submitted' | 'approved' | 'rejected' | 'updated';
  comment?: string;
  versionCode?: string;
}

export interface ExpertCertProfileSnapshot {
  id: string;
  versionCode: string; // V1.0, V2.0...
  status: 'active' | 'pending_review' | 'history' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewer?: string;
  reviewComment?: string;
  data: {
    schoolOption: string;
    organization: string;
    position: string;
    specialty: string;
    bio: string;
    attachments: VerificationAttachmentItem[];
    keywordRows?: ExpertKeywordRow[];
    customKeywords?: string[];
  };
}

export interface ExpertCertApplicationRecord {
  id: string;
  /** 专家认证类别：school=高校专家认证，competition=大赛专家认证 */
  expertType?: ExpertCertCategory;
  username: string;
  realName: string;
  phone: string;
  email: string;
  /** 后台所属状态 Tab */
  status: AdminExpertCertTabStatus;
  /** 专家库在用状态：active=在用（默认），disabled=停用（停用后不可进入校内评审/初赛评审） */
  usageStatus?: 'active' | 'disabled';
  /** 当前生效（或首次申请）的资料 */
  schoolOption: string;
  organization: string;
  position: string;
  specialty: string;
  bio: string;
  attachments: VerificationAttachmentItem[];
  /** 赛事关键词配置（5行两级 + 最多5个自定义） */
  keywordRows: ExpertKeywordRow[];
  customKeywords: string[];
  /** 仅在 status === 'change_pending' 时存在：记录用户提交的新版本资料用于差异对比 */
  pendingChangeData?: ExpertProfilePayload;
  /** 提交与审核元数据 */
  submittedAt: string;
  reviewedAt?: string;
  reviewer?: string;
  reviewComment?: string;
  /** 正偏离：未完成的评审任务（用于前台锁定关键词 & 后台审核红字提醒） */
  activeTasks: ExpertActiveReviewTask[];
  /** 正偏离：历史评审使用快照（用于后台详情页底部折叠面板溯源） */
  historicalSnapshots: ExpertHistoricalSnapshot[];
  /** 审核记录时间线（申请/变更提交/审核通过/驳回） */
  auditRecords?: ExpertCertAuditRecord[];
  /** 历次版本专家资料快照（支持对比原已入库版本与变更待审版本） */
  profileSnapshots?: ExpertCertProfileSnapshot[];
}

export function resolveExpertProfileSnapshots(
  rec: ExpertCertApplicationRecord
): ExpertCertProfileSnapshot[] {
  if (rec.profileSnapshots && rec.profileSnapshots.length > 0) {
    return rec.profileSnapshots;
  }
  const baseSnapshot: ExpertCertProfileSnapshot = {
    id: `${rec.id}-snap-v1`,
    versionCode: 'V1.0',
    status: rec.status === 'rejected' && !rec.pendingChangeData ? 'rejected' : 'active',
    submittedAt: rec.reviewedAt || rec.submittedAt,
    reviewedAt: rec.reviewedAt,
    reviewer: rec.reviewer,
    reviewComment: rec.pendingChangeData
      ? '首次认证核验通过并正式入库'
      : rec.reviewComment || (rec.status === 'approved' ? '资质核验通过并正式入库' : undefined),
    data: {
      schoolOption: rec.schoolOption,
      organization: rec.organization,
      position: rec.position,
      specialty: rec.specialty,
      bio: rec.bio,
      attachments: rec.attachments || [],
      keywordRows: rec.keywordRows || [],
      customKeywords: rec.customKeywords || [],
    },
  };
  if (rec.pendingChangeData) {
    const pendingSnap: ExpertCertProfileSnapshot = {
      id: `${rec.id}-snap-v2`,
      versionCode: 'V2.0',
      status: 'pending_review',
      submittedAt: rec.submittedAt,
      data: {
        schoolOption: rec.pendingChangeData.schoolOption,
        organization: rec.pendingChangeData.organization,
        position: rec.pendingChangeData.position,
        specialty: rec.pendingChangeData.specialty,
        bio: rec.pendingChangeData.bio,
        attachments:
          rec.pendingChangeData.attachments && rec.pendingChangeData.attachments.length > 0
            ? rec.pendingChangeData.attachments
            : rec.attachments || [],
        keywordRows: rec.keywordRows || [],
        customKeywords: rec.customKeywords || [],
      },
    };
    return [baseSnapshot, pendingSnap];
  }
  return [baseSnapshot];
}

export function resolveExpertAuditRecords(
  rec: ExpertCertApplicationRecord
): ExpertCertAuditRecord[] {
  if (rec.auditRecords && rec.auditRecords.length > 0) {
    return rec.auditRecords;
  }
  const list: ExpertCertAuditRecord[] = [];
  if (rec.pendingChangeData) {
    list.push({
      id: `${rec.id}-aud-init`,
      time: rec.reviewedAt || rec.submittedAt,
      operator: rec.reviewer || '系统审核员',
      action: '首次入库认证审核',
      result: 'approved',
      comment: '原认证资料核验通过并纳入专家库',
      versionCode: 'V1.0',
    });
    list.push({
      id: `${rec.id}-aud-change`,
      time: rec.submittedAt,
      operator: rec.realName || rec.username,
      action: '提交认证资料变更申请',
      result: 'submitted',
      comment: '专家申请修改所属单位/专业领域等认证信息，等待管理员复核',
      versionCode: 'V2.0',
    });
    return list;
  }
  list.push({
    id: `${rec.id}-aud-sub`,
    time: rec.submittedAt,
    operator: rec.realName || rec.username,
    action: '提交专家认证申请',
    result: 'submitted',
    comment: '首次提交资质认证材料',
    versionCode: 'V1.0',
  });
  if (rec.reviewedAt || rec.status === 'approved' || rec.status === 'rejected') {
    list.push({
      id: `${rec.id}-aud-rev`,
      time: rec.reviewedAt || rec.submittedAt,
      operator: rec.reviewer || '管理员',
      action: rec.status === 'approved' ? '专家认证审核通过' : '专家认证审核驳回',
      result: rec.status === 'approved' ? 'approved' : 'rejected',
      comment:
        rec.reviewComment ||
        (rec.status === 'approved' ? '资质核验通过并正式入库' : '材料不符合要求'),
      versionCode: 'V1.0',
    });
  }
  return list;
}

export interface UserExpertCertState {
  expertType?: ExpertCertCategory;
  status: FrontendExpertCertStatus;
  schoolOption: string;
  organization: string;
  position: string;
  specialty: string;
  bio: string;
  attachments: VerificationAttachmentItem[];
  keywordRows: ExpertKeywordRow[];
  customKeywords: string[];
  /** 若处于变更审核中，暂存待审修改内容 */
  pendingChangeData?: ExpertProfilePayload;
  submittedAt?: string;
  verifiedAt?: string;
  rejectReason?: string;
  /** 模拟/关联当前进行中的评审任务 */
  activeTasks: ExpertActiveReviewTask[];
  historicalSnapshots: ExpertHistoricalSnapshot[];
}

export const EMPTY_KEYWORD_ROWS = (): ExpertKeywordRow[] => [
  { primary: '', secondary: '' },
  { primary: '', secondary: '' },
  { primary: '', secondary: '' },
  { primary: '', secondary: '' },
  { primary: '', secondary: '' },
];

export const DEFAULT_USER_SCHOOL_EXPERT_STATE: UserExpertCertState = {
  expertType: 'school',
  status: 'unverified',
  schoolOption: '北京航空航天大学',
  organization: '网络空间安全学院 · 可信系统安全实验室',
  position: '副教授 / 硕士生导师',
  specialty: '人工智能与大模型安全',
  bio: '长期从事本校网安人才培养与校内作品赛评审辅导工作，主攻大语言模型对抗攻防、内容安全评测与云原生系统漏洞挖掘研究。',
  attachments: [
    {
      id: 'exp-school-att-default-1',
      name: '校内专任教师聘任证明.pdf',
      url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
      size: '1.4 MB',
      fileType: 'pdf',
    },
  ],
  keywordRows: [
    { primary: '新技术安全', secondary: '大模型安全' },
    { primary: '新技术安全', secondary: '人工智能安全' },
    { primary: '应用安全', secondary: 'API安全' },
    { primary: '系统安全', secondary: '容器与虚拟化安全' },
    { primary: '', secondary: '' },
  ],
  customKeywords: ['校赛作品评审', '大模型安全评测'],
  activeTasks: [],
  historicalSnapshots: [
    {
      id: 'snap-school-u-1',
      competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
      reviewRound: '校内评审',
      snapshotOrg: '北京航空航天大学（网络空间安全学院）',
      snapshotSpecialty: '人工智能与大模型安全',
      usedAt: '2026-10-15',
    },
  ],
};

export const DEFAULT_USER_COMPETITION_EXPERT_STATE: UserExpertCertState = {
  expertType: 'competition',
  status: 'unverified',
  schoolOption: '北京航空航天大学',
  organization: '网络空间安全学院 · 可信系统安全实验室',
  position: '副教授 / 硕士生导师',
  specialty: '人工智能与大模型安全',
  bio: '长期从事大语言模型对抗攻防、内容安全评测与云原生系统漏洞挖掘研究，主持国家自然科学基金面上项目 2 项，近五年在 IEEE S&P、CCS、USENIX Security 发表论文十余篇，曾多次担任国家级网络安全竞赛命题与评审专家。',
  attachments: [
    {
      id: 'exp-att-default-1',
      name: '高校专家任职聘书扫描件.pdf',
      url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
      size: '1.8 MB',
      fileType: 'pdf',
    },
    {
      id: 'exp-att-default-2',
      name: '国家级赛事评审专家聘书.jpg',
      url: 'https://images.unsplash.com/photo-1523289333742-be1143f6b766?auto=format&fit=crop&w=1000&q=80',
      size: '920 KB',
      fileType: 'image',
    },
  ],
  keywordRows: [
    { primary: '新技术安全', secondary: '大模型安全' },
    { primary: '新技术安全', secondary: '人工智能安全' },
    { primary: '应用安全', secondary: 'API安全' },
    { primary: '系统安全', secondary: '容器与虚拟化安全' },
    { primary: '', secondary: '' },
  ],
  customKeywords: ['多智能体越狱防御', 'RAG投毒检测'],
  activeTasks: [],
  historicalSnapshots: [
    {
      id: 'snap-u-1',
      competitionName: '2025第四届“长城杯”全国网数智安全大赛 · 作品赛',
      reviewRound: '初赛评审',
      snapshotOrg: '北京航空航天大学',
      snapshotSpecialty: '大模型安全与漏洞挖掘',
      usedAt: '2025-11-18',
    },
  ],
};

export const DEFAULT_USER_EXPERT_STATE: UserExpertCertState = DEFAULT_USER_COMPETITION_EXPERT_STATE;

/** 辅助函数：拼接展示用的“所在学校/单位” */
export function formatExpertAffiliation(schoolOption: string, organization: string): string {
  const s = (schoolOption || '').trim();
  const o = (organization || '').trim();
  if (!s || s === '其他') return o || '—';
  if (!o || o === s) return s;
  if (o.startsWith(s)) return o;
  return `${s}（${o}）`;
}

// ============================================================================
// 三、后台【认证管理 -> 专家认证】预置多态演示数据（覆盖 3 大 Tab + 变更对比 + 提醒 + 历史快照）
// ============================================================================

export const INITIAL_EXPERT_CERT_RECORDS: ExpertCertApplicationRecord[] = [
  // 1. 待审核（高校教授 - 大赛专家认证）
  {
    id: 'exp-cert-pending-1',
    expertType: 'competition',
    username: 'exp_liuweimin',
    realName: '刘卫民',
    phone: '13910884512',
    email: 'liuweimin@tsinghua.edu.cn',
    status: 'pending',
    schoolOption: '清华大学',
    organization: '网络科学与网络空间研究院',
    position: '教授 / 博士生导师',
    specialty: '内核漏洞挖掘与虚拟化安全',
    bio: '清华大学网络科学与网络空间研究院长聘教授，CCF 杰出会员。主要研究方向为操作系统内核安全、机密计算架构与硬件辅助虚拟化隔离，主持国家重点研发计划课题 3 项，担任多项全国高校网安竞赛终审评委。',
    attachments: [
      {
        id: 'att-exp-p1-1',
        name: '清华大学教授专业技术职务聘书.jpg',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.4 MB',
        fileType: 'image',
      },
      {
        id: 'att-exp-p1-2',
        name: '专家在职证明及学院推荐函.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '2.1 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '操作系统内核安全' },
      { primary: '系统安全', secondary: '容器与虚拟化安全' },
      { primary: '系统安全', secondary: '二进制漏洞挖掘与利用' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['RISC-V安全扩展'],
    submittedAt: '2026-10-28 09:42:10',
    activeTasks: [],
    historicalSnapshots: [],
  },
  // 2. 待审核（科研院所专家 —— 所属院校选毕业高校，所在单位填现供职机构）
  {
    id: 'exp-cert-pending-2',
    expertType: 'competition',
    username: 'exp_zhouqingfeng',
    realName: '周青峰',
    phone: '13811926704',
    email: 'zhouqf@sec-research.cn',
    status: 'pending',
    schoolOption: '清华大学',
    organization: '中科网安前沿攻防研究院',
    position: '首席安全科学家 / 副院长',
    specialty: '工业互联网与车联网安全',
    bio: '长期深耕车联网 CAN/以太网总线安全、智能网联汽车 OTA 验签安全与工业控制系统 PLC 固件逆向分析，主导编写 4 项汽车信息安全行业标准，拥有 20 余项发明专利与十余年实战评审经验。',
    attachments: [
      {
        id: 'att-exp-p2-1',
        name: '高级工程师任职资格证书与聘任文件.jpg',
        url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1000&q=80',
        size: '1.6 MB',
        fileType: 'image',
      },
      {
        id: 'att-exp-p2-2',
        name: '中科网安研究院单位加盖公章推荐表.pdf',
        url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1000&q=80',
        size: '1.9 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '车联网安全' },
      { primary: '新技术安全', secondary: '工控系统安全' },
      { primary: '系统安全', secondary: '固件安全与硬件安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['车载以太网IDS', 'T-Box安全评测'],
    submittedAt: '2026-10-27 16:18:35',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 3. 资料修改待审（归入待审核：变更所属高校 + 专业领域，且存在未完成的初赛评审任务 -> 触发红字高亮警告！）
  {
    id: 'exp-cert-change-1',
    expertType: 'competition',
    username: 'exp_wanghaitao',
    realName: '王海涛',
    phone: '13910008201',
    email: 'wanght@pku.edu.cn',
    status: 'pending',
    schoolOption: '清华大学',
    organization: '清华大学网络研究院',
    position: '教授 / 研究所副所长',
    specialty: 'Web安全',
    bio: '原清华大学网络研究院教授，专注于 Web 应用漏洞挖掘、API 鉴权机制审计与云原生零信任架构防护，连续三届担任“长城杯”全国总决赛评审专家组成员。',
    attachments: [
      {
        id: 'att-exp-c1-old',
        name: '原清华大学教授任职证明.pdf',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.3 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '应用安全', secondary: '代码审计' },
      { primary: '应用安全', secondary: 'API安全' },
      { primary: '新技术安全', secondary: '大模型安全' },
      { primary: '系统安全', secondary: '容器与虚拟化安全' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['零信任网关', '自动化渗透测试'],
    pendingChangeData: {
      schoolOption: '北京大学',
      organization: '北京大学计算机学院 · 软件与系统安全实验室',
      position: '博雅特聘教授 / 实验室主任',
      specialty: '渗透测试与大模型红队安全',
      bio: '2026年秋季因工作调动加盟北京大学计算机学院，现任博雅特聘教授及软件与系统安全实验室主任，主要聚焦自动化渗透测试、多智能体大模型红蓝对抗与云原生安全评测，已附最新调动入职证明材料。',
      attachments: [
        {
          id: 'att-exp-c1-new-1',
          name: '北京大学最新聘任证明与人事调函.pdf',
          url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
          size: '2.2 MB',
          fileType: 'pdf',
        },
        {
          id: 'att-exp-c1-new-2',
          name: '北京大学工作证正反面扫描件.jpg',
          url: 'https://images.unsplash.com/photo-1523289333742-be1143f6b766?auto=format&fit=crop&w=1000&q=80',
          size: '860 KB',
          fileType: 'image',
        },
      ],
    },
    submittedAt: '2026-10-28 11:05:22',
    reviewedAt: '2025-10-12 14:20:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [
      {
        id: 'task-wht-1',
        competitionId: 'comp-2026-llm-redteam',
        competitionName: '2026生成式大模型与多智能体安全创新作品赛',
        reviewRound: '初赛评审',
        remainingCount: 4,
        deadline: '2026-12-25 23:59:59',
      },
      {
        id: 'task-wht-2',
        competitionId: 'comp-2026-data',
        competitionName: '2026全国高校数据要素安全与隐私计算作品赛',
        reviewRound: '初赛评审',
        remainingCount: 2,
        deadline: '2027-01-10 23:59:59',
      },
    ],
    historicalSnapshots: [
      {
        id: 'snap-wht-1',
        competitionName: '2025第四届“长城杯”全国网数智安全大赛 · 作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '清华大学（清华大学网络研究院）',
        snapshotSpecialty: 'Web安全',
        usedAt: '2025-11-15',
      },
      {
        id: 'snap-wht-2',
        competitionName: '2025第四届“长城杯”全国网数智安全大赛 · 作品赛',
        reviewRound: '决赛评审',
        snapshotOrg: '清华大学（清华大学网络研究院）',
        snapshotSpecialty: 'Web安全',
        usedAt: '2025-12-10',
      },
      {
        id: 'snap-wht-3',
        competitionName: '2024第三届“长城杯”大学生信息安全作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '清华大学（清华大学网络研究院）',
        snapshotSpecialty: 'Web安全与漏洞挖掘',
        usedAt: '2024-11-20',
      },
    ],
  },
  // 4. 资料修改待审（归入待审核：无未完成评审任务）
  {
    id: 'exp-cert-change-2',
    expertType: 'competition',
    username: 'exp_linxiaofeng',
    realName: '林晓峰',
    phone: '13910008501',
    email: 'linxf@zju.edu.cn',
    status: 'pending',
    schoolOption: '浙江大学',
    organization: '区块链与数据安全全国重点实验室',
    position: '副教授',
    specialty: '数据安全与隐私计算',
    bio: '浙江大学计算机科学与技术学院副教授，主要研究联邦学习安全聚合、同态加密加速与数据跨境合规治理。',
    attachments: [
      {
        id: 'att-exp-c2-old',
        name: '浙江大学副教授聘书.jpg',
        url: 'https://images.unsplash.com/photo-1523289333742-be1143f6b766?auto=format&fit=crop&w=1000&q=80',
        size: '1.1 MB',
        fileType: 'image',
      },
    ],
    keywordRows: [
      { primary: '数据安全', secondary: '隐私计算' },
      { primary: '数据安全', secondary: '数据跨境与合规' },
      { primary: '新技术安全', secondary: '区块链与智能合约安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['密态检索', '多方安全计算'],
    pendingChangeData: {
      schoolOption: '浙江大学',
      organization: '区块链与数据安全全国重点实验室',
      position: '教授 / 博士生导师',
      specialty: '隐私计算与数据要素安全',
      bio: '浙江大学教授、博士生导师，依托区块链与数据安全全国重点实验室，主持国家级隐私计算重大专项，专注于密态大模型推理、联邦学习防投毒与金融级数据合规流通。',
      attachments: [
        {
          id: 'att-exp-c2-new-1',
          name: '浙江大学教授职位晋升正式聘书.pdf',
          url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
          size: '1.5 MB',
          fileType: 'pdf',
        },
      ],
    },
    submittedAt: '2026-10-27 19:30:12',
    reviewedAt: '2025-09-20 10:15:00',
    reviewer: '组委会超级管理员',
    activeTasks: [],
    historicalSnapshots: [
      {
        id: 'snap-lxf-1',
        competitionName: '2025“长城杯”数据安全专项作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '浙江大学（区块链与数据安全全国重点实验室）',
        snapshotSpecialty: '数据安全与隐私计算',
        usedAt: '2025-11-22',
      },
    ],
  },

  // 5. 已通过（高校专家库） - 陈建国（北航）
  {
    id: 'exp-cert-approved-1',
    expertType: 'school',
    username: 'exp_chenjianguo',
    realName: '陈建国',
    phone: '13910008101',
    email: 'chenjg@buaa.edu.cn',
    status: 'approved',
    schoolOption: '北京航空航天大学',
    organization: '网络空间安全学院',
    position: '教授 / 博导',
    specialty: '大模型安全与密码应用',
    bio: '北京航空航天大学网络空间安全学院教授、博士生导师，长期负责国家级网安人才培养基地建设，主攻人工智能内生安全、抗量子格密码协议分析与高可信软件验证。',
    attachments: [
      {
        id: 'att-exp-a1-1',
        name: '北航教授任职及评审专家备案材料.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '2.0 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '大模型安全' },
      { primary: '新技术安全', secondary: '人工智能安全' },
      { primary: '网络与密码安全', secondary: '后量子密码与格密码' },
      { primary: '数据安全', secondary: '隐私计算' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['AIGC内容溯源', '抗量子签名'],
    submittedAt: '2026-09-12 10:20:00',
    reviewedAt: '2026-09-13 15:40:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [
      {
        id: 'task-cjg-1',
        competitionId: 'comp-2026-llm-redteam',
        competitionName: '2026生成式大模型与多智能体安全创新作品赛',
        reviewRound: '校内评审',
        remainingCount: 2,
        deadline: '2026-12-10 23:59:59',
      },
    ],
    historicalSnapshots: [
      {
        id: 'snap-cjg-1',
        competitionName: '2026“长城杯”人工智能安全先导赛',
        reviewRound: '校内评审',
        snapshotOrg: '北京航空航天大学（网络空间安全学院）',
        snapshotSpecialty: '大模型安全与密码应用',
        usedAt: '2026-09-24',
      },
      {
        id: 'snap-cjg-2',
        competitionName: '2025第四届“长城杯”全国网数智安全大赛 · 作品赛',
        reviewRound: '决赛评审',
        snapshotOrg: '北京航空航天大学（网络空间安全学院）',
        snapshotSpecialty: '人工智能与密码安全',
        usedAt: '2025-12-08',
      },
    ],
  },
  // 6. 已通过（大赛专家库） - 吴志强（上海交通大学）
  {
    id: 'exp-cert-approved-2',
    expertType: 'competition',
    username: 'exp_wuzhiqiang',
    realName: '吴志强',
    phone: '13910008401',
    email: 'wuzq@sjtu.edu.cn',
    status: 'approved',
    schoolOption: '上海交通大学',
    organization: '网络空间安全学院',
    position: '教授 / 副院长',
    specialty: '供应链安全与固件逆向',
    bio: '上海交通大学网络空间安全学院副院长，长期致力于开源软件供应链 SBOM 治理、嵌入式物联网固件漏洞自动挖掘及 Web 代码审计技术研究。',
    attachments: [
      {
        id: 'att-exp-a2-1',
        name: '上海交通大学专家资质认证文件.pdf',
        url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1000&q=80',
        size: '1.7 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '固件安全与硬件安全' },
      { primary: '系统安全', secondary: '软件逆向工程' },
      { primary: '应用安全', secondary: '代码审计' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['SBOM供应链溯源'],
    submittedAt: '2026-09-05 14:10:00',
    reviewedAt: '2026-09-06 09:30:00',
    reviewer: '组委会超级管理员',
    activeTasks: [],
    historicalSnapshots: [
      {
        id: 'snap-wzq-1',
        competitionName: '2025第四届“长城杯”全国网数智安全大赛 · 作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '上海交通大学（网络空间安全学院）',
        snapshotSpecialty: '供应链安全与固件逆向',
        usedAt: '2025-11-16',
      },
    ],
  },
  // 7. 已通过（大赛专家库） - 孙启明（北京大学）
  {
    id: 'exp-cert-approved-3',
    expertType: 'competition',
    username: 'exp_sunqiming',
    realName: '孙启明',
    phone: '13910008301',
    email: 'sunqm@pku.edu.cn',
    status: 'approved',
    schoolOption: '北京大学',
    organization: '计算机学院信息安全研究所',
    position: '教授 / 博士生导师',
    specialty: 'AI安全与电子数据取证',
    bio: '北京大学计算机学院教授，研究领域涵盖大模型安全对齐、AIGC 深度伪造取证及大规模网络威胁情报图谱分析。',
    attachments: [
      {
        id: 'att-exp-a3-1',
        name: '北京大学在职及专家聘书.jpg',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.2 MB',
        fileType: 'image',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '人工智能安全' },
      { primary: '数据安全', secondary: '防爬虫与反欺诈' },
      { primary: '网络与密码安全', secondary: '网络流量分析' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['深度伪造检测'],
    submittedAt: '2026-08-28 11:00:00',
    reviewedAt: '2026-08-29 16:45:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [],
    historicalSnapshots: [
      {
        id: 'snap-sqm-1',
        competitionName: '2026“长城杯”人工智能安全先导赛',
        reviewRound: '初赛评审',
        snapshotOrg: '北京大学（计算机学院信息安全研究所）',
        snapshotSpecialty: 'AI安全与电子数据取证',
        usedAt: '2026-10-10',
      },
    ],
  },

  // 8. 已驳回（大赛专家认证）
  {
    id: 'exp-cert-rejected-1',
    expertType: 'competition',
    username: 'exp_zhenghao',
    realName: '郑浩',
    phone: '13718829910',
    email: 'zhenghao@sec-corp.com',
    status: 'rejected',
    schoolOption: '北京邮电大学',
    organization: '星盾安全科技有限公司',
    position: '安全研究员',
    specialty: 'Web渗透与漏洞应急',
    bio: '从事企业级 Web 应用安全测试与应急响应工作 4 年，熟悉常见 OWASP Top 10 漏洞审计。',
    attachments: [
      {
        id: 'att-exp-r1-1',
        name: '个人工牌拍照件（模糊）.jpg',
        url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1000&q=80',
        size: '340 KB',
        fileType: 'image',
      },
    ],
    keywordRows: [
      { primary: '应用安全', secondary: 'Web漏洞挖掘' },
      { primary: '应用安全', secondary: '业务逻辑漏洞' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-20 15:10:00',
    reviewedAt: '2026-10-21 11:25:00',
    reviewer: '王秘书（秘书处管理员）',
    reviewComment: '证明材料不清晰且缺少职位聘书或单位盖章专家推荐函，请补充清晰材料后重新提交。',
    activeTasks: [],
    historicalSnapshots: [],
  },
  {
    id: 'exp-cert-rejected-2',
    expertType: 'school',
    username: 'exp_mawenjie',
    realName: '马文杰',
    phone: '13609123348',
    email: 'mawj@xidian.edu.cn',
    status: 'rejected',
    schoolOption: '西安电子科技大学',
    organization: '网络与信息安全学院',
    position: '讲师',
    specialty: '国密算法与协议分析',
    bio: '西安电子科技大学网络与信息安全学院讲师，研究方向为国密 SM2/SM9 算法优化与安全协议形式化验证。',
    attachments: [
      {
        id: 'att-exp-r2-1',
        name: '校园一卡通正面照片.jpg',
        url: 'https://images.unsplash.com/photo-1523289333742-be1143f6b766?auto=format&fit=crop&w=1000&q=80',
        size: '480 KB',
        fileType: 'image',
      },
    ],
    keywordRows: [
      { primary: '网络与密码安全', secondary: '国密算法应用' },
      { primary: '网络与密码安全', secondary: '网络协议安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-18 09:05:00',
    reviewedAt: '2026-10-19 14:12:00',
    reviewer: '组委会超级管理员',
    reviewComment: '仅上传了校园一卡通，未上传职位聘书或院系盖章的专家资格证明材料，请补充后重新认证。',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 9. 待审核（高校专家认证 - 中国科学技术大学）
  {
    id: 'exp-cert-pending-3',
    expertType: 'school',
    username: 'exp_chenzhiyuan',
    realName: '陈志远',
    phone: '13855192301',
    email: 'chenzy@ustc.edu.cn',
    status: 'pending',
    schoolOption: '中国科学技术大学',
    organization: '网络空间安全学院 · 量子安全与密码工程实验室',
    position: '教授 / 博士生导师',
    specialty: '量子通信协议与后量子密码',
    bio: '中国科学技术大学网络空间安全学院教授，长期从事量子密钥分发网络协议安全性证明、格基后量子签名算法硬件实现研究，担任 CCF 密码专委委员。',
    attachments: [
      {
        id: 'att-exp-p3-1',
        name: '中国科大教授职务聘任证书.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.8 MB',
        fileType: 'pdf',
      },
      {
        id: 'att-exp-p3-2',
        name: '学院专家推荐意见表（盖章）.jpg',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.1 MB',
        fileType: 'image',
      },
    ],
    keywordRows: [
      { primary: '网络与密码安全', secondary: '后量子密码与格密码' },
      { primary: '网络与密码安全', secondary: '传统密码学' },
      { primary: '网络与密码安全', secondary: '侧信道攻击' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['QKD网络鉴权', 'ML-KEM硬件加速'],
    submittedAt: '2026-10-28 10:15:40',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 10. 待审核（大赛专家认证 - 国防科技大学）
  {
    id: 'exp-cert-pending-4',
    expertType: 'competition',
    username: 'exp_liuzhendong',
    realName: '刘振东',
    phone: '13974821106',
    email: 'liuzd@nudt.edu.cn',
    status: 'pending',
    schoolOption: '国防科技大学',
    organization: '计算机学院 · 基础软件与系统安全研究所',
    position: '研究员 / 副所长',
    specialty: '微内核验证与固件安全',
    bio: '国防科技大学计算机学院研究员，主攻国产开源操作系统形式化验证、TEE可信执行环境隔离及无人机飞控固件漏洞挖掘。',
    attachments: [
      {
        id: 'att-exp-p4-1',
        name: '高级专业技术职务任职资格证书.pdf',
        url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1000&q=80',
        size: '2.0 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '操作系统内核安全' },
      { primary: '系统安全', secondary: '固件安全与硬件安全' },
      { primary: '新技术安全', secondary: '物联网安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['Rust微内核', 'TrustZone'],
    submittedAt: '2026-10-28 08:40:15',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 11. 待审核（资料变更复核 - 华中科技大学，高校专家认证）
  {
    id: 'exp-cert-change-3',
    expertType: 'school',
    username: 'exp_xuminghui',
    realName: '徐明辉',
    phone: '13971029945',
    email: 'xumh@hust.edu.cn',
    status: 'pending',
    schoolOption: '华中科技大学',
    organization: '网络空间安全学院',
    position: '副教授',
    specialty: '开源供应链与二进制分析',
    bio: '华中科技大学网络空间安全学院副教授，研究方向为软件供应链 SBOM 治理与大规模二进制相似性检测。',
    attachments: [
      {
        id: 'att-exp-c3-old',
        name: '华中科技大学副教授聘书.pdf',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.2 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '二进制漏洞挖掘与利用' },
      { primary: '系统安全', secondary: '恶意代码分析' },
      { primary: '系统安全', secondary: '容器与虚拟化安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['SBOM漏洞可达性', '容器镜像审计'],
    pendingChangeData: {
      schoolOption: '华中科技大学',
      organization: '网络空间安全学院 · 软件供应链安全实验室',
      position: '教授 / 实验室副主任',
      specialty: '软件供应链与AI辅助漏洞挖掘',
      bio: '2026年晋升教授并担任软件供应链安全实验室副主任，拓展大模型语义引导模糊测试及开源大模型权重投毒防御研究，已补充最新聘任证明。',
      attachments: [
        {
          id: 'att-exp-c3-new-1',
          name: '华中科技大学教授聘书与实验室任命通知.pdf',
          url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
          size: '2.3 MB',
          fileType: 'pdf',
        },
      ],
    },
    submittedAt: '2026-10-28 10:50:00',
    reviewedAt: '2025-10-08 11:20:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [
      {
        id: 'task-xmh-1',
        competitionId: 'comp-2026-llm-redteam',
        competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
        reviewRound: '校内评审',
        remainingCount: 1,
        deadline: '2026-12-10 23:59:59',
      },
    ],
    historicalSnapshots: [
      {
        id: 'snap-xmh-1',
        competitionName: '2025第四届“XX杯”全国大学生信息安全创新作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '华中科技大学（网络空间安全学院）',
        snapshotSpecialty: '开源供应链与二进制分析',
        usedAt: '2025-10-22',
      },
    ],
  },

  // 12. 已通过（大赛专家库） - 顾清源（浙江大学）
  {
    id: 'exp-cert-approved-4',
    expertType: 'competition',
    username: 'teacher_gu_zju',
    realName: '顾清源',
    phone: '13857198821',
    email: 'guqy@zju.edu.cn',
    status: 'approved',
    schoolOption: '浙江大学',
    organization: '网络空间安全学院',
    position: '教授 / 博士生导师',
    specialty: '云原生零信任与eBPF防护',
    bio: '浙江大学网络空间安全学院教授，长期主持国家级云安全重点课题，专长于 Kubernetes 容器隔离、eBPF 内核态安全探针及联邦学习可信执行。',
    attachments: [
      {
        id: 'att-exp-a4-1',
        name: '浙江大学专任教授及评审专家备案材料.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.9 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '容器与虚拟化安全' },
      { primary: '系统安全', secondary: '操作系统内核安全' },
      { primary: '数据安全', secondary: '隐私计算' },
      { primary: '应用安全', secondary: 'Web框架与中间件安全' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['eBPF微隔离', '服务网格安全'],
    submittedAt: '2026-09-02 09:30:00',
    reviewedAt: '2026-09-03 11:00:00',
    reviewer: '组委会超级管理员',
    activeTasks: [
      {
        id: 'task-gqy-1',
        competitionId: 'comp-2026-iov-works',
        competitionName: '2026“XX杯”车联网与工业互联网内生安全创新作品赛',
        reviewRound: '初赛评审',
        remainingCount: 2,
        deadline: '2026-12-08 18:00:00',
      },
    ],
    historicalSnapshots: [
      {
        id: 'snap-gqy-1',
        competitionName: '2025第四届“XX杯”全国大学生信息安全创新作品赛',
        reviewRound: '决赛评审',
        snapshotOrg: '浙江大学（网络空间安全学院）',
        snapshotSpecialty: '云原生零信任与eBPF防护',
        usedAt: '2025-11-25',
      },
    ],
  },

  // 13. 已通过（高校专家库） - 许建峰（北京邮电大学）
  {
    id: 'exp-cert-approved-5',
    expertType: 'school',
    username: 'teacher_xu_bupt',
    realName: '许建峰',
    phone: '13810447712',
    email: 'xujf@bupt.edu.cn',
    status: 'approved',
    schoolOption: '北京邮电大学',
    organization: '网络空间安全学院 · 反诈情报研究中心',
    position: '教授 / 副院长',
    specialty: '电信反诈与威胁情报溯源',
    bio: '北京邮电大学网络空间安全学院教授，长期开展跨境涉诈团伙异构图谱挖掘、恶意移动应用自动化逆向及 5G/卫星互联网协议安全研究。',
    attachments: [
      {
        id: 'att-exp-a5-1',
        name: '北京邮电大学教授聘书及专家资质证明.pdf',
        url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1000&q=80',
        size: '1.6 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '数据安全', secondary: '防爬虫与反欺诈' },
      { primary: '网络与密码安全', secondary: '网络流量分析' },
      { primary: '应用安全', secondary: '移动端安全' },
      { primary: '新技术安全', secondary: '人工智能安全' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['跨境反诈溯源', '恶意APK分析'],
    submittedAt: '2026-09-08 15:10:00',
    reviewedAt: '2026-09-09 10:20:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [
      {
        id: 'task-xjf-1',
        competitionId: 'comp-2026-telecom-antifraud',
        competitionName: '2026“XX杯”电信网络诈骗黑产溯源与威胁情报分析大赛',
        reviewRound: '校内评审',
        remainingCount: 2,
        deadline: '2026-11-26 18:00:00',
      },
    ],
    historicalSnapshots: [
      {
        id: 'snap-xjf-1',
        competitionName: '2025第四届“XX杯”全国网数智安全大赛 · 作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '北京邮电大学（网络空间安全学院）',
        snapshotSpecialty: '电信反诈与威胁情报溯源',
        usedAt: '2025-11-16',
      },
    ],
  },

  // 14. 已通过（大赛专家库） - 张景明（武汉大学）
  {
    id: 'exp-cert-approved-6',
    expertType: 'competition',
    username: 'exp_zhangjingming',
    realName: '张景明',
    phone: '13910008601',
    email: 'zhangjm@whu.edu.cn',
    status: 'approved',
    schoolOption: '武汉大学',
    organization: '国家网络安全学院',
    position: '教授 / 博士生导师',
    specialty: '商用密码与Web漏洞挖掘',
    bio: '武汉大学国家网络安全学院教授，长期致力于国密 SM2/SM9 算法安全性分析、Web 中间件自动化 Fuzzing 与电子数据取证研究。',
    attachments: [
      {
        id: 'att-exp-a6-1',
        name: '武汉大学教授任职资格及专家推荐表.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.8 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '网络与密码安全', secondary: '国密算法应用' },
      { primary: '应用安全', secondary: 'Web框架与中间件安全' },
      { primary: '应用安全', secondary: 'Web漏洞挖掘' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['密评合规探针', '0day挖掘'],
    submittedAt: '2026-09-01 14:20:00',
    reviewedAt: '2026-09-02 09:40:00',
    reviewer: '组委会超级管理员',
    activeTasks: [
      {
        id: 'task-zjm-1',
        competitionId: 'comp-2026-llm-redteam',
        competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
        reviewRound: '初赛评审',
        remainingCount: 1,
        deadline: '2026-12-25 23:59:59',
      },
    ],
    historicalSnapshots: [],
  },

  // 15. 已通过（大赛专家库） - 李振华（电子科技大学）
  {
    id: 'exp-cert-approved-7',
    expertType: 'competition',
    username: 'exp_lizhenhua',
    realName: '李振华',
    phone: '13910008701',
    email: 'lizh@uestc.edu.cn',
    status: 'approved',
    schoolOption: '电子科技大学',
    organization: '信息与软件工程学院',
    position: '教授 / 博导',
    specialty: '车联网总线与嵌入式固件安全',
    bio: '电子科技大学教授，专注智能网联汽车车载网络 IDS、工业工控协议深度审计与物联网嵌入式固件自动化脱壳分析。',
    attachments: [
      {
        id: 'att-exp-a7-1',
        name: '电子科技大学教授聘任及专家备案证明.pdf',
        url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
        size: '1.5 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '车联网安全' },
      { primary: '新技术安全', secondary: '工控系统安全' },
      { primary: '新技术安全', secondary: '物联网安全' },
      { primary: '系统安全', secondary: '固件安全与硬件安全' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['CAN-FD入侵检测', 'V2X安全'],
    submittedAt: '2026-09-10 11:00:00',
    reviewedAt: '2026-09-11 16:30:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [],
    historicalSnapshots: [
      {
        id: 'snap-lzh-1',
        competitionName: '2025第四届“XX杯”全国大学生信息安全创新作品赛',
        reviewRound: '初赛评审',
        snapshotOrg: '电子科技大学（信息与软件工程学院）',
        snapshotSpecialty: '车联网总线与嵌入式固件安全',
        usedAt: '2025-10-20',
      },
    ],
  },

  // 16. 已通过（高校专家库） - 韩雪松（复旦大学）
  {
    id: 'exp-cert-approved-8',
    expertType: 'school',
    username: 'exp_hanxuesong',
    realName: '韩雪松',
    phone: '13916204412',
    email: 'hanxs@fudan.edu.cn',
    status: 'approved',
    schoolOption: '复旦大学',
    organization: '计算机科学技术学院 · 系统安全实验室',
    position: '教授 / 实验室主任',
    specialty: '开源操作系统内核与供应链安全',
    bio: '复旦大学计算机学院教授，研究领域包括 Rust 微内核隔离、开源生态投毒检测与人工智能生成内容可信水印溯源。',
    attachments: [
      {
        id: 'att-exp-a8-1',
        name: '复旦大学教授职务聘书及推荐函.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '2.1 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '操作系统内核安全' },
      { primary: '应用安全', secondary: '代码审计' },
      { primary: '新技术安全', secondary: '人工智能安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['开源供应链SBOM', 'TEE机密计算'],
    submittedAt: '2026-09-14 10:15:00',
    reviewedAt: '2026-09-15 14:20:00',
    reviewer: '组委会超级管理员',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 17. 已通过（大赛专家库） - 高翔宇（哈尔滨工业大学）
  {
    id: 'exp-cert-approved-9',
    expertType: 'competition',
    username: 'exp_gaoxiangyu',
    realName: '高翔宇',
    phone: '13910008901',
    email: 'gaoxy@hit.edu.cn',
    status: 'approved',
    schoolOption: '哈尔滨工业大学',
    organization: '计算学部网络空间安全学院',
    position: '教授 / 博导',
    specialty: '工控协议安全与AI模型攻防',
    bio: '哈尔滨工业大学网络空间安全学院教授，长期深耕能源工业互联网协议防护、多智能体系统安全对抗及卫星互联网测控网络安全。',
    attachments: [
      {
        id: 'att-exp-a9-1',
        name: '哈尔滨工业大学教授资格认证材料.pdf',
        url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1000&q=80',
        size: '1.7 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '大模型安全' },
      { primary: '新技术安全', secondary: '工控系统安全' },
      { primary: '新技术安全', secondary: '车联网安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['工控微隔离', 'Agent安全护栏'],
    submittedAt: '2026-09-06 09:00:00',
    reviewedAt: '2026-09-07 11:30:00',
    reviewer: '王秘书（秘书处管理员）',
    activeTasks: [
      {
        id: 'task-gxy-1',
        competitionId: 'comp-2026-llm-redteam',
        competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
        reviewRound: '初赛评审',
        remainingCount: 1,
        deadline: '2026-12-25 23:59:59',
      },
    ],
    historicalSnapshots: [],
  },

  // 18. 已通过（大赛专家库 - 外部国家级安全测评机构专家，所属院校选毕业高校）
  {
    id: 'exp-cert-approved-10',
    expertType: 'competition',
    username: 'exp_shenwenjian',
    realName: '沈文杰',
    phone: '13810779923',
    email: 'shenwj@cert-sec.org.cn',
    status: 'approved',
    schoolOption: '中国科学技术大学',
    organization: '国家关键信息基础设施安全测评中心',
    position: '正高级工程师 / 总工程师',
    specialty: '关键基础设施与云原生合规评测',
    bio: '国家关键信息基础设施安全测评中心正高级工程师，主持多项国家级重大活动网络安全保障及零信任云架构安全测评标准制定。',
    attachments: [
      {
        id: 'att-exp-a10-1',
        name: '正高级工程师聘书与单位推荐函.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '2.4 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '系统安全', secondary: '容器与虚拟化安全' },
      { primary: '数据安全', secondary: '数据库安全' },
      { primary: '数据安全', secondary: '数据脱敏与水印溯源' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['密评评测', '关基零信任'],
    submittedAt: '2026-09-18 16:00:00',
    reviewedAt: '2026-09-19 10:15:00',
    reviewer: '组委会超级管理员',
    activeTasks: [],
    historicalSnapshots: [
      {
        id: 'snap-swj-1',
        competitionName: '2025第四届“XX杯”全国大学生信息安全创新作品赛',
        reviewRound: '决赛评审',
        snapshotOrg: '国家关键信息基础设施安全测评中心',
        snapshotSpecialty: '关键基础设施与云原生合规评测',
        usedAt: '2025-11-26',
      },
    ],
  },

  // 19. 已驳回（高校专家认证 - 杭州电子科技大学）
  {
    id: 'exp-cert-rejected-3',
    expertType: 'school',
    username: 'exp_songhaoran',
    realName: '宋浩然',
    phone: '13588231109',
    email: 'songhr@hdu.edu.cn',
    status: 'rejected',
    schoolOption: '杭州电子科技大学',
    organization: '网络空间安全学院',
    position: '助理研究员',
    specialty: '物联网终端安全',
    bio: '杭州电子科技大学助理研究员，从事嵌入式固件逆向及无线协议安全测试工作 2 年。',
    attachments: [
      {
        id: 'att-exp-r3-1',
        name: '在职证明未加盖公章扫描件.pdf',
        url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1000&q=80',
        size: '620 KB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '新技术安全', secondary: '物联网安全' },
      { primary: '网络与密码安全', secondary: '无线与无线电安全' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-22 14:30:00',
    reviewedAt: '2026-10-23 10:05:00',
    reviewer: '杭州电子科技大学高校管理员',
    reviewComment: '证明文件未加盖所属院系或人事部门公章，请补全盖章版在职证明及专家推荐表后重新提交。',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 20. 待审核（高校专家认证 - 北京航空航天大学，便于北航高校管理员直接测试待审核审批）
  {
    id: 'exp-cert-school-buaa-pending-1',
    expertType: 'school',
    username: 'teacher_zhou_buaa',
    realName: '周文博',
    phone: '13810339012',
    email: 'zhouwb@buaa.edu.cn',
    status: 'pending',
    schoolOption: '北京航空航天大学',
    organization: '空天信息安全与可信计算实验室',
    position: '研究员 / 硕导',
    specialty: '空天系统固件与二进制漏洞分析',
    bio: '北京航空航天大学空天信息安全与可信计算实验室研究员，已完成校内指导教师认证，长期指导本科生参加信息安全作品赛并承担校内作品预评审工作。',
    attachments: [],
    keywordRows: [
      { primary: '系统安全', secondary: '固件安全与硬件安全' },
      { primary: '系统安全', secondary: '二进制漏洞挖掘与利用' },
      { primary: '应用安全', secondary: '代码审计' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['飞控固件安全', '校赛评审'],
    submittedAt: '2026-10-28 13:20:00',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 21. 已通过（高校专家认证 - 北京航空航天大学）
  {
    id: 'exp-cert-school-buaa-approved-2',
    expertType: 'school',
    username: 'teacher_yang_buaa',
    realName: '杨明轩',
    phone: '13810556120',
    email: 'yangmx@buaa.edu.cn',
    status: 'approved',
    schoolOption: '北京航空航天大学',
    organization: '计算机学院 · 数据安全与隐私计算教研室',
    position: '副教授',
    specialty: '数据脱敏、数据库安全与反欺诈',
    bio: '北京航空航天大学计算机学院副教授，专注于数据库水印溯源与隐私计算方向，多次担任学校作品赛校内评委。',
    attachments: [
      {
        id: 'att-exp-buaa-a2',
        name: '北航校内评审专家聘书.pdf',
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.1 MB',
        fileType: 'pdf',
      },
    ],
    keywordRows: [
      { primary: '数据安全', secondary: '数据脱敏与水印溯源' },
      { primary: '数据安全', secondary: '数据库安全' },
      { primary: '数据安全', secondary: '隐私计算' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['数据库盲水印'],
    submittedAt: '2026-09-18 10:00:00',
    reviewedAt: '2026-09-19 09:30:00',
    reviewer: '北航高校管理员',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 22. 已驳回（高校专家认证 - 北京航空航天大学）
  {
    id: 'exp-cert-school-buaa-rejected-1',
    expertType: 'school',
    username: 'teacher_luo_buaa',
    realName: '罗思哲',
    phone: '13810992418',
    email: 'luosz@buaa.edu.cn',
    status: 'rejected',
    schoolOption: '北京航空航天大学',
    organization: '软件学院',
    position: '实验师',
    specialty: 'Web应用开发与测试',
    bio: '负责学院实验教学平台日常运维。',
    attachments: [],
    keywordRows: [
      { primary: '应用安全', secondary: 'Web漏洞挖掘' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-16 14:15:00',
    reviewedAt: '2026-10-17 10:40:00',
    reviewer: '北航高校管理员',
    reviewComment: '个人专业领域描述及过往科研/竞赛指导经历较简略，请补充网络安全方向教研成果或校赛评审经历后重新提交。',
    activeTasks: [],
    historicalSnapshots: [],
  },
];

export function validateExpertPortalAccess(params: {
  expertType: ExpertCertCategory;
  username?: string;
  phone?: string;
  schoolExpertCertState?: UserExpertCertState;
  competitionExpertCertState?: UserExpertCertState;
  expertCertRecords?: ExpertCertApplicationRecord[];
}): {
  ok: boolean;
  reason?: string;
  expertName?: string;
  schoolName?: string;
} {
  const {
    expertType,
    username = '',
    phone = '',
    schoolExpertCertState,
    competitionExpertCertState,
    expertCertRecords = [],
  } = params;
  const label = expertType === 'school' ? '高校专家' : '大赛专家';
  const targetState =
    expertType === 'school' ? schoolExpertCertState : competitionExpertCertState;
  const matchedRecord = expertCertRecords.find(
    (r) =>
      (r.expertType || 'competition') === expertType &&
      ((username && r.username.toLowerCase() === username.toLowerCase()) ||
        (phone && r.phone === phone))
  );

  const isStateApproved = targetState?.status === 'verified';
  const isRecordApproved = matchedRecord?.status === 'approved';
  const isApproved = Boolean(isStateApproved || isRecordApproved);

  if (!isApproved) {
    const currentStatus = targetState?.status || matchedRecord?.status || 'unverified';
    const statusHint =
      currentStatus === 'pending'
        ? '当前认证申请仍在审核中'
        : currentStatus === 'rejected'
        ? '当前认证申请已被驳回，请修改后重新提交'
        : '尚未完成认证申请与审核';
    return {
      ok: false,
      reason: `无法进入【${label}】评审视角：${statusHint}。请先在前台【个人中心 → 专家认证 → ${label}认证】通过审核并填写至少一组完整的专家关键词。`,
    };
  }

  if (matchedRecord?.status === 'approved' && matchedRecord?.usageStatus === 'disabled') {
    const portalName = expertType === 'school' ? '校内评审' : '初赛评审';
    return {
      ok: false,
      reason: `您的【${label}】专家资格当前处于“停用”状态，暂时无法进入【${portalName}】页面。请联系管理员在专家库中重新启用后再试。`,
    };
  }

  const effectiveKeywords =
    isStateApproved && targetState?.keywordRows && targetState.keywordRows.length > 0
      ? targetState.keywordRows
      : matchedRecord?.keywordRows || targetState?.keywordRows || [];

  const hasValidKeywordGroup = effectiveKeywords.some(
    (row) => Boolean(row.primary?.trim() && row.secondary?.trim())
  );

  if (!hasValidKeywordGroup) {
    return {
      ok: false,
      reason: `无法进入【${label}】评审视角：您的【${label}】认证已通过，但尚未填写至少一组完整的二级专家关键词。请先前往前台【个人中心 → 专家认证 → 专家关键词】完善并保存后再进入。`,
    };
  }

  return {
    ok: true,
    expertName: matchedRecord?.realName,
    schoolName:
      (isStateApproved ? targetState?.schoolOption : undefined) ||
      matchedRecord?.schoolOption ||
      targetState?.schoolOption,
  };
}

