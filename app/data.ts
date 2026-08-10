export type RoleId = "pm" | "data";
export type EvidenceStatus = "已核验" | "用户确认" | "人工终检";

export type Story = {
  id: string;
  company: string;
  role: string;
  period: string;
  title: string;
  situation: string;
  action: string;
  result: string;
  safeResult: string;
  roles: RoleId[];
  tags: string[];
  status: EvidenceStatus;
};

export const stories: Story[] = [
  {
    id: "AUM-001",
    company: "AUMOVIO · Continental",
    role: "PM Intern",
    period: "2026.01—2026.03",
    title: "W-HUD 里程碑与跨职能交付",
    situation: "前装项目节点密集，样件、验证、质量和物流存在多重依赖。",
    action: "将 VFF/PVS/BMG 里程碑拆解为交付物、责任人、截止时间和风险项，通过周度 Tracking 协同约 30 人矩阵团队推进 G40/G50/G55 样件。",
    result: "将缺料风险降低 15%，关键样件交付良率达到 95%。",
    safeResult: "形成统一项目状态与升级路径，支持关键样件按节点推进。",
    roles: ["pm", "data"],
    tags: ["里程碑", "跨职能协同", "样件交付", "风险闭环"],
    status: "人工终检",
  },
  {
    id: "AUM-002",
    company: "AUMOVIO · Continental",
    role: "PM Intern",
    period: "2026.01—2026.03",
    title: "PCN/LTB 与物料断点治理",
    situation: "物料变更、停产与长期售后需求并存，过晚决策可能断供，过量终购会形成库存损失。",
    action: "建立 PCN/LTB 与 MLC80 专项台账，统一库存、替代验证、责任人和升级节点，并结合历史消耗与未来 5—10 年 OES 需求参与终购测算。",
    result: "推动采购、研发和生产形成处置方案，规避约 50 万元潜在损失，实现切换期零停线、零呆滞。",
    safeResult: "推动风险可视化和跨部门决策，平衡断供与库存风险。",
    roles: ["pm", "data"],
    tags: ["PCN/LTB", "供应链", "需求测算", "成本风险"],
    status: "人工终检",
  },
  {
    id: "SQ-001",
    company: "适趣 AI 中文",
    role: "数据运营实习生",
    period: "2025.04—2025.09",
    title: "多平台订单链路与指标体系",
    situation: "抖音、视频号和小红书字段与业务规则不同，日报依赖重复清洗和人工匹配。",
    action: "使用 Python/pandas 搭建清洗、字段映射、跨表匹配和多维聚合链路，统一核销、添加、退款等 12 类指标及达人、商品、场次口径。",
    result: "沉淀可复用脚本，将单次报表处理从 3—4 小时压缩至约 20 分钟。",
    safeResult: "沉淀可复用脚本，显著减少重复加工并稳定日报口径。",
    roles: ["data", "pm"],
    tags: ["Python", "pandas", "指标体系", "自动化报表"],
    status: "人工终检",
  },
  {
    id: "SQ-003",
    company: "适趣 AI 中文",
    role: "数据运营实习生",
    period: "2025.04—2025.09",
    title: "异常监测与 A/B 实验",
    situation: "运营指标波动发现滞后，核销链路版本效果缺少统一验证。",
    action: "基于历史均值、标准误与 t 分布构建动态置信区间，并按平台、商品、达人和场次下钻；持续跟踪 V4—V6 两周实验。",
    result: "异常发现从 24 小时缩短至 2 小时；V6 跳转率提升 5.68%，上线后核销添加差缩小 0.8 个百分点。",
    safeResult: "自动输出异常清单，并以统一实验口径支持版本选择与上线复盘。",
    roles: ["data"],
    tags: ["异常归因", "置信区间", "A/B 实验", "产品迭代"],
    status: "人工终检",
  },
  {
    id: "YZ-001",
    company: "一知智能",
    role: "业务运营实习生（AI 方向）",
    period: "2026.06—至今",
    title: "经营数据核对与差异归因",
    situation: "短信成本和绩效数据分散在 Excel 与 BI 中，数量、价格和分组口径不一致。",
    action: "编写核对 SQL，统一供应商映射与月度汇总/明细逻辑，逐户复核 33 个客户并按数量、价格、分组字段定位问题。",
    result: "识别 17 个一致、16 个差异及 4 个取数缺失项，形成可审计问题清单。",
    safeResult: "形成可审计问题清单，为财务复核与口径修正提供依据。",
    roles: ["data", "pm"],
    tags: ["SQL", "经营分析", "数据质量", "根因分析"],
    status: "已核验",
  },
  {
    id: "YZ-004",
    company: "一知智能",
    role: "业务运营实习生（AI 方向）",
    period: "2026.06—至今",
    title: "价格记录与合同流程治理",
    situation: "调价信息散落在邮件中，合同规则变化后流程文档未同步，后续核对难以追溯。",
    action: "将 41 封邮件清洗为 47 条结构化记录，并结合 6 项业务变化重构合同工单 SOP v2.0，明确字段、审批和异常路径。",
    result: "提升价格检索与跨部门执行一致性，为销售、运营和财务协同提供统一依据。",
    safeResult: "形成结构化价格记录与可执行 SOP，增强流程可追溯性。",
    roles: ["data", "pm"],
    tags: ["SOP", "流程优化", "审计留痕", "跨部门协同"],
    status: "用户确认",
  },
];

export const roleProfiles = {
  pm: {
    name: "项目管理 / PMO",
    short: "技术项目管理",
    description: "懂数据与供应链风险的技术项目管理候选人",
    sample:
      "负责项目全生命周期管理，维护主计划和关键里程碑；跟踪时间、质量、成本及供应链风险，维护 Risk/Issue/Action Log；协调研发、测试、质量、采购和物流推进样件交付；熟练使用 Excel 和 PowerPoint，有汽车电子项目经验优先。",
    capabilities: [
      { label: "项目全生命周期", terms: ["全生命周期", "项目计划", "立项", "主计划"], coverage: 1 },
      { label: "里程碑与交付", terms: ["里程碑", "进度", "交付", "样件"], coverage: 1 },
      { label: "风险与问题闭环", terms: ["风险", "issue", "问题闭环", "依赖"], coverage: 1 },
      { label: "跨职能协同", terms: ["跨部门", "跨职能", "沟通协调", "协同"], coverage: 1 },
      { label: "供应链与验证", terms: ["供应链", "采购", "物流", "验证", "pcn", "ltb"], coverage: 1 },
      { label: "数据与汇报", terms: ["excel", "powerpoint", "ppt", "数据分析", "汇报"], coverage: 0.9 },
      { label: "项目系统", terms: ["jira", "confluence", "ms project", "sap"], coverage: 0.35 },
      { label: "客户直接沟通", terms: ["客户沟通", "客户接口", "商务谈判"], coverage: 0.5 },
    ],
  },
  data: {
    name: "数据运营 / 业务运营",
    short: "数据业务运营",
    description: "把数据分析转化为指标、判断、流程和业务动作的复合型运营候选人",
    sample:
      "使用 SQL、Excel、Python 完成数据提取、清洗、关联和质量校验；建立指标体系与日报看板，开展异动归因、漏斗分析和 A/B 实验；输出业务洞察并协同产品、运营和技术推动策略落地。有 BI、自动化和 ToB 经营经验优先。",
    capabilities: [
      { label: "SQL / Excel / Python", terms: ["sql", "excel", "python", "pandas"], coverage: 1 },
      { label: "指标体系与漏斗", terms: ["指标体系", "指标口径", "漏斗", "转化率"], coverage: 1 },
      { label: "异动归因", terms: ["异动", "归因", "异常", "根因"], coverage: 1 },
      { label: "业务洞察与落地", terms: ["业务洞察", "推动落地", "策略", "业务分析"], coverage: 0.9 },
      { label: "A/B 实验", terms: ["a/b", "ab实验", "实验设计", "显著性"], coverage: 1 },
      { label: "BI 看板", terms: ["bi", "tableau", "power bi", "看板"], coverage: 0.6 },
      { label: "数据仓库", terms: ["hive", "spark", "数仓", "数据仓库"], coverage: 0.2 },
      { label: "经营与风险运营", terms: ["经营", "成本", "风险", "合规", "对账"], coverage: 1 },
    ],
  },
} as const;

export const downloads = [
  { title: "面试项目总导航", detail: "三段实习的项目选择、90秒讲法与追问地图", href: `${import.meta.env.BASE_URL}reports/interview-project-master-guide.md`, kind: "面试手册" },
  { title: "AUMOVIO 实习全景报告", detail: "W-HUD量产项目、角色边界、交付物与STAR故事", href: `${import.meta.env.BASE_URL}reports/aumovio-internship-report.md`, kind: "实习报告" },
  { title: "AUMOVIO 项目运营手册", detail: "样件交付与MLC80/PCN/LTB全生命周期", href: `${import.meta.env.BASE_URL}reports/aumovio-project-playbooks.md`, kind: "项目手册" },
  { title: "适趣 AI 实习全景报告", detail: "多平台数据、指标、异常监测与实验复盘", href: `${import.meta.env.BASE_URL}reports/shiqu-ai-internship-report.md`, kind: "实习报告" },
  { title: "适趣 AI 项目运营手册", detail: "数据链路、动态阈值与A/B实验完整运营逻辑", href: `${import.meta.env.BASE_URL}reports/shiqu-ai-project-playbooks.md`, kind: "项目手册" },
  { title: "一知智能实习全景报告", detail: "成本、绩效、价格、合同与应收运营全景", href: `${import.meta.env.BASE_URL}reports/yizhi-intelligence-internship-report.md`, kind: "实习报告" },
  { title: "一知智能项目运营手册", detail: "六个经营运营项目的端到端生命周期", href: `${import.meta.env.BASE_URL}reports/yizhi-intelligence-project-playbooks.md`, kind: "项目手册" },
  { title: "PM / PMO 简历", detail: "Overleaf ZIP · 展开式 STAR", href: `${import.meta.env.BASE_URL}downloads/resume-pm-overleaf.zip`, kind: "简历" },
  { title: "数据 / 业务运营简历", detail: "Overleaf ZIP · 展开式 STAR", href: `${import.meta.env.BASE_URL}downloads/resume-data-ops-overleaf.zip`, kind: "简历" },
  { title: "AUMOVIO 经历知识条目", detail: "结构化证据与岗位标签", href: `${import.meta.env.BASE_URL}downloads/aumovio-entries.yaml`, kind: "知识库" },
  { title: "适趣 AI 经历知识条目", detail: "结构化证据与岗位标签", href: `${import.meta.env.BASE_URL}downloads/shiqu-ai-entries.yaml`, kind: "知识库" },
  { title: "一知智能实习报告", detail: "13 章节完整复盘", href: `${import.meta.env.BASE_URL}downloads/yizhi-report.md`, kind: "报告" },
  { title: "PM 综合 JD", detail: "2026 中厂岗位画像", href: `${import.meta.env.BASE_URL}downloads/jd-pm-2026.md`, kind: "JD" },
  { title: "数据运营综合 JD", detail: "2026 中厂岗位画像", href: `${import.meta.env.BASE_URL}downloads/jd-data-ops-2026.md`, kind: "JD" },
] as const;
