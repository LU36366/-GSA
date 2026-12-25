import type { BossMarketJob, BossPriority, BossTrack } from "./boss-market-data";

type Seed = [string, string, string, string, string, BossTrack, BossPriority, number, string];

const reasons: Record<BossTrack, string> = {
  "项目管理/PMO": "AUMOVIO 的里程碑跟踪、跨职能协同、风险台账和问题闭环能够直接支撑该 JD。",
  "采购/供应链": "物料断点与交付风险经验可迁移到采购、订单、库存和供应商协同，并由 Excel/Python 数据能力提供支撑。",
  "业务/产品运营": "适趣 AI 的运营指标、数据复盘和一知智能的 SOP 经验，可用于证明业务执行与持续优化能力。",
  "经营/数据支持": "统计学硕士背景及 Python、SQL、Excel 数据处理和异常监测能力直接命中岗位的数据支持要求。",
  "生产/质量支持": "汽车量产节点、物料风险和跨部门问题追踪经验可迁移到生产计划、质量跟踪与现场改善。",
};

const evidence: Record<BossTrack, string[]> = {
  "项目管理/PMO": ["里程碑跟踪", "跨部门协同", "风险闭环"],
  "采购/供应链": ["物料断点台账", "订单/库存数据", "供应风险"],
  "业务/产品运营": ["运营指标", "多平台数据", "复盘与SOP"],
  "经营/数据支持": ["Python/SQL/Excel", "异常监测", "业务分析"],
  "生产/质量支持": ["量产节点", "交付跟踪", "问题升级"],
};

const seeds: Seed[] = [
  ["浙江建投数字技术", "IT项目经理实习生", "杭州·西湖", "80–120元/天", "10000人以上", "项目管理/PMO", "高胜率匹配", 95, "https://www.zhipin.com/job_detail/832e2c25f4b99b3d03Nz2tW6EFBU.html"],
  ["腾讯（腾娱互动）", "项目经理实习生（27/28届）", "杭州·滨江", "150–200元/天", "10000人以上", "项目管理/PMO", "高胜率匹配", 95, "https://www.zhipin.com/job_detail/f75e794f179f49600nd409y-F1JT.html"],
  ["浙江大学滨江研究院", "项目交付经理助理（实习生）", "杭州·滨江", "150–200元/天", "100-499人", "项目管理/PMO", "高胜率匹配", 94, "https://www.zhipin.com/job_detail/2f129b37997b673c0nB_3Nq4ElNY.html"],
  ["南讯软件", "项目实习生", "杭州", "150–180元/天", "100-499人", "项目管理/PMO", "高胜率匹配", 94, "https://www.zhipin.com/job_detail/ecb054e50cd13e9d03B509S4FlBS.html"],
  ["虹软科技", "数据项目经理助理", "杭州·滨江", "170–210元/天", "500-999人", "经营/数据支持", "高胜率匹配", 94, "https://www.zhipin.com/job_detail/69cf84ee91517a0b0nB_3Nq4FFFR.html"],
  ["惟领科技", "项目经理/主管实习生", "杭州·西湖", "180–230元/天", "20-99人", "项目管理/PMO", "高胜率匹配", 93, "https://www.zhipin.com/job_detail/154a050bb1f0d1cc1HV809W4GFFY.html"],
  ["安恒信息", "物联网安全产品项目经理实习生", "杭州·滨江", "100–200元/天", "1000-9999人", "项目管理/PMO", "高胜率匹配", 93, "https://www.zhipin.com/job_detail/c1865765217228fd03F72N21FlJW.html"],
  ["启飞智能科技", "项目经理实习生", "杭州·钱塘", "200–300元/天", "100-499人", "项目管理/PMO", "高胜率匹配", 92, "https://www.zhipin.com/job_detail/96eda8f8d3009f441XZ-3dy8GFZT.html"],
  ["高帆破浪科技", "产品经理实习生", "杭州·余杭", "200–300元/天", "100-499人", "业务/产品运营", "高胜率匹配", 92, "https://www.zhipin.com/job_detail/c72934ef53c3b1df0nZ82du1EldY.html"],
  ["安泉数智", "产品经理实习生", "杭州·滨江", "3–6K", "100-499人", "业务/产品运营", "高胜率匹配", 91, "https://www.zhipin.com/job_detail/eeae0f68fc25f49c03B-3Ny7EFVX.html"],
  ["朝厚科技", "算法产品经理实习生", "杭州·余杭", "150–200元/天", "100-499人", "经营/数据支持", "高胜率匹配", 91, "https://www.zhipin.com/job_detail/df40974799dffe3f03162d-8FFFU.html"],
  ["温亨电气", "采购/供应链助理实习生", "上海·松江", "150–220元/天", "20-99人", "采购/供应链", "高胜率匹配", 94, "https://www.zhipin.com/job_detail/7e7d13ce39e7c8a70ndz2Nu1EVZX.html"],
  ["CoCo都可", "供应链实习生", "上海", "150–200元/天", "1000-9999人", "采购/供应链", "高胜率匹配", 92, "https://www.zhipin.com/job_detail/5f97c06c5936322f03Jy2dW8FFRX.html"],
  ["晶丰明源", "供应链计划专员", "上海·浦东", "10–14K·14薪", "500-999人", "采购/供应链", "高胜率匹配", 91, "https://www.zhipin.com/job_detail/f6a583251cc5cfd90nB909m8FVdZ.html"],
  ["小卫科技", "供应链运营助理", "上海·宝山", "150–180元/天", "20-99人", "采购/供应链", "高胜率匹配", 91, "https://www.zhipin.com/job_detail/48615571c503f8c30nZz2ty6F1VZ.html"],

  ["杭州软星科技", "产品经理实习生", "杭州", "130–200元/天", "20-99人", "业务/产品运营", "重点海投", 89, "https://www.zhipin.com/job_detail/3b2c793ebbb2b51f03d72dq1GFJX.html"],
  ["慧之安", "产品经理实习生", "杭州·滨江", "170–230元/天", "20-99人", "业务/产品运营", "重点海投", 89, "https://www.zhipin.com/job_detail/bd9857cc4d919aa10nd-09y0FVVX.html"],
  ["智海星河", "Agent产品经理实习生", "杭州·上城", "200–300元/天", "20-99人", "业务/产品运营", "重点海投", 89, "https://www.zhipin.com/job_detail/572672cf34bec40b03F53Nq0FFJV.html"],
  ["上海图源素", "产品经理实习生", "杭州·西湖", "130–250元/天", "20-99人", "业务/产品运营", "重点海投", 88, "https://www.zhipin.com/job_detail/ed62ef7301ca850b1Hxy2t-0EVVX.html"],
  ["网易", "产品经理实习生", "杭州·滨江", "150–200元/天", "10000人以上", "业务/产品运营", "重点海投", 88, "https://www.zhipin.com/job_detail/679d2f0dba13ae081Hx-2tS1GFVT.html"],
  ["造物方舟", "产品经理实习生", "杭州·余杭", "120–230元/天", "20-99人", "业务/产品运营", "重点海投", 87, "https://www.zhipin.com/job_detail/b4f9b588022fc98f03J93ty_F1VS.html"],
  ["杭州影咖信息科技", "经理助理实习生", "杭州·西湖", "100–200元/天", "20-99人", "项目管理/PMO", "重点海投", 86, "https://www.zhipin.com/job_detail/6af30379e3cffd730nB629u7GVNS.html"],
  ["浙江迈风网络科技", "产品经理实习生", "杭州·西湖", "150–200元/天", "20-99人", "业务/产品运营", "重点海投", 86, "https://www.zhipin.com/job_detail/84e29781f9e09c9503N-2dW_ElJQ.html"],
  ["莱域科技", "软件实施项目经理实习生", "杭州·萧山", "3–4K", "100-499人", "项目管理/PMO", "重点海投", 86, "https://www.zhipin.com/job_detail/77e97df0086166a21nZ82Ny5FFVT.html"],
  ["浙期实业", "储备项目经理", "杭州·西湖", "5–10K", "100-499人", "经营/数据支持", "重点海投", 85, "https://www.zhipin.com/job_detail/d95aaad6dc0ce08703x8296_FFFY.html"],
  ["晨安股份", "初级项目经理", "杭州·西湖", "7–11K·14薪", "100-499人", "项目管理/PMO", "重点海投", 85, "https://www.zhipin.com/job_detail/d52aa68de1bc3db60nB63927GVZU.html"],
  ["崇上科赛", "机器人项目经理", "杭州·萧山", "15–20K", "20-99人", "项目管理/PMO", "重点海投", 84, "https://www.zhipin.com/job_detail/5c6355cc514311aa03x63du4FlRQ.html"],
  ["杭州摩英数智科技", "零代码项目经理", "杭州·余杭", "5–7K", "0-20人", "项目管理/PMO", "重点海投", 84, "https://www.zhipin.com/job_detail/4ba8d7d3779e627a03J73di1F1JS.html"],
  ["智驭", "供应链实习生", "上海·长宁", "150–200元/天", "100-499人", "采购/供应链", "重点海投", 89, "https://www.zhipin.com/job_detail/83d410e5c49e9df10nR539S8FFNW.html"],
  ["乐元素", "供应链管理实习生", "上海·黄浦", "160–200元/天", "1000-9999人", "采购/供应链", "重点海投", 88, "https://www.zhipin.com/job_detail/74a27a733cc6663703d80968GVdX.html"],
  ["元气森林", "供应链实习生", "上海·黄浦", "180–230元/天", "1000-9999人", "采购/供应链", "重点海投", 88, "https://www.zhipin.com/job_detail/1ac2a8cea23c36340nB73dm_EVBR.html"],
  ["上海先臣", "供应链助理", "上海·闵行", "150–250元/天", "0-20人", "采购/供应链", "重点海投", 86, "https://www.zhipin.com/job_detail/ed447ba04d84fb3b0nd82N-9F1BY.html"],
  ["奇立国际物流", "供应链专员", "上海·杨浦", "180–200元/天", "0-20人", "采购/供应链", "重点海投", 84, "https://www.zhipin.com/job_detail/8c5da4094f2a94840nd_29W4FFNZ.html"],
  ["紫燕珺斓", "外贸和供应链运营助理", "上海·徐汇", "100–200元/天", "0-20人", "采购/供应链", "重点海投", 84, "https://www.zhipin.com/job_detail/abfe2b4673fe16200nZ829i_F1RV.html"],
  ["上海赟贯数字科技", "供应链咨询顾问实习生", "上海·徐汇", "5–8K·13薪", "20-99人", "采购/供应链", "重点海投", 83, "https://www.zhipin.com/job_detail/bdab5f74856edc940ndy2964ElBS.html"],
  ["谈辞文化", "运营实习生", "杭州·拱墅", "150–180元/天", "20-99人", "业务/产品运营", "重点海投", 84, "https://www.zhipin.com/job_detail/d9f49bba8ac5cc9203d63dy-ElNZ.html"],
  ["杭州纳洋传媒", "运营实习生", "杭州·上城", "4–5K", "20-99人", "业务/产品运营", "重点海投", 83, "https://www.zhipin.com/job_detail/d2b68a0230dd032a0nR70ty4FVFR.html"],
  ["康健苗苗", "运营实习生", "杭州·余杭", "200–280元/天", "500-999人", "业务/产品运营", "重点海投", 83, "https://www.zhipin.com/job_detail/908af652369f193b0nJ53tq6GFJY.html"],
  ["克雷斯特", "运营实习生（27届以后）", "杭州·上城", "160–190元/天", "20-99人", "业务/产品运营", "重点海投", 82, "https://www.zhipin.com/job_detail/dfff9197d69fb8e10nZ52dW7F1FS.html"],
  ["骄享科技", "运营实习生", "杭州·余杭", "5–6K", "0-20人", "业务/产品运营", "重点海投", 82, "https://www.zhipin.com/job_detail/9d157626a0a35c250ndz09S1GVNU.html"],
  ["云集", "供应链方向运营实习生", "杭州·滨江", "160–180元/天", "1000-9999人", "采购/供应链", "重点海投", 82, "https://www.zhipin.com/job_detail/7e7a1ae751b2df8b03V92tW-GVNY.html"],
  ["脚本科技", "用户运营实习生", "杭州·余杭", "150–200元/天", "100-499人", "业务/产品运营", "重点海投", 81, "https://www.zhipin.com/job_detail/265cbf0ae774e2b20ndy2Nu8ElBZ.html"],

  ["杭州有待定亦文化科技", "运营实习生", "杭州·西湖", "100–120元/天", "20-99人", "业务/产品运营", "补量尝试", 78, "https://www.zhipin.com/job_detail/fada5bcc0fea5a580nd529y_GVtX.html"],
  ["尚米网络", "运营实习生", "杭州·余杭", "130–150元/天", "100-499人", "业务/产品运营", "补量尝试", 77, "https://www.zhipin.com/job_detail/a89d64243bd94f340nB_2t-0FlNQ.html"],
  ["上海聚杰网络", "运营实习生", "杭州·西湖", "100–150元/天", "20-99人", "业务/产品运营", "补量尝试", 76, "https://www.zhipin.com/job_detail/cc84470d458518f903Z809m1GVVS.html"],
  ["久爱致和", "直播运营实习生", "杭州·滨江", "150–200元/天", "500-999人", "业务/产品运营", "补量尝试", 75, "https://www.zhipin.com/job_detail/38ae2f60fe7165cf1XJ_0tq4FlFX.html"],
  ["美联控股", "公众号运营实习生", "杭州·萧山", "130–160元/天", "100-499人", "业务/产品运营", "补量尝试", 74, "https://www.zhipin.com/job_detail/4ac5854d8c45a4c10nZy2ti6EVRX.html"],
  ["遥望科技", "直播运营实习生（2027/2028可投）", "杭州", "150–160元/天", "1000-9999人", "业务/产品运营", "补量尝试", 80, "https://www.zhipin.com/job_detail/b665429645bb942a03x43t2_FVNS.html"],
  ["木塔与天空", "营地及研学项目经理实习生", "杭州·滨江", "100–150元/天", "0-20人", "项目管理/PMO", "补量尝试", 72, "https://www.zhipin.com/job_detail/017c908684f7462603V53Nm6EFVU.html"],
  ["枫乔环境", "园林绿化项目经理实习生", "杭州·上城", "3–4K", "20-99人", "生产/质量支持", "补量尝试", 68, "https://www.zhipin.com/job_detail/de3d1dd248d231690nZ43dq5FlFW.html"],
];

export const bossMarketJobs: BossMarketJob[] = seeds.map((seed, index) => {
  const [company, role, city, salary, companySize, track, priority, fitScore, bossUrl] = seed;
  return {
    id: `boss-direct-${String(index + 1).padStart(3, "0")}`,
    company,
    role,
    city,
    salary,
    companySize,
    experience: "在校生·日常实习",
    education: "大专/本科及以上",
    track,
    priority,
    fitScore,
    availability: "职位详情直链",
    reason: reasons[track],
    evidence: evidence[track],
    gap: priority === "高胜率匹配" ? "确认每周到岗天数后，按该 JD 定制简历首段" : priority === "重点海投" ? "打开详情页核对毕业年份与实习周期" : "先核验职责、排班和培养机制再决定投递",
    bossUrl,
  };
});

export const bossMarketMeta = {
  sourceDate: "2026.08.11",
  source: "BOSS直聘职位详情页",
  total: bossMarketJobs.length,
  highFit: bossMarketJobs.filter((job) => job.priority === "高胜率匹配").length,
  recent: bossMarketJobs.length,
  note: "本模块仅保留已经取得 BOSS job_detail 职位详情地址的岗位，点击后直接进入对应公司的岗位职责与任职要求，不再跳转到搜索聚合页。BOSS 可能要求登录或安全验证；若招聘方下线岗位，详情页也可能失效。匹配层级是基于 JD 与经历证据的相对优先级，不是录取概率。",
};
