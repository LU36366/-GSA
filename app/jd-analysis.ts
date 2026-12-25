import type { RoleId, StudyBridgeLink } from "./data";

export type JDEntry = {
  id: string;
  title: string;
  source: string;
  text: string;
};

export type SkillDefinition = {
  id: string;
  label: string;
  category: "业务能力" | "数据工具" | "项目方法" | "通用要求";
  terms: string[];
  roles: RoleId[];
  coverage: number;
  evidence: string;
  nextStep: string;
  studyBridge?: StudyBridgeLink;
};

export type SkillAggregate = SkillDefinition & {
  count: number;
  ratio: number;
  mandatoryCount: number;
  bonusCount: number;
  status: "直接命中" | "部分命中" | "当前缺口";
};

export type JDItemAnalysis = {
  id: string;
  title: string;
  source: string;
  role: RoleId;
  score: number;
  skills: SkillDefinition[];
  mandatory: SkillDefinition[];
  bonus: SkillDefinition[];
  gaps: SkillDefinition[];
};

export type BatchJDAnalysis = {
  averageScore: number;
  detectedRole: RoleId;
  skills: SkillAggregate[];
  mandatory: SkillAggregate[];
  bonus: SkillAggregate[];
  direct: SkillAggregate[];
  partial: SkillAggregate[];
  gaps: SkillAggregate[];
  suggestions: string[];
  items: JDItemAnalysis[];
};

const mandatoryPattern = /必须|必备|任职要求|岗位要求|要求|需要|需具备|熟练|精通|本科|硕士|至少|年以上|能够|能力/i;
const bonusPattern = /优先|加分|最好|有.+经验者|具备.+经验|preferred|plus/i;

export const skillTaxonomy: SkillDefinition[] = [
  {
    id: "project-lifecycle",
    label: "项目全生命周期",
    category: "项目方法",
    terms: ["项目全生命周期", "全生命周期", "立项", "项目规划", "项目计划", "项目收尾", "npi", "新品导入"],
    roles: ["pm", "ai"],
    coverage: 0.92,
    evidence: "AUMOVIO W-HUD 量产节点 Tracking 与项目运营手册",
    nextStep: "在简历中前置 W-HUD 项目的启动、里程碑、风险监控与移交机制。",
    studyBridge: { label: "实训：从工业询价到试产移交", track: 3, workshopKey: "launch" },
  },
  {
    id: "milestone-delivery",
    label: "里程碑与交付管理",
    category: "项目方法",
    terms: ["里程碑", "进度管理", "项目进度", "按期交付", "交付管理", "样件", "排期", "vff", "pvs"],
    roles: ["pm", "ai"],
    coverage: 1,
    evidence: "VFF/PVS/BMG 节点、G40/G50/G55 样件与验证 Tracking",
    nextStep: "用节点、依赖、责任人和升级路径说明交付闭环能力。",
    studyBridge: { label: "研习：试产准入与量产移交", track: 3, conceptKey: "3-24" },
  },
  {
    id: "risk-issue",
    label: "风险与问题闭环",
    category: "项目方法",
    terms: ["风险管理", "风险识别", "问题闭环", "issue", "risk", "依赖管理", "风险台账", "异常处理", "预警"],
    roles: ["pm", "risk", "ai", "data"],
    coverage: 1,
    evidence: "MLC80 风险台账、Appen 飞书异常预警原型、适趣动态置信区间监测",
    nextStep: "准备一条从触发规则、归因、责任人、状态回写到关闭的完整案例。",
    studyBridge: { label: "实训：多任务冲突与风险通报", track: 4, workshopKey: "handover" },
  },
  {
    id: "cross-functional",
    label: "跨部门协同",
    category: "通用要求",
    terms: ["跨部门", "跨职能", "沟通协调", "协同推进", "项目协调", "资源协调", "stakeholder", "矩阵"],
    roles: ["pm", "ai", "data", "risk"],
    coverage: 1,
    evidence: "约 30 人汽车项目矩阵团队及一知销售/运营/财务三方协同",
    nextStep: "说明本人接口、例会节奏、分歧对齐和升级条件。",
    studyBridge: { label: "研习：交接确认与边界对齐", track: 4, conceptKey: "4-9" },
  },
  {
    id: "supply-chain",
    label: "供应链与物料风险",
    category: "业务能力",
    terms: ["供应链", "采购", "物流", "物料", "库存", "pcn", "ltb", "供应商", "交付风险", "bom", "齐套"],
    roles: ["pm"],
    coverage: 0.95,
    evidence: "MLC80 物料断点、PCN/LTB 与 5–10 年 OES 终购测算",
    nextStep: "突出断供停线与呆滞库存的双向权衡，以及齐套上限拆解。",
    studyBridge: { label: "实训：关键件缺料与齐套排产", track: 3, workshopKey: "supply" },
  },
  {
    id: "sql",
    label: "SQL 与账实核对",
    category: "数据工具",
    terms: ["sql", "mysql", "数据查询", "数据提取", "join", "数据库", "取数"],
    roles: ["data", "risk", "ai", "pm"],
    coverage: 1,
    evidence: "一知 33 客户短信成本绩效核对 SQL 与差异归因",
    nextStep: "用先对齐粒度聚合再 JOIN、保留未匹配项说明严谨 SQL 能力。",
    studyBridge: { label: "研习：多表连接与留存 SQL 边界", track: 0, conceptKey: "0-2" },
  },
  {
    id: "python",
    label: "Python / pandas 自动化",
    category: "数据工具",
    terms: ["python", "pandas", "numpy", "scipy", "openpyxl", "数据处理脚本", "自动化脚本"],
    roles: ["data", "ai", "risk", "pm"],
    coverage: 1,
    evidence: "适趣多平台清洗链路（3–4h→20m）、Appen 2,800+ 人才底表与多格式周报",
    nextStep: "前置主键规范、字段映射、异常队列与版本快照的工程化治理链路。",
    studyBridge: { label: "研习：订单粒度与重复计数核查", track: 0, conceptKey: "0-1" },
  },
  {
    id: "excel",
    label: "Excel / 台账建模",
    category: "数据工具",
    terms: ["excel", "vlookup", "透视表", "数据核对", "对账", "数据清洗", "sheetjs"],
    roles: ["data", "pm", "risk", "ai"],
    coverage: 1,
    evidence: "AUMOVIO 节点 Tracking、一知 33 客户核对、Appen 1,768 行项目组合键映射",
    nextStep: "把 Excel 写成解决口径对齐、组合键匹配和责任追踪的治理工具。",
    studyBridge: { label: "实训：首轮寻源同口径比价表", track: 3, workshopKey: "sourcing" },
  },
  {
    id: "metrics-funnel",
    label: "指标体系与漏斗诊断",
    category: "业务能力",
    terms: ["指标体系", "指标口径", "漏斗", "转化率", "核心指标", "北极星指标", "数据指标", "留存"],
    roles: ["data", "ai"],
    coverage: 1,
    evidence: "适趣核销、加群、退款等 12 类以上核心运营指标体系",
    nextStep: "准备指标分子分母、去重粒度、观察窗口与护栏指标口径。",
    studyBridge: { label: "实训：收银台转化下跌诊断", track: 0, workshopKey: "checkout" },
  },
  {
    id: "analysis-insight",
    label: "异动归因与业务洞察",
    category: "业务能力",
    terms: ["数据分析", "业务分析", "异动归因", "根因分析", "业务洞察", "策略建议", "经营分析"],
    roles: ["data", "risk", "ai", "pm"],
    coverage: 0.95,
    evidence: "适趣 t 分布动态置信区间下钻、一知数量/单价/分组三类差异归因",
    nextStep: "回答时突出「数据发现 → 结构拆解 → 责任分派 → 结果复验」闭环。",
    studyBridge: { label: "研习：渠道结构与加权波动拆解", track: 0, conceptKey: "0-14" },
  },
  {
    id: "ab-test",
    label: "A/B 实验与因果评估",
    category: "业务能力",
    terms: ["a/b", "ab实验", "实验设计", "显著性", "假设检验", "效果评估", "实验分析", "因果"],
    roles: ["data", "ai"],
    coverage: 0.85,
    evidence: "适趣 V4–V6 版本实验跟踪与统计学硕士推断背景",
    nextStep: "补齐随机化分流单位、样本量估算、实验时长、主指标与退款护栏指标。",
    studyBridge: { label: "实训：门店发券增量与盈亏复盘", track: 0, workshopKey: "coupon" },
  },
  {
    id: "data-product",
    label: "AI 应用与数据产品化",
    category: "业务能力",
    terms: ["数据产品", "ai应用", "大模型", "agent", "评测", "飞书多维表格", "原型", "react", "前端"],
    roles: ["ai", "data", "pm"],
    coverage: 0.92,
    evidence: "Appen Survey Pool 本地化分析网站原型（16 维筛选）+ 飞书多维表格预警原型",
    nextStep: "强调从业务痛点、字段字典、隐私本地计算到 UAT 验收的落地价值。",
    studyBridge: { label: "实训：经营大屏 POC 与验收签收", track: 2, workshopKey: "presales" },
  },
  {
    id: "bi",
    label: "BI / 可视化看板",
    category: "数据工具",
    terms: ["bi", "tableau", "power bi", "数据看板", "dashboard", "可视化"],
    roles: ["data", "ai", "pm"],
    coverage: 0.62,
    evidence: "Appen 交互式可视化产品原型、一知 BI 对账；商业 BI 工具重在口径验收",
    nextStep: "面试中结合 Appen 可视化原型讲清「使用者何时看哪项指标做何决策」。",
    studyBridge: { label: "实训：经营大屏需求访谈与口径签收", track: 2, workshopKey: "presales" },
  },
  {
    id: "data-warehouse",
    label: "数仓 / 大数据工具",
    category: "数据工具",
    terms: ["数仓", "数据仓库", "hive", "spark", "flink", "clickhouse", "大数据", "数据湖", "etl"],
    roles: ["data"],
    coverage: 0.22,
    evidence: "当前强证据为 SQL + Python/pandas 业务数据治理与快照底表",
    nextStep: "补强 ODS/DWD/DWS 分层与埋点事件流对账知识，不在简历虚写 Spark 生产经验。",
    studyBridge: { label: "研习：前端埋点与服务端流水对账", track: 0, conceptKey: "0-4" },
  },
  {
    id: "product",
    label: "需求拆解与 UAT 验收",
    category: "业务能力",
    terms: ["需求分析", "需求拆解", "产品迭代", "prd", "产品规划", "用户需求", "产品经理", "uat", "验收"],
    roles: ["ai", "data", "pm"],
    coverage: 0.72,
    evidence: "Appen Survey Pool 原型需求到验收规则、适趣实验迭代、一知 SOP v2.0",
    nextStep: "准备一份脱敏功能规格与 UAT 验收表，明确用户角色、边界和签收标准。",
    studyBridge: { label: "研习：试点验收条件与范围边界", track: 2, conceptKey: "2-13" },
  },
  {
    id: "sop-process",
    label: "SOP 与流程标准化",
    category: "业务能力",
    terms: ["sop", "流程优化", "流程梳理", "标准化", "制度建设", "运营流程", "流程管理"],
    roles: ["pm", "risk", "ai", "data"],
    coverage: 0.94,
    evidence: "一知合同工单 SOP v2.0、41 封调价邮件结构化与 Appen 预警工作流",
    nextStep: "讲清旧流程痛点、新字段定义、异常升级路径和跨角色采用效果。",
    studyBridge: { label: "实训：客诉危机响应与模板防错复盘", track: 4, workshopKey: "complaint" },
  },
  {
    id: "business-operations",
    label: "ToB 经营 / 商业运营",
    category: "业务能力",
    terms: ["业务运营", "经营分析", "商业运营", "tob", "to b", "客户运营", "收入", "成本", "毛利", "应收"],
    roles: ["data", "risk", "ai", "pm"],
    coverage: 0.95,
    evidence: "一知价格×用量、短信成本、客户绩效、合同与应收运营全链路",
    nextStep: "围绕单价、用量、毛利、账期与异常工单串联完整 ToB 经营闭环。",
    studyBridge: { label: "实训：月末报表故障分诊与关账恢复", track: 2, workshopKey: "support" },
  },
  {
    id: "risk-compliance",
    label: "风险分层与合规审计",
    category: "业务能力",
    terms: ["风控", "风险策略", "合规", "审计", "应收", "信用等级", "数据安全", "风险评分"],
    roles: ["risk", "data", "pm"],
    coverage: 0.88,
    evidence: "一知审计留痕、智能座舱 0–100 风险评分与召回回溯验证、适趣置信区间监控",
    nextStep: "突出特征→评分→阈值→回溯验证闭环，明确说明业务标签与信贷评分卡的边界。",
    studyBridge: { label: "研习：策略投放止损与边界控制", track: 0, conceptKey: "0-19" },
  },
  {
    id: "project-tools",
    label: "Jira / SAP / 专用项目系统",
    category: "数据工具",
    terms: ["jira", "confluence", "ms project", "sap", "禅道", "erp"],
    roles: ["pm"],
    coverage: 0.38,
    evidence: "强证据为 Excel/PPT 矩阵 Tracking 与飞书多维表格工作流",
    nextStep: "掌握 ERP 工单/BOM 逻辑与敏捷看板流转，面试如实说明可快速迁移。",
    studyBridge: { label: "研习：生产工单、BOM 与库存状态联动", track: 3, conceptKey: "3-2" },
  },
  {
    id: "english",
    label: "英语读写与外企文档",
    category: "通用要求",
    terms: ["英语", "英文", "cet-6", "六级", "口语", "written english", "spoken english", "双语"],
    roles: ["pm", "ai", "data", "risk"],
    coverage: 0.8,
    evidence: "CET-6 478、英语竞赛二等奖、AUMOVIO 外企环境与 Appen 中英文双语周报",
    nextStep: "准备 30 秒英文自我介绍及 W-HUD / Appen 双语周报的一段英文陈述。",
    studyBridge: { label: "研习：跨团队书面同步与清晰表达", track: 4, conceptKey: "4-3" },
  },
  {
    id: "education",
    label: "统计学硕士与数理功底",
    category: "通用要求",
    terms: ["本科及以上", "硕士", "研究生", "统计学", "数学", "计算机", "相关专业", "学历"],
    roles: ["data", "risk", "pm", "ai"],
    coverage: 0.95,
    evidence: "江西财经大学统计学硕士（2028届），本科统计学专业前 10%",
    nextStep: "突出统计推断在置信区间、A/B 实验、抽样核查与终购测算中的实战落地。",
    studyBridge: { label: "实训：统计异常值核实与总体推断边界", track: 1, workshopKey: "fieldwork" },
  },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, "");
}

function splitSentences(text: string) {
  return text
    .split(/\n+|[。；;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 4);
}

function inferTitle(text: string, fallback: string) {
  const labelled = text.match(/(?:岗位名称|职位名称|岗位|职位|job\s*title)\s*[:：]\s*([^\n,，]{2,40})/i)?.[1];
  if (labelled) return labelled.trim();
  const firstLine = text.split(/\r?\n/).map((line) => line.trim()).find((line) => line.length >= 2 && line.length <= 42);
  return firstLine ?? fallback.replace(/\.[^.]+$/, "");
}

function buildEntry(text: string, source: string, index: number, title?: string): JDEntry | null {
  const cleanText = text.trim();
  if (cleanText.length < 20) return null;
  return {
    id: `${source}-${index}-${cleanText.length}`,
    title: title?.trim() || inferTitle(cleanText, `${source} ${index + 1}`),
    source,
    text: cleanText,
  };
}

function parseCSV(raw: string, source: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    const next = raw[index + 1];
    if (char === '"' && quoted && next === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map((value) => normalize(value));
  const textIndex = headers.findIndex((value) => ["jd", "职位描述", "岗位描述", "description", "content", "text", "任职要求"].some((key) => value.includes(normalize(key))));
  const titleIndex = headers.findIndex((value) => ["岗位", "职位", "title", "name", "岗位名称", "职位名称"].some((key) => value === normalize(key)));
  if (textIndex < 0) return [];

  return rows.slice(1).map((values, index) => buildEntry(values[textIndex] ?? "", source, index, titleIndex >= 0 ? values[titleIndex] : undefined)).filter((item): item is JDEntry => Boolean(item));
}

function parseJSON(raw: string, source: string) {
  try {
    const value: unknown = JSON.parse(raw);
    const items = Array.isArray(value) ? value : typeof value === "object" && value ? ((value as Record<string, unknown>).jobs ?? (value as Record<string, unknown>).jds ?? [value]) : [];
    if (!Array.isArray(items)) return [];
    return items.map((item, index) => {
      if (typeof item === "string") return buildEntry(item, source, index);
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const text = [record.jd, record.description, record.content, record.text, record["岗位描述"], record["职位描述"], record["任职要求"]].find((candidate) => typeof candidate === "string") as string | undefined;
      const title = [record.title, record.name, record.position, record["岗位名称"], record["职位名称"]].find((candidate) => typeof candidate === "string") as string | undefined;
      return buildEntry(text ?? "", source, index, title);
    }).filter((item): item is JDEntry => Boolean(item));
  } catch {
    return [];
  }
}

export function parseJDBatchInput(raw: string, source = "批量粘贴"): JDEntry[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (/^(?:\[|{)/.test(trimmed)) {
    const parsed = parseJSON(trimmed, source);
    if (parsed.length) return parsed;
  }

  const firstLine = trimmed.split(/\r?\n/, 1)[0].toLowerCase();
  if (firstLine.includes(",") && /(jd|职位|岗位|description|content|text)/i.test(firstLine)) {
    const parsed = parseCSV(trimmed, source);
    if (parsed.length) return parsed;
  }

  let blocks = trimmed.split(/^\s*(?:-{3,}|={3,}|#{1,3}\s*JD\s*\d*|JD\s*\d+\s*[:：]?)\s*$/gim);
  if (blocks.filter((block) => block.trim().length >= 20).length <= 1) {
    const headingPattern = /(?=^(?:岗位名称|职位名称|Job\s*Title)\s*[:：])/gim;
    const detected = trimmed.split(headingPattern);
    if (detected.filter((block) => block.trim().length >= 20).length > 1) blocks = detected;
  }

  return blocks.map((block, index) => buildEntry(block, source, index)).filter((item): item is JDEntry => Boolean(item));
}

export async function parseJDFile(file: File): Promise<JDEntry[]> {
  const raw = await file.text();
  return parseJDBatchInput(raw, file.name);
}

function statusFor(coverage: number): SkillAggregate["status"] {
  if (coverage >= 0.75) return "直接命中";
  if (coverage >= 0.4) return "部分命中";
  return "当前缺口";
}

function detectBestRole(skills: SkillDefinition[], preferredRole: RoleId): RoleId {
  const counts: Record<RoleId, number> = { pm: 0, data: 0, ai: 0, risk: 0 };
  for (const s of skills) {
    const primary = s.roles[0];
    if (primary) counts[primary] += 2;
    for (const r of s.roles.slice(1)) counts[r] += 0.5;
  }
  let best: RoleId = preferredRole;
  let bestVal = counts[preferredRole];
  for (const r of ["pm", "data", "ai", "risk"] as RoleId[]) {
    if (counts[r] > bestVal) {
      best = r;
      bestVal = counts[r];
    }
  }
  return best;
}

function analyzeOne(entry: JDEntry, preferredRole: RoleId): JDItemAnalysis {
  const normalized = normalize(entry.text);
  const sentences = splitSentences(entry.text);
  const skills = skillTaxonomy.filter((skill) => skill.terms.some((term) => normalized.includes(normalize(term))));
  const mandatory = skills.filter((skill) => sentences.some((sentence) => mandatoryPattern.test(sentence) && skill.terms.some((term) => normalize(sentence).includes(normalize(term)))));
  const bonus = skills.filter((skill) => sentences.some((sentence) => bonusPattern.test(sentence) && skill.terms.some((term) => normalize(sentence).includes(normalize(term)))));
  const role = detectBestRole(skills, preferredRole);
  const weighted = skills.map((skill) => ({ skill, weight: mandatory.includes(skill) ? 2 : bonus.includes(skill) ? 0.5 : 1 }));
  const score = weighted.length
    ? Math.round((weighted.reduce((sum, item) => sum + item.skill.coverage * item.weight, 0) / weighted.reduce((sum, item) => sum + item.weight, 0)) * 100)
    : 0;

  return {
    id: entry.id,
    title: entry.title,
    source: entry.source,
    role,
    score,
    skills,
    mandatory,
    bonus,
    gaps: skills.filter((skill) => skill.coverage < 0.75),
  };
}

export function analyzeJDBatch(entries: JDEntry[], preferredRole: RoleId): BatchJDAnalysis {
  const items = entries.map((entry) => analyzeOne(entry, preferredRole));
  const roleVotes: Record<RoleId, number> = { pm: 0, data: 0, ai: 0, risk: 0 };
  for (const item of items) roleVotes[item.role] += 1;
  let detectedRole: RoleId = preferredRole;
  for (const r of ["pm", "data", "ai", "risk"] as RoleId[]) {
    if (roleVotes[r] > roleVotes[detectedRole]) detectedRole = r;
  }

  const aggregates = skillTaxonomy.map((skill) => {
    const matchedItems = items.filter((item) => item.skills.includes(skill));
    const mandatoryCount = items.filter((item) => item.mandatory.includes(skill)).length;
    const bonusCount = items.filter((item) => item.bonus.includes(skill)).length;
    return {
      ...skill,
      count: matchedItems.length,
      ratio: entries.length ? matchedItems.length / entries.length : 0,
      mandatoryCount,
      bonusCount,
      status: statusFor(skill.coverage),
    } satisfies SkillAggregate;
  }).filter((skill) => skill.count > 0).sort((a, b) => b.count - a.count || b.mandatoryCount - a.mandatoryCount || b.coverage - a.coverage);

  const mandatory = aggregates.filter((skill) => skill.mandatoryCount > 0).sort((a, b) => b.mandatoryCount - a.mandatoryCount || b.count - a.count);
  const bonus = aggregates.filter((skill) => skill.bonusCount > 0).sort((a, b) => b.bonusCount - a.bonusCount || b.count - a.count);
  const direct = aggregates.filter((skill) => skill.status === "直接命中");
  const partial = aggregates.filter((skill) => skill.status === "部分命中");
  const gaps = aggregates.filter((skill) => skill.status === "当前缺口");
  const suggestions: string[] = [];

  const highDirect = direct.filter((skill) => skill.ratio >= 0.5).slice(0, 3);
  if (highDirect.length) suggestions.push(`简历前置：${highDirect.map((skill) => skill.label).join("、")}在半数以上样本中出现，优先放入技能区首行与第一段实习经历。`);
  partial.slice(0, 3).forEach((skill) => suggestions.push(`补证与演练：${skill.label}出现于 ${skill.count}/${entries.length} 份 JD。${skill.nextStep}`));
  gaps.slice(0, 3).forEach((skill) => suggestions.push(`能力缺口：${skill.label}出现于 ${skill.count}/${entries.length} 份 JD。${skill.nextStep}`));
  if (mandatory.length) suggestions.push(`硬性门槛核对：优先核实 ${mandatory.slice(0, 4).map((skill) => skill.label).join("、")}，缺失项通过情景研习室补齐原理理解，不在简历虚构生产经历。`);
  suggestions.push("多 Offer 投递策略：以四段实习 + 两项独立项目为母库，按「PM供应链 / 数据分析 / AI产品 / 风控经营」四套一页式版本精准分发。");

  return {
    averageScore: items.length ? Math.round(items.reduce((sum, item) => sum + item.score, 0) / items.length) : 0,
    detectedRole,
    skills: aggregates,
    mandatory,
    bonus,
    direct,
    partial,
    gaps,
    suggestions,
    items,
  };
}

export function formatBatchAnalysis(analysis: BatchJDAnalysis, total: number) {
  const lines = [
    `批量JD分析｜${total}份｜平均匹配度 ${analysis.averageScore}/100`,
    "",
    "高频技能：",
    ...analysis.skills.slice(0, 10).map((skill) => `- ${skill.label}：${skill.count}/${total}份，${skill.status}`),
    "",
    "硬性要求：",
    ...(analysis.mandatory.length ? analysis.mandatory.slice(0, 8).map((skill) => `- ${skill.label}：${skill.mandatoryCount}份明确要求`) : ["- 未识别到明确标注的硬性要求"]),
    "",
    "建议：",
    ...analysis.suggestions.map((suggestion) => `- ${suggestion}`),
  ];
  return lines.join("\n");
}
