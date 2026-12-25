import type { RoleId } from "./data";

export type PipelineStage =
  | "wishlist"
  | "applied"
  | "assessment"
  | "interview"
  | "offer"
  | "archived";

export type RecruitmentBatch = "27日常/暑期实习" | "28届秋招提前批" | "28届正式秋招" | "28届春招/公考保底";

export type OfferApplication = {
  id: string;
  company: string;
  role: string;
  city: string;
  batch: RecruitmentBatch;
  track: RoleId;
  priority: "P0" | "P1" | "P2";
  stage: PipelineStage;
  fitScore?: number;
  applyUrl?: string;
  resumeVersion: string;
  packageNote?: string;
  nextAction?: string;
  debriefNote?: string;
  updatedAt: string;
};

export const PIPELINE_STAGES: { id: PipelineStage; label: string; badge: string; accent: string }[] = [
  { id: "wishlist", label: "目标锁定", badge: "01", accent: "#526057" },
  { id: "applied", label: "已投递 / 网申", badge: "02", accent: "#205fa2" },
  { id: "assessment", label: "测评 / 笔试 / 一面", badge: "03", accent: "#b86b2b" },
  { id: "interview", label: "业务终面 / HR面", badge: "04", accent: "#235a47" },
  { id: "offer", label: "Offer 意向池", badge: "05", accent: "#153d31" },
  { id: "archived", label: "挂经复盘归档", badge: "06", accent: "#7a756c" },
];

export const AUTUMN_2028_TIMELINE = [
  {
    phase: "阶段 01 · 2027.01 — 2027.06",
    title: "高含金量日常 / 暑期转正实习卡位",
    focus: "利用 AUMOVIO + 一知 + Appen + 适趣 4 段筹码冲击头部车企数字化、大厂商业分析或 AI 产品暑期留用（先拿保底 Return Offer）。",
    target: "目标：锁定 1 个暑期留用答辩资格 + 完成 60% 情景研习核心题",
  },
  {
    phase: "阶段 02 · 2027.07 — 2027.08",
    title: "28届秋招提前批抢跑（免笔试黄金窗）",
    focus: "聚焦新能源主机厂/Tier 1（博世/联合电子/比亚迪/蔚小理/宁德）、硬件出海与互联网提前批，分赛道投递 4 套定制一页简历。",
    target: "目标：投递 40+ P0/P1 提前批，收获首批 1–2 个意向书打底",
  },
  {
    phase: "阶段 03 · 2027.09 — 2027.10",
    title: "金九银十正式秋招多 Offer 爆发期",
    focus: "高频滚动「面试真题复盘 → FSRS 弱项 3 题强化 → 简历措辞微调」，同步覆盖互联网数据运营、制造业 PM/供应链与国央企数科。",
    target: "目标：进入 8–12 家终面池，斩获 3–5 个不同梯度正式 Offer",
  },
  {
    phase: "阶段 04 · 2027.11 — 2028.01",
    title: "多 Offer 谈薪博弈（Competing Offers）与签约",
    focus: "按总包现金、城市落户、业务核心度、团队稳定性四维比选；可选参加国考/统计局调查队作为体制内双保险。",
    target: "目标：最优总包与成长性签约",
  },
] as const;

const PIPELINE_STORAGE_KEY = "lk-offer-os-pipeline-2028-v1";

const DEFAULT_PIPELINE_ITEMS: OfferApplication[] = [
  {
    id: "SEED-01",
    company: "联合汽车电子 / 博世中国",
    role: "项目管理工程师 / PMO（28届校招核心目标）",
    city: "上海",
    batch: "28届秋招提前批",
    track: "pm",
    priority: "P0",
    stage: "wishlist",
    fitScore: 96,
    resumeVersion: "PM / PMO 汽车Tier1版（突出 AUMOVIO W-HUD + MLC80 断点治理）",
    nextAction: "提前练熟【制造业：关键件缺料齐套排产】实训与英文 30 秒自我介绍",
    debriefNote: "重点核实 VFF/PVS/BMG 节点口径与个人协调边界。",
    updatedAt: "2026-12-22",
  },
  {
    id: "SEED-02",
    company: "头部电商 / 本地生活平台",
    role: "商业数据分析 / 数据运营（27暑期转正）",
    city: "杭州 / 上海",
    batch: "27日常/暑期实习",
    track: "data",
    priority: "P0",
    stage: "wishlist",
    fitScore: 93,
    resumeVersion: "数据运营版（突出适趣 t分布监控 + 一知 33户 SQL 归因 + Appen 底表）",
    nextAction: "完成研习室【收银台转化下跌诊断】与【门店发券增量评估】两项实训",
    debriefNote: "准备 SQL 一对多膨胀防护与 A/B 实验护栏指标追问。",
    updatedAt: "2026-12-22",
  },
  {
    id: "SEED-03",
    company: "AI 大模型应用 / 数据智能企业",
    role: "AI 产品运营 / 解决方案运营",
    city: "上海 / 深圳",
    batch: "28届秋招提前批",
    track: "ai",
    priority: "P1",
    stage: "wishlist",
    fitScore: 91,
    resumeVersion: "AI 数据产品版（突出 Appen Survey Pool React 原型 + 飞书预警 + 一知 SOP）",
    nextAction: "演练【经营大屏需求访谈与可签收验收】POC 场景",
    debriefNote: "强调从非结构化需求到字段字典、本地化工具与 UAT 验收的落地闭环。",
    updatedAt: "2026-12-22",
  },
];

export function loadOfferPipeline(): OfferApplication[] {
  try {
    const raw = localStorage.getItem(PIPELINE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as OfferApplication[];
    }
  } catch {
    // ignore
  }
  return DEFAULT_PIPELINE_ITEMS;
}

export function saveOfferPipeline(items: OfferApplication[]) {
  try {
    localStorage.setItem(PIPELINE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}
