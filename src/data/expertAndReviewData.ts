import type { VerificationAttachmentItem } from '../components/InstitutionAndContentManagement';

// ============================================================================
// 一、专家认证两级赛事关键词体系（10大一级分类 + 完整二级关键词）
// ============================================================================

export interface ExpertKeywordCategory {
  primary: string;
  secondaries: string[];
}

export const EXPERT_KEYWORD_TAXONOMY: ExpertKeywordCategory[] = [
  {
    primary: 'Web安全',
    secondaries: [
      'SQL注入',
      'XSS跨站脚本',
      'CSRF跨站请求伪造',
      'SSRF服务端请求伪造',
      'RCE远程命令执行',
      '文件上传漏洞',
      '逻辑漏洞',
      'API安全',
      '代码审计',
      '中间件漏洞',
    ],
  },
  {
    primary: '二进制安全 (Pwn)',
    secondaries: [
      '栈溢出',
      '堆溢出',
      'ROP面向返回编程',
      '格式化字符串',
      'UAF释放后重用',
      '内核漏洞利用',
      '沙箱逃逸',
      'Fuzzing模糊测试',
    ],
  },
  {
    primary: '逆向工程 (Reverse)',
    secondaries: [
      '恶意代码分析',
      '加壳与脱壳',
      '反混淆',
      '移动端逆向(Android/iOS)',
      '固件逆向',
      '协议逆向',
      '软件破解',
    ],
  },
  {
    primary: '密码学 (Crypto)',
    secondaries: [
      '对称加密分析',
      '非对称加密分析',
      '哈希碰撞',
      '侧信道攻击',
      '格密码',
      '量子密码',
      '密码协议分析',
      '国密算法应用',
    ],
  },
  {
    primary: '杂项与取证 (Misc)',
    secondaries: [
      '隐写分析',
      '流量分析',
      '内存取证',
      '磁盘取证',
      '日志分析',
      '电子数据取证',
      '开源情报(OSINT)',
    ],
  },
  {
    primary: '人工智能安全 (AI安全)',
    secondaries: [
      '大模型安全',
      '对抗样本攻击',
      '模型窃取',
      '数据投毒',
      '提示词注入(Prompt Injection)',
      'AI生成内容检测',
      'AI伦理与合规',
    ],
  },
  {
    primary: '数据安全与隐私计算',
    secondaries: [
      '数据脱敏',
      '隐私计算',
      '联邦学习',
      '同态加密',
      '可信执行环境(TEE)',
      '数据防泄漏(DLP)',
      '数据跨境合规',
    ],
  },
  {
    primary: '物联网与工控安全',
    secondaries: [
      '固件安全',
      '无线协议安全(蓝牙/WiFi)',
      '车联网安全',
      'PLC漏洞分析',
      '工控协议分析',
      '智能家居安全',
    ],
  },
  {
    primary: '云原生与容器安全',
    secondaries: [
      '容器逃逸',
      'Kubernetes安全',
      '微服务架构安全',
      'Serverless安全',
      '云配置错误',
      '云身份权限管理(IAM)',
    ],
  },
  {
    primary: '操作系统与内核安全',
    secondaries: [
      '内核提权',
      '内核漏洞挖掘',
      '机密计算(Confidential Computing)',
      '系统内核加固',
      '可信计算',
      '虚拟化安全',
    ],
  },
];

// ============================================================================
// 二、专家认证状态机、表单资料、变更对比、关联评审任务与历史快照数据结构
// ============================================================================

/**
 * 前台专家认证 5 状态：
 * - unverified: 状态 A - 未认证
 * - pending: 状态 B - 审核中（首次或驳回重提）
 * - rejected: 状态 C - 验证失败（驳回）
 * - verified: 状态 D - 验证成功（正常态）
 * - change_pending: 状态 E - 变更审核中（正偏离：已认证专家修改资料待复核）
 */
export type FrontendExpertCertStatus =
  | 'unverified'
  | 'pending'
  | 'rejected'
  | 'verified'
  | 'change_pending';

/**
 * 后台【认证管理 -> 专家认证】4大 Tab 状态
 */
export type AdminExpertCertTabStatus =
  | 'pending' // 待审核
  | 'approved' // 已通过（专家库）
  | 'rejected' // 已驳回
  | 'change_pending'; // 资料变更审核

export interface ExpertKeywordRow {
  primary: string;
  secondary: string;
}

export interface ExpertProfilePayload {
  /** 所属院校（若为企业/科研院所专家，选“其他”） */
  schoolOption: string;
  /** 所在单位（选“其他”时必填，选具体高校时可填院系/实验室或与院校一致） */
  organization: string;
  /** 职位 / 职称 */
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

export interface ExpertCertApplicationRecord {
  id: string;
  username: string;
  realName: string;
  phone: string;
  email: string;
  /** 后台所属状态 Tab */
  status: AdminExpertCertTabStatus;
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
  /** 正偏离：未完成的评审任务（用于前台锁定关键词 & 后台审核红字预警） */
  activeTasks: ExpertActiveReviewTask[];
  /** 正偏离：历史评审使用快照（用于后台详情页底部折叠面板溯源） */
  historicalSnapshots: ExpertHistoricalSnapshot[];
}

export interface UserExpertCertState {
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

export const DEFAULT_USER_EXPERT_STATE: UserExpertCertState = {
  status: 'unverified',
  schoolOption: '北京航空航天大学',
  organization: '网络空间安全学院 · 可信系统安全实验室',
  position: '副教授 / 硕士生导师',
  specialty: '人工智能与大模型安全',
  bio: '长期从事大语言模型对抗攻防、内容安全评测与云原生系统漏洞挖掘研究，主持国家自然科学基金面上项目 2 项，近五年在 IEEE S&P、CCS、USENIX Security 发表论文十余篇，曾多次担任国家级网络安全竞赛命题与评审专家。',
  attachments: [
    {
      id: 'exp-att-default-1',
      name: '高校专家职称聘任证书扫描件.pdf',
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
    { primary: '人工智能安全 (AI安全)', secondary: '大模型安全' },
    { primary: '人工智能安全 (AI安全)', secondary: '提示词注入(Prompt Injection)' },
    { primary: 'Web安全', secondary: 'API安全' },
    { primary: '云原生与容器安全', secondary: 'Kubernetes安全' },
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
// 三、后台【认证管理 -> 专家认证】预置多态演示数据（覆盖 4 大 Tab + 变更对比 + 预警 + 历史快照）
// ============================================================================

export const INITIAL_EXPERT_CERT_RECORDS: ExpertCertApplicationRecord[] = [
  // 1. 待审核（高校教授）
  {
    id: 'exp-cert-pending-1',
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
      { primary: '操作系统与内核安全', secondary: '内核漏洞挖掘' },
      { primary: '操作系统与内核安全', secondary: '机密计算(Confidential Computing)' },
      { primary: '二进制安全 (Pwn)', secondary: '内核漏洞利用' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['RISC-V安全扩展'],
    submittedAt: '2026-10-28 09:42:10',
    activeTasks: [],
    historicalSnapshots: [],
  },
  // 2. 待审核（企业/科研院所专家 —— 所属院校选“其他”）
  {
    id: 'exp-cert-pending-2',
    username: 'exp_zhouqingfeng',
    realName: '周青峰',
    phone: '13811926704',
    email: 'zhouqf@sec-research.cn',
    status: 'pending',
    schoolOption: '其他',
    organization: '中科网安前沿攻防研究院（企业/科研院所）',
    position: '首席安全科学家 / 副院长',
    specialty: '工业互联网与车联网安全',
    bio: '长期深耕车联网 CAN/以太网总线安全、智能网联汽车 OTA 验签安全与工业控制系统 PLC 固件逆向分析，主导编写 4 项汽车信息安全行业标准，拥有 20 余项发明专利与十余年实战评审经验。',
    attachments: [
      {
        id: 'att-exp-p2-1',
        name: '高级工程师职称证书与任职文件.jpg',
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
      { primary: '物联网与工控安全', secondary: '车联网安全' },
      { primary: '物联网与工控安全', secondary: 'PLC漏洞分析' },
      { primary: '逆向工程 (Reverse)', secondary: '固件逆向' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: ['车载以太网IDS', 'T-Box安全评测'],
    submittedAt: '2026-10-27 16:18:35',
    activeTasks: [],
    historicalSnapshots: [],
  },

  // 3. 资料变更审核（核心正偏离演示：变更所属高校 + 专业领域，且存在未完成的初赛评审任务 -> 触发红字高亮警告！）
  {
    id: 'exp-cert-change-1',
    username: 'exp_wanghaitao',
    realName: '王海涛',
    phone: '13910008201',
    email: 'wanght@pku.edu.cn',
    status: 'change_pending',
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
      { primary: 'Web安全', secondary: '代码审计' },
      { primary: 'Web安全', secondary: 'API安全' },
      { primary: '人工智能安全 (AI安全)', secondary: '大模型安全' },
      { primary: '云原生与容器安全', secondary: 'Kubernetes安全' },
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
  // 4. 资料变更审核（无未完成评审任务：仅职称晋升与简介补充）
  {
    id: 'exp-cert-change-2',
    username: 'exp_linxiaofeng',
    realName: '林晓峰',
    phone: '13910008501',
    email: 'linxf@zju.edu.cn',
    status: 'change_pending',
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
      { primary: '数据安全与隐私计算', secondary: '联邦学习' },
      { primary: '数据安全与隐私计算', secondary: '同态加密' },
      { primary: '数据安全与隐私计算', secondary: '可信执行环境(TEE)' },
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
          name: '浙江大学教授职称晋升正式聘书.pdf',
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

  // 5. 已通过（专家库） - 陈建国（北航）
  {
    id: 'exp-cert-approved-1',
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
      { primary: '人工智能安全 (AI安全)', secondary: '大模型安全' },
      { primary: '人工智能安全 (AI安全)', secondary: '对抗样本攻击' },
      { primary: '密码学 (Crypto)', secondary: '格密码' },
      { primary: '数据安全与隐私计算', secondary: '隐私计算' },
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
  // 6. 已通过（专家库） - 吴志强（上海交通大学）
  {
    id: 'exp-cert-approved-2',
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
      { primary: '物联网与工控安全', secondary: '固件安全' },
      { primary: '逆向工程 (Reverse)', secondary: '固件逆向' },
      { primary: 'Web安全', secondary: '代码审计' },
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
  // 7. 已通过（专家库） - 孙启明（北京大学）
  {
    id: 'exp-cert-approved-3',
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
      { primary: '人工智能安全 (AI安全)', secondary: 'AI生成内容检测' },
      { primary: '杂项与取证 (Misc)', secondary: '电子数据取证' },
      { primary: '杂项与取证 (Misc)', secondary: '开源情报(OSINT)' },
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

  // 8. 已驳回
  {
    id: 'exp-cert-rejected-1',
    username: 'exp_zhenghao',
    realName: '郑浩',
    phone: '13718829910',
    email: 'zhenghao@sec-corp.com',
    status: 'rejected',
    schoolOption: '其他',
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
      { primary: 'Web安全', secondary: 'SQL注入' },
      { primary: 'Web安全', secondary: 'XSS跨站脚本' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-20 15:10:00',
    reviewedAt: '2026-10-21 11:25:00',
    reviewer: '王秘书（秘书处管理员）',
    reviewComment: '证明材料不清晰且缺少高级职称证书或单位盖章专家推荐函，请补充清晰材料后重新提交。',
    activeTasks: [],
    historicalSnapshots: [],
  },
  {
    id: 'exp-cert-rejected-2',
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
      { primary: '密码学 (Crypto)', secondary: '国密算法应用' },
      { primary: '密码学 (Crypto)', secondary: '密码协议分析' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
      { primary: '', secondary: '' },
    ],
    customKeywords: [],
    submittedAt: '2026-10-18 09:05:00',
    reviewedAt: '2026-10-19 14:12:00',
    reviewer: '组委会超级管理员',
    reviewComment: '仅上传了校园一卡通，未上传职称聘书或院系盖章的专家资格证明材料，请补充后重新认证。',
    activeTasks: [],
    historicalSnapshots: [],
  },
];
