export type BossPriority = "高胜率匹配" | "重点海投" | "补量尝试";
export type BossTrack = "项目管理/PMO" | "采购/供应链" | "业务/产品运营" | "经营/数据支持" | "生产/质量支持";
export type BossAvailability = "职位详情直链";

export type BossMarketJob = {
  id: string;
  company: string;
  role: string;
  city: string;
  salary: string;
  companySize: string;
  experience: string;
  education: string;
  track: BossTrack;
  priority: BossPriority;
  fitScore: number;
  availability: BossAvailability;
  reason: string;
  evidence: string[];
  gap: string;
  bossUrl: string;
};

export { bossMarketJobs, bossMarketMeta } from "./boss-market-direct-data";
