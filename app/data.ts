export type RoleId = "pm" | "data" | "ai" | "risk";
export type EvidenceStatus = "已核验" | "用户确认" | "人工终检";

export type StudyBridgeLink = {
  label: string;
  track: number;
  conceptKey?: string;
  workshopKey?: string;
  topic?: string;
};

export type InterviewTalkTrack = {
  code: string;
  question: string;
  thirtySec: string;
  followUps: string[];
};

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
  learning?: string;
  roles: RoleId[];
  tags: string[];
  status: EvidenceStatus;
  studyLinks?: StudyBridgeLink[];
  talkTrack?: InterviewTalkTrack;
};

export type ProjectExperience = {
  id: string;
  name: string;
  role: string;
  period: string;
  summary: string;
  bullets: string[];
  safeBullets: string[];
  roles: RoleId[];
  tags: string[];
  boundaryNote: string;
};

export const candidateProfile = {
  name: "鲁琨",
  graduationCohort: "2028届秋招（2028.06 预计毕业）",
  positioning: "统计学硕士 × 汽车量产项目管理 × 数据化业务运营",
  tagline: "把数据分析转化为流程、决策与跨职能交付闭环的复合型候选人",
  contactPlaceholder: "138-xxxx-xxxx ｜ lukun.stat@example.com ｜ 上海 / 江浙沪 / 深圳可到岗",
  education: [
    {
      school: "江西财经大学",
      degree: "统计学 · 硕士研究生",
      period: "2025.09 — 2028.06",
      detail: "主修统计推断、实验设计、多元统计分析与业务数据建模；聚焦制造业项目管理与数据化运营方向。",
    },
    {
      school: "安徽工程大学",
      degree: "统计学 · 理学学士",
      period: "2021.09 — 2025.06",
      detail: "GPA 3.6 / 4.0（专业前 10%）｜CET-6（478）、CET-4（528）、全国大学生英语竞赛二等奖",
    },
  ],
  skillMatrix: {
    pm: [
      "项目与供应链协同：里程碑拆解（VFF/PVS/BMG）、跨职能 Risk/Issue/Action Tracking、PCN/LTB 物料断点台账、SOP 流程治理",
      "数据与汇报工具：熟练使用 Excel（透视表/复杂核对/台账建模）、PowerPoint 项目汇报；具备 SQL 与 Python/pandas 数据自动化实践",
      "文档与工作流：熟悉飞书多维表格预警工作流、LaTeX 结构化文档、Git 版本管理；CET-6 英文读写与外企项目文档规范",
    ],
    data: [
      "数据分析与编程：具备 SQL（多表关联/粒度对齐/经营差异核对）、Python（pandas/openpyxl 自动化清洗链路）、Excel 业务实践",
      "统计与指标方法：多平台指标体系构建、漏斗转化分析、基于 t 分布的动态置信区间异常监测、A/B 实验设计与显著性复盘",
      "可视化与综合工具：熟悉 R、SPSS、Tableau 基础可视化及 React/TypeScript 本地化分析原型搭建；CET-6（478）",
    ],
    ai: [
      "数据产品与 AI 应用：具备从业务痛点拆解、字段字典定义、交互原型（React/Next.js/TypeScript/SheetJS）到 UAT 验收的落地实践",
      "实验与自动化工作流：A/B 实验评估、Python 多格式自动化报告链路（Excel/HTML/PDF/EML）、飞书多维表格规则预警闭环",
      "AI 辅助增效：熟悉 Claude Code、Codex、DeepSeek 等辅助数据处理、脚本原型构建与非结构化信息清洗（不虚构底层算法研发）",
    ],
    risk: [
      "对账审计与异常识别：具备 SQL 多源账实核对（Excel vs BI 逐户归因）、t 分布动态置信区间监控、0–100 多维风险评分归一实践",
      "流程合规与规则分层：非结构化邮件调价清洗留痕、合同工单 SOP v2.0 异常路径定义、应收与履约风险分级跟踪",
      "统计建模工具：熟悉 SQL、Python（pandas/统计检验）、R、SPSS、Excel 台账治理与可追溯审计留痕设计",
    ],
  } as Record<RoleId, string[]>,
};

export const stories: Story[] = [
  {
    id: "AUM-001",
    company: "AUMOVIO · Continental（原大陆集团汽车子集团）",
    role: "PM Intern（项目管理实习生）",
    period: "2026.01 — 2026.03",
    title: "W-HUD 里程碑与跨职能交付",
    situation: "大众 MQB@CEA 前装 W-HUD 量产项目节点密集，样件、验证、质量和物流存在多重跨部门依赖。",
    action: "将 VFF/PVS/BMG 里程碑拆解为交付物、责任人、截止时间和风险项，通过周度 Tracking 协同约 30 人矩阵团队推进 G40/G50/G55 样件闭环。",
    result: "将缺料风险降低 15%，关键样件交付良率达到 95%。",
    safeResult: "形成统一项目状态单一事实源与升级路径，支持关键样件按量产节点稳步推进。",
    roles: ["pm", "ai", "data", "risk"],
    tags: ["里程碑", "跨职能协同", "样件交付", "风险闭环", "汽车Tier1"],
    status: "人工终检",
    studyLinks: [
      { label: "研习：PM、BD 与新品导入", track: 3, conceptKey: "3-24", topic: "试产与工程验证" },
      { label: "实训：从工业询价到试产移交", track: 3, workshopKey: "launch" },
    ],
    talkTrack: {
      code: "S4",
      question: "你在汽车前装量产项目中具体负责什么？价值在哪里？",
      thirtySec:
        "我以 PM 实习生参与大众 MQB@CEA W-HUD 项目，围绕 VFF、PVS、BMG 节点维护跨职能 Tracking，统一问题、责任人、计划时间和状态；例会前汇总变化、会中推动确认、会后跟进逾期和升级项。核心价值是让约 30 人矩阵团队对齐同一套事实源，而非越界替代各职能做技术拍板。",
      followUps: ["VFF/PVS/BMG 各节点含义？", "逾期的定义与升级标准是什么？", "遇到跨部门责任人不更新进度怎么推进？"],
    },
  },
  {
    id: "AUM-002",
    company: "AUMOVIO · Continental（原大陆集团汽车子集团）",
    role: "PM Intern（项目管理实习生）",
    period: "2026.01 — 2026.03",
    title: "PCN/LTB 与物料断点治理",
    situation: "物料变更、停产（PCN/LTB）与长期售后需求并存，过晚决策可能断供停线，过量终购则会形成呆滞库存损失。",
    action: "建立 PCN/LTB 与 MLC80 专项台账，统一在库、替代料验证、责任人和升级节点，并结合历史消耗与未来 5—10 年 OES 需求参与终购测算。",
    result: "推动采购、研发和生产形成处置方案，规避约 50 万元潜在损失，实现切换期零停线、零呆滞。",
    safeResult: "推动物料风险可视化和跨部门协同决策，有效平衡断供停线与呆滞库存风险。",
    roles: ["pm", "risk", "data"],
    tags: ["PCN/LTB", "供应链", "需求测算", "成本风险", "BOM齐套"],
    status: "人工终检",
    studyLinks: [
      { label: "研习：BOM 与物料齐套", track: 3, conceptKey: "3-2", topic: "BOM 与物料齐套" },
      { label: "实训：关键件晚交两天齐套排产", track: 3, workshopKey: "supply" },
    ],
    talkTrack: {
      code: "S5",
      question: "维护一个物料台账，为什么能体现项目管理能力？",
      thirtySec:
        "物料断点风险原先分散在采购、研发、物流不同接口，更新口径不一。我把物料号、风险节点、库存/需求状态、验证进展、责任人和下一步动作收敛进统一 Tracking，并按固定节奏核对升级；台账的价值不是记账，而是建立单一事实源和责任闭环。",
      followUps: ["台账核心字段怎么设计？", "在库和可用库存怎么区分（待检/锁定）？", "终购测算考虑了哪些变量？"],
    },
  },
  {
    id: "SQ-001",
    company: "适趣 AI 中文",
    role: "数据运营实习生",
    period: "2025.04 — 2025.09",
    title: "多平台订单链路与指标体系",
    situation: "抖音、视频号和小红书导出字段与退款/核销规则各异，日常报表依赖手工重复清洗与跨表匹配。",
    action: "使用 Python/pandas 搭建数据清洗、字段映射、唯一键去重匹配和多维聚合链路，统一核销、加群、退款等 12 类以上核心运营指标及达人、商品、场次口径。",
    result: "沉淀可复用自动化脚本，将单次报表加工耗时从 3—4 小时压缩至约 20 分钟。",
    safeResult: "沉淀可复用数据处理脚本，显著减少手工重复加工并稳定多平台日报与周报口径。",
    roles: ["data", "ai", "pm", "risk"],
    tags: ["Python", "pandas", "指标体系", "自动化报表", "口径对齐"],
    status: "人工终检",
    studyLinks: [
      { label: "研习：指标定义与分子分母口径", track: 0, conceptKey: "0-1", topic: "退款率与渠道结构" },
      { label: "实训：收银台漏斗与对账排查", track: 0, workshopKey: "checkout" },
    ],
    talkTrack: {
      code: "S1",
      question: "你搭建的数据 Pipeline 具体解决了什么业务痛点？",
      thirtySec:
        "原先抖音、视频号、小红书的订单、社群和直播数据字段不一，人工拼表耗时长且易串口径。我用 Python/pandas 完成字段映射、主键去重和多维聚合，统一核销、加群、退款等 12 类以上指标口径，把零散导出变成可复用日报链路。核心体会是先对齐主键和业务口径，再写自动化代码。",
      followUps: ["跨平台唯一键怎么构造？", "一单多退或跨天退款怎么处理观察窗？", "如何校验脚本输出没有重复计数？"],
    },
  },
  {
    id: "SQ-003",
    company: "适趣 AI 中文",
    role: "数据运营实习生",
    period: "2025.04 — 2025.09",
    title: "动态置信区间异常监测与 A/B 实验",
    situation: "人工巡检导致运营指标波动发现滞后，且核销承接链路多个迭代版本缺少统一实验评估口径。",
    action: "基于历史均值、标准误与 t 分布临界值构建动态置信区间监测模型，支持按平台、商品、达人和场次下钻归因；持续跟踪 V4—V6 两周版本实验与护栏指标。",
    result: "异常识别时效从 24 小时缩短至 2 小时；V6 跳转率提升 5.68%，全量上线后核销添加差缩小 0.8 个百分点。",
    safeResult: "自动输出越界异常清单辅助快速下钻归因，并以统一统计实验口径支撑版本择优与上线复盘。",
    roles: ["data", "ai", "risk"],
    tags: ["异常归因", "置信区间", "A/B 实验", "产品迭代", "统计检验"],
    status: "人工终检",
    studyLinks: [
      { label: "研习：实验设计与因果判断", track: 0, conceptKey: "0-13", topic: "优惠促销与因果判断" },
      { label: "实训：门店发券增量与盈亏复盘", track: 0, workshopKey: "coupon" },
    ],
    talkTrack: {
      code: "S2 / S3",
      question: "为什么用 t 分布动态置信区间代替固定阈值？A/B 实验怎么判断上线？",
      thirtySec:
        "不同渠道转化率基线和样本波动差异大，固定阈值极易漏报或误报。我基于滑动历史窗口均值、标准误和 t 分布生成动态上下界，自动筛出越界日指标并按渠道/达人下钻。A/B 实验上坚持分组互斥、同期运行，同时核验主指标统计显著性与退款等护栏指标不恶化。",
      followUps: ["小样本或节假日季节性怎么防误报？", "t 分布与正态近似如何取舍？", "5.68% 是相对提升还是绝对百分点？"],
    },
  },
  {
    id: "YZ-001",
    company: "一知智能",
    role: "业务运营实习生（AI 方向）",
    period: "2026.06 — 至今",
    title: "经营数据 SQL 核对与差异归因",
    situation: "ToB AI 外呼与短信业务的成本及绩效数据分散在离线 Excel 与 BI 看板中，数量、单价和分组口径存在不一致。",
    action: "编写核对 SQL 统一客户与月份粒度、供应商映射与汇总明细逻辑，逐户复核 33 个客户并按数量差异、价格差异、分组字段缺失三类定位根因。",
    result: "精准识别 17 个完全一致、16 个差异项及 4 个分组字段为空导致的取数缺失项，形成可审计修复清单。",
    safeResult: "输出可分派、可审计的差异归因清单，为财务复核与 BI 取数口径修正提供明确依据。",
    roles: ["data", "risk", "pm", "ai"],
    tags: ["SQL", "经营分析", "数据质量", "根因分析", "对账审计"],
    status: "已核验",
    studyLinks: [
      { label: "研习：多表连接与粒度核对", track: 0, conceptKey: "0-2", topic: "留存 SQL 与观察边界" },
      { label: "研习：跨部门对齐数据分歧", track: 4, conceptKey: "4-6", topic: "汇报风险与坏消息" },
    ],
    talkTrack: {
      code: "S6",
      question: "当业务 Excel 和 BI 看板数字对不上时，你如何快速定位？",
      thirtySec:
        "先锁死客户×月份统一粒度，再写 SQL 将 33 个客户的 Excel 与 BI 明细逐户比对：查出 17 个一致、16 个有差异、另有 4 个因分组字段为空漏取数。我把差异进一步拆成数量、单价、分组映射三类，把笼统的“数不对”变成研发和财务能直接认领的修复单。",
      followUps: ["多表 JOIN 时如何防止一对多膨胀？", "空值与未匹配记录为什么要用 LEFT/FULL JOIN 保留？", "后续如何防止同类口径漂移复发？"],
    },
  },
  {
    id: "YZ-004",
    company: "一知智能",
    role: "业务运营实习生（AI 方向）",
    period: "2026.06 — 至今",
    title: "非结构化调价治理与合同 SOP 重构",
    situation: "客户调价信息散落在往来邮件正文与附件中，且合同规则调整后流程文档未同步，导致跨部门执行与财务核对难以追溯。",
    action: "定义客户、线路/短信单价、申请与生效时间、来源邮件等标准字段，将 41 封邮件清洗为 47 条可溯源记录；结合 6 项业务变化重构合同工单 SOP v2.0，明确字段、审批流与异常升级路径。",
    result: "显著提升价格检索效率与销售、运营、财务三方执行一致性，建立可审计流程留痕。",
    safeResult: "形成结构化价格台账与可执行 SOP v2.0，增强跨部门协同与价格核对可追溯性。",
    roles: ["pm", "risk", "ai", "data"],
    tags: ["SOP", "流程优化", "审计留痕", "跨部门协同", "ToB运营"],
    status: "用户确认",
    studyLinks: [
      { label: "研习：交接确认与边界对齐", track: 4, conceptKey: "4-9", topic: "交接与责任确认" },
      { label: "实训：多任务冲突与风险交接", track: 4, workshopKey: "handover" },
    ],
    talkTrack: {
      code: "S7",
      question: "你如何把杂乱的非结构化业务信息转化成组织可复用的流程？",
      thirtySec:
        "调价信息散在邮件里没法直接对账。我先设计包含生效时间、申请时间和原邮件锚点的标准字段，把 41 封邮件清洗成 47 条结构化记录（处理了一封多条与时间覆盖冲突），再同步把 6 项新规写进合同工单 SOP v2.0，让字段标准化和审计可追溯一次到位。",
      followUps: ["一封邮件含多条调价或生效期冲突怎么定规则？", "SOP 写完后怎么确保销售和运营真按新流程走？"],
    },
  },
  {
    id: "APPEN-001",
    company: "Appen（澳鹏）",
    role: "OPS / Project Assistant（AI 数据项目运营助理）",
    period: "2026.07 — 2026.08",
    title: "多源 AI 人才数据治理与统一底表",
    situation: "大模型评测与采集业务的 Survey、Release、Occupied 等多源表格分散，账号、语种和占用状态口径不一，制约资源排期与周报分析。",
    action: "使用 Python、openpyxl 设计标准化账号主键，完成跨表字段映射、主键去重、多语种合并与异常队列输出，并通过版本快照保留每次清洗轨迹。",
    result: "沉淀约 2,800+ 条人才资源快照，构建支撑多语种资源筛选、状态统计和周报复用的统一数据底表。",
    safeResult: "形成可复用的人才资源统一底表，为资源排期筛选、状态统计和周报分析提供一致口径。",
    learning: "将一次性表格整理升级为主键规范、字段字典、异常队列和版本快照组成的数据治理闭环。",
    roles: ["data", "ai", "pm", "risk"],
    tags: ["Python", "openpyxl", "多源数据治理", "主键去重", "AI数据运营"],
    status: "用户确认",
    studyLinks: [
      { label: "研习：供给分层与资源匹配", track: 0, conceptKey: "0-16", topic: "商家成长与分层运营" },
    ],
  },
  {
    id: "APPEN-002",
    company: "Appen（澳鹏）",
    role: "OPS / Project Assistant（AI 数据项目运营助理）",
    period: "2026.07 — 2026.08",
    title: "Survey Pool 隐私优先可视化数据产品",
    situation: "人才画像依赖大型离线表格，PM 难以按地域、语种、工时与项目经验秒级组合筛选，且人员明细按合规要求不宜上传外部公网服务器。",
    action: "基于 React、Next.js、TypeScript 与 SheetJS 独立搭建纯浏览器端分析工具，实现本地 Excel/CSV 解析、表头自动识别、16 个维度动态交叉筛选及图表—明细联动导出。",
    result: "将静态表格升级为可交互、可导出的本地化数据产品原型，在零数据外传前提下大幅缩短项目组选人耗时。",
    safeResult: "交付浏览器本地运行的人才画像分析原型，支持多维筛选、可视化联动与隐私合规导出。",
    learning: "打通从业务痛点访谈、字段字典定义，到前端原型构建、UAT 测试用例与验收边界的数据产品化全链路。",
    roles: ["ai", "data", "pm"],
    tags: ["数据产品化", "React/Next.js", "TypeScript", "SheetJS", "UAT验收"],
    status: "用户确认",
    studyLinks: [
      { label: "研习：企业客户需求与概念验证", track: 2, conceptKey: "2-6", topic: "概念验证与演示验收" },
      { label: "实训：经营看板需求对齐与可签收验收", track: 2, workshopKey: "presales" },
    ],
  },
  {
    id: "APPEN-003",
    company: "Appen（澳鹏）",
    role: "OPS / Project Assistant（AI 数据项目运营助理）",
    period: "2026.07 — 2026.08",
    title: "自动化双语周报与多格式交付链路",
    situation: "人才池周报需每周重复执行指标聚合、制图、中英文业务解读和邮件排版，人工步骤繁琐且多方需要的交付格式不一。",
    action: "串联数据导入、标准化、7 大核心维度聚合、Canvas 图表渲染与双语解读模板，支持一键导出 Excel、CSV、HTML、PDF 及内嵌图表的 EML 邮件草稿文件。",
    result: "建立零手工排版的标准化周报生成管线，覆盖项目组汇报、存档与邮件发送前复核全场景。",
    safeResult: "实现图表、明细与中英文解读的一体化多格式周报导出，显著减少重复制图与手工排版。",
    learning: "严守工程验收边界：准确区分“自动生成带图 EML 邮件文件供人工审阅发送”与“后台无人值守群发”。",
    roles: ["ai", "data", "pm"],
    tags: ["报告自动化", "指标聚合", "多格式导出", "双语交付", "效率工程"],
    status: "用户确认",
  },
  {
    id: "APPEN-004",
    company: "Appen（澳鹏）",
    role: "OPS / Project Assistant（AI 数据项目运营助理）",
    period: "2026.07 — 2026.08",
    title: "跨语种项目映射与飞书多维表格异常预警闭环",
    situation: "跨语种 AI 数据项目的人员、账号与工时关系复杂易错配；日常执行与质量异常缺少统一触发、分派、回写与防重提醒机制。",
    action: "基于“PM + Project + Language/Country”组合键梳理 1,768 行项目清单，建立项目—语种—PM/PA—账号映射台账；设计飞书多维表格预警原型，串联规则判定、异常分级、责任人通知、处理状态回写与冷却防重逻辑。",
    result: "沉淀可复核的 1,768 行项目映射主表与闭环预警工作流原型，支撑权限精确配置与异常跟踪。",
    safeResult: "建立项目关系映射底表与飞书异常预警闭环原型，支撑资源调度、权限管理与问题追踪。",
    learning: "运营自动化的本质不是发告警消息，而是“触发规则 → 责任到人 → 状态回写 → SLA 复盘”的管理闭环。",
    roles: ["pm", "ai", "risk", "data"],
    tags: ["运营自动化", "飞书多维表格", "组合键治理", "异常预警", "流程闭环"],
    status: "用户确认",
    studyLinks: [
      { label: "研习：客户故障分诊与状态同步", track: 2, conceptKey: "2-18", topic: "客户故障与优先级" },
      { label: "实训：月末报表故障应急与闭环", track: 2, workshopKey: "support" },
    ],
  },
];

export const projectExperiences: ProjectExperience[] = [
  {
    id: "PROJ-001",
    name: "智能座舱多源用户评论风险评分与召回验证研究",
    role: "核心建模与分析负责人（项目经历）",
    period: "2025.10 — 2026.01",
    summary: "针对智能座舱多渠道用户反馈分散、主观性强的问题，构建从文本清洗到量化风险排序的预警分析链路。",
    bullets: [
      "采集并清洗多平台车型智能座舱用户评论数据，结合故障严重度、提及频次、安全关联度与情感极性提取多维结构化特征。",
      "设计并归一化 0—100 分车型/模块风险评分指标，联动历史公开召回与质量通告记录进行回溯验证，评估高风险阈值下的预警命中表现。",
    ],
    safeBullets: [
      "完成智能座舱多源用户评论文本清洗与多维风险特征提取，构建 0—100 归一化风险评分用于模块问题优先级排序。",
      "结合公开质量与召回记录开展回溯对照分析，验证文本信号向结构化质量预警指标转化的可行性。",
    ],
    roles: ["risk", "data", "ai", "pm"],
    tags: ["Python", "特征工程", "0-100风险评分", "回溯验证", "汽车数字化"],
    boundaryNote: "面试边界说明（S8）：该项目核心价值是将分散非结构化信号转化为可排序风险指标并做回溯验证，方法论可迁移至风控/质量预警，但不直接等同于金融信贷信用评分卡。",
  },
  {
    id: "PROJ-002",
    name: "统计建模与多维业务决策仿真实践（数学建模 / 本地化工具链）",
    role: "统计建模与工具开发（项目经历）",
    period: "2024.09 — 2026.11",
    summary: "结合统计学专业方法与前端本地化工程，将抽样估计、置信区间检验与结构化决策树应用于业务诊断。",
    bullets: [
      "运用 R / Python 完成多元回归、假设检验与时间序列波动分析，建立包含样本量下限、季节性剔除与异常值敏感性检验的标准分析模板。",
      "基于 React + TypeScript 构建纯浏览器本地解析与规则评分工具链（支持 PDF/DOCX/Excel 本地结构化提取与多维匹配度评估），实现隐私零外传下的高效复盘。",
    ],
    safeBullets: [
      "运用 Python / R 开展回归分析、假设检验与置信区间估计，沉淀标准化统计检验与敏感性分析脚本。",
      "结合 React 与 TypeScript 构建浏览器本地文档解析与规则评估工具，支撑结构化数据归档与多维匹配分析。",
    ],
    roles: ["data", "ai", "risk", "pm"],
    tags: ["统计建模", "假设检验", "R/Python", "React/TypeScript", "本地化工具"],
    boundaryNote: "保持“项目经历”与“实习经历”严格分栏，按目标岗位相关性取舍展示。",
  },
];

export const roleProfiles: Record<
  RoleId,
  {
    name: string;
    short: string;
    badge: string;
    description: string;
    primaryStudyTracks: number[];
    sample: string;
    capabilities: {
      label: string;
      terms: string[];
      coverage: number;
      studyBridge?: StudyBridgeLink;
    }[];
  }
> = {
  pm: {
    name: "项目管理 / PMO / 供应链",
    short: "汽车Tier1 · 硬件制造 · PMO",
    badge: "秋招主攻 A",
    description: "懂数据治理与物料风险的量产项目管理 / PMO 候选人（AUMOVIO + Appen + 一知 SOP）",
    primaryStudyTracks: [3, 4],
    sample:
      "负责汽车电子或智能硬件项目全生命周期管理，维护主计划和 VFF/PVS/BMG 关键里程碑；跟踪时间、质量、成本及供应链物料风险（PCN/LTB/齐套），维护 Risk/Issue/Action Log；协调研发、测试、质量、采购和工厂推进样件与试产交付；熟练使用 Excel、PPT，具备数据分析或自动化台账经验优先。",
    capabilities: [
      { label: "项目全生命周期", terms: ["全生命周期", "项目计划", "立项", "主计划", "npi", "导入"], coverage: 1, studyBridge: { label: "新品导入与试产移交", track: 3, workshopKey: "launch" } },
      { label: "里程碑与交付", terms: ["里程碑", "进度", "交付", "样件", "vff", "pvs", "节点"], coverage: 1, studyBridge: { label: "试产与工程验证节点", track: 3, conceptKey: "3-24" } },
      { label: "风险与问题闭环", terms: ["风险", "issue", "问题闭环", "依赖", "台账", "升级"], coverage: 1, studyBridge: { label: "风险通报与优先级对齐", track: 4, workshopKey: "handover" } },
      { label: "跨职能矩阵协同", terms: ["跨部门", "跨职能", "沟通协调", "协同", "矩阵"], coverage: 1, studyBridge: { label: "跨部门冲突与责任确认", track: 4, conceptKey: "4-9" } },
      { label: "供应链与物料齐套", terms: ["供应链", "采购", "物流", "验证", "pcn", "ltb", "齐套", "bom"], coverage: 1, studyBridge: { label: "关键件缺料与齐套排产", track: 3, workshopKey: "supply" } },
      { label: "数据化台账与汇报", terms: ["excel", "powerpoint", "ppt", "数据分析", "汇报", "飞书"], coverage: 0.95, studyBridge: { label: "同口径报价与敏感性分析", track: 3, workshopKey: "sourcing" } },
      { label: "专用项目系统(Jira/SAP)", terms: ["jira", "confluence", "ms project", "sap", "erp"], coverage: 0.4, studyBridge: { label: "BOM 与工单系统追溯逻辑", track: 3, conceptKey: "3-2" } },
      { label: "客户接口与商务澄清", terms: ["客户沟通", "客户接口", "商务谈判", "定点", "询价"], coverage: 0.6, studyBridge: { label: "客户需求转可验收规格", track: 3, conceptKey: "3-25" } },
    ],
  },
  data: {
    name: "数据运营 / 数据分析",
    short: "互联网平台 · 增长 · 商业分析",
    badge: "秋招主攻 B",
    description: "把 SQL/Python 与统计检验转化为指标、归因与业务落地动作的复合型数据候选人",
    primaryStudyTracks: [0, 4],
    sample:
      "使用 SQL、Excel、Python 完成多源数据提取、清洗、关联和质量核对；搭建业务指标体系与自动化日报周报，开展漏斗转化诊断、异动归因和 A/B 实验评估；输出可执行业务洞察并协同产品、运营和技术推动策略落地。统计学相关专业、有 BI 看板或数仓经验优先。",
    capabilities: [
      { label: "SQL / Python / Excel", terms: ["sql", "excel", "python", "pandas", "清洗"], coverage: 1, studyBridge: { label: "多表关联与留存 SQL 边界", track: 0, conceptKey: "0-2" } },
      { label: "指标体系与漏斗诊断", terms: ["指标体系", "指标口径", "漏斗", "转化率", "留存"], coverage: 1, studyBridge: { label: "收银台转化下跌诊断实训", track: 0, workshopKey: "checkout" } },
      { label: "异动归因与动态监控", terms: ["异动", "归因", "异常", "根因", "波动", "监控"], coverage: 1, studyBridge: { label: "渠道结构与辛普森悖论拆解", track: 0, conceptKey: "0-14" } },
      { label: "A/B 实验与因果评估", terms: ["a/b", "ab实验", "实验设计", "显著性", "假设检验", "因果"], coverage: 0.9, studyBridge: { label: "门店发券增量与 ROI 复盘", track: 0, workshopKey: "coupon" } },
      { label: "业务洞察与跨团队落地", terms: ["业务洞察", "推动落地", "策略", "业务分析", "复盘"], coverage: 0.92, studyBridge: { label: "分层运营与经营净贡献", track: 0, conceptKey: "0-12" } },
      { label: "经营对账与数据治理", terms: ["经营", "成本", "对账", "数据质量", "主键", "底表"], coverage: 1, studyBridge: { label: "订单与退款粒度对齐", track: 0, conceptKey: "0-1" } },
      { label: "BI 商业看板(Tableau/PBI)", terms: ["bi", "tableau", "power bi", "看板", "可视化"], coverage: 0.65, studyBridge: { label: "经营大屏口径签收与验收", track: 2, workshopKey: "presales" } },
      { label: "大数据数仓(Hive/Spark)", terms: ["hive", "spark", "数仓", "数据仓库", "etl"], coverage: 0.25, studyBridge: { label: "事件日志与跨端埋点对账", track: 0, conceptKey: "0-4" } },
    ],
  },
  ai: {
    name: "AI 应用 / 数据产品运营",
    short: "大模型ToB · 数据产品 · 效率工作流",
    badge: "差异化高潜",
    description: "兼具 AI 数据治理（Appen）、ToB AI 运营（一知）与前端数据原型落地能力的产品运营候选人",
    primaryStudyTracks: [0, 2, 4],
    sample:
      "负责 AI 应用或数据产品的需求调研、指标设计、评测数据集治理与运营闭环；推进业务场景 POC 验证、UAT 验收与 SOP 标准化；能使用 SQL/Python 及 AI 工具链快速搭建原型或自动化分析流程，协同产研与交付团队提升客户采用率与运营效率。",
    capabilities: [
      { label: "数据产品原型与可视化", terms: ["数据产品", "原型", "可视化", "前端", "工具", "看板"], coverage: 0.95, studyBridge: { label: "BI/数据产品 POC 与签收实训", track: 2, workshopKey: "presales" } },
      { label: "AI 数据集与多源底表治理", terms: ["数据集", "标注", "评测", "语种", "数据治理", "清洗", "ai"], coverage: 1, studyBridge: { label: "多源表格主键与口径治理", track: 0, conceptKey: "0-1" } },
      { label: "自动化工作流与预警闭环", terms: ["自动化", "飞书", "多维表格", "预警", "工作流", "效率"], coverage: 1, studyBridge: { label: "故障分诊与状态闭环实训", track: 2, workshopKey: "support" } },
      { label: "A/B 实验与迭代评估", terms: ["实验", "a/b", "迭代", "转化", "评估", "指标"], coverage: 0.9, studyBridge: { label: "实验设计与准实验评估", track: 0, conceptKey: "0-13" } },
      { label: "需求访谈与 UAT 验收", terms: ["需求", "访谈", "uat", "验收", "poc", "客户"], coverage: 0.85, studyBridge: { label: "使用人访谈与验收用例", track: 2, conceptKey: "2-13" } },
      { label: "ToB 流程与 SOP 标准化", terms: ["sop", "流程", "tob", "交付", "工单", "规则"], coverage: 0.95, studyBridge: { label: "跨团队交接与回执确认", track: 4, workshopKey: "handover" } },
      { label: "商业化 PRD 与竞品规划", terms: ["prd", "竞品", "路线图", "商业化", "定价"], coverage: 0.55, studyBridge: { label: "方案边界与竞争报价澄清", track: 2, conceptKey: "2-8" } },
      { label: "大模型微调/底层算法", terms: ["微调", "pytorch", "训练", "算法研发", "rag底层"], coverage: 0.2, studyBridge: { label: "聚焦应用层评测与数据闭环", track: 0, conceptKey: "0-13" } },
    ],
  },
  risk: {
    name: "经营分析 / 风控策略运营",
    short: "金融科技 · ToB经营 · 国企数科",
    badge: "稳健高匹配",
    description: "擅长 SQL 账实核对、统计置信区间异常检测、多维风险评分与合规 SOP 留痕的策略运营候选人",
    primaryStudyTracks: [0, 4, 1],
    sample:
      "负责经营数据核对、成本毛利归因、风险规则监控与策略迭代；使用 SQL、Python 构建异常预警指标与风险分层规则，跟踪应收、退款或履约异常并形成审计留痕；协同财务、销售与产研完善业务流程 SOP。统计学、数学相关专业优先。",
    capabilities: [
      { label: "SQL 账实核对与差异归因", terms: ["对账", "核对", "sql", "差异", "归因", "成本", "绩效"], coverage: 1, studyBridge: { label: "订单流水对账与异常样本边界", track: 0, conceptKey: "0-2" } },
      { label: "统计异常检测(置信区间)", terms: ["异常", "监控", "预警", "统计", "置信区间", "阈值"], coverage: 1, studyBridge: { label: "实验与波动因果辨析", track: 0, conceptKey: "0-3" } },
      { label: "风险特征与评分分层", terms: ["风控", "风险", "评分", "分层", "规则", "回溯"], coverage: 0.85, studyBridge: { label: "分层策略与停止损失条件", track: 0, conceptKey: "0-19" } },
      { label: "价格/合同合规与审计留痕", terms: ["合规", "审计", "合同", "价格", "sop", "流程", "留痕"], coverage: 0.95, studyBridge: { label: "客诉危机与受控工单留痕", track: 4, workshopKey: "complaint" } },
      { label: "经营指标(收入/毛利/退款)", terms: ["经营", "毛利", "退款", "应收", "roi", "净贡献"], coverage: 0.92, studyBridge: { label: "促销盈亏线与净贡献测算", track: 0, workshopKey: "coupon" } },
      { label: "严谨统计推断背景", terms: ["统计学", "假设检验", "回归", "抽样", "概率"], coverage: 1, studyBridge: { label: "统计异常值核实与总体推断边界", track: 1, workshopKey: "fieldwork" } },
      { label: "信贷评分卡/逾期催收模型", terms: ["信贷", "评分卡", "woe", "iv", "坏账", "催收"], coverage: 0.4, studyBridge: { label: "方法迁移说明与业务口径核实", track: 0, conceptKey: "0-12" } },
    ],
  },
};

export const downloads = [
  { title: "面试项目总导航", detail: "四段实习与核心项目的选材矩阵、90 秒讲法与深挖追问地图", href: `${import.meta.env.BASE_URL}reports/interview-project-master-guide.md`, kind: "面试手册" },
  { title: "AUMOVIO 实习全景报告", detail: "W-HUD 量产项目、角色边界、交付物与 STAR 故事", href: `${import.meta.env.BASE_URL}reports/aumovio-internship-report.md`, kind: "实习报告" },
  { title: "AUMOVIO 项目运营手册", detail: "样件交付与 MLC80 / PCN / LTB 物料治理全生命周期", href: `${import.meta.env.BASE_URL}reports/aumovio-project-playbooks.md`, kind: "项目手册" },
  { title: "适趣 AI 实习全景报告", detail: "多平台订单数据链路、指标体系、动态置信区间与实验复盘", href: `${import.meta.env.BASE_URL}reports/shiqu-ai-internship-report.md`, kind: "实习报告" },
  { title: "适趣 AI 项目运营手册", detail: "数据清洗 Pipeline、动态阈值与 A/B 实验完整运营逻辑", href: `${import.meta.env.BASE_URL}reports/shiqu-ai-project-playbooks.md`, kind: "项目手册" },
  { title: "一知智能实习全景报告", detail: "SQL 成本绩效对账、调价结构化、合同 SOP 与应收运营全景", href: `${import.meta.env.BASE_URL}reports/yizhi-intelligence-internship-report.md`, kind: "实习报告" },
  { title: "一知智能项目运营手册", detail: "六个 ToB 经营运营项目的端到端生命周期", href: `${import.meta.env.BASE_URL}reports/yizhi-intelligence-project-playbooks.md`, kind: "项目手册" },
  { title: "PM / PMO 定制简历包", detail: "Overleaf LaTeX ZIP · 制造业/汽车项目管理展开式 STAR", href: `${import.meta.env.BASE_URL}downloads/resume-pm-overleaf.zip`, kind: "简历源码" },
  { title: "数据 / 业务运营定制简历包", detail: "Overleaf LaTeX ZIP · 数据运营/商业分析展开式 STAR", href: `${import.meta.env.BASE_URL}downloads/resume-data-ops-overleaf.zip`, kind: "简历源码" },
  { title: "AUMOVIO 结构化经历条目", detail: "YAML 证据台账与岗位能力映射标签", href: `${import.meta.env.BASE_URL}downloads/aumovio-entries.yaml`, kind: "知识库" },
  { title: "适趣 AI 结构化经历条目", detail: "YAML 证据台账与岗位能力映射标签", href: `${import.meta.env.BASE_URL}downloads/shiqu-ai-entries.yaml`, kind: "知识库" },
  { title: "一知智能 13 章深度复盘", detail: "完整业务背景、SQL 对账逻辑与 SOP v2.0 细节", href: `${import.meta.env.BASE_URL}downloads/yizhi-report.md`, kind: "深度报告" },
  { title: "PM 市场综合 JD 画像", detail: "制造业与科技中大厂项目经理岗位合成基准", href: `${import.meta.env.BASE_URL}downloads/jd-pm-2026.md`, kind: "岗位画像" },
  { title: "数据运营市场综合 JD 画像", detail: "互联网与 AI 企业数据/业务运营合成基准", href: `${import.meta.env.BASE_URL}downloads/jd-data-ops-2026.md`, kind: "岗位画像" },
] as const;

export const openSourceBenchmarks = [
  {
    name: "Reactive-Resume",
    repo: "https://github.com/AmruthPillai/Reactive-Resume",
    stars: "46.7k+ ★",
    borrowed: "借鉴其「左控右显」实时一页式 A4 简历预览、严格栏目隔离（实习/项目分栏）与投递状态集中管理。",
  },
  {
    name: "Resume-Matcher",
    repo: "https://github.com/srbhr/Resume-Matcher",
    stars: "29.6k+ ★",
    borrowed: "借鉴其本地隐私优先的确定性 JD 关键词覆盖度评分、硬性/加分项拆解，并升级为「缺口一键跳研习室补强」。",
  },
  {
    name: "developer-roadmap (roadmap.sh)",
    repo: "https://github.com/kamranahmedse/developer-roadmap",
    stars: "310k+ ★",
    borrowed: "借鉴其按目标角色分层的模块化技能路线图、互动知识图谱节点状态标记与三题快速摸底免修机制。",
  },
  {
    name: "ts-fsrs (Open Spaced Repetition)",
    repo: "https://github.com/open-spaced-repetition/ts-fsrs",
    stars: "FSRS 算法生态",
    borrowed: "借鉴现代间隔重复四档记忆反馈（1d 重练 / 3d 巩固 / 7d 熟练 / 14d 掌握），让 2,222 道高频情景题形成秋招肌肉记忆。",
  },
  {
    name: "magic-resume",
    repo: "https://github.com/JOYCEQL/magic-resume",
    stars: "中文校招简历生态",
    borrowed: "借鉴中文秋招 ATS 一页式高信息密度排版规范与「强结果叙事 vs 保守安全口径」双态切换。",
  },
] as const;
