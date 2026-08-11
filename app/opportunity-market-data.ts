export * from "./opportunity-market-types";
import { opportunityJobsPart1 } from "./opportunity-market-part-1";
import { opportunityJobsPart2 } from "./opportunity-market-part-2";
import { opportunityJobsPart3 } from "./opportunity-market-part-3";
import { opportunityJobsPart4 } from "./opportunity-market-part-4";

export const opportunityJobs = [...opportunityJobsPart1, ...opportunityJobsPart2, ...opportunityJobsPart3, ...opportunityJobsPart4];

export const opportunityMarketMeta = {
  sourceDate: "2026.08.11",
  total: opportunityJobs.length,
  sourceCount: 2417,
  note: "候选人为2028届统计学硕士。日常实习优先核验并主投；转正实习需确认是否接受2028届及留用批次；当前2027校招岗位主要用于市场跟踪，不能默认视为满足毕业年份。岗位族来自招聘汇总表，投递前需进入招聘页确认具体职位仍开放。",
};

