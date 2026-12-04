import reviewPoster2025 from '../assets/images/review_poster_2025_1796125058304.jpg';
import reviewPoster2024 from '../assets/images/review_poster_2024_1796125058712.jpg';
import reviewPoster2023 from '../assets/images/review_poster_2023_1796125061586.jpg';
import reviewPoster2022 from '../assets/images/review_poster_2022_1796125287576.jpg';
import reviewPoster2021 from '../assets/images/review_poster_2021_1796125287672.jpg';
import excellentWorkCoverTech from '../assets/images/excellent_work_cover_tech_1796125287750.jpg';

// ============================================================================
// 一、首页底部【往届回顾】数据模型与初始化数据
// ============================================================================

export interface PastReviewItem {
  id: string;
  year: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  updatedAt: string;
}

export const INITIAL_PAST_REVIEWS: PastReviewItem[] = [
  {
    id: 'review-2025',
    year: '2025',
    title: '2025 · 第二十届 “XX杯” 网数智安全大赛',
    imageUrl: reviewPoster2025,
    linkUrl: 'excellent-works:2025',
    sortOrder: 1,
    updatedAt: '2026-03-10 10:30',
  },
  {
    id: 'review-2024',
    year: '2024',
    title: '2024 · 第十九届 “XX杯” 全国大学生信息安全竞赛',
    imageUrl: reviewPoster2024,
    linkUrl: 'excellent-works:2024',
    sortOrder: 2,
    updatedAt: '2026-03-10 10:25',
  },
  {
    id: 'review-2023',
    year: '2023',
    title: '2023 · 第十八届 “XX杯” 网络安全总决赛盛典',
    imageUrl: reviewPoster2023,
    linkUrl: 'excellent-works:2023',
    sortOrder: 3,
    updatedAt: '2026-03-10 10:20',
  },
  {
    id: 'review-2022',
    year: '2022',
    title: '2022 · 第十七届 “XX杯” 高校网络空间防护赛',
    imageUrl: reviewPoster2022,
    linkUrl: 'excellent-works:2022',
    sortOrder: 4,
    updatedAt: '2026-03-10 10:15',
  },
  {
    id: 'review-2021',
    year: '2021',
    title: '2021 · 第十六届 “XX杯” 创新实践能力大赛',
    imageUrl: reviewPoster2021,
    linkUrl: 'excellent-works:2021',
    sortOrder: 5,
    updatedAt: '2026-03-10 10:10',
  },
];

// ============================================================================
// 二、【优秀作品】历届优秀作品典藏展览 数据模型与初始化数据
// ============================================================================

export type ExcellentWorkCompetitionType = '防护赛' | '作品赛';
export type ExcellentWorkAward = '特等奖' | '一等奖' | '二等奖' | '三等奖';
export type DownloadAccessPolicy =
  | 'public'
  | 'login_required'
  | 'verified_required'
  | 'auth_required';

export const AWARD_SORT_WEIGHT: Record<ExcellentWorkAward, number> = {
  特等奖: 1,
  一等奖: 2,
  二等奖: 3,
  三等奖: 4,
};

export const DEFENSE_TRACK_DIRECTIONS: string[] = [
  'Web安全',
  'Pwn二进制防护',
  'Reverse逆向分析',
  'Crypto密码学',
  'Misc综合取证',
  '应急响应与溯源',
];

export const DOWNLOAD_POLICY_LABELS: Record<
  DownloadAccessPolicy,
  { label: string; shortLabel: string; desc: string }
> = {
  public: {
    label: '公开下载',
    shortLabel: '公开',
    desc: '所有访客均可直接下载附件与示例代码包',
  },
  login_required: {
    label: '需登录下载',
    shortLabel: '需登录',
    desc: '需登录平台账号后方可下载代码与说明文档',
  },
  verified_required: {
    label: '需实名/高校认证下载',
    shortLabel: '需实名认证',
    desc: '仅限已完成实名及学籍/教师认证的平台用户下载',
  },
  auth_required: {
    label: '需申请知识产权授权',
    shortLabel: '需申请授权',
    desc: '受原创知识产权保护，需提交学术研究用途申请经授权后下载',
  },
};

export interface ExcellentWorkAttachment {
  id: string;
  name: string;
  format: string;
  size: string;
  category: 'source_code' | 'manual' | 'dataset' | 'slides';
  downloadPolicy: DownloadAccessPolicy;
  description: string;
}

export interface ExcellentWorkReportPage {
  pageNumber: number;
  chapterTitle: string;
  summaryPoints: string[];
  bodyParagraphs: string[];
  keyMetrics?: { label: string; value: string }[];
}

export interface ExcellentWorkItem {
  id: string;
  title: string;
  year: string;
  competitionType: ExcellentWorkCompetitionType;
  trackDirection: string;
  award: ExcellentWorkAward;
  university: string;
  teamName: string;
  leaderName: string;
  members: string[];
  advisors: string[];
  coverImage: string;
  publishStatus: 'published' | 'draft';
  updatedAt: string;
  viewsCount: number;
  // Tab 1: 作品简介
  background: string;
  innovations: string[];
  memberDivision: { name: string; role: string; responsibility: string }[];
  // Tab 2: 技术报告（PDF在线阅览，禁止直接下载）
  reportFileName: string;
  reportPageCount: number;
  reportPdfDataUrl?: string;
  reportPages: ExcellentWorkReportPage[];
  // Tab 3: 演示视频（H5在线播放，屏蔽右键与下载）
  videoTitle: string;
  videoDuration: string;
  videoUrl?: string;
  videoPoster?: string;
  videoChapters: { time: string; title: string; desc: string }[];
  // Tab 4: 代码与附件
  attachments: ExcellentWorkAttachment[];
  // Tab 5: WriteUp / 解题思路（仅防护赛展示）
  writeupMarkdown?: string;
}

const makeTechCoverSvg = (
  accentHex: string,
  deepHex: string,
  codeLabel: string,
  subLabel: string
) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" fill="none">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="960" y2="540" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#071324"/>
          <stop offset="55%" stop-color="${deepHex}"/>
          <stop offset="100%" stop-color="#0B1F3A"/>
        </linearGradient>
        <radialGradient id="orb" cx="72%" cy="32%" r="48%">
          <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="${accentHex}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#g1)"/>
      <rect width="960" height="540" fill="url(#orb)"/>
      <g stroke="${accentHex}" stroke-opacity="0.16" stroke-width="1">
        <line x1="0" y1="90" x2="960" y2="90"/>
        <line x1="0" y1="180" x2="960" y2="180"/>
        <line x1="0" y1="270" x2="960" y2="270"/>
        <line x1="0" y1="360" x2="960" y2="360"/>
        <line x1="0" y1="450" x2="960" y2="450"/>
        <line x1="160" y1="0" x2="160" y2="540"/>
        <line x1="320" y1="0" x2="320" y2="540"/>
        <line x1="480" y1="0" x2="480" y2="540"/>
        <line x1="640" y1="0" x2="640" y2="540"/>
        <line x1="800" y1="0" x2="800" y2="540"/>
      </g>
      <g stroke="${accentHex}" stroke-opacity="0.55" stroke-width="1.5">
        <polygon points="480,108 610,183 610,333 480,408 350,333 350,183" fill="${accentHex}" fill-opacity="0.08"/>
        <polygon points="480,148 575,203 575,313 480,368 385,313 385,203" fill="none"/>
        <circle cx="480" cy="258" r="46" fill="${accentHex}" fill-opacity="0.14"/>
      </g>
      <text x="480" y="254" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="22" font-weight="700" letter-spacing="4">${codeLabel}</text>
      <text x="480" y="286" text-anchor="middle" fill="#CBD5E1" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="14" letter-spacing="2">${subLabel}</text>
    </svg>`
  )}`;

export const INITIAL_EXCELLENT_WORKS: ExcellentWorkItem[] = [
  {
    id: 'ew-2026-001',
    title: '基于零信任与可信执行环境的联邦大模型隐私防护网关',
    year: '2026',
    competitionType: '作品赛',
    trackDirection: '人工智能与大模型安全',
    award: '特等奖',
    university: '清华大学',
    teamName: '水木星盾战队',
    leaderName: '陈明轩',
    members: ['陈明轩', '林致远', '周语桐', '何嘉豪'],
    advisors: ['张立群 教授', '赵文博 副教授'],
    coverImage: excellentWorkCoverTech,
    publishStatus: 'published',
    updatedAt: '2026-09-18 16:20',
    viewsCount: 4820,
    background:
      '随着行业垂直大模型在金融、政务与科研领域的广泛部署，跨机构推理协作中的数据明文暴露、敏感提示词越权访问与模型权重窃取风险日益突出。本作品面向多方协同大模型服务场景，构建了一套集细粒度身份鉴权、硬件级可信执行环境（TEE）密态推理以及语义级合规审计于一体的零信任安全防护网关，在确保推理低延迟的前提下实现数据“可用不可见、全程可审计”。',
    innovations: [
      '提出“微隔离策略引擎 + TEE 远程证明”双因子链路认证机制，杜绝未授权节点接入模型推理集群。',
      '设计轻量级同态掩码与动态令牌脱敏算法，在不降低大模型问答准确度的前提下屏蔽 99.4% 以上敏感实体泄露。',
      '构建可视化多维安全态势看板与不可篡改审计存证链，支持毫秒级风险拦截与溯源回放。',
    ],
    memberDivision: [
      {
        name: '陈明轩（队长）',
        role: '系统总架构师',
        responsibility: '负责整体零信任网关架构设计、TEE远程证明协议实现及总决赛现场答辩展示。',
      },
      {
        name: '林致远',
        role: '隐私算法研发',
        responsibility: '负责提示词语义脱敏引擎、上下文防越权检测模型训练及评测基准构建。',
      },
      {
        name: '周语桐',
        role: '后端与安全审计',
        responsibility: '负责高并发代理服务开发、密钥轮换调度与合规审计日志存证模块。',
      },
      {
        name: '何嘉豪',
        role: '前端可视化与测试',
        responsibility: '负责管理控制台界面实现、压力性能测试及技术方案报告编制。',
      },
    ],
    reportFileName: '水木星盾-联邦大模型隐私防护网关技术方案报告_V3.2.pdf',
    reportPageCount: 4,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 项目背景与安全需求建模',
        summaryPoints: [
          '梳理多方协作场景下大模型数据流转的 5 类核心合规风险点',
          '建立基于零信任原则的动态访问控制与最小权限安全边界模型',
        ],
        bodyParagraphs: [
          '当前政企大模型应用普遍面临数据孤岛与隐私合规之间的结构性矛盾。传统边界防火墙仅能对网络层报文进行静态过滤，难以识别自然语言提示词中潜藏的敏感业务字段及多轮对话上下文诱导风险。',
          '本系统通过将安全防线前移至推理服务接入层，结合持续身份校验与内容语义审计，构建覆盖“请求接入—密态计算—结果校验—行为存证”全生命周期的闭环防护体系。',
        ],
        keyMetrics: [
          { label: '敏感实体识别率', value: '99.42%' },
          { label: '端到端附加延迟', value: '< 18.5 ms' },
          { label: '并发吞吐支持', value: '4,200 QPS' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 零信任网关与 TEE 协同架构设计',
        summaryPoints: [
          '接入控制层：基于 mTLS 双向证书与动态会话令牌的细粒度鉴权',
          '密态执行层：支持国密 SM4 信道加密与可信飞地远程证明度量',
        ],
        bodyParagraphs: [
          '系统架构自底向上划分为硬件可信基、密态网关引擎、语义脱敏中间件及态势管理平台四个层次。每次推理请求均携带短期签名凭证，经策略决策点（PDP）实时评估用户身份、终端环境及资源密级后动态放行。',
          '在模型推理节点侧，核心路由与上下文缓存运行于硬件隔离飞地内部，即使宿主机运维账户也无法读取内存中的业务明文，有效满足等保三级与数据安全法要求。',
        ],
        keyMetrics: [
          { label: '远程证明校验耗时', value: '6.2 ms' },
          { label: '策略热更新生效', value: '≤ 200 ms' },
          { label: '国密算法吞吐', value: '1.8 GB/s' },
        ],
      },
      {
        pageNumber: 3,
        chapterTitle: '第三章 语义级隐私脱敏与越权拦截机制',
        summaryPoints: [
          '融合规则引擎与轻量级实体识别模型，实现双向可逆匿名化映射',
          '内置多轮对话上下文状态机，防止跨会话信息拼接与越权查询',
        ],
        bodyParagraphs: [
          '针对文档摘要与智能问答中高频出现的身份证号、财务凭证与内部拓扑信息，网关在请求进入大模型前自动执行结构化占位符替换，并在安全内存中维护临时映射表，待推理完成后再向授权调用方还原视图。',
          '实测表明，在包含 12,000 条真实行业问答样本的测试集上，该脱敏引擎对回答语义连贯性的影响低于 0.6%，同时实现高危信息零外泄。',
        ],
      },
      {
        pageNumber: 4,
        chapterTitle: '第四章 系统原型评测与产业落地验证',
        summaryPoints: [
          '在高校科研超算中心完成 72 小时连续稳定性压测',
          '提供标准 OpenAI 兼容网关接口，支持业务系统零改造平滑接入',
        ],
        bodyParagraphs: [
          '项目团队基于容器化集群部署了完整原型环境，对接三类开源主流大语言模型开展对比评测。在 2,000 并发连接持续运行 72 小时条件下，网关内存占用稳定且无异常丢包，审计日志完整性校验通过率达 100%。',
          '后续计划进一步扩展对多模态图文输入的密态保护能力，并形成面向高校与行业用户的开源安全组件规范。',
        ],
      },
    ],
    videoTitle: '联邦大模型隐私防护网关 · 全流程实景演示与压测录屏',
    videoDuration: '06:42',
    videoPoster: excellentWorkCoverTech,
    videoChapters: [
      {
        time: '00:00',
        title: '系统架构总览与零信任接入验证',
        desc: '展示多租户身份鉴权与可信执行环境远程证明握手流程',
      },
      {
        time: '02:15',
        title: '敏感提示词实时脱敏与越权阻断演示',
        desc: '对比开启防护前后敏感字段过滤效果与低延迟响应指标',
      },
      {
        time: '04:30',
        title: '安全态势大屏与全链路审计回放',
        desc: '展示合规日志溯源追踪及高并发压力测试监控曲线',
      },
    ],
    attachments: [
      {
        id: 'att-2026-1',
        name: 'ShuiMu-ZeroTrust-LLM-Gateway-v3.2.zip',
        format: 'ZIP 源码包',
        size: '42.6 MB',
        category: 'source_code',
        downloadPolicy: 'auth_required',
        description: '包含零信任代理核心源码、TEE远程证明示例脚本与 Docker Compose 部署编排文件。',
      },
      {
        id: 'att-2026-2',
        name: '部署运维与接口集成说明手册.pdf',
        format: 'PDF 文档',
        size: '4.8 MB',
        category: 'manual',
        downloadPolicy: 'verified_required',
        description: '详述环境依赖配置、国密证书签发步骤及 OpenAI 兼容接口对接示例。',
      },
      {
        id: 'att-2026-3',
        name: '脱敏评测基准数据集（公开脱敏版）.tar.gz',
        format: 'TAR.GZ 数据集',
        size: '18.2 MB',
        category: 'dataset',
        downloadPolicy: 'login_required',
        description: '含 2,000 条合成合规测试样例，用于复现准确率与响应耗时基准指标。',
      },
    ],
  },
  {
    id: 'ew-2026-002',
    title: '基于 eBPF 内核态遥测的云原生容器逃逸实时检测与阻断系统',
    year: '2026',
    competitionType: '防护赛',
    trackDirection: '应急响应与溯源',
    award: '特等奖',
    university: '北京航空航天大学',
    teamName: '北航天穹护卫队',
    leaderName: '陆知行',
    members: ['陆知行', '沈思源', '顾子墨', '韩悦宁'],
    advisors: ['王建国 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0C2D48', 'EBPF · KERNEL GUARD', '云原生容器运行时防护与溯源'),
    publishStatus: 'published',
    updatedAt: '2026-09-15 11:40',
    viewsCount: 3910,
    background:
      '在全国总决赛应急响应与综合防护赛场中，面对大规模微服务集群中隐蔽的权限提升、命名空间异常切换及无文件内存驻留行为，团队依托 eBPF 内核探针技术构建了一套低损耗运行时检测与自动化处置工具链，在 15 分钟内完成全集群异常进程定位、行为图谱重建与合规加固。',
    innovations: [
      '采用 CO-RE 一次编译处处运行技术，兼容主流 Linux 5.x/6.x 内核，CPU 额外开销控制在 2.1% 以内。',
      '建立基于进程血缘与系统调用序列的图谱关联引擎，精准区分正常容器运维操作与越权逃逸尝试。',
      '联动容器运行时策略接口，实现毫秒级只读隔离与取证快照留存，保障业务无感恢复。',
    ],
    memberDivision: [
      {
        name: '陆知行（队长）',
        role: '内核安全与总体指挥',
        responsibility: '负责 eBPF 探针挂载策略制定、总决赛现场应急决策与取证报告统稿。',
      },
      {
        name: '沈思源',
        role: '流量与日志溯源',
        responsibility: '负责集群东西向流量审计、异常连接关联及时间线还原。',
      },
      {
        name: '顾子墨',
        role: '容器加固与编排',
        responsibility: '负责 Kubernetes 安全策略（PSS/NetworkPolicy）自动修复脚本编写。',
      },
      {
        name: '韩悦宁',
        role: '规则研发与文档撰写',
        responsibility: '负责检测规则库维护、告警降噪验证与完整 WriteUp 复盘整理。',
      },
    ],
    reportFileName: '北航天穹-总决赛应急响应与内核防护复盘报告.pdf',
    reportPageCount: 3,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 赛题拓扑环境与告警初判',
        summaryPoints: [
          '梳理 12 个业务微服务节点及核心镜像仓库通信关系',
          '通过内核事件流快速锁定异常挂载与特权命名空间变更节点',
        ],
        bodyParagraphs: [
          '总决赛防护场景模拟大型智慧政务云平台，包含网关、认证中心、数据总线与后端存储集群。比赛开始后，监控面板捕获到边缘业务容器出现非预期的内核模块查询与宿主机只读目录探测告警。',
          '团队第一时间部署自研 eBPF 轻量采集器，在不中断业务服务的前提下完成系统调用基线采集与进程父子关系快照固定。',
        ],
        keyMetrics: [
          { label: '异常节点定位耗时', value: '4 分 18 秒' },
          { label: '探针平均CPU开销', value: '1.9%' },
          { label: '业务SLA保持率', value: '99.98%' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 溯源图谱还原与配置根因分析',
        summaryPoints: [
          '还原从过度授权 ServiceAccount 到容器配置缺陷的完整链路',
          '提取关键审计时间戳与完整性哈希校验证据链',
        ],
        bodyParagraphs: [
          '通过对采集到的内核审计事件与 API Server 审计日志进行时间轴对齐，团队确认根因在于某测试命名空间残留了高权限挂载配置，且未启用 Seccomp 默认系统调用白名单。',
          '所有取证镜像均计算 SHA-256 校验值并写入只读归档目录，确保应急响应结论严谨、可验证。',
        ],
      },
      {
        pageNumber: 3,
        chapterTitle: '第三章 自动化加固与防御验证结果',
        summaryPoints: [
          '收紧 Pod Security Admission 策略，禁用特权容器与敏感宿主机路径挂载',
          '完成 6 轮自动化回归验证，防御评分获得全场第一',
        ],
        bodyParagraphs: [
          '在完成根因修复与最小权限重构后，团队结合混沌工程验证脚本对集群进行了多维度防御压力复测，所有越权探测均在内核 LSM 钩子阶段被实时拦截并记录审计告警，最终斩获防护赛特等奖。',
        ],
      },
    ],
    videoTitle: 'eBPF 容器运行时防护与总决赛应急溯源全过程复盘',
    videoDuration: '05:18',
    videoChapters: [
      {
        time: '00:00',
        title: '云原生赛场拓扑与异常基线发现',
        desc: '展示探针一键注入及实时系统调用事件流捕获画面',
      },
      {
        time: '02:05',
        title: '进程血缘图谱重建与根因定位',
        desc: '直观呈现异常权限提升路径与审计证据链核验',
      },
      {
        time: '03:50',
        title: '策略热修复与拦截效果复测',
        desc: '验证 Seccomp 与 LSM 策略下业务零中断防护成效',
      },
    ],
    attachments: [
      {
        id: 'att-2026-201',
        name: 'SkyDome-eBPF-Guard-DefenseKit.tar.gz',
        format: 'TAR.GZ 防护工具包',
        size: '16.4 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '含 eBPF CO-RE 内核监控探针源码、Kubernetes 安全基线巡检脚本及部署清单。',
      },
      {
        id: 'att-2026-202',
        name: '云原生应急响应核查清单（Checklist）.pdf',
        format: 'PDF 说明文档',
        size: '2.1 MB',
        category: 'manual',
        downloadPolicy: 'public',
        description: '总结容器权限治理、日志保全与合规加固的 32 条标准化运维核查项。',
      },
    ],
    writeupMarkdown: `# 总决赛应急响应赛题：CloudGuard 运行时防御与溯源 WriteUp

## 一、赛题背景与防护目标
本题构建了一个包含 3 个控制平面节点与 6 个业务工作节点的 Kubernetes 集群。参赛队伍需要在保障核心 Web API 与数据库服务 SLA 不低于 99.5% 的前提下，快速识别潜伏的异常配置与权限越界行为，完成全链路证据保全与纵深防御加固。

## 二、快速排查与内核态遥测分析

### 1. 核查集群异常工作负载与权限绑定
首先通过只读权限导出当前所有命名空间的 Pod 安全上下文与高权限 RoleBinding 配置，重点筛查启用了 \`privileged: true\` 或挂载了宿主机敏感路径的工作负载：

\`\`\`bash
# 巡检存在高权限配置的 Pod 列表（只读安全审计）
kubectl get pods --all-namespaces -o json | jq -r '
  .items[] | select(.spec.containers[].securityContext.privileged == true)
  | [.metadata.namespace, .metadata.name] | @tsv'
\`\`\`

### 2. 基于 eBPF 追踪命名空间切换与文件访问基线
利用 CO-RE 探针监听关键 LSM（Linux Security Modules）安全钩子，过滤容器 cgroup ID 与预期白名单不一致的读写行为，实现零侵入取证：

\`\`\`c
// 示例：只读监测异常敏感配置访问并上报审计环形缓冲区
SEC("lsm/file_open")
int BPF_PROG(audit_sensitive_config, struct file *file) {
    u64 cgroup_id = bpf_get_current_cgroup_id();
    if (is_monitored_container(cgroup_id) && is_host_policy_path(file)) {
        emit_audit_event(cgroup_id, EVENT_POLICY_ALERT);
    }
    return 0;
}
\`\`\`

## 三、根因定位与证据链归档
1. **配置根因**：\`ops-metrics\` 命名空间下存在遗留调试容器，错误绑定了集群级只读密文读取权限，并缺少只读根文件系统约束。
2. **证据固定**：对异常 Pod 的标准日志、内核审计流与镜像摘要执行 SHA-256 固化保存，形成可复核的完整时间轴。

## 四、纵深防御加固方案
- **准入控制**：在所有业务命名空间启用 Pod Security Admission \`restricted\` 级别校验，阻断非合规容器上线。
- **最小权限原则**：回收冗余 ServiceAccount 令牌自动挂载（\`automountServiceAccountToken: false\`），按微服务边界配置精细化 NetworkPolicy。
- **持续校验**：部署自研只读完整性巡检探针，每 30 秒核对关键二进制文件与配置哈希，确保赛程后半段防御零失分。`,
  },
  {
    id: 'ew-2025-001',
    title: '面向车联网 CAN-FD 总线的轻量级国密认证与异常帧实时防护终端',
    year: '2025',
    competitionType: '作品赛',
    trackDirection: '车联网与工业互联网安全',
    award: '特等奖',
    university: '上海交通大学',
    teamName: '思源智驾安全实验室',
    leaderName: '许嘉诚',
    members: ['许嘉诚', '苏婉清', '方博涵', '董梓轩'],
    advisors: ['李明哲 教授'],
    coverImage: reviewPoster2025,
    publishStatus: 'published',
    updatedAt: '2025-10-12 09:50',
    viewsCount: 5410,
    background:
      '智能网联汽车电子电气架构正加速向中央域控演进，传统车载总线缺乏消息来源认证与防重放机制。本作品面向国产车规级 MCU 平台，设计并实现了兼容 CAN-FD 高速协议栈的轻量级国密 SM3 截断消息认证码与周期时序异常检测终端，在微秒级实时约束下守卫行车控制链路安全。',
    innovations: [
      '基于国密 SM3-HMAC 设计动态截断认证字段方案，单帧附加计算延时低至 142 微秒，满足制动与转向域实时性要求。',
      '融合滑动窗口周期特征与信号物理边界校验，对总线异常注入帧实现 99.7% 检出率且误报率低于 0.08%。',
      '完成实车台架硬件在环（HIL）验证，形成可直接嵌入域控制器的低成本安全中间件 SDK。',
    ],
    memberDivision: [
      {
        name: '许嘉诚（队长）',
        role: '嵌入式安全架构与驱动开发',
        responsibility: '负责车规级 MCU 固件架构、CAN-FD 底层驱动及国密硬件加速引擎适配。',
      },
      {
        name: '苏婉清',
        role: '密码协议与密钥管理',
        responsibility: '负责动态会话密钥分发协议设计与形式化安全性证明。',
      },
      {
        name: '方博涵',
        role: '异常检测算法研发',
        responsibility: '负责车载总线周期偏移检测与物理信号关联模型优化。',
      },
      {
        name: '董梓轩',
        role: '硬件台架与测试验证',
        responsibility: '负责实车仿真测试台架搭建、EMC 稳定性压测与演示视频录制。',
      },
    ],
    reportFileName: '思源智驾-车联网CAN-FD国密防护终端技术报告.pdf',
    reportPageCount: 3,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 车载总线安全现状与技术挑战',
        summaryPoints: [
          '分析 CAN-FD 64 字节扩展数据帧对车载消息认证的带宽优势',
          '明确车规 MCU 有限算力与毫秒级控制周期下的核心性能指标',
        ],
        bodyParagraphs: [
          '随着智能驾驶辅助系统（ADAS）与车云协同功能普及，车内总线与外部车联网网关的交互日益频繁。确保关键控制报文的来源真实性、完整性与新鲜性，已成为智能网联汽车强制性标准的核心要求。',
        ],
        keyMetrics: [
          { label: '单帧认证延迟', value: '142 μs' },
          { label: '异常帧检出率', value: '99.71%' },
          { label: 'ROM 代码体积', value: '28.4 KB' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 轻量级国密认证与新鲜度同步协议',
        summaryPoints: [
          '采用分层新鲜度计数器避免总线掉电重启后的状态不同步问题',
          '结合硬件安全模块（HSM）实现启动阶段会话密钥安全协商',
        ],
        bodyParagraphs: [
          '协议在每帧 CAN-FD 扩展载荷末尾保留 8 字节安全尾标（含 16 位新鲜度同步位与 48 位 SM3 截断认证标签），在不影响总线仲裁优先级的前提下有效抵御伪造与重放干扰。',
        ],
      },
      {
        pageNumber: 3,
        chapterTitle: '第三章 硬件在环（HIL）台架实测评估',
        summaryPoints: [
          '在 5Mbps 高速负载率 75% 工况下连续稳定运行 48 小时无丢帧',
          '完整兼容 AUTOSAR SecOC 接口规范，支持主机厂快速集成',
        ],
        bodyParagraphs: [
          '团队搭建了包含仪表盘、转向执行器与域控网关的 6 节点实车仿真台架，完整演示了异常报文毫秒级告警拦截及安全降级保护策略，获得评审专家一致高度评价。',
        ],
      },
    ],
    videoTitle: 'CAN-FD 车联网国密防护终端 · 实车台架硬件在环演示',
    videoDuration: '05:54',
    videoPoster: reviewPoster2025,
    videoChapters: [
      {
        time: '00:00',
        title: '实车仿真台架硬件拓扑介绍',
        desc: '展示 6 节点 CAN-FD 总线台架与国产车规主控板实景',
      },
      {
        time: '02:20',
        title: '国密 SM3 认证与异常帧实时拦截对比',
        desc: '实时示波器波形与仪表盘状态对比展示防护成效',
      },
      {
        time: '04:15',
        title: '高负载稳定性压测数据复核',
        desc: '展示 5Mbps 速率下微秒级处理耗时统计图表',
      },
    ],
    attachments: [
      {
        id: 'att-2025-101',
        name: 'SJTU-CANFD-SM3-SecOC-Firmware.zip',
        format: 'ZIP 嵌入式源码',
        size: '12.8 MB',
        category: 'source_code',
        downloadPolicy: 'auth_required',
        description: '包含 AUTOSAR SecOC 兼容国密认证中间件源码及 MCU 工程配置。',
      },
      {
        id: 'att-2025-102',
        name: '硬件台架原理图与BOM清单.pdf',
        format: 'PDF 设计文档',
        size: '6.3 MB',
        category: 'manual',
        downloadPolicy: 'login_required',
        description: '含 6 节点总线测试平台电路原理图与元器件选型说明。',
      },
    ],
  },
  {
    id: 'ew-2025-002',
    title: '基于程序切片与符号验证的开源组件供应链 SBOM 风险治理平台',
    year: '2025',
    competitionType: '作品赛',
    trackDirection: '开源软件供应链与SBOM安全',
    award: '一等奖',
    university: '浙江大学',
    teamName: '求是链盾团队',
    leaderName: '郑宇航',
    members: ['郑宇航', '唐艺琳', '宋启明'],
    advisors: ['陈志远 副教授'],
    coverImage: makeTechCoverSvg('#818CF8', '#1E1B4B', 'SBOM · SUPPLY CHAIN', '软件物料清单与可达性合规验证'),
    publishStatus: 'published',
    updatedAt: '2025-10-08 15:10',
    viewsCount: 3120,
    background:
      '现代大型软件工程高度依赖多层传递性开源组件，传统基于版本号匹配的依赖扫描工具存在高达 70% 以上的误报率。本作品结合静态调用图可达性分析与标准化 SPDX/CycloneDX 物料清单，精准识别真正影响业务执行路径的缺陷组件，显著降低研发安全修复成本。',
    innovations: [
      '构建跨语言（Java/Go/JavaScript）函数级调用图可达性分析引擎，将无效告警压缩 78.5%。',
      '支持构建期自动生成带数字签名的可信 SBOM 凭证，打通 CI/CD 流水线自动化合规门禁。',
      '提供最小破坏性版本升级推荐算法，自动评估依赖升级的 API 兼容性风险。',
    ],
    memberDivision: [
      {
        name: '郑宇航（队长）',
        role: '静态分析引擎研发',
        responsibility: '负责跨语言调用图构建与函数级可达性判定算法实现。',
      },
      {
        name: '唐艺琳',
        role: 'SBOM 规范与后端平台',
        responsibility: '负责 SPDX/CycloneDX 格式解析、签名存证与修复推荐服务。',
      },
      {
        name: '宋启明',
        role: '前端可视化与工程集成',
        responsibility: '负责依赖图谱交互可视化与 GitLab/GitHub 插件集成。',
      },
    ],
    reportFileName: '求是链盾-开源供应链SBOM治理平台技术白皮书.pdf',
    reportPageCount: 3,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 开源软件供应链治理痛点分析',
        summaryPoints: [
          '量化传统 SCA 工具传递依赖误报对研发效能的影响',
          '提出“物料清单标准化 + 可达性精准判定”双轮治理思路',
        ],
        bodyParagraphs: [
          '在微服务架构下，单个中等规模项目往往间接引入数百个开源依赖包。若仅依据组件版本号发出告警，研发团队需耗费大量精力排查从未被调用的休眠代码路径。',
        ],
        keyMetrics: [
          { label: '告警降噪比例', value: '78.5%' },
          { label: '百万行分析耗时', value: '42 秒' },
          { label: '主流语言覆盖', value: '3 大生态' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 函数级可达性图谱与版本推荐',
        summaryPoints: [
          '基于抽象语法树与控制流切片提取精准入口调用链',
          '综合语义化版本约束生成零冲突安全升级方案',
        ],
        bodyParagraphs: [
          '平台通过解析编译中间表示（IR）构建精简调用图，仅当业务代码入口存在到达缺陷函数的有效路径时才触发高优先级阻断，并同步给出兼容的最小升级版本建议。',
        ],
      },
      {
        pageNumber: 3,
        chapterTitle: '第三章 CI/CD 流水线实战验证成效',
        summaryPoints: [
          '在 50 个知名开源基准仓库中完成准确率与性能交叉验证',
          '平均单次安全评审工时缩短 65%',
        ],
        bodyParagraphs: [
          '经过在 50 个真实大型开源项目上的实测检验，平台在保持高召回率的同时大幅消除冗余噪声，具备良好的企业级研发流水线推广价值。',
        ],
      },
    ],
    videoTitle: 'SBOM 供应链安全治理平台 · 依赖图谱与CI门禁演示',
    videoDuration: '04:46',
    videoChapters: [
      {
        time: '00:00',
        title: '一键生成标准 SBOM 与依赖全景图谱',
        desc: '展示多层级传递依赖可视化渲染与组件合规评分',
      },
      {
        time: '02:10',
        title: '函数级可达性验证与精准降噪演示',
        desc: '对比传统扫描与可达性引擎的告警筛选效率',
      },
      {
        time: '03:40',
        title: '自动化版本升级 PR 建议生成',
        desc: '演示兼容性核查与流水线门禁联动流程',
      },
    ],
    attachments: [
      {
        id: 'att-2025-201',
        name: 'Qiushi-SBOM-Analyzer-v2.0.zip',
        format: 'ZIP 源码包',
        size: '29.5 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '包含静态调用图分析核心模块、CLI 扫描器及 Web 可视化平台代码。',
      },
      {
        id: 'att-2025-202',
        name: 'SPDX与CycloneDX规范对照指南.pdf',
        format: 'PDF 说明文档',
        size: '3.2 MB',
        category: 'manual',
        downloadPolicy: 'public',
        description: '面向高校研发团队的 SBOM 生成与软件供应链合规落地指导手册。',
      },
    ],
  },
  {
    id: 'ew-2024-001',
    title: '后量子格密码协议参数安全性审计与抗侧信道优化实现',
    year: '2024',
    competitionType: '防护赛',
    trackDirection: 'Crypto密码学',
    award: '特等奖',
    university: '中国科学技术大学',
    teamName: '墨子数论战队',
    leaderName: '叶清源',
    members: ['叶清源', '傅斯年', '严若曦'],
    advisors: ['周明德 教授'],
    coverImage: reviewPoster2024,
    publishStatus: 'published',
    updatedAt: '2024-11-05 14:20',
    viewsCount: 4290,
    background:
      '针对第十九届总决赛密码学方向赛题中涉及的格密码（ML-KEM/Kyber 变体）实现瑕疵与时间侧信道隐患，团队通过严密的数论规约分析定位了弱噪声参数导致的密钥熵降问题，并给出常数时间（Constant-Time）数论变换（NTT）安全修复代码。',
    innovations: [
      '提出针对不规范多项式采样分布的快速统计检测框架，精准识别实现层面的随机源偏差。',
      '采用无分支位运算重构模约简与 NTT 蝶形运算，彻底消除基于分支预测的计时侧信道泄露。',
      '通过 формальные 边界测试与 100 万次随机向量校验，保证修复前后协议互操作性 100% 兼容。',
    ],
    memberDivision: [
      {
        name: '叶清源（队长）',
        role: '格密码数学分析',
        responsibility: '负责参数安全性数学推导、噪声分布统计验证与解题思路撰写。',
      },
      {
        name: '傅斯年',
        role: '底层密码工程优化',
        responsibility: '负责常数时间 NTT 与无分支模约简算法重构及性能测试。',
      },
      {
        name: '严若曦',
        role: '侧信道评估与验证',
        responsibility: '负责 Welch t-test 计时稳定性评测与自动化测试向量生成。',
      },
    ],
    reportFileName: '墨子数论-后量子格密码安全审计与常数时间修复报告.pdf',
    reportPageCount: 3,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 赛题密码协议结构与参数审计',
        summaryPoints: [
          '梳理格基密钥封装机制的核心多项式环运算流程',
          '识别错误截断噪声参数导致的安全强度退化风险',
        ],
        bodyParagraphs: [
          '后量子密码标准在工程落地中对参数选取、误差分布采样及常数时间实现有着极高要求。赛题给定的简化版密钥封装服务在多项式系数归一化阶段存在条件分支与弱熵采样问题。',
        ],
        keyMetrics: [
          { label: '计时 t-test 指标', value: '|t| < 2.1' },
          { label: 'NTT 加速提升', value: '+24.6%' },
          { label: '测试向量通过率', value: '100%' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 无分支常数时间实现方案',
        summaryPoints: [
          '以 Barrett/Montgomery 约简替代条件取模指令',
          '统一失败解封装时的隐式拒绝响应路径',
        ],
        bodyParagraphs: [
          '通过引入掩码选择（Masked Selection）消除解封装验证阶段的早退分支，无论密文校验是否通过均执行完全一致的指令序列与内存访问模式，从根源阻断计时观测。',
        ],
      },
      {
        pageNumber: 3,
        chapterTitle: '第三章 统计学侧信道验证结论',
        summaryPoints: [
          '基于 50 万组固定与随机输入样本开展计时差异统计检验',
          '验证最大统计量稳定低于安全阈值 4.5，符合密码模块检测规范',
        ],
        bodyParagraphs: [
          '经过多轮标准化统计学测试，重构后的密码库在保持高效加解密吞吐的同时彻底消除了时间侧信道特征，获评密码学赛道全场最高分。',
        ],
      },
    ],
    videoTitle: '后量子格密码常数时间重构与侧信道评测演示',
    videoDuration: '04:32',
    videoPoster: reviewPoster2024,
    videoChapters: [
      {
        time: '00:00',
        title: '参数审计与弱采样分布可视化分析',
        desc: '展示噪声分布直方图与合规标准参数对比',
      },
      {
        time: '01:55',
        title: '常数时间 NTT 重构与计时波动评测',
        desc: '展示重构前后 Welch t-test 统计曲线变化',
      },
    ],
    attachments: [
      {
        id: 'att-2024-101',
        name: 'Mozi-PQC-ConstantTime-NTT.zip',
        format: 'ZIP C语言源码',
        size: '5.4 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: '常数时间模约简、NTT 蝶形运算参考实现及计时稳定性评测脚本。',
      },
    ],
    writeupMarkdown: `# 第十九届防护赛密码学赛道：Lattice-Audit 常数时间安全审计 WriteUp

## 一、题目审计要点
本题给出了一套基于模块格学习误差问题（Module-LWE）的密钥封装服务端代码，要求参赛选手完成安全审计并提交合规加固补丁：
1. 识别密钥生成阶段伪随机采样分布偏差；
2. 消除解封装校验中的非恒定时间分支（Timing Side-Channel）。

## 二、核心分析过程

### 1. 噪声分布合规性检查
核查中心二项分布（CBD）采样函数时发现，原始实现将随机字节高位直接截断，导致正负系数均值发生偏移。应严格按标准位宽逐位累加差值，保障零均值对称分布。

### 2. 无分支条件选择（Constant-Time Select）
原始代码在密文比对失败时直接 \`return -1\`，导致有效密文与无效密文的响应耗时存在明显统计差异。加固方案采用位掩码实现隐式拒绝（Implicit Rejection）：

\`\`\`c
// 常数时间字节级条件拷贝：mask 为 0x00 或 0xFF
void ct_cmov(uint8_t *dst, const uint8_t *src, size_t len, uint8_t mask) {
    uint8_t neg_mask = (uint8_t)(~mask);
    for (size_t i = 0; i < len; i++) {
        dst[i] = (uint8_t)((dst[i] & neg_mask) | (src[i] & mask));
    }
}
\`\`\`

## 三、验证方法
使用 500,000 组对照样本执行 Welch's t-test 计时分布检验，修复前最大 \`|t| = 19.4\`（存在显著计时差异），修复后全程 \`|t| < 2.1\`，顺利通过全部自动化安全验收。`,
  },
  {
    id: 'ew-2024-002',
    title: '基于隐私计算与可验证联邦学习的跨域医疗数据安全共享系统',
    year: '2024',
    competitionType: '作品赛',
    trackDirection: '数据安全与隐私计算',
    award: '一等奖',
    university: '复旦大学',
    teamName: '光华密算战队',
    leaderName: '林若微',
    members: ['林若微', '陈泽楷', '杨子涵', '赵晨阳'],
    advisors: ['吴志强 教授'],
    coverImage: makeTechCoverSvg('#34D399', '#063B32', 'PRIVACY · MPC', '联邦学习与差分隐私合规共享'),
    publishStatus: 'published',
    updatedAt: '2024-10-22 17:05',
    viewsCount: 2840,
    background:
      '医疗科研机构在开展多中心联合建模时，面临患者病历严禁出院、各节点数据分布不均以及梯度反演泄密等难题。本作品结合安全多方计算（MPC）、自适应差分隐私与零知识聚合证明，打造了一套面向临床协作的跨域医疗隐私计算平台。',
    innovations: [
      '提出自适应梯度裁剪与动态隐私预算分配机制，在强隐私保护下模型 AUC 仅下降 0.9%。',
      '引入轻量级聚合正确性零知识证明，防止恶意参与方上传投毒梯度污染全局模型。',
      '内置患者知情同意与数据使用全链路合规审计台账，契合医疗数据分级分类标准。',
    ],
    memberDivision: [
      {
        name: '林若微（队长）',
        role: '联邦学习与隐私算法',
        responsibility: '负责自适应差分隐私梯度聚合算法设计与实验评估。',
      },
      {
        name: '陈泽楷',
        role: '密码学与证明模块',
        responsibility: '负责安全聚合掩码协议与轻量级零知识验证实现。',
      },
      {
        name: '杨子涵',
        role: '分布式协同后端',
        responsibility: '负责跨节点异步任务编排、断点续训与国密传输层开发。',
      },
      {
        name: '赵晨阳',
        role: '前端可视化与合规审计',
        responsibility: '负责多中心任务监控界面与审计存证大屏开发。',
      },
    ],
    reportFileName: '光华密算-跨域医疗隐私计算共享系统方案报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 多中心医疗协同数据安全架构',
        summaryPoints: [
          '实现“原始数据不出院、模型参数密态协同”的合规架构',
          '兼容三甲医院常见院内脱敏数据前置机部署模式',
        ],
        bodyParagraphs: [
          '平台在各参与医院内网部署轻量级计算前置节点，原始影像与电子病历始终留存本地，仅通过加密信道交换经差分隐私扰动与秘密共享切分后的模型更新量。',
        ],
        keyMetrics: [
          { label: '隐私预算 ε', value: '2.0' },
          { label: '模型精度保持', value: '99.1%' },
          { label: '单轮验证耗时', value: '310 ms' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 抗梯度反演与防投毒实验评估',
        summaryPoints: [
          '针对典型梯度重构评估均无法还原有效敏感病历特征',
          '异常梯度节点识别准确率达到 98.6%',
        ],
        bodyParagraphs: [
          '通过在公开医疗影像基准数据集上的多中心仿真实验，系统在保证高预测性能的同时显著提升了抗推理与抗投毒鲁棒性。',
        ],
      },
    ],
    videoTitle: '跨域医疗隐私计算平台 · 三节点联合建模实景演示',
    videoDuration: '05:06',
    videoChapters: [
      {
        time: '00:00',
        title: '多中心协同任务创建与隐私预算配置',
        desc: '展示三家模拟医院节点审批数据授权流程',
      },
      {
        time: '02:35',
        title: '密态聚合训练与异常梯度拦截实演',
        desc: '实时监控每轮训练收敛曲线与零知识校验结果',
      },
    ],
    attachments: [
      {
        id: 'att-2024-201',
        name: 'GuangHua-FL-Privacy-Platform.zip',
        format: 'ZIP 源码包',
        size: '35.1 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '含联邦学习安全聚合核心代码、差分隐私引擎与多节点 Docker 演示脚本。',
      },
    ],
  },
  {
    id: 'ew-2023-001',
    title: '面向 Web API 网关的语义级异常请求检测与自适应防护插件',
    year: '2023',
    competitionType: '防护赛',
    trackDirection: 'Web安全',
    award: '一等奖',
    university: '武汉大学',
    teamName: '珞珈星河战队',
    leaderName: '周景行',
    members: ['周景行', '蔡依琳', '彭博宇'],
    advisors: ['刘志敏 教授'],
    coverImage: reviewPoster2023,
    publishStatus: 'published',
    updatedAt: '2023-11-18 10:30',
    viewsCount: 3560,
    background:
      '针对现代前后端分离应用普遍存在的复杂 JSON/GraphQL 嵌套载荷绕过传统正则规则的难题，战队在第十八届总决赛 Web 防护环节设计了基于词法语法解析与结构特征白名单的网关防护插件，实现了低误报、高兼容的精准防护。',
    innovations: [
      '放弃脆弱的正则表达式黑名单，改为基于 AST 词法分析器校验参数结构合法性。',
      '支持 OpenAPI/Swagger 接口契约自动导入，快速生成严格类型与长度白名单策略。',
      '单请求过滤耗时低于 0.8 毫秒，平稳扛住总决赛高强度流量并发考验。',
    ],
    memberDivision: [
      {
        name: '周景行（队长）',
        role: 'Web 防护核心研发',
        responsibility: '负责词法解析防护中间件实现与网关集成。',
      },
      {
        name: '蔡依琳',
        role: '接口契约审计',
        responsibility: '负责业务 API 权限矩阵梳理与越权访问修复。',
      },
      {
        name: '彭博宇',
        role: '压测与复盘整理',
        responsibility: '负责自动化功能回归测试与 WriteUp 编写。',
      },
    ],
    reportFileName: '珞珈星河-Web网关语义级防护实战复盘.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 赛场 Web 业务拓扑与防护难点',
        summaryPoints: [
          '全面盘点 RESTful 与 GraphQL 复合查询接口边界',
          '明确零业务误伤原则下的参数合规校验策略',
        ],
        bodyParagraphs: [
          '面对动态多变的 JSON 嵌套编码与多字段组合请求，仅靠关键词过滤极易导致正常业务报错。团队基于接口契约建立强类型校验层，确保每个字段严格符合预期数据格式。',
        ],
        keyMetrics: [
          { label: '平均检测延迟', value: '0.74 ms' },
          { label: '正常业务误报', value: '0%' },
          { label: '规则覆盖接口', value: '48 个' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 鉴权中间件加固与效果复核',
        summaryPoints: [
          '统一资源归属权校验逻辑，消除水平越权访问隐患',
          '全赛程保持 100% 服务在线率与优异防御得分',
        ],
        bodyParagraphs: [
          '通过将对象级权限校验下沉至统一网关中间件并与数据库行级策略联动，彻底封堵了多处隐蔽的资源 ID 遍历隐患，为队伍赢得一等奖奠定坚实基础。',
        ],
      },
    ],
    videoTitle: 'Web API 网关语义级防护插件 · 实战配置与压测演示',
    videoDuration: '03:58',
    videoPoster: reviewPoster2023,
    videoChapters: [
      {
        time: '00:00',
        title: 'OpenAPI 契约一键导入生成强校验规则',
        desc: '展示接口规范自动解析为网关白名单策略',
      },
      {
        time: '02:00',
        title: '高并发业务回归与防护日志审计',
        desc: '演示正常请求零延迟放行与违规载荷精准拦截',
      },
    ],
    attachments: [
      {
        id: 'att-2023-101',
        name: 'LuoJia-API-Schema-Guard.zip',
        format: 'ZIP 插件源码',
        size: '8.9 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: 'OpenResty/Nginx 轻量级 JSON Schema 校验防护模块源码与配置样例。',
      },
    ],
    writeupMarkdown: `# 第十八届防护赛 Web 赛道：API Gateway 强契约防护 WriteUp

## 一、防护思路核心
在 Web 防护赛中，最有效的策略不是堆砌冗长的关键词正则，而是回归**输入强类型契约校验（Strict Schema Validation）**与**最小权限对象级鉴权（Object-Level Authorization）**。

## 二、核心加固实践

### 1. 严格参数类型与结构白名单
利用 JSON Schema 约束每个业务接口的必填字段、数据类型、长度上限与枚举值，并开启 \`additionalProperties: false\` 拒绝一切未声明的额外参数：

\`\`\`typescript
// 网关统一请求体结构校验示例
export function validateOrderQuery(payload: unknown): { ok: boolean } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false };
  }
  const { orderId, page } = payload as Record<string, unknown>;
  const validId = typeof orderId === 'string' && /^[A-Z0-9-]{6,24}$/.test(orderId);
  const validPage = typeof page === 'number' && Number.isInteger(page) && page >= 1 && page <= 100;
  return { ok: validId && validPage };
}
\`\`\`

### 2. 数据库参数化与对象归属核验
所有持久化查询均改为强参数化预处理语句，并在业务逻辑层统一加入 \`WHERE id = ? AND owner_user_id = ?\` 双条件归属校验，杜绝越权读取与篡改。

## 三、经验总结
赛前预先准备好自动化接口回归测试脚本（覆盖所有核心业务接口），每次提交加固补丁后 10 秒内即可完成全量业务可用性验证，是实现“零扣分、稳防御”的关键保障。`,
  },
  {
    id: 'ew-2023-002',
    title: '基于固件静态切片的物联网嵌入式设备合规安全评估工具箱',
    year: '2023',
    competitionType: '作品赛',
    trackDirection: '物联网终端与固件安全',
    award: '二等奖',
    university: '哈尔滨工业大学',
    teamName: '紫丁香固件卫士',
    leaderName: '马天宇',
    members: ['马天宇', '孙佳琪', '王一博'],
    advisors: ['高宏伟 副教授'],
    coverImage: makeTechCoverSvg('#F59E0B', '#3B1E08', 'IOT · FIRMWARE', '嵌入式固件静态审计与合规评测'),
    publishStatus: 'published',
    updatedAt: '2023-11-10 09:15',
    viewsCount: 2190,
    background:
      '智能家居与工业边缘网关设备固件种类繁多、底层指令集异构，出厂前缺乏自动化的配置合规审计手段。本作品研发了一套面向 ARM/MIPS/RISC-V 多架构固件映像的自动化解包、硬编码凭据核查与加密组件合规评测工具箱。',
    innovations: [
      '支持 18 种常见嵌入式文件系统无损提取与符号表自动恢复。',
      '构建固件内弱默认配置、过期 TLS 协议套件与开源组件版本一站式合规体检报告引擎。',
      '已协助合作厂商在量产前发现并修复 20 余项固件安全配置缺陷。',
    ],
    memberDivision: [
      {
        name: '马天宇（队长）',
        role: '多架构二进制分析',
        responsibility: '负责多指令集静态符号识别与固件文件系统解析模块开发。',
      },
      {
        name: '孙佳琪',
        role: '合规规则库与评测引擎',
        responsibility: '负责安全基线规则制定与自动化体检报告生成。',
      },
      {
        name: '王一博',
        role: '桌面端界面与测试',
        responsibility: '负责工具箱桌面交互界面开发与实机固件兼容性验证。',
      },
    ],
    reportFileName: '紫丁香固件卫士-物联网固件合规评估工具箱技术报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 异构嵌入式固件安全合规体检架构',
        summaryPoints: [
          '打通固件提取、文件系统识别、组件指纹比对与合规打分全流程',
          '零实机依赖即可在离线环境完成量产前静态安全评估',
        ],
        bodyParagraphs: [
          '工具箱采用插件化流水线设计，针对不同厂商的压缩格式与分区布局自动匹配解析器，在 90 秒内输出包含风险等级与修复指引的结构化评估报告。',
        ],
        keyMetrics: [
          { label: '支持文件系统', value: '18 类' },
          { label: '单固件平均耗时', value: '74 秒' },
          { label: '合规规则条目', value: '126 条' },
        ],
      },
      {
        pageNumber: 2,
        chapterTitle: '第二章 典型物联网终端验证结果',
        summaryPoints: [
          '在 30 款常见家用路由与工业网关测试样本上完成稳定运行验证',
          '误报率低于 3.2%，可无缝集成至嵌入式厂商研发发布门禁',
        ],
        bodyParagraphs: [
          '通过与主流开源静态分析框架的横向对比测试，工具箱在中文嵌入式固件配置核查准确率与报告可读性方面均展现出显著优势。',
        ],
      },
    ],
    videoTitle: '物联网固件合规评估工具箱 · 自动化体检与报告导出实演',
    videoDuration: '04:12',
    videoChapters: [
      {
        time: '00:00',
        title: '固件映像拖拽导入与文件系统自动解包',
        desc: '展示多架构固件识别与目录结构还原界面',
      },
      {
        time: '02:05',
        title: '一键合规体检与修复建议报告展示',
        desc: '展示配置合规评分雷达图与详细整改清单',
      },
    ],
    attachments: [
      {
        id: 'att-2023-201',
        name: 'HIT-IoT-Firmware-AuditBox-v1.5.zip',
        format: 'ZIP 工具源码',
        size: '21.7 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '包含固件解包引擎、合规规则配置集与使用手册。',
      },
    ],
  },
  {
    id: 'ew-2026-003',
    title: '面向百万级信创终端的自主可控二进制漏洞自动修复与热补丁验证系统',
    year: '2026',
    competitionType: '防护赛',
    trackDirection: 'Pwn二进制防护',
    award: '一等奖',
    university: '西安电子科技大学',
    teamName: '西电鲲鹏战队',
    leaderName: '段志远',
    members: ['段志远', '宋佳宁', '卢宇轩'],
    advisors: ['杨光辉 教授'],
    coverImage: makeTechCoverSvg('#60A5FA', '#0F172A', 'PWN · HOTPATCH', '二进制热补丁与运行时完整性护航'),
    publishStatus: 'published',
    updatedAt: '2026-09-12 18:10',
    viewsCount: 2740,
    background:
      '针对高可用服务器程序中常见的堆布局越界与控制流劫持风险，构建基于二进制重写与无停机热补丁技术的运行时防护框架，实现总决赛核心服务零停机防御。',
    innovations: [
      '提出无需源码重编译的 ELF 指令级热补丁注入引擎，补丁部署耗时低于 120 毫秒。',
      '集成轻量级影子栈与指针完整度校验，性能损耗控制在 3.2% 以内。',
    ],
    memberDivision: [
      { name: '段志远（队长）', role: '二进制重写研发', responsibility: '负责 ELF 补丁生成与控制流防护实现。' },
      { name: '宋佳宁', role: '回归验证与测试', responsibility: '负责服务可用性自动化评测。' },
      { name: '卢宇轩', role: '文档与复盘', responsibility: '负责方案报告与 WriteUp 编写。' },
    ],
    reportFileName: '西电鲲鹏-二进制热补丁防护系统报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 赛场二进制防护需求分析',
        summaryPoints: ['实现业务连续性保障下的高精度内存安全校验'],
        bodyParagraphs: ['通过轻量级静态定位与二进制指令跳板机制，在毫秒级完成异常边界检查插入。'],
        keyMetrics: [
          { label: '热补丁生效', value: '115 ms' },
          { label: '运行时开销', value: '3.1%' },
        ],
      },
    ],
    videoTitle: '二进制热补丁在线生效实演',
    videoDuration: '04:08',
    videoChapters: [{ time: '00:00', title: '无停机热补丁注入演示', desc: '展示防护开启前后服务稳定性指标' }],
    attachments: [
      {
        id: 'att-2026-301',
        name: 'KunPeng-Binary-HotPatch.zip',
        format: 'ZIP 源码包',
        size: '14.2 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '二进制补丁生成脚手架与运行库代码。',
      },
    ],
    writeupMarkdown: `# Pwn 防护赛：ELF 运行时无停机加固 WriteUp\n\n## 核心思路\n在保证 ABI 兼容与业务响应延迟的前提下，通过重定位劫持与边界检查补丁消除整型溢出隐患。`,
  },
  {
    id: 'ew-2026-004',
    title: '基于大模型协同的多态脚本与恶意载荷静态反混淆分析引擎',
    year: '2026',
    competitionType: '作品赛',
    trackDirection: 'Web安全与漏洞挖掘',
    award: '一等奖',
    university: '北京邮电大学',
    teamName: '北邮天枢战队',
    leaderName: '程思源',
    members: ['程思源', '徐若晴', '孟子豪'],
    advisors: ['田野 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0C1E35', 'WEB · AST ENGINE', '多态脚本反混淆与精准合规分析'),
    publishStatus: 'published',
    updatedAt: '2026-09-10 14:25',
    viewsCount: 2630,
    background:
      '面向复杂企业 Web 资产中的多层编码嵌套与动态混淆脚本，结合抽象语法树（AST）归约与局部语义摘要实现高精度静态审计。',
    innovations: [
      '设计多轮可控常量折叠与控制流平坦化还原算子。',
      '支持数十种常见前端与服务端脚本语言的统一中间表示分析。',
    ],
    memberDivision: [
      { name: '程思源（队长）', role: 'AST 引擎开发', responsibility: '负责语法树归约与控制流还原核心研发。' },
      { name: '徐若晴', role: '语义评估', responsibility: '负责基准样本构建与误报率统计分析。' },
      { name: '孟子豪', role: '平台开发', responsibility: '负责 Web 控制台与任务调度开发。' },
    ],
    reportFileName: '北邮天枢-静态反混淆分析引擎白皮书.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 控制流平坦化还原与语义分析',
        summaryPoints: ['提升高混淆度代码片段的可读性与审计命中率'],
        bodyParagraphs: ['通过静态符号化简消除冗余混淆节点，助力安全审计人员快速定位隐患代码路径。'],
      },
    ],
    videoTitle: 'AST 反混淆分析引擎实景演示',
    videoDuration: '04:35',
    videoChapters: [{ time: '00:00', title: '多层编码一键反混淆还原', desc: '对比还原前后的语法树清晰度' }],
    attachments: [
      {
        id: 'att-2026-401',
        name: 'Tianshu-AST-Deobfuscator.zip',
        format: 'ZIP 源码包',
        size: '19.8 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: 'AST 解析与反混淆规则库。',
      },
    ],
  },
  {
    id: 'ew-2026-005',
    title: '基于机密计算与可验证审计日志的政务云数据空间安全流通底座',
    year: '2026',
    competitionType: '作品赛',
    trackDirection: '数据安全与隐私计算',
    award: '一等奖',
    university: '南京大学',
    teamName: '南大紫金星盾',
    leaderName: '沈嘉伟',
    members: ['沈嘉伟', '魏知微', '范明哲'],
    advisors: ['李海涛 教授'],
    coverImage: makeTechCoverSvg('#2DD4BF', '#042F2E', 'DATA · TEE SPACE', '可信数据空间与细粒度使用控制'),
    publishStatus: 'published',
    updatedAt: '2026-09-08 09:40',
    viewsCount: 2490,
    background:
      '围绕公共数据授权运营中的数据“防复制、可计量、可撤销”难题，研发基于可信数据沙箱与使用控制策略语言（UCON）的安全流通平台。',
    innovations: [
      '提出策略随数据伴随流转（Sticky Policy）机制，实现跨域访问实时吊销。',
      '支持毫秒级数据血缘图谱追踪与合规分润自动核算。',
    ],
    memberDivision: [
      { name: '沈嘉伟（队长）', role: '架构师', responsibility: '负责数据沙箱与使用控制引擎设计。' },
      { name: '魏知微', role: '合规与审计', responsibility: '负责可验证审计账本模块研发。' },
      { name: '范明哲', role: '界面与测试', responsibility: '负责展示大屏与性能压测。' },
    ],
    reportFileName: '南大紫金星盾-可信数据空间底座报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 可信数据空间流通机制',
        summaryPoints: ['兼顾数据要素高效开发利用与全程合规可审计'],
        bodyParagraphs: ['确保敏感原始数据集全程在受控加密沙箱内按授权次数计算输出统计结果。'],
      },
    ],
    videoTitle: '政务可信数据空间流通底座演示',
    videoDuration: '05:10',
    videoChapters: [{ time: '00:00', title: '跨域使用策略实时生效演示', desc: '展示策略吊销后秒级拦截效果' }],
    attachments: [
      {
        id: 'att-2026-501',
        name: 'Zijin-Trusted-DataSpace.zip',
        format: 'ZIP 源码包',
        size: '27.4 MB',
        category: 'source_code',
        downloadPolicy: 'auth_required',
        description: '数据沙箱策略引擎与审计节点源码。',
      },
    ],
  },
  {
    id: 'ew-2026-006',
    title: '面向跨架构嵌入式二进制程序的静态语义相似度与漏洞同源审计工具',
    year: '2026',
    competitionType: '防护赛',
    trackDirection: 'Reverse逆向分析',
    award: '二等奖',
    university: '国防科技大学',
    teamName: '星火逆向战队',
    leaderName: '刘振宇',
    members: ['刘振宇', '王梓涵', '张博闻'],
    advisors: ['陈锐 副教授'],
    coverImage: makeTechCoverSvg('#A78BFA', '#1E1B4B', 'REV · CROSS-ARCH', '跨架构二进制同源语义比对'),
    publishStatus: 'published',
    updatedAt: '2026-09-06 16:00',
    viewsCount: 2180,
    background:
      '针对 ARM/MIPS/x86 多架构混杂固件库函数同源缺陷难以快速排查的问题，提出融合控制流图结构与微执行特征的轻量比对工具。',
    innovations: [
      '跨指令集函数检索召回率达到 94.3%，单固件 2 万函数索引仅需 6 秒。',
    ],
    memberDivision: [
      { name: '刘振宇（队长）', role: '逆向特征提取', responsibility: '负责多架构中间表示规范化。' },
      { name: '王梓涵', role: '图匹配算法', responsibility: '负责快速索引与相似度打分实现。' },
      { name: '张博闻', role: '分析插件', responsibility: '负责分析工具集成与报告生成。' },
    ],
    reportFileName: '星火逆向-跨架构同源审计工具报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 跨架构函数语义归一化',
        summaryPoints: ['屏蔽指令集差异提取不变语义指纹'],
        bodyParagraphs: ['利用轻量微执行特征向量显著提高跨编译优化等级的同源函数识别精度。'],
      },
    ],
    videoTitle: '跨架构二进制同源比对演示',
    videoDuration: '03:45',
    videoChapters: [{ time: '00:00', title: '跨平台固件一键比对', desc: '展示百万级指令片段秒级定位' }],
    attachments: [
      {
        id: 'att-2026-601',
        name: 'XingHuo-BinDiff-Plugin.zip',
        format: 'ZIP 插件包',
        size: '9.6 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: '跨架构同源审计插件及测试样本说明。',
      },
    ],
    writeupMarkdown: `# Reverse 赛题复盘：异构固件库函数快速定位\n\n通过提取常量池特征与局部控制流拓扑结构，快速锁定关键加密与校验函数位置。`,
  },
  {
    id: 'ew-2025-003',
    title: '基于零知识证明与轻量级聚合签名的工业物联网设备群认证协议',
    year: '2025',
    competitionType: '作品赛',
    trackDirection: '密码应用与抗量子安全',
    award: '一等奖',
    university: '华中科技大学',
    teamName: '喻园密盾小组',
    leaderName: '周子昂',
    members: ['周子昂', '吴思琪', '蔡明哲'],
    advisors: ['胡建国 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#082F49', 'PQC · IIOT AUTH', '工业物联网群认证与密钥协商'),
    publishStatus: 'published',
    updatedAt: '2025-10-05 14:15',
    viewsCount: 2450,
    background:
      '针对海量工业传感器节点同时入网导致的网关验签拥塞与信令风暴问题，设计支持批量聚体验签的轻量群认证协议。',
    innovations: ['百节点并发入网认证平均总耗时压缩至 28 毫秒。'],
    memberDivision: [
      { name: '周子昂（队长）', role: '协议设计', responsibility: '负责聚合签名数学构造与安全性证明。' },
      { name: '吴思琪', role: '嵌入式移植', responsibility: '负责低功耗节点协议栈实现。' },
      { name: '蔡明哲', role: '仿真压测', responsibility: '负责网关高并发验签评测。' },
    ],
    reportFileName: '喻园密盾-工业物联网群认证协议报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 批量聚体验签机制',
        summaryPoints: ['降低网关端密码运算资源消耗 72%'],
        bodyParagraphs: ['支持动态节点增删与前向安全密钥周期更新。'],
      },
    ],
    videoTitle: '工业物联网群认证演示',
    videoDuration: '04:15',
    videoChapters: [{ time: '00:00', title: '批量设备并发入网对比测试', desc: '展示网关 CPU 占用率大幅下降' }],
    attachments: [
      {
        id: 'att-2025-301',
        name: 'HUST-IIoT-GroupAuth.zip',
        format: 'ZIP 源码包',
        size: '11.4 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '群认证协议参考源码及性能基准测试集。',
      },
    ],
  },
  {
    id: 'ew-2025-004',
    title: '基于深度流量表征与知识图谱的电信反诈线索自动研判系统',
    year: '2025',
    competitionType: '作品赛',
    trackDirection: '电信反诈与威胁情报溯源',
    award: '二等奖',
    university: '电子科技大学',
    teamName: '成电银杏护航队',
    leaderName: '陈晓宇',
    members: ['陈晓宇', '刘雨欣', '彭宇杰'],
    advisors: ['张伟 教授'],
    coverImage: makeTechCoverSvg('#FB923C', '#2E1406', 'TI · ANTI-FRAUD', '多维线索融合与风险图谱溯源'),
    publishStatus: 'published',
    updatedAt: '2025-10-03 11:20',
    viewsCount: 2040,
    background:
      '构建融合域名解析特征、TLS 指纹与关联实体图谱的涉诈基础设施自动聚合研判平台，助力高风险资产精准预警。',
    innovations: ['实现高隐蔽关联基础设施团伙聚类准确率达 96.4%。'],
    memberDivision: [
      { name: '陈晓宇（队长）', role: '图谱算法', responsibility: '负责异构实体图神经网络建模。' },
      { name: '刘雨欣', role: '数据治理', responsibility: '负责开源威胁情报清洗融合。' },
      { name: '彭宇杰', role: '前端看板', responsibility: '负责关系图谱交互研发。' },
    ],
    reportFileName: '成电银杏-电信反诈线索研判系统报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 多源情报实体对齐与聚合',
        summaryPoints: ['打通 DNS、证书与基础设施拓扑关联维度'],
        bodyParagraphs: ['有效提升对短生命周期高风险基础设施的早期预警发现率。'],
      },
    ],
    videoTitle: '威胁情报图谱关联研判演示',
    videoDuration: '04:22',
    videoChapters: [{ time: '00:00', title: '团伙资产图谱联动展开', desc: '展示一键穿透关联实体与时序分析' }],
    attachments: [
      {
        id: 'att-2025-401',
        name: 'UESTC-ThreatGraph.zip',
        format: 'ZIP 源码包',
        size: '23.0 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '情报图谱聚类分析模块与脱敏演示数据。',
      },
    ],
  },
  {
    id: 'ew-2025-005',
    title: '基于内存取证与磁盘时序重建的勒索应急快反辅助平台',
    year: '2025',
    competitionType: '防护赛',
    trackDirection: 'Misc综合取证',
    award: '一等奖',
    university: '东南大学',
    teamName: '至善取证战队',
    leaderName: '胡文轩',
    members: ['胡文轩', '林芷若', '赵明远'],
    advisors: ['王鹏 副教授'],
    coverImage: makeTechCoverSvg('#34D399', '#052E16', 'MISC · FORENSICS', '内存镜像解析与行为时间线重构'),
    publishStatus: 'published',
    updatedAt: '2025-09-29 17:45',
    viewsCount: 2380,
    background:
      '针对综合取证赛场中大容量内存转储（Memory Dump）与多格式混合日志难以快速关联的痛点，研发一键时间线重建与指标提取器。',
    innovations: ['将 16GB 内存镜像关键进程与网络连接提取耗时缩短至 35 秒。'],
    memberDivision: [
      { name: '胡文轩（队长）', role: '内存结构解析', responsibility: '负责内核对象枚举与符号定位。' },
      { name: '林芷若', role: '时间线聚合', responsibility: '负责多源日志时间戳归一化。' },
      { name: '赵明远', role: '报告导出', responsibility: '负责标准化取证报告自动生成。' },
    ],
    reportFileName: '至善取证-内存与时序重建取证复盘.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 内存结构解析与证据固化',
        summaryPoints: ['快速提取残留命令行参数与隐藏监听套接字'],
        bodyParagraphs: ['确保全取证流程只读无损并附带完整性校验清单。'],
      },
    ],
    videoTitle: '内存镜像快速取证与时间线重构演示',
    videoDuration: '03:52',
    videoChapters: [{ time: '00:00', title: '一键导出内存异常进程时间线', desc: '展示秒级锁定关键线索过程' }],
    attachments: [
      {
        id: 'att-2025-501',
        name: 'SEU-MemTimeline-Toolkit.zip',
        format: 'ZIP 取证工具包',
        size: '13.5 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: '跨平台内存线索解析脚本与使用指南。',
      },
    ],
    writeupMarkdown: `# Misc 取证赛题复盘：Memory + PCAP 联合溯源\n\n通过对齐内存进程创建时间戳与网络会话流记录，完整定位初始异常会话并提取全部校验标志。`,
  },
  {
    id: 'ew-2025-006',
    title: '基于微服务调用链追踪的云原生零信任东西向微隔离控制面',
    year: '2025',
    competitionType: '作品赛',
    trackDirection: '云原生与零信任架构安全',
    award: '二等奖',
    university: '同济大学',
    teamName: '济云智防团队',
    leaderName: '杨明睿',
    members: ['杨明睿', '陈思语', '冯志浩'],
    advisors: ['刘强 副教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0B1F3A', 'CLOUD · MICROSEG', '东西向流量微隔离与策略自学习'),
    publishStatus: 'published',
    updatedAt: '2025-09-25 10:00',
    viewsCount: 1960,
    background:
      '通过自动观测服务网格调用关系自动推荐最小化微隔离策略，解决大规模容器集群东西向防火墙规则维护难的问题。',
    innovations: ['支持灰度验证模式下零业务中断的策略演进发布。'],
    memberDivision: [
      { name: '杨明睿（队长）', role: '控制面研发', responsibility: '负责策略图推导与灰度下发引擎。' },
      { name: '陈思语', role: '网格遥测', responsibility: '负责流量基线采集与异常告警。' },
      { name: '冯志浩', role: '前端交互', responsibility: '负责微服务拓扑策略编辑界面。' },
    ],
    reportFileName: '济云智防-微隔离控制面技术方案.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 服务网格东西向策略自学习',
        summaryPoints: ['自动收敛冗余开放端口与跨命名空间访问规则'],
        bodyParagraphs: ['有效收缩集群横向移动暴露面 85% 以上。'],
      },
    ],
    videoTitle: '云原生微隔离策略自动收敛演示',
    videoDuration: '04:18',
    videoChapters: [{ time: '00:00', title: '拓扑观测与一键生成策略', desc: '展示灰度检测后平稳切换拦截模式' }],
    attachments: [
      {
        id: 'att-2025-601',
        name: 'Tongji-MicroSeg-Controller.zip',
        format: 'ZIP 源码包',
        size: '17.6 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '微隔离控制器源码及示例集群编排文件。',
      },
    ],
  },
  {
    id: 'ew-2024-003',
    title: '面向智能体工具调用链（MCP/Agent）的提示词防注入与沙箱护栏',
    year: '2024',
    competitionType: '作品赛',
    trackDirection: '人工智能与大模型安全',
    award: '一等奖',
    university: '北京大学',
    teamName: '未名安全智库',
    leaderName: '季承宇',
    members: ['季承宇', '谢琳琳', '郭子健'],
    advisors: ['孙晓明 教授'],
    coverImage: makeTechCoverSvg('#818CF8', '#17153B', 'AGENT · GUARDRAIL', '智能体工具调用合规护栏'),
    publishStatus: 'published',
    updatedAt: '2024-10-18 15:30',
    viewsCount: 2910,
    background:
      '针对多工具协同自主智能体在读取外部不可信网页或文档时面临的间接指令越权执行隐患，研发双向语义边界护栏与高危动作二次确认引擎。',
    innovations: ['构建上下文数据平面与指令控制平面分离的严格隔离架构。'],
    memberDivision: [
      { name: '季承宇（队长）', role: '护栏架构', responsibility: '负责数据与指令分离框架设计。' },
      { name: '谢琳琳', role: '基准评测', responsibility: '负责构建多场景越权测试样例集。' },
      { name: '郭子健', role: '插件集成', responsibility: '负责主流智能体框架中间件实现。' },
    ],
    reportFileName: '未名安全智库-智能体安全护栏方案报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 智能体工具调用权限边界治理',
        summaryPoints: ['防止外部非结构化文本隐式篡改工具调用参数'],
        bodyParagraphs: ['对文件写入、外连请求等高危工具执行严格的沙箱参数白名单校验。'],
      },
    ],
    videoTitle: '智能体工具调用安全护栏实景演示',
    videoDuration: '04:50',
    videoChapters: [{ time: '00:00', title: '高危工具参数拦截效果对比', desc: '展示开启护栏前后越权拦截成功率' }],
    attachments: [
      {
        id: 'att-2024-301',
        name: 'PKU-Agent-Guardrail-SDK.zip',
        format: 'ZIP SDK包',
        size: '11.8 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '轻量级 Python/TypeScript 智能体护栏拦截器中间件。',
      },
    ],
  },
  {
    id: 'ew-2024-004',
    title: '基于协议状态机模糊测试与语法变异的工业 PLC 健壮性评估平台',
    year: '2024',
    competitionType: '作品赛',
    trackDirection: '车联网与工业互联网安全',
    award: '二等奖',
    university: '北京理工大学',
    teamName: '北理工红盾工控队',
    leaderName: '梁家豪',
    members: ['梁家豪', '姚思琪', '高远'],
    advisors: ['韩振宇 教授'],
    coverImage: makeTechCoverSvg('#F59E0B', '#271506', 'ICS · PROTOCOL', '工业控制协议健壮性评估'),
    publishStatus: 'published',
    updatedAt: '2024-10-12 09:40',
    viewsCount: 1850,
    background:
      '面向 Modbus-TCP、S7Comm 及 OPC-UA 等主流工业控制协议，研发基于状态机引导的协议报文合规健壮性测评系统，提前发现控制器异常响应缺陷。',
    innovations: ['支持 PLC 运行状态实时监测与测试用例自动极小化归约。'],
    memberDivision: [
      { name: '梁家豪（队长）', role: '协议解析', responsibility: '负责工业协议状态机建模。' },
      { name: '姚思琪', role: '变异调度', responsibility: '负责覆盖率引导测试用例调度。' },
      { name: '高远', role: '台架测试', responsibility: '负责工控靶场实机联动验证。' },
    ],
    reportFileName: '北理工红盾-工业PLC协议健壮性评估报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 状态机引导协议健壮性测试',
        summaryPoints: ['提升深层协议状态转移分支触发深度'],
        bodyParagraphs: ['确保工控设备在上线前完成充分的异常报文容错能力验证。'],
      },
    ],
    videoTitle: '工控协议健壮性评估实演',
    videoDuration: '04:05',
    videoChapters: [{ time: '00:00', title: 'PLC 协议状态机覆盖率可视化', desc: '展示测试吞吐与异常状态定位' }],
    attachments: [
      {
        id: 'att-2024-401',
        name: 'BIT-ICS-Protocol-Evaluator.zip',
        format: 'ZIP 源码包',
        size: '15.9 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '工业协议测试框架源码与模拟器配置。',
      },
    ],
  },
  {
    id: 'ew-2024-005',
    title: '基于自主安全内核的多租户靶场容器隔离与低损耗流量镜像系统',
    year: '2024',
    competitionType: '作品赛',
    trackDirection: '自由作品赛',
    award: '二等奖',
    university: '四川大学',
    teamName: '锦城网安创新队',
    leaderName: '曾子墨',
    members: ['曾子墨', '邓若琳', '蒋文博'],
    advisors: ['周伟 副教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0F172A', 'RANGE · ISOLATION', '高密度网络竞赛靶场隔离底座'),
    publishStatus: 'published',
    updatedAt: '2024-10-08 13:15',
    viewsCount: 1790,
    background:
      '面向高校大型网络安全实战演练与竞赛教学场景，构建轻量级微虚拟机（MicroVM）隔离与全流量无丢包取证镜像底座。',
    innovations: ['单台物理服务器可稳定承载 400+ 独立演练沙箱并发运行。'],
    memberDivision: [
      { name: '曾子墨（队长）', role: '虚拟化调度', responsibility: '负责沙箱快速克隆与快照回滚。' },
      { name: '邓若琳', role: '流量镜像', responsibility: '负责虚拟交换机旁路无损抓包。' },
      { name: '蒋文博', role: '演练平台', responsibility: '负责教师编排控制台开发。' },
    ],
    reportFileName: '锦城网安-多租户演练靶场隔离底座报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 轻量微虚拟机快速拉起机制',
        summaryPoints: ['秒级启动独立隔离靶标环境，防止参赛环境互相干扰'],
        bodyParagraphs: ['兼顾强安全隔离与大规模院校实训低成本部署需求。'],
      },
    ],
    videoTitle: '多租户安全演练靶场底座演示',
    videoDuration: '04:28',
    videoChapters: [{ time: '00:00', title: '百节点靶标环境秒级编排拉起', desc: '展示资源利用率与流量实时回放' }],
    attachments: [
      {
        id: 'att-2024-501',
        name: 'SCU-CyberRange-Base.zip',
        format: 'ZIP 源码包',
        size: '24.6 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: '演练沙箱编排脚本与教学场景模板。',
      },
    ],
  },
  {
    id: 'ew-2023-003',
    title: '基于图卷积与权限流分析的 Android 移动端隐私合规自动化检测箱',
    year: '2023',
    competitionType: '作品赛',
    trackDirection: '自由作品赛',
    award: '一等奖',
    university: '中山大学',
    teamName: '康乐园移动安全组',
    leaderName: '黄家辉',
    members: ['黄家辉', '林佩瑶', '陈志远'],
    advisors: ['吴明 教授'],
    coverImage: makeTechCoverSvg('#34D399', '#062E25', 'MOBILE · PRIVACY', '移动应用超范围采集与合规检测'),
    publishStatus: 'published',
    updatedAt: '2023-11-05 16:40',
    viewsCount: 2340,
    background:
      '依据个人信息保护法与移动应用合规标准，结合静态污点数据流与动态 Hook 校验，精准检出隐私政策未明示或超频采集行为。',
    innovations: ['自动关联隐私政策声明文本与实际 SDK API 调用时序。'],
    memberDivision: [
      { name: '黄家辉（队长）', role: '动静结合分析', responsibility: '负责污点传播与动态插桩研发。' },
      { name: '林佩瑶', role: '政策文本解析', responsibility: '负责隐私条款 NLP 意图抽取。' },
      { name: '陈志远', role: '报告可视化', responsibility: '负责合规体检报告系统构建。' },
    ],
    reportFileName: '康乐园-移动应用隐私合规检测报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 隐私声明与代码行为一致性核验',
        summaryPoints: ['精准识别第三方 SDK 静默初始化与超范围信息收集'],
        bodyParagraphs: ['帮助应用开发团队在上线审核前一键完成自动化合规自检。'],
      },
    ],
    videoTitle: '移动应用隐私合规检测实景演示',
    videoDuration: '04:15',
    videoChapters: [{ time: '00:00', title: 'APK 一键上传与合规项打分', desc: '展示实时行为时序与源码定位' }],
    attachments: [
      {
        id: 'att-2023-301',
        name: 'SYSU-Mobile-PrivacyChecker.zip',
        format: 'ZIP 工具源码',
        size: '19.3 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '隐私合规检测引擎源码与合规规则集。',
      },
    ],
  },
  {
    id: 'ew-2023-004',
    title: '基于深度流量会话指纹的加密信道异常外连实时阻断系统',
    year: '2023',
    competitionType: '防护赛',
    trackDirection: '应急响应与溯源',
    award: '一等奖',
    university: '天津大学',
    teamName: '北洋守望者战队',
    leaderName: '李思远',
    members: ['李思远', '赵欣怡', '王泽宇'],
    advisors: ['张立 教授'],
    coverImage: makeTechCoverSvg('#60A5FA', '#0A192F', 'TLS · TRAFFIC GUARD', '加密流量指纹识别与应急阻断'),
    publishStatus: 'published',
    updatedAt: '2023-11-01 11:20',
    viewsCount: 2080,
    background:
      '针对企业边界出口 TLS 加密信道中的异常心跳外连行为，无需解密载荷即可依靠握手特征（JA3/JA4）与包长时序实现实时告警隔离。',
    innovations: ['10Gbps 线速流量环境下保持 99.2% 检出率且零合法业务中断。'],
    memberDivision: [
      { name: '李思远（队长）', role: '流量引擎', responsibility: '负责高速流特征提取与策略下发。' },
      { name: '赵欣怡', role: '识别模型', responsibility: '负责加密心跳时序检测优化。' },
      { name: '王泽宇', role: '联动处置', responsibility: '负责防火墙阻断策略接口集成。' },
    ],
    reportFileName: '北洋守望者-加密流量识别与阻断复盘.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 无解密加密流量异常检测架构',
        summaryPoints: ['兼顾通信隐私合规与边界安全实时可视能力'],
        bodyParagraphs: ['利用多维度指纹与统计特征构建低误报加密外连阻断网关。'],
      },
    ],
    videoTitle: '加密信道异常流量阻断实演',
    videoDuration: '03:48',
    videoChapters: [{ time: '00:00', title: '异常外连毫秒级识别与阻断', desc: '展示后台日志与策略生效对比' }],
    attachments: [
      {
        id: 'att-2023-401',
        name: 'TJU-Encrypted-TrafficGuard.zip',
        format: 'ZIP 源码包',
        size: '12.1 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: 'JA4 指纹分析插件及应急响应配置样例。',
      },
    ],
    writeupMarkdown: `# 应急响应赛题复盘：加密外连快速排查与处置\n\n通过统计会话周期熵值与 TLS 握手指纹白名单，10 分钟内定位异常后台进程并完成网络边界隔离。`,
  },
  {
    id: 'ew-2022-001',
    title: '面向校园网算力集群的容器镜像完整性度量与合规准入网关',
    year: '2022',
    competitionType: '作品赛',
    trackDirection: '云原生与零信任架构安全',
    award: '特等奖',
    university: '北京航空航天大学',
    teamName: '沙河云盾先锋队',
    leaderName: '徐明远',
    members: ['徐明远', '周雪晴', '孙浩然'],
    advisors: ['李伟 教授'],
    coverImage: reviewPoster2022,
    publishStatus: 'published',
    updatedAt: '2022-11-12 10:00',
    viewsCount: 3180,
    background:
      '保障高校科研容器云镜像从开发构建到上线部署全链路的签名完整性与基线合规性，拒绝未经审计的第三方镜像进入生产节点。',
    innovations: ['实现基于国密 SM2/SM3 的镜像层数字签名与准入秒级核验。'],
    memberDivision: [
      { name: '徐明远（队长）', role: '准入控制器研发', responsibility: '负责 K8s Webhook 校验与签名机制。' },
      { name: '周雪晴', role: '基线规则', responsibility: '负责镜像敏感信息与配置核查。' },
      { name: '孙浩然', role: '前端台账', responsibility: '负责镜像可信审计台账界面研发。' },
    ],
    reportFileName: '沙河云盾-容器镜像完整性准入网关报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 全链路镜像可信签名体系',
        summaryPoints: ['阻断未签名或被篡改镜像在节点拉起运行'],
        bodyParagraphs: ['已在校内计算集群平稳运行超过一年，拦截多次不合规配置上线尝试。'],
      },
    ],
    videoTitle: '容器镜像可信准入网关演示',
    videoDuration: '04:40',
    videoChapters: [{ time: '00:00', title: '未签名镜像拦截与合规镜像放行对比', desc: '展示准入控制全流程反馈' }],
    attachments: [
      {
        id: 'att-2022-101',
        name: 'BUAA-ImageGuard-Webhook.zip',
        format: 'ZIP 源码包',
        size: '14.7 MB',
        category: 'source_code',
        downloadPolicy: 'login_required',
        description: '国密镜像签名与准入控制器源码。',
      },
    ],
  },
  {
    id: 'ew-2022-002',
    title: '基于符号执行的高并发 Web 服务逻辑越权与状态绕过审计平台',
    year: '2022',
    competitionType: '防护赛',
    trackDirection: 'Web安全',
    award: '一等奖',
    university: '上海交通大学',
    teamName: '交大密院红星队',
    leaderName: '顾承泽',
    members: ['顾承泽', '陆雅琪', '唐宇辰'],
    advisors: ['陈刚 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0D1B2A', 'WEB · LOGIC AUDIT', '业务状态机越权与权限矩阵验证'),
    publishStatus: 'published',
    updatedAt: '2022-11-08 14:50',
    viewsCount: 2670,
    background:
      '针对复杂多步业务审批与交易接口中隐蔽的状态机跳转越权问题，建立接口权限矩阵自动化审计验证器。',
    innovations: ['可自动生成多角色交叉权限对比测试矩阵，零漏报定位权限边界缺陷。'],
    memberDivision: [
      { name: '顾承泽（队长）', role: '状态机分析', responsibility: '负责业务流程状态图自动构建。' },
      { name: '陆雅琪', role: '权限矩阵引擎', responsibility: '负责多角色响应差异化比对。' },
      { name: '唐宇辰', role: '补丁验证', responsibility: '负责统一鉴权中间件加固实施。' },
    ],
    reportFileName: '交大红星-Web状态机越权审计复盘.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 多角色权限矩阵一致性审计',
        summaryPoints: ['精准排查水平越权与状态跳转漏洞'],
        bodyParagraphs: ['通过统一 RBAC 策略声明消除了手工鉴权遗漏隐患。'],
      },
    ],
    videoTitle: 'Web 权限矩阵自动化审计演示',
    videoDuration: '03:56',
    videoChapters: [{ time: '00:00', title: '多角色自动权限核验演示', desc: '展示异常接口自动标注定位' }],
    attachments: [
      {
        id: 'att-2022-201',
        name: 'SJTU-RBAC-Matrix-Auditor.zip',
        format: 'ZIP 工具包',
        size: '9.4 MB',
        category: 'source_code',
        downloadPolicy: 'public',
        description: '接口权限矩阵审计脚本与中间件补丁样例。',
      },
    ],
    writeupMarkdown: `# 第十七届防护赛 Web 赛道：状态机与对象级鉴权复盘\n\n通过梳理每个状态跃迁的前置条件与资源归属约束，实现全量接口一次性加固达标。`,
  },
  {
    id: 'ew-2021-001',
    title: '基于轻量级硬件可信根的边缘计算节点启动度量与远程证明方案',
    year: '2021',
    competitionType: '作品赛',
    trackDirection: '物联网终端与固件安全',
    award: '特等奖',
    university: '清华大学',
    teamName: '紫荆可信战队',
    leaderName: '魏明宇',
    members: ['魏明宇', '林思远', '叶晨光'],
    advisors: ['王东升 教授'],
    coverImage: reviewPoster2021,
    publishStatus: 'published',
    updatedAt: '2021-11-20 15:00',
    viewsCount: 2980,
    background:
      '针对无人值守边缘网关易遭物理篡改或引导区恶意替换的问题，基于国产可信密码模块实现从 Bootloader 到应用容器的逐级度量证明。',
    innovations: ['端到端启动度量验证额外耗时低于 0.8 秒，适配主流国产边缘计算芯片。'],
    memberDivision: [
      { name: '魏明宇（队长）', role: '可信引导设计', responsibility: '负责级联度量链与远程证明协议设计。' },
      { name: '林思远', role: '驱动开发', responsibility: '负责可信模块底层通信驱动实现。' },
      { name: '叶晨光', role: '管控平台', responsibility: '负责云端可信认证管控中心开发。' },
    ],
    reportFileName: '紫荆可信-边缘计算节点启动度量方案报告.pdf',
    reportPageCount: 2,
    reportPages: [
      {
        pageNumber: 1,
        chapterTitle: '第一章 逐级可信度量链构建',
        summaryPoints: ['确保边缘节点上电启动全程可信可控'],
        bodyParagraphs: ['一旦检测到固件摘要偏移即自动拒绝密钥解封并上报云端告警。'],
      },
    ],
    videoTitle: '边缘节点可信启动与远程证明实演',
    videoDuration: '04:55',
    videoChapters: [{ time: '00:00', title: '篡改固件拦截与可信验证演示', desc: '展示异常节点自动隔离流程' }],
    attachments: [
      {
        id: 'att-2021-101',
        name: 'THU-Edge-TPM-Attestation.zip',
        format: 'ZIP 源码包',
        size: '16.5 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '级联度量引擎源码与云端远程证明验证服务。',
      },
    ],
  },
];

