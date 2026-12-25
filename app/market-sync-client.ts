export type JobLivenessStatus = "open" | "closed" | "verify";

export type JobStatusRecord = {
  status: JobLivenessStatus;
  httpCode: number;
  checkedAt: string;
  note: string;
  manual?: boolean;
};

export type DiscoveredAnnouncement = {
  id: string;
  organization: string;
  title: string;
  track: string;
  category: string;
  location: string;
  publishedAt: string;
  fitScore: number;
  reason: string;
  evidence: string[];
  url: string;
  source: string;
};

export type MarketLiveFeed = {
  version: 1;
  syncedAt: string;
  scheduleRule: string;
  nextFridaySync: string;
  summary: {
    totalChecked: number;
    openCount: number;
    closedCount: number;
    verifyCount: number;
    newAnnouncementsCount: number;
  };
  jobStatuses: Record<string, JobStatusRecord>;
  newAnnouncements: DiscoveredAnnouncement[];
};

export type MarketApiConfig = {
  githubPat: string;
  serperApiKey: string;
  customKeywords: string;
};

const FEED_CACHE_KEY = "lk-offer-os-market-live-feed-v1";
const MANUAL_STATUS_KEY = "lk-offer-os-market-manual-status-v1";
const API_CONFIG_KEY = "lk-offer-os-market-api-config-v1";

const CLOUD_RAW_FEED_URL =
  "https://raw.githubusercontent.com/LU36366/-GSA/agent/resume-os/public/data/market-live-feed.json";

export function getNextFridayBeijingLabel(now = new Date()): string {
  const d = new Date(now);
  const day = d.getUTCDay();
  let diff = (5 - day + 7) % 7;
  if (diff === 0 && d.getUTCHours() >= 1) diff = 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return `${d.toISOString().slice(0, 10)} 09:00（周五自动更新）`;
}

export function loadCachedMarketFeed(): MarketLiveFeed | null {
  try {
    const raw = localStorage.getItem(FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketLiveFeed;
    if (parsed && parsed.jobStatuses && Array.isArray(parsed.newAnnouncements)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveCachedMarketFeed(feed: MarketLiveFeed) {
  try {
    localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(feed));
  } catch {
    // ignore
  }
}

export function loadManualJobOverrides(): Record<string, JobStatusRecord> {
  try {
    const raw = localStorage.getItem(MANUAL_STATUS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, JobStatusRecord>;
  } catch {
    return {};
  }
}

export function saveManualJobOverrides(overrides: Record<string, JobStatusRecord>) {
  try {
    localStorage.setItem(MANUAL_STATUS_KEY, JSON.stringify(overrides));
  } catch {
    // ignore
  }
}

export function loadMarketApiConfig(): MarketApiConfig {
  try {
    const raw = localStorage.getItem(API_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MarketApiConfig>;
      return {
        githubPat: parsed.githubPat ?? "",
        serperApiKey: parsed.serperApiKey ?? "",
        customKeywords: parsed.customKeywords ?? "2028届校招 OR 2027暑期实习 数据分析 项目管理 供应链",
      };
    }
  } catch {
    // ignore
  }
  return {
    githubPat: "",
    serperApiKey: "",
    customKeywords: "2028届校招 OR 2027暑期实习 数据分析 项目管理 供应链",
  };
}

export function saveMarketApiConfig(cfg: MarketApiConfig) {
  try {
    localStorage.setItem(API_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function scoreLiveItem(text: string): { fitScore: number; track: string; evidence: string[] } {
  const t = text.toLowerCase();
  let score = 81;
  let track = "数据/经营分析";
  const evidence: string[] = [];

  if (/项目|pm|pmo|供应链|采购|制造|汽车|硬件|量产|质量/.test(t)) {
    score += 9;
    track = /供应链|采购/.test(t) ? "采购/供应链" : "项目管理/PMO";
    evidence.push("AUMOVIO 量产PM与物料治理");
  }
  if (/数据|统计|sql|python|分析|商业|指标|bi/.test(t)) {
    score += 7;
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

export async function fetchInitialMarketFeed(): Promise<MarketLiveFeed | null> {
  // 1. Try cloud raw feed first (always reflects latest Friday GitHub Actions run across both sites!)
  try {
    const cloudRes = await fetch(`${CLOUD_RAW_FEED_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (cloudRes.ok) {
      const data = (await cloudRes.json()) as MarketLiveFeed;
      saveCachedMarketFeed(data);
      return data;
    }
  } catch {
    // fallback to local static bundle
  }

  try {
    const localRes = await fetch(`${import.meta.env.BASE_URL}data/market-live-feed.json?t=${Date.now()}`);
    if (localRes.ok) {
      const data = (await localRes.json()) as MarketLiveFeed;
      saveCachedMarketFeed(data);
      return data;
    }
  } catch {
    // fallback to localStorage cache
  }

  return loadCachedMarketFeed();
}

/**
 * Live Browser API Sync triggered by clicking the Refresh Button in Section 05!
 * Combines:
 * 1. Latest Cloud Friday Audit Snapshot (`market-live-feed.json`)
 * 2. Real-time GitHub Public Search REST API for newly published/updated campus & internship announcements
 * 3. Optional Serper.dev Web Search API (if user configured an API key)
 * 4. Optional GitHub Actions `workflow_dispatch` trigger (if user configured a GitHub PAT)
 */
export async function runLiveMarketApiSync(
  config: MarketApiConfig,
  currentFeed: MarketLiveFeed | null,
  onProgress: (stepMsg: string) => void,
): Promise<{ feed: MarketLiveFeed; cloudDispatched: boolean; message: string }> {
  onProgress("1/3 正在拉取云端周五巡检快照（同步在招与已关闭岗位状态）……");
  const baseFeed: MarketLiveFeed = (await fetchInitialMarketFeed()) ??
    currentFeed ?? {
      version: 1,
      syncedAt: new Date().toISOString(),
      scheduleRule: "每周五 09:00（北京时间）GitHub Actions 自动检索更新",
      nextFridaySync: getNextFridayBeijingLabel(),
      summary: { totalChecked: 195, openCount: 0, closedCount: 0, verifyCount: 0, newAnnouncementsCount: 0 },
      jobStatuses: {},
      newAnnouncements: [],
    };

  const mergedAnnouncements = [...baseFeed.newAnnouncements];
  const seenUrls = new Set(mergedAnnouncements.map((a) => a.url));

  onProgress("2/3 正在调用公开检索 API 获取新发布的校招 / 实习招聘公告……");

  // Live GitHub Public REST API Search (CORS-friendly, zero-auth required, higher quota if PAT supplied)
  const ghHeaders: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (config.githubPat.trim()) {
    ghHeaders.Authorization = `Bearer ${config.githubPat.trim()}`;
  }

  try {
    const repoQuery = encodeURIComponent("校招 OR 秋招 OR 春招 OR 暑期实习 OR 实习内推 pushed:>2026-06-01");
    const ghRes = await fetch(
      `https://api.github.com/search/repositories?q=${repoQuery}&sort=updated&order=desc&per_page=10`,
      { headers: ghHeaders },
    );
    if (ghRes.ok) {
      const ghJson = (await ghRes.json()) as {
        items?: {
          id: number;
          name: string;
          description: string | null;
          html_url: string;
          stargazers_count: number;
          pushed_at: string;
          owner?: { login?: string };
        }[];
      };
      for (const repo of ghJson.items ?? []) {
        if (seenUrls.has(repo.html_url)) continue;
        const text = `${repo.name} ${repo.description ?? ""}`;
        if (!/校招|秋招|春招|实习|招聘|offer|campus|intern|job/i.test(text)) continue;
        const scored = scoreLiveItem(text);
        seenUrls.add(repo.html_url);
        mergedAnnouncements.unshift({
          id: `live-gh-${repo.id}`,
          organization: repo.owner?.login ?? "GitHub 实时校招情报",
          title: `${repo.name}（★ ${repo.stargazers_count} · 实时更新招聘汇总）`,
          track: scored.track,
          category: "API 实时检索公告",
          location: "全国 / 江浙沪 / 线上汇总",
          publishedAt: (repo.pushed_at || new Date().toISOString()).slice(0, 10),
          fitScore: scored.fitScore,
          reason: repo.description || "通过公开 API 实时检索到的最新校招与实习岗位追踪看板。",
          evidence: scored.evidence,
          url: repo.html_url,
          source: "GitHub Search Live API",
        });
      }
    }
  } catch {
    // ignore rate-limit or offline
  }

  // Optional: Serper.dev Google Search API for fresh Chinese recruitment bulletins
  if (config.serperApiKey.trim()) {
    onProgress("2.5/3 正在通过 Serper 搜索 API 检索全网最新校招与实习招聘公告……");
    try {
      const serperRes = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "X-API-KEY": config.serperApiKey.trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: config.customKeywords.trim() || "2028届校招 OR 2027暑期实习 招聘公告 数据分析 项目管理 供应链",
          gl: "cn",
          hl: "zh-cn",
          tbs: "qdr:w",
          num: 10,
        }),
      });
      if (serperRes.ok) {
        const serperData = (await serperRes.json()) as {
          organic?: { title: string; link: string; snippet?: string; date?: string }[];
        };
        for (const item of serperData.organic ?? []) {
          if (!item.link || seenUrls.has(item.link)) continue;
          const scored = scoreLiveItem(`${item.title} ${item.snippet ?? ""}`);
          seenUrls.add(item.link);
          mergedAnnouncements.unshift({
            id: `serper-${crypto.randomUUID()}`,
            organization: new URL(item.link).hostname.replace(/^www\./, ""),
            title: item.title,
            track: scored.track,
            category: "全网本周新发公告",
            location: "见公告详情",
            publishedAt: item.date || new Date().toISOString().slice(0, 10),
            fitScore: scored.fitScore,
            reason: item.snippet || "本周新检索到的校招/实习招聘公告。",
            evidence: scored.evidence,
            url: item.link,
            source: "Serper 联网搜索 API",
          });
        }
      }
    } catch {
      // ignore invalid key or network error
    }
  }

  // Optional: Trigger server-side GitHub Actions 195-link deep crawler if GitHub PAT is configured
  let cloudDispatched = false;
  if (config.githubPat.trim()) {
    onProgress("3/3 正在通过 GitHub REST API 唤醒云端 195 岗全量验活工作流……");
    try {
      const dispatchRes = await fetch(
        "https://api.github.com/repos/LU36366/-GSA/actions/workflows/update-job-market.yml/dispatches",
        {
          method: "POST",
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${config.githubPat.trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ref: "agent/resume-os" }),
        },
      );
      if (dispatchRes.status === 204 || dispatchRes.ok) {
        cloudDispatched = true;
      }
    } catch {
      // ignore
    }
  }

  const dedupedAnnouncements = mergedAnnouncements
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, 30);

  const statuses = Object.values(baseFeed.jobStatuses);
  const updatedFeed: MarketLiveFeed = {
    ...baseFeed,
    syncedAt: new Date().toISOString(),
    nextFridaySync: getNextFridayBeijingLabel(),
    summary: {
      totalChecked: statuses.length || 195,
      openCount: statuses.filter((s) => s.status === "open").length,
      closedCount: statuses.filter((s) => s.status === "closed").length,
      verifyCount: statuses.filter((s) => s.status === "verify").length,
      newAnnouncementsCount: dedupedAnnouncements.length,
    },
    newAnnouncements: dedupedAnnouncements,
  };

  saveCachedMarketFeed(updatedFeed);

  const msg = cloudDispatched
    ? `API 实时同步完成！当前有效入口 ${updatedFeed.summary.openCount} 个，已识别关闭/失效 ${updatedFeed.summary.closedCount} 个，最新公告 ${updatedFeed.summary.newAnnouncementsCount} 条；同时已唤醒 GitHub 云端爬虫后台重扫。`
    : `API 实时同步完成！当前有效入口 ${updatedFeed.summary.openCount} 个，已识别关闭/失效 ${updatedFeed.summary.closedCount} 个，汇聚最新招聘公告 ${updatedFeed.summary.newAnnouncementsCount} 条。`;

  return { feed: updatedFeed, cloudDispatched, message: msg };
}
