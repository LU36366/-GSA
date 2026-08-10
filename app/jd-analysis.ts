import type { RoleId } from "./data";

export type JDEntry = {
  id: string;
  title: string;
  source: string;
  text: string;
};

type SkillDefinition = {
  id: string;
  label: string;
  category: "业务能力" | "数据工具" | "项目方法" | "通用要求";
  terms: string[];
  roles: RoleId[];
  coverage: number;
  evidence: string;
  nextStep: string;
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

const skillTaxonomy: SkillDefinition[] = [
  {
    id: "project-lifecycle",
    label: "项目全生命周期",
    category: "项目方法",
    terms: ["项目全生命周期", "全生命周期", "立项", "项目规划", "项目计划", "项目收尾"],
    roles: ["pm"],
    coverage: 0.9,
    evidence: "AUMOVIO量产节点Tracking与项目运营手册",
    nextStep: "在简历中前置W-HUD项目的启动、计划、监控和收尾机制。",
  },
  {
    id: "milestone-delivery",
    label: "里程碑与交付管理",
    category: "项目方法",
    terms: ["里程碑", "进度管理", "项目进度", "按期交付", "交付管理", "样件", "排期"],
    roles: ["pm"],
    coverage: 1,
    evidence: "VFF/PVS/BMG节点、样件与验证Tracking",
    nextStep: "用节点、依赖、责任人和升级路径说明交付能力。",
  },
  {
    id: "risk-issue",
    label: "风险与问题闭环",
    category: "项目方法",
    terms: ["风险管理", "风险识别", "问题闭环", "issue", "risk", "依赖管理", "风险台账", "异常处理"],
    roles: ["pm", "data"],
    coverage: 1,
    evidence: "MLC80风险台账、动态异常监测与AR分级流程",
    nextStep: "准备一条从发现、归因、责任人、动作到关闭的完整案例。",
  },
  {
    id: "cross-functional",
    label: "跨部门协同",
    category: "通用要求",
    terms: ["跨部门", "跨职能", "沟通协调", "协同推进", "项目协调", "资源协调", "stakeholder"],
    roles: ["pm", "data"],
    coverage: 1,
    evidence: "约30人汽车项目矩阵团队及财务/销售/运营协同",
    nextStep: "说明本人接口、沟通节奏、冲突处理和升级条件。",
  },
  {
    id: "supply-chain",
    label: "供应链与物料风险",
    category: "业务能力",
    terms: ["供应链", "采购", "物流", "物料", "库存", "pcn", "ltb", "供应商", "交付风险"],
    roles: ["pm"],
    coverage: 0.95,
    evidence: "MLC80物料断点、PCN/LTB与OES需求场景",
    nextStep: "突出断供与库存风险的权衡，避免把采购决策归为个人所有。",
  },
  {
    id: "sql",
    label: "SQL",
    category: "数据工具",
    terms: ["sql", "mysql", "数据查询", "数据提取", "join", "数据库"],
    roles: ["data", "pm"],
    coverage: 1,
    evidence: "一知短信支出核对SQL与经营差异核对",
    nextStep: "用先聚合再JOIN、映射和未匹配保留说明业务SQL能力。",
  },
  {
    id: "python",
    label: "Python / pandas",
    category: "数据工具",
    terms: ["python", "pandas", "numpy", "scipy", "数据处理脚本", "自动化脚本"],
    roles: ["data", "pm"],
    coverage: 1,
    evidence: "适趣多平台数据链路、异常监测与趋势分析notebook",
    nextStep: "前置多平台清洗、映射、聚合和自动输出的完整链路。",
  },
  {
    id: "excel",
    label: "Excel / 数据核对",
    category: "数据工具",
    terms: ["excel", "vlookup", "透视表", "数据核对", "对账", "数据清洗"],
    roles: ["data", "pm"],
    coverage: 1,
    evidence: "适趣运营表、一知33客户核对与AUMOVIO Tracking",
    nextStep: "把Excel写成解决口径、匹配和风险问题的工具，不只列技能名。",
  },
  {
    id: "metrics-funnel",
    label: "指标体系与漏斗",
    category: "业务能力",
    terms: ["指标体系", "指标口径", "漏斗", "转化率", "核心指标", "北极星指标", "数据指标"],
    roles: ["data"],
    coverage: 1,
    evidence: "适趣核销、加群、退款等12类以上运营指标",
    nextStep: "准备指标定义、分子分母、粒度、刷新频率和护栏指标。",
  },
  {
    id: "analysis-insight",
    label: "分析归因与业务洞察",
    category: "业务能力",
    terms: ["数据分析", "业务分析", "异动归因", "根因分析", "业务洞察", "策略建议", "经营分析"],
    roles: ["data", "pm"],
    coverage: 0.95,
    evidence: "适趣多维下钻、一知数量/价格/字段差异归因",
    nextStep: "回答时必须补充分析后由谁采取了什么动作。",
  },
  {
    id: "ab-test",
    label: "A/B实验与效果评估",
    category: "业务能力",
    terms: ["a/b", "ab实验", "实验设计", "显著性", "假设检验", "效果评估", "实验分析"],
    roles: ["data"],
    coverage: 0.8,
    evidence: "适趣V4–V6版本实验与统计学背景（强结果需人工终检）",
    nextStep: "补齐样本量、分流单位、实验周期、主指标和护栏指标。",
  },
  {
    id: "bi",
    label: "BI / 可视化看板",
    category: "数据工具",
    terms: ["bi", "tableau", "power bi", "数据看板", "dashboard", "可视化"],
    roles: ["data", "pm"],
    coverage: 0.55,
    evidence: "一知BI核对与适趣趋势图；Tableau主要为技能自报",
    nextStep: "补一个可公开展示的Tableau/Power BI看板，说明数据模型和使用者动作。",
  },
  {
    id: "data-warehouse",
    label: "数仓 / 大数据工具",
    category: "数据工具",
    terms: ["数仓", "数据仓库", "hive", "spark", "flink", "clickhouse", "大数据", "数据湖"],
    roles: ["data"],
    coverage: 0.15,
    evidence: "当前主要证据为Python/SQL/Excel本地数据链路",
    nextStep: "通过课程或公开项目补齐SQL数仓分层、调度和大数据处理证据。",
  },
  {
    id: "product",
    label: "产品需求与迭代",
    category: "业务能力",
    terms: ["需求分析", "需求拆解", "产品迭代", "prd", "产品规划", "用户需求", "产品经理", "原型"],
    roles: ["data", "pm"],
    coverage: 0.55,
    evidence: "适趣实验迭代、一知流程规则和智能座舱项目可迁移",
    nextStep: "补充一份脱敏PRD或原型，并明确用户、场景、优先级和验收指标。",
  },
  {
    id: "sop-process",
    label: "SOP与流程优化",
    category: "业务能力",
    terms: ["sop", "流程优化", "流程梳理", "标准化", "制度建设", "运营流程", "流程管理"],
    roles: ["data", "pm"],
    coverage: 0.9,
    evidence: "一知合同工单SOP v2.0与多段经历的标准化机制",
    nextStep: "讲清新旧流程、角色、异常路径、验收和采用情况。",
  },
  {
    id: "business-operations",
    label: "ToB经营 / 业务运营",
    category: "业务能力",
    terms: ["业务运营", "经营分析", "商业运营", "tob", "to b", "客户运营", "收入", "成本", "毛利", "应收"],
    roles: ["data", "pm"],
    coverage: 0.95,
    evidence: "一知价格、绩效、合同和应收运营链路",
    nextStep: "用价格×用量、成本、绩效和应收说明完整ToB经营逻辑。",
  },
  {
    id: "risk-compliance",
    label: "风险与合规运营",
    category: "业务能力",
    terms: ["风控", "风险策略", "合规", "审计", "应收", "预警", "信用等级", "数据安全"],
    roles: ["data", "pm"],
    coverage: 0.85,
    evidence: "一知AR分级/审计留痕、适趣异常监测、AUMOVIO风险台账",
    nextStep: "突出规则、预警、分级处置和复盘，不宣称信用模型研发。",
  },
  {
    id: "project-tools",
    label: "Jira / Confluence / 项目工具",
    category: "数据工具",
    terms: ["jira", "confluence", "ms project", "project", "sap", "禅道", "飞书项目"],
    roles: ["pm"],
    coverage: 0.35,
    evidence: "当前强证据集中在Excel/PPT Tracking，专用系统证据有限",
    nextStep: "补充Jira/Confluence或MS Project实操案例，不在简历中虚构使用经历。",
  },
  {
    id: "english",
    label: "英语沟通",
    category: "通用要求",
    terms: ["英语", "英文", "cet-6", "六级", "口语", "written english", "spoken english"],
    roles: ["pm", "data"],
    coverage: 0.75,
    evidence: "CET-6 478、CET-4 528及英语竞赛二等奖（现有简历自报）",
    nextStep: "准备30秒英文自我介绍和一段英文项目进展汇报。",
  },
  {
    id: "education",
    label: "本科/硕士与统计学背景",
    category: "通用要求",
    terms: ["本科及以上", "硕士", "研究生", "统计学", "数学", "计算机", "相关专业", "学历"],
    roles: ["pm", "data"],
    coverage: 0.9,
    evidence: "统计学硕士在读，本科统计学",
    nextStep: "只写已确认的学校、专业和本科成绩，不写冲突的硕士排名。",
  },
  {
    id: "ownership",
    label: "主动性与结果导向",
    category: "通用要求",
    terms: ["主动", "结果导向", "责任心", "owner", "ownership", "自驱", "抗压", "快速学习"],
    roles: ["pm", "data"],
    coverage: 0.8,
    evidence: "多段经历中的台账、脚本、SQL和SOP沉淀",
    nextStep: "用主动发现问题并形成机制的案例证明，不堆软技能形容词。",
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

function analyzeOne(entry: JDEntry, preferredRole: RoleId): JDItemAnalysis {
  const normalized = normalize(entry.text);
  const sentences = splitSentences(entry.text);
  const skills = skillTaxonomy.filter((skill) => skill.terms.some((term) => normalized.includes(normalize(term))));
  const mandatory = skills.filter((skill) => sentences.some((sentence) => mandatoryPattern.test(sentence) && skill.terms.some((term) => normalize(sentence).includes(normalize(term)))));
  const bonus = skills.filter((skill) => sentences.some((sentence) => bonusPattern.test(sentence) && skill.terms.some((term) => normalize(sentence).includes(normalize(term)))));
  const pmSignals = skills.filter((skill) => skill.roles[0] === "pm").length;
  const dataSignals = skills.filter((skill) => skill.roles[0] === "data").length;
  const role = pmSignals === dataSignals ? preferredRole : pmSignals > dataSignals ? "pm" : "data";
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
    gaps: skills.filter((skill) => skill.coverage < 0.4),
  };
}

export function analyzeJDBatch(entries: JDEntry[], preferredRole: RoleId): BatchJDAnalysis {
  const items = entries.map((entry) => analyzeOne(entry, preferredRole));
  const detectedRole = items.filter((item) => item.role === "pm").length > items.length / 2 ? "pm" : items.filter((item) => item.role === "data").length > items.length / 2 ? "data" : preferredRole;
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
  if (highDirect.length) suggestions.push(`简历前置：${highDirect.map((skill) => skill.label).join("、")}在半数以上样本中出现，优先放入个人简介、技能区和第一段经历。`);
  partial.slice(0, 3).forEach((skill) => suggestions.push(`补证：${skill.label}出现于${skill.count}/${entries.length}份JD。${skill.nextStep}`));
  gaps.slice(0, 3).forEach((skill) => suggestions.push(`能力缺口：${skill.label}出现于${skill.count}/${entries.length}份JD。${skill.nextStep}`));
  if (mandatory.length) suggestions.push(`硬性要求策略：先逐项核对${mandatory.slice(0, 4).map((skill) => skill.label).join("、")}，缺失项不要通过措辞包装为已掌握。`);
  suggestions.push("投递策略：保留一份母版经历库，但针对每份JD分别调整经历顺序、关键词和面试故事，不把所有高频词堆进同一份简历。");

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
