import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outPath = path.join(rootDir, "public", "data", "market-live-feed.json");

// ============================================================================
// 1. Extract All 195 Built-in Jobs from app/*.ts
// ============================================================================
function extractExistingJobs() {
  const jobs = [];

  // A. opportunity-market-part-1..4.ts (opp-001 .. opp-110)
  for (let part = 1; part <= 4; part++) {
    const file = path.join(rootDir, "app", `opportunity-market-part-${part}.ts`);
    if (!fs.existsSync(file)) continue;
    const content = fs.readFileSync(file, "utf8");
    const blocks = content.split(/\{\s*\r?\n\s*id:\s*"/).slice(1);
    for (const block of blocks) {
      const id = block.match(/^([^"]+)"/)?.[1];
      const company = block.match(/company:\s*"([^"]+)"/)?.[1] ?? "";
      const role = block.match(/role:\s*"([^"]+)"/)?.[1] ?? "";
      const applyUrl = block.match(/applyUrl:\s*"([^"]+)"/)?.[1] ?? "";
      const updated = block.match(/updated:\s*"([^"]+)"/)?.[1] ?? "";
      if (id && applyUrl) jobs.push({ id, pool: "opportunity", company, role, url: applyUrl, updated });
    }
  }

  // B. market-data.ts (35 campus jobs)
  const marketFile = path.join(rootDir, "app", "market-data.ts");
  if (fs.existsSync(marketFile)) {
    const content = fs.readFileSync(marketFile, "utf8");
    const listStart = content.indexOf("export const marketJobs");
    const slice = listStart >= 0 ? content.slice(listStart) : content;
    const blocks = slice.split(/\{\s*\r?\n\s*id:\s*"/).slice(1);
    for (const block of blocks) {
      const id = block.match(/^([^"]+)"/)?.[1];
      const company = block.match(/company:\s*"([^"]+)"/)?.[1] ?? "";
      const role = block.match(/role:\s*"([^"]+)"/)?.[1] ?? "";
      const applyUrl = block.match(/applyUrl:\s*"([^"]+)"/)?.[1] ?? "";
      const updated = block.match(/updated:\s*"([^"]+)"/)?.[1] ?? "";
      if (id && applyUrl) jobs.push({ id, pool: "campus", company, role, url: applyUrl, updated });
    }
  }

  // C. boss-market-direct-data.ts (boss-direct-001 .. 050)
  const bossFile = path.join(rootDir, "app", "boss-market-direct-data.ts");
  if (fs.existsSync(bossFile)) {
    const content = fs.readFileSync(bossFile, "utf8");
    const seedLines = [...content.matchAll(/\[\s*"([^"]+)"\s*,\s*"([^"]+)"[\s\S]*?(https:\/\/www\.zhipin\.com\/job_detail\/[^"]+)\s*"\s*\]/g)];
    seedLines.forEach((m, idx) => {
      const id = `boss-direct-${String(idx + 1).padStart(3, "0")}`;
      jobs.push({ id, pool: "boss", company: m[1], role: m[2], url: m[3], updated: "2026.08.11" });
    });
  }

  return jobs;
}

// ============================================================================
// 2. Polite HTTP Liveness & Closed-Position Detection (No Anti-Bot Bypass)
// ============================================================================
const CLOSED_PATTERNS = [
  /职位已关闭/,
  /该职位已下线/,
  /职位已下线/,
  /停止招聘/,
  /该岗位已停止招聘/,
  /职位不存在/,
  /该职位不存在/,
  /招聘已结束/,
  /项目已结束/,
  /活动已结束/,
  /已停招/,
  /Position\s+Closed/i,
  /No\s+longer\s+accepting\s+applications/i,
  /This\s+job\s+is\s+no\s+longer\s+available/i,
  /Job\s+not\s+found/i,
];

async function checkSingleJob(job) {
  const checkedAt = new Date().toISOString();

  // BOSS Zhipin gates job_detail behind browser session / security check; do not scrape or bypass
  if (/zhipin\.com/i.test(job.url)) {
    return {
      status: "verify",
      httpCode: 200,
      checkedAt,
      note: "BOSS直聘需登录态打开核验在招状态",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(job.url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LKOfferOSJobChecker/1.0; +https://lu36366.github.io/-GSA/)",
        Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
      },
    });
    clearTimeout(timer);

    if (res.status === 404 || res.status === 410) {
      return {
        status: "closed",
        httpCode: res.status,
        checkedAt,
        note: `招聘页面返回 ${res.status}（岗位或公告已下线）`,
      };
    }

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return {
        status: "verify",
        httpCode: res.status,
        checkedAt,
        note: `官网需浏览器访问核验（HTTP ${res.status}）`,
      };
    }

    if (res.status >= 500) {
      return {
        status: "verify",
        httpCode: res.status,
        checkedAt,
        note: `招聘站点临时繁忙（HTTP ${res.status}）`,
      };
    }

    const contentType = res.headers.get("content-type") || "";
    if (/text\/html|application\/json/i.test(contentType)) {
      const text = (await res.text()).slice(0, 35000);
      const matchedClosed = CLOSED_PATTERNS.find((pat) => pat.test(text));
      if (matchedClosed) {
        return {
          status: "closed",
          httpCode: res.status,
          checkedAt,
          note: "页面检测到「已关闭/已下线/停止招聘」标识",
        };
      }
    }

    return {
      status: "open",
      httpCode: res.status,
      checkedAt,
      note: "官方投递入口可正常访问",
    };
  } catch (err) {
    clearTimeout(timer);
    const code = err?.cause?.code || err?.name || "NETWORK";
    if (code === "ENOTFOUND" || code === "ECONNREFUSED") {
      return {
        status: "closed",
        httpCode: 0,
        checkedAt,
        note: `域名或投递通道已停用（${code}）`,
      };
    }
    return {
      status: "verify",
      httpCode: 0,
      checkedAt,
      note: "跨境或限时响应超时，建议浏览器点击核验",
    };
  }
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return results;
}

// ============================================================================
// 3. Discover Newly Published Recruitment Announcements via Public APIs
// ============================================================================
function scoreForCandidate(text) {
  const t = text.toLowerCase();
  let score = 80;
  let track = "数据/经营分析";
  const evidence = [];

  if (/项目|pm|pmo|供应链|采购|制造|汽车|硬件|量产|质量/.test(t)) {
    score += 9;
    track = /供应链|采购/.test(t) ? "采购/供应链" : "项目管理/PMO";
    evidence.push("AUMOVIO 量产PM与物料治理");
  }
  if (/数据|统计|sql|python|分析|商业|指标|bi/.test(t)) {
    score += 7;
    if (track === "数据/经营分析") track = "数据/经营分析";
    evidence.push("统计学硕士 + SQL/Python链路");
  }
  if (/ai|大模型|产品|运营|agent|评测/.test(t)) {
    score += 5;
    if (!evidence.length) track = "AI应用/数据产品";
    evidence.push("Appen 数据产品原型 + 一知AI运营");
  }
  if (/2028|28届|2027|27届|实习|暑期|校招|秋招|春招/.test(t)) {
    score += 4;
  }
  if (!evidence.length) {
    evidence.push("统计学硕士", "跨职能数据化协同");
  }

  return {
    fitScore: Math.min(97, score),
    track,
    evidence: [...new Set(evidence)].slice(0, 3),
  };
}

const CURATED_OFFICIAL_PORTALS = [
  {
    id: "portal-continental-cn",
    organization: "Continental / AUMOVIO 汽车子集团",
    title: "大陆集团 & AUMOVIO 中国校园招聘与实习生官方通道",
    category: "核心目标官网直达",
    location: "上海 / 芜湖 / 重庆 / 长春",
    url: "https://jobs.continental.com/en/#/?location=China",
    desc: "前实习东家体系校招与项目/供应链岗位官方实时列表，老实习生背调与业务契合度最高。",
  },
  {
    id: "portal-bosch-cn",
    organization: "博世中国 (Bosch China) / 联合汽车电子",
    title: "博世中国校招与日常/暑期实习官方职位库（PM / 供应链 / 数据数字化）",
    category: "汽车Tier1官方公告",
    location: "上海 / 苏州 / 无锡 / 杭州",
    url: "https://careers.smartrecruiters.com/BoschGroup/china",
    desc: "Tier 1 龙头官方实时在招库，重点锁定项目管理、物流供应链计划及智能制造数据分析方向。",
  },
  {
    id: "portal-byd-campus",
    organization: "比亚迪集团校园招聘",
    title: "比亚迪校招与研发/供应链项目管理官方招聘门户",
    category: "新能源制造校招公告",
    location: "深圳 / 上海 / 西安 / 合肥",
    url: "https://job.byd.com/zpweb/zpweb/bulletinList.do?columnId=2",
    desc: "覆盖汽车工程、规划院、供应链管理及数据运营，对汽车前装项目经历高度友好。",
  },
  {
    id: "portal-catl-campus",
    organization: "宁德时代 (CATL) 校园招聘",
    title: "宁德时代校招与暑期实习官方公告（PMO / 供应链计划 / 质量数字化）",
    category: "新能源制造校招公告",
    location: "宁德 / 上海 / 苏州 / 合肥",
    url: "https://talent.catl.com/campus-recruitment",
    desc: "重度依赖量产节点管控、BOM/物料风险治理与统计质量分析能力。",
  },
  {
    id: "portal-bytedance-intern",
    organization: "字节跳动校园招聘",
    title: "字节跳动日常实习 / 暑期转正实习 / 校招实时岗位池（数据运营 / AI产品运营）",
    category: "头部互联网实时库",
    location: "上海 / 杭州 / 深圳 / 北京",
    url: "https://jobs.bytedance.com/campus/position?keywords=%E6%95%B0%E6%8D%AE%E8%BF%90%E8%90%A5",
    desc: "常年滚动更新日常与暑期转正实习，适合用适趣 A/B 实验 + Appen 数据产品 + 一知 SQL 投递。",
  },
  {
    id: "portal-alibaba-campus",
    organization: "阿里巴巴 / 淘天 / 阿里云校招",
    title: "阿里集团校园招聘与实习生官方公告栏（商业分析 / 产品运营 / 供应链）",
    category: "头部互联网实时库",
    location: "杭州 / 上海",
    url: "https://talent.alibaba.com/campus/position-list?lang=zh",
    desc: "江浙沪核心靶心，重点追踪淘天商业分析、菜鸟供应链计划与阿里云 ToB 业务运营。",
  },
];

async function discoverNewAnnouncements() {
  const discovered = [];
  const ghHeaders = {
    Accept: "application/vnd.github+json",
    "User-Agent": "LKOfferOS-MarketSync/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  // 1. Query GitHub Public Search API for fresh Chinese Campus Recruitment / Internship boards
  const queries = [
    "校招 OR 秋招 OR 春招 OR 暑期实习 pushed:>2026-06-01",
    "2027校招 OR 2028校招 OR 实习内推 pushed:>2026-06-01",
  ];

  for (const q of queries) {
    try {
      const apiUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=10`;
      const res = await fetch(apiUrl, { headers: ghHeaders });
      if (!res.ok) continue;
      const data = await res.json();
      for (const repo of data.items ?? []) {
        const text = `${repo.name} ${repo.description || ""}`;
        if (!/校招|秋招|春招|实习|招聘|岗位|offer|campus|job|intern/i.test(text)) continue;
        if (discovered.some((d) => d.url === repo.html_url)) continue;

        const scored = scoreForCandidate(text);
        discovered.push({
          id: `gh-repo-${repo.id}`,
          organization: repo.owner?.login || "GitHub 开源招聘情报",
          title: `${repo.name}（★ ${repo.stargazers_count} · 持续更新校招/实习公告汇总）`,
          track: scored.track,
          category: "开源校招公告看板",
          location: "全国 / 江浙沪 / 线上汇总",
          publishedAt: (repo.pushed_at || repo.updated_at || new Date().toISOString()).slice(0, 10),
          fitScore: scored.fitScore,
          reason: repo.description || "开源社区实时维护的校招/实习投递链接与开岗状态汇总。",
          evidence: scored.evidence,
          url: repo.html_url,
          source: "GitHub 实时检索 API",
        });
      }
    } catch {
      // ignore transient network failure
    }
  }

  // 2. Verify & include Official Target Portals
  for (const portal of CURATED_OFFICIAL_PORTALS) {
    const check = await checkSingleJob({ url: portal.url });
    if (check.status === "closed") continue;
    const scored = scoreForCandidate(`${portal.title} ${portal.desc}`);
    discovered.push({
      id: portal.id,
      organization: portal.organization,
      title: portal.title,
      track: scored.track,
      category: portal.category,
      location: portal.location,
      publishedAt: new Date().toISOString().slice(0, 10),
      fitScore: scored.fitScore,
      reason: `${portal.desc}（本周巡检：${check.note}）`,
      evidence: scored.evidence,
      url: portal.url,
      source: "官方招聘门户实时巡检",
    });
  }

  return discovered.sort((a, b) => b.fitScore - a.fitScore).slice(0, 24);
}

function getNextFridayLabel(now = new Date()) {
  const d = new Date(now);
  const day = d.getUTCDay(); // 5 = Friday
  let diff = (5 - day + 7) % 7;
  if (diff === 0 && d.getUTCHours() >= 1) diff = 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return `${d.toISOString().slice(0, 10)} 09:00 (北京时间 周五)`;
}

async function main() {
  console.log("Extracting 195 built-in jobs...");
  const jobs = extractExistingJobs();
  console.log(`Found ${jobs.length} built-in jobs. Checking URL liveness (concurrency=12)...`);

  const statusList = await runPool(jobs, 12, async (job) => {
    const res = await checkSingleJob(job);
    return [job.id, res];
  });

  const jobStatuses = Object.fromEntries(statusList);
  const values = Object.values(jobStatuses);
  const openCount = values.filter((v) => v.status === "open").length;
  const closedCount = values.filter((v) => v.status === "closed").length;
  const verifyCount = values.filter((v) => v.status === "verify").length;

  console.log(`Liveness audit done: open=${openCount}, closed=${closedCount}, verify=${verifyCount}`);
  console.log("Fetching newly published recruitment announcements...");
  const newAnnouncements = await discoverNewAnnouncements();
  console.log(`Discovered ${newAnnouncements.length} active announcements/portals.`);

  const payload = {
    version: 1,
    syncedAt: new Date().toISOString(),
    scheduleRule: "每周五 09:00（北京时间）GitHub Actions 自动检索更新",
    nextFridaySync: getNextFridayLabel(),
    summary: {
      totalChecked: jobs.length,
      openCount,
      closedCount,
      verifyCount,
      newAnnouncementsCount: newAnnouncements.length,
    },
    jobStatuses,
    newAnnouncements,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Saved live market feed to ${outPath}`);
}

main().catch((err) => {
  console.error("Market sync failed:", err);
  process.exitCode = 1;
});
