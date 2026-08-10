export type BossPriority = "应届优先" | "可争取" | "挑战岗位";
export type BossTrack = "汽车/零部件" | "智能制造/自动化" | "新能源/储能" | "电子/半导体" | "工业供应链";

export type BossMarketJob = {
  id: string;
  company: string;
  role: string;
  city: string;
  salary: string;
  experience: string;
  education: string;
  track: BossTrack;
  priority: BossPriority;
  fitScore: number;
  reason: string;
  evidence: string[];
  bossUrl: string;
};

const hefeiProject = "https://www.zhipin.com/zhaopin/a881c63f5233990f03V_2dy6GA~~/";
const hefeiSpecialist = "https://m.zhipin.com/zhaopin/d1f8713aa993f782031y2NW0EQ~~/";
const hefeiProduction = "https://www.zhipin.com/zhaopin/9c4959f27027583e03Z50ti8EA~~/";
const suzhouProject = "https://m.zhipin.com/zhaopin/1cafce932688de1403F429S0Ew~~/";
const suzhouManager = "https://www.zhipin.com/zhaopin/b385d5aba145cd8c0nR629u-Fg~~/";
const pmProject = "https://www.zhipin.com/zhaopin/dda276ed98c6cada0nBz3du7/";
const shanghaiPmo = "https://www.zhipin.com/zhaopin/6fc4a870a4c655461HN939S7EA~~/";
const nanjingPmo = "https://m.zhipin.com/zhaopin/a5ab5e149088582003B439i6Eg~~/";
const overseasProject = "https://www.zhipin.com/zhaopin/a7c1f9070d1a92ab0HB40t21/";

export const bossMarketJobs: BossMarketJob[] = [
  { id:"boss-01", company:"远景能源", role:"项目管理管培生", city:"合肥·蜀山区", salary:"2–3K（页面提示带宽忽略）", experience:"在校/应届", education:"本科", track:"新能源/储能", priority:"应届优先", fitScore:94, reason:"招聘口径直接覆盖在校/应届，项目现场安装、调试与运维协同可承接你的里程碑跟踪、跨团队协调和问题闭环经验。", evidence:["里程碑推进","跨部门协同","现场问题闭环"], bossUrl:hefeiProject },
  { id:"boss-02", company:"安徽中科中涣智能装备", role:"科研项目管理工程师", city:"合肥", salary:"13–25K·13薪", experience:"经验不限", education:"硕士", track:"新能源/储能", priority:"应届优先", fitScore:93, reason:"学历与经验门槛匹配，强调课题全过程、材料编制和信息分析，适合用项目台账、报告沉淀与数据分析案例切入。", evidence:["硕士匹配","全过程管理","信息分析"], bossUrl:hefeiProject },
  { id:"boss-03", company:"苏州赛腾", role:"项目管理 PM", city:"苏州·昆山", salary:"10–14K", experience:"经验不限", education:"本科", track:"智能制造/自动化", priority:"应届优先", fitScore:93, reason:"非标设备项目进度、评审、客户沟通与按期出货，与汽车项目节点推进和30人跨职能协同高度同构；需突出英语工作能力。", evidence:["设备项目进度","客户沟通","交付节点"], bossUrl:suzhouProject },
  { id:"boss-04", company:"快克股份", role:"PM 项目管理", city:"常州·武进区", salary:"7–12K·13薪", experience:"经验不限", education:"本科", track:"智能制造/自动化", priority:"应届优先", fitScore:92, reason:"自动化设备全流程管理、成本报价、交付和现场协调与AUMOVIO项目管理经历重合度高，是江浙沪制造业PM的重点沟通岗。", evidence:["全生命周期","成本/交付","现场协调"], bossUrl:pmProject },
  { id:"boss-05", company:"江苏方兴", role:"客户开发部·项目管理", city:"盐城", salary:"4–6K", experience:"经验不限", education:"本科", track:"汽车/零部件", priority:"应届优先", fitScore:91, reason:"汽车零部件项目从立项到SOP并涉及APQP文件，与你的VFF/PVS/BMG节点、材料断点与量产交付叙事直接匹配。", evidence:["汽车项目","SOP/APQP","量产交付"], bossUrl:overseasProject },
  { id:"boss-06", company:"博昊", role:"项目经理", city:"苏州·吴中区", salary:"7–10K·13薪", experience:"经验不限", education:"大专", track:"智能制造/自动化", priority:"应届优先", fitScore:89, reason:"气体分离净化设备制造背景，经验不限；可用项目计划、供应商/物料跟踪、异常闭环证明快速进入工业设备项目管理。", evidence:["制造设备","经验不限","异常闭环"], bossUrl:suzhouManager },
  { id:"boss-07", company:"安徽捷然供应链管理", role:"生产项目经理", city:"合肥·肥西县", salary:"10–11K", experience:"经验不限", education:"大专", track:"工业供应链", priority:"应届优先", fitScore:88, reason:"围绕物流/仓储项目的时间、成本、质量与运输异常协调，能直接复用物料断点台账和跨部门问题追踪能力。", evidence:["物流项目","时间成本质量","异常协调"], bossUrl:hefeiProduction },
  { id:"boss-08", company:"天力元", role:"项目管理", city:"合肥·包河区", salary:"4–8K", experience:"经验不限", education:"大专", track:"智能制造/自动化", priority:"应届优先", fitScore:85, reason:"设备安装、招标工程量、调试和进度执行属于偏实施型项目岗，门槛友好，可作为制造业PM入门与面试练兵。", evidence:["设备安装调试","进度执行","门槛友好"], bossUrl:hefeiSpecialist },
  { id:"boss-09", company:"浙江当代", role:"生产制造项目经理", city:"合肥·包河区", salary:"6–8K", experience:"1年以内", education:"高中", track:"智能制造/自动化", priority:"应届优先", fitScore:78, reason:"经验门槛低且岗位偏项目专员，适合作为快速积累现场交付经验的保底沟通岗，但平台与培养上限需面试核实。", evidence:["1年以内","现场项目","保底沟通"], bossUrl:hefeiProduction },

  { id:"boss-10", company:"合肥商巨", role:"项目管理专员", city:"合肥·瑶海区", salary:"7–8K·13薪", experience:"1–3年", education:"大专", track:"智能制造/自动化", priority:"可争取", fitScore:90, reason:"立项、节点计划、预算、采购、装配调试和试运行构成完整设备项目链路；实习中的里程碑与风险台账可用于争取放宽年限。", evidence:["节点计划","采购装调","试运行"], bossUrl:hefeiProject },
  { id:"boss-11", company:"中科采象", role:"研发项目管理工程师", city:"合肥·蜀山区", salary:"10–15K·14薪", experience:"1–3年", education:"本科", track:"智能制造/自动化", priority:"可争取", fitScore:90, reason:"制度流程、标准模板、风险与变更管理、知识库建设都与当前经历知识库和项目台账能力高度契合。", evidence:["流程优化","风险变更","知识库"], bossUrl:hefeiProject },
  { id:"boss-12", company:"安徽拓界电源", role:"项目管理工程师", city:"合肥·包河区", salary:"10–15K·13薪", experience:"1–3年", education:"本科", track:"新能源/储能", priority:"可争取", fitScore:89, reason:"储能PCS项目计划、预算、风险预警和按期交付与项目控制能力高度匹配，需补充新能源系统基础知识。", evidence:["项目计划","预算控制","风险预警"], bossUrl:hefeiSpecialist },
  { id:"boss-13", company:"212越野车", role:"项目管理工程师", city:"合肥·包河区", salary:"10–15K", experience:"1–3年", education:"本科", track:"汽车/零部件", priority:"可争取", fitScore:89, reason:"从立项、开发、量产到验收的全过程及阶段评审，与汽车项目里程碑和交付文档经验直接匹配。", evidence:["立项到量产","阶段评审","文档交付"], bossUrl:hefeiSpecialist },
  { id:"boss-14", company:"JEE", role:"CKD项目管理", city:"合肥·包河区", salary:"8–12K·15薪", experience:"1–3年", education:"本科", track:"汽车/零部件", priority:"可争取", fitScore:88, reason:"齐套性管理、装配需求拉通和模块协同与材料断点清单及跨职能推进非常贴合。", evidence:["齐套管理","装配协同","需求拉通"], bossUrl:hefeiProject },
  { id:"boss-15", company:"宏芯宇电子", role:"研发项目管理（芯片方向PM）", city:"合肥·蜀山区", salary:"12–24K", experience:"1–3年", education:"本科", track:"电子/半导体", priority:"可争取", fitScore:86, reason:"需求分析、产品定义与开发计划可迁移现有项目管理能力；行业知识跨度较大，建议先补半导体研发流程和关键术语。", evidence:["需求分析","开发计划","跨行业迁移"], bossUrl:hefeiProject },
  { id:"boss-16", company:"合肥影炬创新技术", role:"项目管理", city:"合肥·高新区", salary:"16–22K", experience:"1–3年", education:"本科", track:"智能制造/自动化", priority:"可争取", fitScore:86, reason:"科研项目的进度、质量、成本控制适合用项目节奏管理与报告机制证明能力，薪资较高意味着面试会更重视独立负责程度。", evidence:["进度质量成本","科研项目","高要求"], bossUrl:hefeiProject },
  { id:"boss-17", company:"合肥旋量科技", role:"项目经理", city:"合肥·肥西县", salary:"8–13K", experience:"1–3年", education:"本科", track:"智能制造/自动化", priority:"可争取", fitScore:85, reason:"工业自动化、物流分拣和机器人项目全生命周期覆盖需求、进度、成本、风险与验收，方向非常匹配但需验证实际技术门槛。", evidence:["工业自动化","机器人项目","验收交付"], bossUrl:hefeiProduction },
  { id:"boss-18", company:"上海艾福亿维虎威", role:"汽车项目管理 PMO", city:"合肥·蜀山区", salary:"9–14K", experience:"1–3年", education:"本科", track:"汽车/零部件", priority:"可争取", fitScore:84, reason:"汽车研发PMO及跨职能沟通与AUMOVIO经历最接近；岗位写明2–3年，适合作为高匹配挑战投递。", evidence:["汽车PMO","跨职能协同","项目节奏"], bossUrl:hefeiProject },
  { id:"boss-19", company:"常州常衡德宇粉体", role:"项目管理", city:"常州·武进区", salary:"4–6K·13薪", experience:"1–3年", education:"大专", track:"智能制造/自动化", priority:"可争取", fitScore:76, reason:"通用设备项目跟踪与客户沟通可作为项目管理入门岗，但岗位偏销售性质且薪资较低，建议只做补量。", evidence:["设备项目","客户沟通","补量岗位"], bossUrl:overseasProject },

  { id:"boss-20", company:"合肥经纬电子", role:"汽车项目管理", city:"合肥·包河区", salary:"10–14K", experience:"3–5年", education:"本科", track:"汽车/零部件", priority:"挑战岗位", fitScore:84, reason:"QFD、客户节点、内部开发计划与汽车项目经验高度相关，但年限明显偏高；简历应突出独立推进和跨部门结果。", evidence:["QFD","客户节点","开发计划"], bossUrl:hefeiProject },
  { id:"boss-21", company:"日立能源", role:"研发项目管理工程师", city:"合肥·经开区", salary:"12–20K·16薪", experience:"3–5年", education:"硕士", track:"新能源/储能", priority:"挑战岗位", fitScore:82, reason:"硕士和研发项目方向吻合，国际化平台值得挑战；需用复杂项目协调与英语沟通证明可替代部分年限。", evidence:["硕士匹配","研发项目","国际平台"], bossUrl:hefeiProject },
  { id:"boss-22", company:"昆山联滔电子", role:"项目管理工程师", city:"苏州·昆山", salary:"13–25K", experience:"3–5年", education:"本科", track:"电子/半导体", priority:"挑战岗位", fitScore:82, reason:"跨研发、设计、品质与生产运营的NPI交付逻辑很匹配，但工作年限偏高；适合用汽车项目跨职能协同争取。", evidence:["NPI交付","跨部门资源","项目计划"], bossUrl:suzhouProject },
  { id:"boss-23", company:"优瑞玛特合心", role:"项目管理工程师", city:"苏州·昆山", salary:"10–15K", experience:"3–5年", education:"本科", track:"智能制造/自动化", priority:"挑战岗位", fitScore:81, reason:"明确要求非标自动化及汽车零部件经验，行业贴合但年限不足；若英语好可作为加分项沟通。", evidence:["非标自动化","汽车零部件","英语"], bossUrl:suzhouProject },
  { id:"boss-24", company:"新尚思", role:"PM 项目管理", city:"苏州·吴江区", salary:"8–13K", experience:"3–5年", education:"本科", track:"智能制造/自动化", priority:"挑战岗位", fitScore:80, reason:"客户规格拆解、跨光学/机构/电气/软件团队协调与项目方案验证非常适合STAR叙事，但需补技术域理解。", evidence:["需求拆解","多团队协同","方案验证"], bossUrl:pmProject },
  { id:"boss-25", company:"中汽创智", role:"PMO工程师", city:"南京·江宁区", salary:"13–17K·14薪", experience:"3–5年", education:"本科", track:"汽车/零部件", priority:"挑战岗位", fitScore:80, reason:"客户项目立项、过程监控、例会与重大问题推进高度吻合；汽车平台优秀，但经验年限是主要缺口。", evidence:["客户项目","过程监控","问题推进"], bossUrl:nanjingPmo },
  { id:"boss-26", company:"追觅科技", role:"项目经理", city:"苏州·吴中区", salary:"15–25K·15薪", experience:"3–5年", education:"本科", track:"智能制造/自动化", priority:"挑战岗位", fitScore:78, reason:"硬件产品开发、Kick-off与节点跟踪匹配，平台和薪资有吸引力；建议突出产品开发全链路并谨慎评估强度。", evidence:["硬件开发","Kick-off","高强度"], bossUrl:suzhouManager },
  { id:"boss-27", company:"奇瑞汽车", role:"汽车项目管理", city:"合肥", salary:"15–20K·15薪", experience:"3–5年", education:"本科", track:"汽车/零部件", priority:"挑战岗位", fitScore:78, reason:"主机厂品牌与汽车项目方向高度相关，但岗位更偏车控APP定义与测试，需补软件产品与车联网知识。", evidence:["主机厂","车控APP","产品测试"], bossUrl:hefeiProject },
  { id:"boss-28", company:"技涵电子", role:"项目管理", city:"上海·松江区", salary:"15–28K·13薪", experience:"5–10年", education:"本科", track:"汽车/零部件", priority:"挑战岗位", fitScore:72, reason:"项目流程、看板和数据监控与PMO能力匹配，但资历门槛较高；更适合作为岗位能力标杆而非主投。", evidence:["项目流程","项目看板","能力标杆"], bossUrl:shanghaiPmo },
];

export const bossMarketMeta = {
  sourceDate: "2026.08.10",
  source: "BOSS直聘公开岗位聚合页",
  total: bossMarketJobs.length,
  note: "岗位随时上下线；当前链接指向对应 BOSS 聚合结果页。优先核验在校/应届与经验不限岗位，1–3 年岗位用于主动争取，3 年以上仅作挑战和能力标杆。",
};
