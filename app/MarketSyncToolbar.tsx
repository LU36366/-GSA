import { useState } from "react";
import {
  getNextFridayBeijingLabel,
  saveMarketApiConfig,
  type MarketApiConfig,
  type MarketLiveFeed,
} from "./market-sync-client";

export type ClosedFilterMode = "hide_closed" | "show_all" | "only_closed";

type Props = {
  feed: MarketLiveFeed | null;
  effectiveCounts: {
    open: number;
    closed: number;
    verify: number;
    announcements: number;
  };
  closedFilter: ClosedFilterMode;
  onChangeClosedFilter: (next: ClosedFilterMode) => void;
  apiConfig: MarketApiConfig;
  onChangeApiConfig: (next: MarketApiConfig) => void;
  isSyncing: boolean;
  syncProgress: string;
  syncResultMsg: string;
  onTriggerSync: () => void;
  onOpenAnnouncementsTab: () => void;
};

export function MarketSyncToolbar({
  feed,
  effectiveCounts,
  closedFilter,
  onChangeClosedFilter,
  apiConfig,
  onChangeApiConfig,
  isSyncing,
  syncProgress,
  syncResultMsg,
  onTriggerSync,
  onOpenAnnouncementsTab,
}: Props) {
  const [showSettings, setShowSettings] = useState(false);
  const [savedTip, setSavedTip] = useState("");

  const lastSyncText = feed?.syncedAt
    ? new Date(feed.syncedAt).toLocaleString("zh-CN", { hour12: false })
    : "等待首次同步";
  const nextFriday = feed?.nextFridaySync || getNextFridayBeijingLabel();

  function updateConfig(patch: Partial<MarketApiConfig>) {
    const next = { ...apiConfig, ...patch };
    onChangeApiConfig(next);
    saveMarketApiConfig(next);
    setSavedTip("已保存至本地浏览器");
    window.setTimeout(() => setSavedTip(""), 1800);
  }

  return (
    <div className="msync-card">
      <div className="msync-top">
        <div className="msync-info">
          <div className="msync-schedule-row">
            <span className="msync-cron-pill">⏰ 每周五 09:00 自动检索已开启</span>
            <small>下次自动巡检：{nextFriday} ｜ 最近更新：{lastSyncText}</small>
          </div>
          <h3>求职市场自动检索与岗位存活核验中枢</h3>
          <p>
            每周五通过 GitHub Actions 自动巡检全部岗位直链（识别已关闭/下线职位）并采集新发布的校招与实习公告；你也可以随时点击右侧按钮接入实时 API 立即刷新。
          </p>
        </div>

        <div className="msync-cta-col">
          <button
            type="button"
            className="msync-refresh-btn"
            onClick={onTriggerSync}
            disabled={isSyncing}
          >
            <span className={isSyncing ? "spin-icon" : ""}>↻</span>
            <strong>{isSyncing ? "正在接入 API 检索…" : "立即接入 API 检索更新"}</strong>
          </button>
          <button
            type="button"
            className="msync-config-toggle"
            onClick={() => setShowSettings((v) => !v)}
          >
            {showSettings ? "收起 API 配置 ▲" : "⚙️ API 接入与周五定时设置"}
          </button>
        </div>
      </div>

      {isSyncing && syncProgress && (
        <div className="msync-progress-bar" role="status">
          <span>{syncProgress}</span>
        </div>
      )}

      {!isSyncing && syncResultMsg && (
        <div className="msync-result-banner" role="status">
          <span>✓ {syncResultMsg}</span>
          <button type="button" onClick={onOpenAnnouncementsTab}>
            查看新发布招聘公告 →
          </button>
        </div>
      )}

      <div className="msync-metrics-bar">
        <div className="msync-stat-chips">
          <span className="mchip open">
            <i>●</i> 在招/入口有效 <strong>{effectiveCounts.open}</strong>
          </span>
          <button type="button" className="mchip new-ann" onClick={onOpenAnnouncementsTab}>
            <i>★</i> 新发布招聘公告 <strong>{effectiveCounts.announcements}</strong> <span>查看 →</span>
          </button>
          <button
            type="button"
            className={`mchip closed ${closedFilter === "only_closed" ? "active" : ""}`}
            onClick={() =>
              onChangeClosedFilter(closedFilter === "only_closed" ? "hide_closed" : "only_closed")
            }
          >
            <i>✕</i> 已关闭/下线 <strong>{effectiveCounts.closed}</strong>
          </button>
          <span className="mchip verify">
            <i>◐</i> 需登录态核验 <strong>{effectiveCounts.verify}</strong>
          </span>
        </div>

        <div className="msync-filter-switch" role="group" aria-label="已关闭岗位显示策略">
          <button
            type="button"
            className={closedFilter === "hide_closed" ? "active" : ""}
            onClick={() => onChangeClosedFilter("hide_closed")}
          >
            隐藏已关闭 ({effectiveCounts.closed})
          </button>
          <button
            type="button"
            className={closedFilter === "show_all" ? "active" : ""}
            onClick={() => onChangeClosedFilter("show_all")}
          >
            显示全部
          </button>
          <button
            type="button"
            className={closedFilter === "only_closed" ? "active" : ""}
            onClick={() => onChangeClosedFilter("only_closed")}
          >
            仅看已关闭
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="msync-settings-drawer">
          <div className="msync-settings-head">
            <div>
              <strong>API 检索源与每周五自动调度设置</strong>
              <p>
                默认已直连 <strong>GitHub 公开校招情报 API + 云端周五巡检数据源</strong>（无需配置即可点击上方按钮实时更新）。如需触发云端 195 岗深度验活或全网搜索，可在下方填入可选密钥（仅保存在本机浏览器 `localStorage`）。
              </p>
            </div>
            {savedTip && <em className="msync-saved-pill">{savedTip}</em>}
          </div>

          <div className="msync-settings-grid">
            <label>
              GitHub Token（可选 · 用于网页一键触发云端 Actions 195 岗全量验活）
              <input
                type="password"
                value={apiConfig.githubPat}
                onChange={(e) => updateConfig({ githubPat: e.target.value })}
                placeholder="github_pat_...（需 repo / workflow 权限，留空不影响默认 API 同步）"
              />
            </label>
            <label>
              Serper.dev 联网搜索 API Key（可选 · 实时抓取全网本周新发校招公告网页）
              <input
                type="password"
                value={apiConfig.serperApiKey}
                onChange={(e) => updateConfig({ serperApiKey: e.target.value })}
                placeholder="填入后点击更新将额外搜索全网近 7 天新发校招/实习公告"
              />
            </label>
            <label className="full-span">
              自定义招聘公告检索关键词（面向 28 届秋招 / 27 暑期实习）
              <input
                type="text"
                value={apiConfig.customKeywords}
                onChange={(e) => updateConfig({ customKeywords: e.target.value })}
                placeholder="2028届校招 OR 2027暑期实习 数据分析 项目管理 供应链"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
