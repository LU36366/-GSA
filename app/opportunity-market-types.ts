export type RecruitmentNature = "日常实习" | "转正实习" | "校招/秋招";
export type OpportunityPriority = "P0 精准投递" | "P1 重点海投" | "P2 补量/观察";
export type OpportunityDirection = "项目管理/PMO" | "采购/供应链" | "生产/质量/计划" | "业务/产品运营" | "经营/数据支持";
export type CompanyFocus = "头部平台" | "成长制造" | "中小机会";

export type OpportunityJob = {
  id: string; company: string; role: string; recruitment: RecruitmentNature;
  direction: OpportunityDirection; industry: string; companyFocus: CompanyFocus;
  location: string; audience: string; updated: string; fitScore: number;
  priority: OpportunityPriority; graduationRisk: string; reason: string;
  evidence: string[]; applyUrl: string; source: string;
};


