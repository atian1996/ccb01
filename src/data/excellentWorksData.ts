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
  sortOrder: number;
  updatedAt: string;
}

export const INITIAL_PAST_REVIEWS: PastReviewItem[] = [
  {
    id: 'review-2025',
    year: '2025',
    title: '2025 · 第二十届 “XX杯” 网数智安全大赛',
    imageUrl: reviewPoster2025,
    sortOrder: 1,
    updatedAt: '2026-03-10 10:30',
  },
  {
    id: 'review-2024',
    year: '2024',
    title: '2024 · 第十九届 “XX杯” 全国大学生信息安全竞赛',
    imageUrl: reviewPoster2024,
    sortOrder: 2,
    updatedAt: '2026-03-10 10:25',
  },
  {
    id: 'review-2023',
    year: '2023',
    title: '2023 · 第十八届 “XX杯” 网络安全总决赛盛典',
    imageUrl: reviewPoster2023,
    sortOrder: 3,
    updatedAt: '2026-03-10 10:20',
  },
  {
    id: 'review-2022',
    year: '2022',
    title: '2022 · 第十七届 “XX杯” 高校网络空间防护赛',
    imageUrl: reviewPoster2022,
    sortOrder: 4,
    updatedAt: '2026-03-10 10:15',
  },
  {
    id: 'review-2021',
    year: '2021',
    title: '2021 · 第十六届 “XX杯” 创新实践能力大赛',
    imageUrl: reviewPoster2021,
    sortOrder: 5,
    updatedAt: '2026-03-10 10:10',
  },
];

// ============================================================================
// 二、【优秀作品】历届优秀作品典藏展览 数据模型与初始化数据
// ============================================================================

export interface ExcellentWorkItem {
  id: string;
  title: string;
  year: string;
  competitionName: string;
  university: string;
  teamName: string;
  leaderName: string;
  members: string[];
  advisors: string[];
  coverImage: string;
  publishStatus: 'published' | 'draft';
  updatedAt: string;
  viewsCount: number;
  introMarkdown: string;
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

const makeSampleDocUrl = (title: string, summary: string) =>
  `data:text/plain;charset=utf-8,${encodeURIComponent(
    `${title}\n========================================\n${summary}\n\n版权声明：本资源仅供高校科研教学与赛事交流参考。`
  )}`;

export const INITIAL_EXCELLENT_WORKS: ExcellentWorkItem[] = [
  {
    id: 'ew-2026-001',
    title: '基于零信任与可信执行环境的联邦大模型隐私防护网关',
    year: '2026',
    competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    university: '清华大学',
    teamName: '水木星盾战队',
    leaderName: '陈明轩',
    members: ['陈明轩', '林致远', '周语桐', '何嘉豪'],
    advisors: ['张立群 教授', '赵文博 副教授'],
    coverImage: excellentWorkCoverTech,
    publishStatus: 'published',
    updatedAt: '2026-09-18 16:20',
    viewsCount: 4820,
    introMarkdown: `## 一、项目背景与设计目标

随着行业垂直大模型在金融、政务与科研领域的广泛部署，跨机构推理协作中的数据明文暴露、敏感提示词越权访问与模型权重窃取风险日益突出。本作品面向多方协同大模型服务场景，构建了一套集细粒度身份鉴权、硬件级可信执行环境（TEE）密态推理以及语义级合规审计于一体的零信任安全防护网关，在确保推理低延迟的前提下实现数据**“可用不可见、全程可审计”**。

## 二、核心技术创新

- 提出**“微隔离策略引擎 + TEE 远程证明”**双因子链路认证机制，杜绝未授权节点接入模型推理集群。
- 设计轻量级同态掩码与动态令牌脱敏算法，在不降低大模型问答准确度的前提下屏蔽 **99.4%** 以上敏感实体泄露。
- 构建可视化多维安全态势看板与不可篡改审计存证链，支持毫秒级风险拦截与溯源回放。

## 三、核心实测指标

- 敏感实体识别率：**99.42%**
- 端到端附加延迟：**\< 18.5 ms**
- 并发吞吐支持：**4,200 QPS**
- 远程证明校验耗时：**6.2 ms**

## 四、团队分工与原型展示

- **陈明轩（队长）**：负责整体零信任网关架构设计、TEE 远程证明协议实现及总决赛答辩展示。
- **林致远**：负责提示词语义脱敏引擎与上下文防越权检测模型研发。
- **周语桐**：负责高并发代理服务开发、密钥轮换调度与合规审计日志存证模块。
- **何嘉豪**：负责管理控制台界面实现、压力性能测试及技术方案报告编制。

::attachment[水木星盾-联邦大模型隐私防护网关技术方案报告_V3.2.pdf|4.8 MB](${makeSampleDocUrl('联邦大模型隐私防护网关技术方案报告', '详述零信任接入控制、TEE远程证明及语义级隐私脱敏核心实现与评测结论。')})`,
  },
  {
    id: 'ew-2026-002',
    title: '基于 eBPF 内核态遥测的云原生容器逃逸实时检测与阻断系统',
    year: '2026',
    competitionName: '2026“XX杯”云原生与零信任架构安全防护赛',
    university: '北京航空航天大学',
    teamName: '北航天穹护卫队',
    leaderName: '陆知行',
    members: ['陆知行', '沈思源', '顾子墨', '韩悦宁'],
    advisors: ['王建国 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0C2D48', 'EBPF · KERNEL GUARD', '云原生容器运行时防护与溯源'),
    publishStatus: 'published',
    updatedAt: '2026-09-15 11:40',
    viewsCount: 3910,
    introMarkdown: `## 一、赛题背景与防护目标

面对大规模微服务集群中隐蔽的权限提升、命名空间异常切换及无文件内存驻留行为，团队依托 **eBPF 内核探针技术**构建了一套低损耗运行时检测与自动化处置工具链，在 15 分钟内完成全集群异常进程定位、行为图谱重建与合规加固。

## 二、关键技术实现

- 采用 **CO-RE 一次编译处处运行**技术，兼容主流 Linux 5.x/6.x 内核，CPU 额外开销控制在 **2.1%** 以内。
- 建立基于进程血缘与系统调用序列的图谱关联引擎，精准区分正常容器运维操作与越权逃逸尝试。
- 联动容器运行时策略接口，实现毫秒级只读隔离与取证快照留存，保障业务 **99.98%** SLA。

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

## 三、纵深防御加固经验

1. 在所有业务命名空间启用 Pod Security Admission \`restricted\` 级别校验。
2. 回收冗余 ServiceAccount 令牌自动挂载，按微服务边界配置精细化 NetworkPolicy。

::attachment[云原生应急响应核查清单（Checklist）.pdf|2.1 MB](${makeSampleDocUrl('云原生应急响应核查清单', '总结容器权限治理、日志保全与合规加固的32条标准化运维核查项。')})`,
  },
  {
    id: 'ew-2025-001',
    title: '面向车联网 CAN-FD 总线的轻量级国密认证与异常帧实时防护终端',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '上海交通大学',
    teamName: '思源智驾安全实验室',
    leaderName: '许嘉诚',
    members: ['许嘉诚', '苏婉清', '方博涵', '董梓轩'],
    advisors: ['李明哲 教授'],
    coverImage: reviewPoster2025,
    publishStatus: 'published',
    updatedAt: '2025-10-12 09:50',
    viewsCount: 5410,
    introMarkdown: `## 一、作品概述

智能网联汽车电子电气架构正加速向中央域控演进，传统车载总线缺乏消息来源认证与防重放机制。本作品面向国产车规级 MCU 平台，设计并实现了兼容 CAN-FD 高速协议栈的轻量级国密 SM3 截断消息认证码与周期时序异常检测终端，在微秒级实时约束下守卫行车控制链路安全。

## 二、核心亮点

- 基于国密 **SM3-HMAC** 设计动态截断认证字段方案，单帧附加计算延时低至 **142 μs**，满足制动与转向域实时性要求。
- 融合滑动窗口周期特征与信号物理边界校验，对总线异常注入帧实现 **99.71%** 检出率且误报率低于 **0.08%**。
- 完成 6 节点实车台架硬件在环（HIL）连续 48 小时无丢帧验证，完整兼容 AUTOSAR SecOC 规范。

::attachment[思源智驾-车联网CAN-FD国密防护终端技术报告.pdf|6.3 MB](${makeSampleDocUrl('车联网CAN-FD国密防护终端技术报告', '包含AUTOSAR SecOC兼容国密认证中间件设计原理及硬件台架HIL实测数据。')})`,
  },
  {
    id: 'ew-2025-002',
    title: '基于程序切片与符号验证的开源组件供应链 SBOM 风险治理平台',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '浙江大学',
    teamName: '求是链盾团队',
    leaderName: '郑宇航',
    members: ['郑宇航', '唐艺琳', '宋启明'],
    advisors: ['陈志远 副教授'],
    coverImage: makeTechCoverSvg('#818CF8', '#1E1B4B', 'SBOM · SUPPLY CHAIN', '软件物料清单与可达性合规验证'),
    publishStatus: 'published',
    updatedAt: '2025-10-08 15:10',
    viewsCount: 3120,
    introMarkdown: `## 一、供应链治理痛点与思路

现代大型软件工程高度依赖多层传递性开源组件，传统基于版本号匹配的依赖扫描工具存在高达 70% 以上的误报率。本作品结合静态调用图可达性分析与标准化 SPDX/CycloneDX 物料清单，精准识别真正影响业务执行路径的缺陷组件。

## 二、核心能力

- 构建跨语言（Java/Go/JavaScript）函数级调用图可达性分析引擎，将无效告警压缩 **78.5%**。
- 支持构建期自动生成带数字签名的可信 SBOM 凭证，打通 CI/CD 流水线自动化合规门禁。
- 提供最小破坏性版本升级推荐算法，在 50 个知名开源基准仓库中将单次安全评审工时缩短 **65%**。

::attachment[SPDX与CycloneDX规范对照指南.pdf|3.2 MB](${makeSampleDocUrl('SPDX与CycloneDX规范对照指南', '面向高校研发团队的SBOM生成与软件供应链合规落地指导手册。')})`,
  },
  {
    id: 'ew-2024-001',
    title: '后量子格密码协议参数安全性审计与抗侧信道优化实现',
    year: '2024',
    competitionName: '2024 · 第十九届“XX杯”全国大学生信息安全竞赛',
    university: '中国科学技术大学',
    teamName: '墨子数论战队',
    leaderName: '叶清源',
    members: ['叶清源', '傅斯年', '严若曦'],
    advisors: ['周明德 教授'],
    coverImage: reviewPoster2024,
    publishStatus: 'published',
    updatedAt: '2024-11-05 14:20',
    viewsCount: 4290,
    introMarkdown: `## 一、后量子格密码审计背景

针对密码学赛道赛题中涉及的格密码（ML-KEM/Kyber 变体）实现瑕疵与时间侧信道隐患，团队通过严密的数论规约分析定位了弱噪声参数导致的密钥熵降问题，并给出常数时间（Constant-Time）数论变换（NTT）安全修复代码。

## 二、常数时间无分支加固方案

- 以 Barrett/Montgomery 约简替代条件取模指令，NTT 运算吞吐提升 **24.6%**。
- 采用无分支掩码选择实现隐式拒绝（Implicit Rejection），基于 50 万组对照样本执行 Welch's t-test 检验，全程 \`|t| < 2.1\`。

\`\`\`c
// 常数时间字节级条件拷贝：mask 为 0x00 或 0xFF
void ct_cmov(uint8_t *dst, const uint8_t *src, size_t len, uint8_t mask) {
    uint8_t neg_mask = (uint8_t)(~mask);
    for (size_t i = 0; i < len; i++) {
        dst[i] = (uint8_t)((dst[i] & neg_mask) | (src[i] & mask));
    }
}
\`\`\`

::attachment[Mozi-PQC-ConstantTime-NTT说明文档.txt|5.4 MB](${makeSampleDocUrl('后量子格密码常数时间实现说明', '包含常数时间模约简、NTT蝶形运算参考实现及计时稳定性评测方法。')})`,
  },
  {
    id: 'ew-2024-002',
    title: '基于隐私计算与可验证联邦学习的跨域医疗数据安全共享系统',
    year: '2024',
    competitionName: '2024 · 第十九届“XX杯”全国大学生信息安全竞赛',
    university: '复旦大学',
    teamName: '光华密算战队',
    leaderName: '林若微',
    members: ['林若微', '陈泽楷', '杨子涵', '赵晨阳'],
    advisors: ['吴志强 教授'],
    coverImage: makeTechCoverSvg('#34D399', '#063B32', 'PRIVACY · MPC', '联邦学习与差分隐私合规共享'),
    publishStatus: 'published',
    updatedAt: '2024-10-22 17:05',
    viewsCount: 2840,
    introMarkdown: `## 一、方案背景

医疗科研机构在开展多中心联合建模时，面临患者病历严禁出院、各节点数据分布不均以及梯度反演泄密等难题。本作品结合安全多方计算（MPC）、自适应差分隐私与零知识聚合证明，打造了一套面向临床协作的跨域医疗隐私计算平台。

## 二、核心创新与成效

- 提出自适应梯度裁剪与动态隐私预算分配机制（\`ε = 2.0\`），在强隐私保护下模型精度保持 **99.1%**。
- 引入轻量级聚合正确性零知识证明，恶意投毒梯度节点识别准确率达到 **98.6%**。
- 内置患者知情同意与数据使用全链路合规审计台账，实现“原始数据不出院、模型参数密态协同”。`,
  },
  {
    id: 'ew-2023-001',
    title: '面向 Web API 网关的语义级异常请求检测与自适应防护插件',
    year: '2023',
    competitionName: '2023 · 第十八届“XX杯”网络安全总决赛',
    university: '武汉大学',
    teamName: '珞珈星河战队',
    leaderName: '周景行',
    members: ['周景行', '蔡依琳', '彭博宇'],
    advisors: ['刘志敏 教授'],
    coverImage: reviewPoster2023,
    publishStatus: 'published',
    updatedAt: '2023-11-18 10:30',
    viewsCount: 3560,
    introMarkdown: `## 一、Web 网关防护实践

针对现代前后端分离应用普遍存在的复杂 JSON/GraphQL 嵌套载荷绕过传统正则规则的难题，战队在总决赛 Web 防护环节设计了基于词法语法解析与结构特征白名单的网关防护插件，平均检测延迟仅 **0.74 ms**，正常业务误报率为 **0%**。

## 二、核心加固实践

\`\`\`typescript
// 网关统一请求体强契约校验示例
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

- 所有持久化查询均改为强参数化预处理语句，并将对象级权限校验下沉至统一网关中间件，彻底封堵越权遍历隐患。`,
  },
  {
    id: 'ew-2023-002',
    title: '基于固件静态切片的物联网嵌入式设备合规安全评估工具箱',
    year: '2023',
    competitionName: '2023 · 第十八届“XX杯”网络安全总决赛',
    university: '哈尔滨工业大学',
    teamName: '紫丁香固件卫士',
    leaderName: '马天宇',
    members: ['马天宇', '孙佳琪', '王一博'],
    advisors: ['高宏伟 副教授'],
    coverImage: makeTechCoverSvg('#F59E0B', '#3B1E08', 'IOT · FIRMWARE', '嵌入式固件静态审计与合规评测'),
    publishStatus: 'published',
    updatedAt: '2023-11-10 09:15',
    viewsCount: 2190,
    introMarkdown: `## 一、异构固件体检架构

针对智能家居与工业边缘网关设备固件种类繁多、底层指令集异构的现状，研发了面向 ARM/MIPS/RISC-V 多架构固件映像的自动化解包、硬编码凭据核查与加密组件合规评测工具箱。

## 二、工程成效

- 支持 **18 类**常见嵌入式文件系统无损提取与符号表自动恢复。
- 内置 **126 条**安全基线规则，单固件平均体检耗时 **74 秒**，误报率低于 **3.2%**。`,
  },
  {
    id: 'ew-2026-003',
    title: '面向百万级信创终端的自主可控二进制漏洞自动修复与热补丁验证系统',
    year: '2026',
    competitionName: '2026“XX杯”自主可控基础软件安全防护赛',
    university: '西安电子科技大学',
    teamName: '西电鲲鹏战队',
    leaderName: '段志远',
    members: ['段志远', '宋佳宁', '卢宇轩'],
    advisors: ['杨光辉 教授'],
    coverImage: makeTechCoverSvg('#60A5FA', '#0F172A', 'PWN · HOTPATCH', '二进制热补丁与运行时完整性护航'),
    publishStatus: 'published',
    updatedAt: '2026-09-12 18:10',
    viewsCount: 2740,
    introMarkdown: `## 一、核心研发思路

针对高可用服务器程序中常见的堆布局越界与控制流劫持风险，构建基于二进制重写与无停机热补丁技术的运行时防护框架，在保证 ABI 兼容与业务连续性的前提下完成毫秒级加固。

- 无需源码重编译的 ELF 指令级热补丁注入引擎，补丁生效耗时仅 **115 ms**。
- 集成轻量级影子栈与指针完整度校验，运行时开销控制在 **3.1%** 以内。`,
  },
  {
    id: 'ew-2026-004',
    title: '基于大模型协同的多态脚本与恶意载荷静态反混淆分析引擎',
    year: '2026',
    competitionName: '2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛',
    university: '北京邮电大学',
    teamName: '北邮天枢战队',
    leaderName: '程思源',
    members: ['程思源', '徐若晴', '孟子豪'],
    advisors: ['田野 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0C1E35', 'WEB · AST ENGINE', '多态脚本反混淆与精准合规分析'),
    publishStatus: 'published',
    updatedAt: '2026-09-10 14:25',
    viewsCount: 2630,
    introMarkdown: `## 一、系统简介

面向复杂企业 Web 资产中的多层编码嵌套与动态混淆脚本，结合抽象语法树（AST）归约与局部语义摘要实现高精度静态审计。

- 设计多轮可控常量折叠与控制流平坦化还原算子，显著提升混淆代码可读性。
- 支持数十种常见前端与服务端脚本语言的统一中间表示分析。`,
  },
  {
    id: 'ew-2026-005',
    title: '基于机密计算与可验证审计日志的政务云数据空间安全流通底座',
    year: '2026',
    competitionName: '2026“XX杯”数据安全与可信数据空间创新赛',
    university: '南京大学',
    teamName: '南大紫金星盾',
    leaderName: '沈嘉伟',
    members: ['沈嘉伟', '魏知微', '范明哲'],
    advisors: ['李海涛 教授'],
    coverImage: makeTechCoverSvg('#2DD4BF', '#042F2E', 'DATA · TEE SPACE', '可信数据空间与细粒度使用控制'),
    publishStatus: 'published',
    updatedAt: '2026-09-08 09:40',
    viewsCount: 2490,
    introMarkdown: `## 一、产品定位

围绕公共数据授权运营中的数据“防复制、可计量、可撤销”难题，研发基于可信数据沙箱与使用控制策略语言（UCON）的安全流通平台。

- 提出策略随数据伴随流转（Sticky Policy）机制，实现跨域访问秒级实时吊销。
- 支持毫秒级数据血缘图谱追踪与合规分润自动核算。`,
  },
  {
    id: 'ew-2026-006',
    title: '面向跨架构嵌入式二进制程序的静态语义相似度与漏洞同源审计工具',
    year: '2026',
    competitionName: '2026“XX杯”自主可控基础软件安全防护赛',
    university: '国防科技大学',
    teamName: '星火逆向战队',
    leaderName: '刘振宇',
    members: ['刘振宇', '王梓涵', '张博闻'],
    advisors: ['陈锐 副教授'],
    coverImage: makeTechCoverSvg('#A78BFA', '#1E1B4B', 'REV · CROSS-ARCH', '跨架构二进制同源语义比对'),
    publishStatus: 'published',
    updatedAt: '2026-09-06 16:00',
    viewsCount: 2180,
    introMarkdown: `## 一、跨架构语义归一化

针对 ARM/MIPS/x86 多架构混杂固件库函数同源缺陷难以快速排查的问题，提出融合控制流图结构与微执行特征的轻量比对工具。

- 跨指令集函数检索召回率达到 **94.3%**，单固件 2 万函数索引仅需 **6 秒**。
- 通过提取常量池特征与局部控制流拓扑结构，快速锁定关键加密与校验函数位置。`,
  },
  {
    id: 'ew-2025-003',
    title: '基于零知识证明与轻量级聚合签名的工业物联网设备群认证协议',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '华中科技大学',
    teamName: '喻园密盾小组',
    leaderName: '周子昂',
    members: ['周子昂', '吴思琪', '蔡明哲'],
    advisors: ['胡建国 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#082F49', 'PQC · IIOT AUTH', '工业物联网群认证与密钥协商'),
    publishStatus: 'published',
    updatedAt: '2025-10-05 14:15',
    viewsCount: 2450,
    introMarkdown: `## 一、批量聚体验签机制

针对海量工业传感器节点同时入网导致的网关验签拥塞与信令风暴问题，设计支持批量聚体验签的轻量群认证协议，降低网关端密码运算资源消耗 **72%**，百节点并发入网认证平均总耗时压缩至 **28 毫秒**。`,
  },
  {
    id: 'ew-2025-004',
    title: '基于深度流量表征与知识图谱的电信反诈线索自动研判系统',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '电子科技大学',
    teamName: '成电银杏护航队',
    leaderName: '陈晓宇',
    members: ['陈晓宇', '刘雨欣', '彭宇杰'],
    advisors: ['张伟 教授'],
    coverImage: makeTechCoverSvg('#FB923C', '#2E1406', 'TI · ANTI-FRAUD', '多维线索融合与风险图谱溯源'),
    publishStatus: 'published',
    updatedAt: '2025-10-03 11:20',
    viewsCount: 2040,
    introMarkdown: `## 一、多源情报实体对齐与聚合

构建融合域名解析特征、TLS 指纹与关联实体图谱的涉诈基础设施自动聚合研判平台，实现高隐蔽关联基础设施团伙聚类准确率达 **96.4%**，助力高风险资产早期预警。`,
  },
  {
    id: 'ew-2025-005',
    title: '基于内存取证与磁盘时序重建的勒索应急快反辅助平台',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '东南大学',
    teamName: '至善取证战队',
    leaderName: '胡文轩',
    members: ['胡文轩', '林芷若', '赵明远'],
    advisors: ['王鹏 副教授'],
    coverImage: makeTechCoverSvg('#34D399', '#052E16', 'MISC · FORENSICS', '内存镜像解析与行为时间线重构'),
    publishStatus: 'published',
    updatedAt: '2025-09-29 17:45',
    viewsCount: 2380,
    introMarkdown: `## 一、内存结构解析与证据固化

针对综合取证赛场中大容量内存转储（Memory Dump）与多格式混合日志难以快速关联的痛点，研发一键时间线重建与指标提取器，将 16GB 内存镜像关键进程与网络连接提取耗时缩短至 **35 秒**。`,
  },
  {
    id: 'ew-2025-006',
    title: '基于微服务调用链追踪的云原生零信任东西向微隔离控制面',
    year: '2025',
    competitionName: '2025 · 第二十届“XX杯”网数智安全大赛',
    university: '同济大学',
    teamName: '济云智防团队',
    leaderName: '杨明睿',
    members: ['杨明睿', '陈思语', '冯志浩'],
    advisors: ['刘强 副教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0B1F3A', 'CLOUD · MICROSEG', '东西向流量微隔离与策略自学习'),
    publishStatus: 'published',
    updatedAt: '2025-09-25 10:00',
    viewsCount: 1960,
    introMarkdown: `## 一、服务网格东西向策略自学习

通过自动观测服务网格调用关系自动推荐最小化微隔离策略，支持灰度验证模式下零业务中断的策略演进发布，有效收缩集群横向移动暴露面 **85%** 以上。`,
  },
  {
    id: 'ew-2024-003',
    title: '面向智能体工具调用链（MCP/Agent）的提示词防注入与沙箱护栏',
    year: '2024',
    competitionName: '2024 · 第十九届“XX杯”全国大学生信息安全竞赛',
    university: '北京大学',
    teamName: '未名安全智库',
    leaderName: '季承宇',
    members: ['季承宇', '谢琳琳', '郭子健'],
    advisors: ['孙晓明 教授'],
    coverImage: makeTechCoverSvg('#818CF8', '#17153B', 'AGENT · GUARDRAIL', '智能体工具调用合规护栏'),
    publishStatus: 'published',
    updatedAt: '2024-10-18 15:30',
    viewsCount: 2910,
    introMarkdown: `## 一、智能体工具调用权限边界治理

针对多工具协同自主智能体在读取外部不可信网页或文档时面临的间接指令越权执行隐患，研发上下文数据平面与指令控制平面分离的双向语义边界护栏，对文件写入、外连请求等高危工具执行严格沙箱参数白名单校验。`,
  },
  {
    id: 'ew-2024-004',
    title: '基于协议状态机模糊测试与语法变异的工业 PLC 健壮性评估平台',
    year: '2024',
    competitionName: '2024 · 第十九届“XX杯”全国大学生信息安全竞赛',
    university: '北京理工大学',
    teamName: '北理工红盾工控队',
    leaderName: '梁家豪',
    members: ['梁家豪', '姚思琪', '高远'],
    advisors: ['韩振宇 教授'],
    coverImage: makeTechCoverSvg('#F59E0B', '#271506', 'ICS · PROTOCOL', '工业控制协议健壮性评估'),
    publishStatus: 'published',
    updatedAt: '2024-10-12 09:40',
    viewsCount: 1850,
    introMarkdown: `## 一、状态机引导协议健壮性测试

面向 Modbus-TCP、S7Comm 及 OPC-UA 等主流工业控制协议，研发基于状态机引导的协议报文合规健壮性测评系统，支持 PLC 运行状态实时监测与测试用例自动极小化归约。`,
  },
  {
    id: 'ew-2024-005',
    title: '基于自主安全内核的多租户靶场容器隔离与低损耗流量镜像系统',
    year: '2024',
    competitionName: '2024 · 第十九届“XX杯”全国大学生信息安全竞赛',
    university: '四川大学',
    teamName: '锦城网安创新队',
    leaderName: '曾子墨',
    members: ['曾子墨', '邓若琳', '蒋文博'],
    advisors: ['周伟 副教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0F172A', 'RANGE · ISOLATION', '高密度网络竞赛靶场隔离底座'),
    publishStatus: 'published',
    updatedAt: '2024-10-08 13:15',
    viewsCount: 1790,
    introMarkdown: `## 一、轻量微虚拟机快速拉起机制

面向高校大型网络安全实战演练与竞赛教学场景，构建轻量级微虚拟机（MicroVM）隔离与全流量无丢包取证镜像底座，单台物理服务器可稳定承载 **400+** 独立演练沙箱并发运行。`,
  },
  {
    id: 'ew-2023-003',
    title: '基于图卷积与权限流分析的 Android 移动端隐私合规自动化检测箱',
    year: '2023',
    competitionName: '2023 · 第十八届“XX杯”网络安全总决赛',
    university: '中山大学',
    teamName: '康乐园移动安全组',
    leaderName: '黄家辉',
    members: ['黄家辉', '林佩瑶', '陈志远'],
    advisors: ['吴明 教授'],
    coverImage: makeTechCoverSvg('#34D399', '#062E25', 'MOBILE · PRIVACY', '移动应用超范围采集与合规检测'),
    publishStatus: 'published',
    updatedAt: '2023-11-05 16:40',
    viewsCount: 2340,
    introMarkdown: `## 一、隐私声明与代码行为一致性核验

依据个人信息保护法与移动应用合规标准，结合静态污点数据流与动态 Hook 校验，自动关联隐私政策声明文本与实际 SDK API 调用时序，精准识别第三方 SDK 静默初始化与超范围信息收集。`,
  },
  {
    id: 'ew-2023-004',
    title: '基于深度流量会话指纹的加密信道异常外连实时阻断系统',
    year: '2023',
    competitionName: '2023 · 第十八届“XX杯”网络安全总决赛',
    university: '天津大学',
    teamName: '北洋守望者战队',
    leaderName: '李思远',
    members: ['李思远', '赵欣怡', '王泽宇'],
    advisors: ['张立 教授'],
    coverImage: makeTechCoverSvg('#60A5FA', '#0A192F', 'TLS · TRAFFIC GUARD', '加密流量指纹识别与应急阻断'),
    publishStatus: 'published',
    updatedAt: '2023-11-01 11:20',
    viewsCount: 2080,
    introMarkdown: `## 一、无解密加密流量异常检测架构

针对企业边界出口 TLS 加密信道中的异常心跳外连行为，无需解密载荷即可依靠握手特征（JA3/JA4）与包长时序实现实时告警隔离，在 **10Gbps** 线速流量环境下保持 **99.2%** 检出率且零合法业务中断。`,
  },
  {
    id: 'ew-2022-001',
    title: '面向校园网算力集群的容器镜像完整性度量与合规准入网关',
    year: '2022',
    competitionName: '2022 · 第十七届“XX杯”高校网络空间防护赛',
    university: '北京航空航天大学',
    teamName: '沙河云盾先锋队',
    leaderName: '徐明远',
    members: ['徐明远', '周雪晴', '孙浩然'],
    advisors: ['李伟 教授'],
    coverImage: reviewPoster2022,
    publishStatus: 'published',
    updatedAt: '2022-11-12 10:00',
    viewsCount: 3180,
    introMarkdown: `## 一、全链路镜像可信签名体系

保障高校科研容器云镜像从开发构建到上线部署全链路的签名完整性与基线合规性，实现基于国密 **SM2/SM3** 的镜像层数字签名与准入秒级核验，阻断未签名或被篡改镜像在节点拉起运行。`,
  },
  {
    id: 'ew-2022-002',
    title: '基于符号执行的高并发 Web 服务逻辑越权与状态绕过审计平台',
    year: '2022',
    competitionName: '2022 · 第十七届“XX杯”高校网络空间防护赛',
    university: '上海交通大学',
    teamName: '交大密院红星队',
    leaderName: '顾承泽',
    members: ['顾承泽', '陆雅琪', '唐宇辰'],
    advisors: ['陈刚 教授'],
    coverImage: makeTechCoverSvg('#38BDF8', '#0D1B2A', 'WEB · LOGIC AUDIT', '业务状态机越权与权限矩阵验证'),
    publishStatus: 'published',
    updatedAt: '2022-11-08 14:50',
    viewsCount: 2670,
    introMarkdown: `## 一、多角色权限矩阵一致性审计

针对复杂多步业务审批与交易接口中隐蔽的状态机跳转越权问题，建立接口权限矩阵自动化审计验证器，自动生成多角色交叉权限对比测试矩阵，通过统一 RBAC 策略声明消除了手工鉴权遗漏隐患。`,
  },
  {
    id: 'ew-2021-001',
    title: '基于轻量级硬件可信根的边缘计算节点启动度量与远程证明方案',
    year: '2021',
    competitionName: '2021 · 第十六届“XX杯”创新实践能力大赛',
    university: '清华大学',
    teamName: '紫荆可信战队',
    leaderName: '魏明宇',
    members: ['魏明宇', '林思远', '叶晨光'],
    advisors: ['王东升 教授'],
    coverImage: reviewPoster2021,
    publishStatus: 'published',
    updatedAt: '2021-11-20 15:00',
    viewsCount: 2980,
    introMarkdown: `## 一、逐级可信度量链构建

针对无人值守边缘网关易遭物理篡改或引导区恶意替换的问题，基于国产可信密码模块实现从 Bootloader 到应用容器的逐级度量证明，端到端启动度量验证额外耗时低于 **0.8 秒**，一旦检测到固件摘要偏移即自动拒绝密钥解封并上报云端告警。`,
  },
];
