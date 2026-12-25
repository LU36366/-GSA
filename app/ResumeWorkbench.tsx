"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type InputHTMLAttributes,
} from "react";
import { AtsResumePreview } from "./AtsResumePreview";
import { bossMarketJobs, bossMarketMeta, type BossPriority, type BossTrack } from "./boss-market-data";
import {
  candidateProfile,
  downloads,
  openSourceBenchmarks,
  projectExperiences,
  roleProfiles,
  stories,
  type RoleId,
  type Story,
  type StudyBridgeLink,
} from "./data";
import { classifyInternshipFiles, type ImportedInternship } from "./file-import";
import {
  analyzeJDBatch,
  formatBatchAnalysis,
  parseJDBatchInput,
  type JDEntry,
} from "./jd-analysis";
import { jdFileAccept, readJDFiles, type JDReadProgress } from "./jd-file-reader";
import { loadLocalStories, saveLocalStories } from "./knowledge-storage";
import { marketJobs, marketMethodology, marketTierMeta, type MarketIndustry, type MarketTier } from "./market-data";
import { MarketSyncToolbar, type ClosedFilterMode } from "./MarketSyncToolbar";
import {
  fetchInitialMarketFeed,
  loadManualJobOverrides,
  loadMarketApiConfig,
  runLiveMarketApiSync,
  saveManualJobOverrides,
  type JobLivenessStatus,
  type JobStatusRecord,
  type MarketApiConfig,
  type MarketLiveFeed,
} from "./market-sync-client";
import { OfferPipelinePanel } from "./OfferPipelinePanel";
import {
  loadOfferPipeline,
  saveOfferPipeline,
  type OfferApplication,
  type RecruitmentBatch,
} from "./offer-pipeline-storage";
import {
  opportunityJobs,
  opportunityMarketMeta,
  type CompanyFocus,
  type OpportunityDirection,
  type OpportunityPriority,
  type RecruitmentNature,
} from "./opportunity-market-data";
import { THEME_PREF_KEY } from "./study-engine";
import { StudyRoomPanel, type StudySubRoute } from "./StudyRoomPanel";

type View = "overview" | "study" | "workbench" | "pipeline" | "market" | "archive";
type ThemePalette = "forest" | "blue" | "sand" | "night";

const THEME_OPTIONS: { id: ThemePalette; label: string; desc: string }[] = [
  { id: "forest", label: "松墨森林", desc: "默认高定书卷风" },
  { id: "blue", label: "雾蓝极简", desc: "参考 GitHub Primer" },
  { id: "sand", label: "暖纸护眼", desc: "参考 Solarized 长读" },
  { id: "night", label: "夜紫暗光", desc: "参考 Linear 夜间沉浸" },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, "");
}

function isLegacyAppenStory(story: Story) {
  return /appen/i.test(story.company) && !story.id.startsWith("APPEN-");
}

function analyzeJD(jd: string, role: RoleId) {
  const profile = roleProfiles[role];
  const text = normalize(jd);
  let detected = profile.capabilities.filter((capability) =>
    capability.terms.some((term) => text.includes(normalize(term))),
  );

  if (detected.length < 3) detected = profile.capabilities.slice(0, 5);

  const score = Math.round(
    (detected.reduce((sum, capability) => sum + capability.coverage, 0) / detected.length) * 100,
  );
  const matches = detected.filter((item) => item.coverage >= 0.75);
  const partial = detected.filter((item) => item.coverage < 0.75);

  return { score, matches, partial };
}

function parseHashToViewAndRoute(hashRaw: string): { view: View; studyRoute: StudySubRoute | null } {
  const path = hashRaw.replace(/^#/, "").trim();
  if (!path || path === "overview") return { view: "overview", studyRoute: null };
  if (path === "resume" || path === "workbench") return { view: "workbench", studyRoute: null };
  if (path === "pipeline" || path === "offers") return { view: "pipeline", studyRoute: null };
  if (path === "market") return { view: "market", studyRoute: null };
  if (path === "archive" || path === "knowledge" || path === "files") return { view: "archive", studyRoute: null };

  // Legacy & unified Scenario Study Room hash routes (#learn, #concept/..., #lesson/..., #project/..., #interview, #review, #resources, etc.)
  if (path === "learn") return { view: "study", studyRoute: { kind: "home" } };
  if (path === "social") return { view: "study", studyRoute: { kind: "home", track: 4 } };
  if (/^course\/[0-4]$/.test(path)) return { view: "study", studyRoute: { kind: "home", track: Number(path.slice(7)) } };
  if (path.startsWith("concept/")) return { view: "study", studyRoute: { kind: "concept", conceptKey: path.slice(8) } };
  if (path.startsWith("lesson/")) return { view: "study", studyRoute: { kind: "lesson", lessonId: path.slice(7) } };
  if (path.startsWith("project/")) return { view: "study", studyRoute: { kind: "workshop", workshopKey: path.slice(8) } };
  if (path === "projects" || path === "workshops") return { view: "study", studyRoute: { kind: "home", mode: "workshops" } };
  if (path === "interview") return { view: "study", studyRoute: { kind: "interview" } };
  if (/^bank\/[0-4]$/.test(path)) return { view: "study", studyRoute: { kind: "interview", track: Number(path.slice(5)), sub: "bank" } };
  if (/^mock\/[0-4]$/.test(path)) return { view: "study", studyRoute: { kind: "interview", track: Number(path.slice(5)), sub: "mock" } };
  if (/^wrong\/[0-4]$/.test(path)) return { view: "study", studyRoute: { kind: "interview", track: Number(path.slice(6)), sub: "wrong" } };
  if (path.startsWith("question/")) return { view: "study", studyRoute: { kind: "interview", questionId: path.slice(9) } };
  if (path === "resources") return { view: "study", studyRoute: { kind: "resources" } };
  if (path.startsWith("review")) {
    const sub = path.split("/")[1] as "due" | "single" | "rounds" | "quiz" | "saved" | undefined;
    return { view: "study", studyRoute: { kind: "review", tab: sub ?? "due" } };
  }
  return { view: "overview", studyRoute: null };
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button className="text-button" onClick={copy} type="button">
      {copied ? "✓ 已复制" : "复制文本"}
    </button>
  );
}

export function ResumeWorkbench() {
  const [view, setView] = useState<View>(() =>
    typeof window !== "undefined" ? parseHashToViewAndRoute(window.location.hash).view : "overview",
  );
  const [studyRoute, setStudyRoute] = useState<StudySubRoute | null>(() =>
    typeof window !== "undefined" ? parseHashToViewAndRoute(window.location.hash).studyRoute : null,
  );
  const [theme, setTheme] = useState<ThemePalette>("forest");

  // JD & Resume Workbench state
  const [role, setRole] = useState<RoleId>("pm");
  const [resultTab, setResultTab] = useState<"diagnosis" | "resume">("diagnosis");
  const [fullWidthResume, setFullWidthResume] = useState(false);
  const [targetJobHint, setTargetJobHint] = useState("");
  const [jd, setJd] = useState("");
  const [jdMode, setJDMode] = useState<"single" | "batch">("single");
  const [batchText, setBatchText] = useState("");
  const [jdEntries, setJDEntries] = useState<JDEntry[]>([]);
  const [jdImportError, setJDImportError] = useState("");
  const [isReadingJDs, setIsReadingJDs] = useState(false);
  const [jdReadProgress, setJDReadProgress] = useState<JDReadProgress | null>(null);
  const [singleJDSource, setSingleJDSource] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [useStrongClaims, setUseStrongClaims] = useState(true);

  // Archive & Evidence state
  const [archiveSubTab, setArchiveSubTab] = useState<"evidence" | "files">("evidence");
  const [query, setQuery] = useState("");
  const [importedInternships, setImportedInternships] = useState<ImportedInternship[]>([]);
  const [localStories, setLocalStories] = useState<Story[]>([]);
  const [libraryMessage, setLibraryMessage] = useState("");
  const [libraryReady, setLibraryReady] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [importError, setImportError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  // Offer Pipeline state
  const [applications, setApplications] = useState<OfferApplication[]>([]);
  const [pipelineReady, setPipelineReady] = useState(false);

  // Market filters
  const [marketTier, setMarketTier] = useState<MarketTier | "all">("all");
  const [marketIndustry, setMarketIndustry] = useState<MarketIndustry | "all">("all");
  const [marketRegion, setMarketRegion] = useState("all");
  const [marketRole, setMarketRole] = useState("all");
  const [marketQuery, setMarketQuery] = useState("");
  const [marketSource, setMarketSource] = useState<"opportunity" | "campus" | "boss" | "announcements">("opportunity");
  const [marketFeed, setMarketFeed] = useState<MarketLiveFeed | null>(null);
  const [manualJobOverrides, setManualJobOverrides] = useState<Record<string, JobStatusRecord>>({});
  const [closedFilter, setClosedFilter] = useState<ClosedFilterMode>("hide_closed");
  const [apiConfig, setApiConfig] = useState<MarketApiConfig>(() => loadMarketApiConfig());
  const [isSyncingMarket, setIsSyncingMarket] = useState(false);
  const [syncProgress, setSyncProgress] = useState("");
  const [syncResultMsg, setSyncResultMsg] = useState("");
  const [annQuery, setAnnQuery] = useState("");
  const [annTrack, setAnnTrack] = useState("all");
  const [bossPriority, setBossPriority] = useState<BossPriority | "all">("all");
  const [bossTrack, setBossTrack] = useState<BossTrack | "all">("all");
  const [bossCity, setBossCity] = useState("all");
  const [bossQuery, setBossQuery] = useState("");
  const [opportunityRecruitment, setOpportunityRecruitment] = useState<RecruitmentNature | "all">("all");
  const [opportunityPriority, setOpportunityPriority] = useState<OpportunityPriority | "all">("all");
  const [opportunityDirection, setOpportunityDirection] = useState<OpportunityDirection | "all">("all");
  const [opportunityFocus, setOpportunityFocus] = useState<CompanyFocus | "all">("all");
  const [opportunityQuery, setOpportunityQuery] = useState("");

  const folderInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const jdFileInputRef = useRef<HTMLInputElement>(null);
  const singleJDFileInputRef = useRef<HTMLInputElement>(null);
  const knowledgeFileInputRef = useRef<HTMLInputElement>(null);

  // Initialize hash routing & theme & IndexedDB/LocalStorage
  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseHashToViewAndRoute(window.location.hash);
      setView(parsed.view);
      if (parsed.studyRoute) setStudyRoute(parsed.studyRoute);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);

    try {
      const savedTheme = localStorage.getItem(THEME_PREF_KEY) as ThemePalette | "sage" | null;
      const resolved: ThemePalette =
        savedTheme === "blue" || savedTheme === "sand" || savedTheme === "night"
          ? savedTheme
          : "forest";
      setTheme(resolved);
      document.documentElement.dataset.theme = resolved;
    } catch {
      // ignore
    }

    setApplications(loadOfferPipeline());
    setPipelineReady(true);
    setManualJobOverrides(loadManualJobOverrides());
    void fetchInitialMarketFeed().then((feed) => {
      if (feed) setMarketFeed(feed);
    });
    void loadLocalStories()
      .then((items) => setLocalStories(items))
      .finally(() => setLibraryReady(true));

    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    if (!libraryReady) return;
    void saveLocalStories(localStories);
  }, [localStories, libraryReady]);

  useEffect(() => {
    if (!pipelineReady) return;
    saveOfferPipeline(applications);
  }, [applications, pipelineReady]);

  function switchTheme(next: ThemePalette) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_PREF_KEY, next);
    } catch {
      // ignore
    }
  }

  function navigateView(next: View, hashOverride?: string) {
    setView(next);
    const hash =
      hashOverride ??
      (next === "study"
        ? "#learn"
        : next === "workbench"
          ? "#resume"
          : next === "pipeline"
            ? "#pipeline"
            : next === "market"
              ? "#market"
              : next === "archive"
                ? "#archive"
                : "#overview");
    try {
      window.history.replaceState(null, "", hash);
    } catch {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openStudyBridge(bridge: StudyBridgeLink) {
    if (bridge.workshopKey) {
      setStudyRoute({ kind: "workshop", workshopKey: bridge.workshopKey });
      navigateView("study", `#project/${bridge.workshopKey}`);
    } else if (bridge.conceptKey) {
      setStudyRoute({ kind: "concept", conceptKey: bridge.conceptKey });
      navigateView("study", `#concept/${bridge.conceptKey}`);
    } else if (bridge.topic) {
      setStudyRoute({ kind: "interview", track: bridge.track, topic: bridge.topic });
      navigateView("study", `#bank/${bridge.track}`);
    } else {
      setStudyRoute({ kind: "home", track: bridge.track });
      navigateView("study", `#course/${bridge.track}`);
    }
  }

  function addMarketJobToPipeline(params: {
    company: string;
    role: string;
    city: string;
    batch: RecruitmentBatch;
    track: RoleId;
    priority: "P0" | "P1" | "P2";
    fitScore: number;
    applyUrl?: string;
    reason?: string;
  }) {
    const exists = applications.some(
      (a) => normalize(`${a.company}${a.role}`) === normalize(`${params.company}${params.role}`),
    );
    if (exists) {
      navigateView("pipeline");
      return;
    }
    const created: OfferApplication = {
      id: `MKT-${crypto.randomUUID()}`,
      company: params.company,
      role: params.role,
      city: params.city,
      batch: params.batch,
      track: params.track,
      priority: params.priority,
      stage: "wishlist",
      fitScore: params.fitScore,
      applyUrl: params.applyUrl,
      resumeVersion: `${roleProfiles[params.track].name} 一页定制版`,
      nextAction: params.reason ? `投前亮点：${params.reason.slice(0, 56)}…` : "先用 JD 定制一页简历再投递",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setApplications((prev) => [created, ...prev]);
  }

  function isJobInPipeline(company: string, roleName: string) {
    return applications.some((a) => normalize(`${a.company}${a.role}`) === normalize(`${company}${roleName}`));
  }

  function inferRoleIdFromText(label: string): RoleId {
    if (/项目|pm|采购|供应链|生产|质量|制造/i.test(label)) return "pm";
    if (/ai|产品/i.test(label)) return "ai";
    if (/风控|风险|策略|金融|经营/i.test(label)) return "risk";
    return "data";
  }

  const visibleLocalStories = useMemo(
    () => localStories.filter((story) => !isLegacyAppenStory(story)),
    [localStories],
  );
  const allStories = useMemo(() => [...stories, ...visibleLocalStories], [visibleLocalStories]);

  const analysis = useMemo(() => analyzeJD(jd, role), [jd, role]);
  const batchAnalysis = useMemo(() => analyzeJDBatch(jdEntries, role), [jdEntries, role]);
  const activeJDText = jdMode === "batch" ? jdEntries.map((entry) => entry.text).join("\n") : jd;
  const selectedStories = useMemo(() => {
    const text = normalize(activeJDText);
    return allStories
      .filter((story) => story.roles.includes(role))
      .map((story) => ({
        story,
        relevance: story.tags.reduce(
          (score, tag) => score + (text.includes(normalize(tag)) ? 2 : 0),
          story.roles[0] === role ? 3 : story.roles[1] === role ? 2 : 1,
        ),
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 4)
      .map(({ story }) => story);
  }, [activeJDText, role, allStories]);

  const generatedDraft = selectedStories
    .map(
      (story) =>
        `【${story.company} · ${story.title}】${story.situation}${story.action}${useStrongClaims ? story.result : story.safeResult}`,
    )
    .join("\n\n");
  const copyText = jdMode === "batch" ? formatBatchAnalysis(batchAnalysis, jdEntries.length) : generatedDraft;

  const filteredStories = allStories.filter((story) => {
    const haystack = normalize(
      [story.company, story.title, story.tags.join(" "), story.situation, story.action, story.result, story.learning ?? ""].join(" "),
    );
    return haystack.includes(normalize(query));
  });

  function getJobStatus(jobId: string): JobStatusRecord {
    if (manualJobOverrides[jobId]) return manualJobOverrides[jobId];
    if (marketFeed?.jobStatuses?.[jobId]) return marketFeed.jobStatuses[jobId];
    return {
      status: jobId.startsWith("boss-") ? "verify" : "open",
      httpCode: 200,
      checkedAt: marketFeed?.syncedAt ?? "",
      note: jobId.startsWith("boss-") ? "BOSS直聘需登录态查看" : "默认在招",
    };
  }

  function passesClosedFilter(jobId: string): boolean {
    const st = getJobStatus(jobId).status;
    if (closedFilter === "hide_closed") return st !== "closed";
    if (closedFilter === "only_closed") return st === "closed";
    return true;
  }

  function toggleManualClosed(jobId: string) {
    const current = getJobStatus(jobId);
    const nextStatus: JobLivenessStatus = current.status === "closed" ? "open" : "closed";
    const updated: Record<string, JobStatusRecord> = {
      ...manualJobOverrides,
      [jobId]: {
        status: nextStatus,
        httpCode: 200,
        checkedAt: new Date().toISOString(),
        note: nextStatus === "closed" ? "你已手动标记该岗位关闭/停止投递" : "你已手动恢复该岗位为在招状态",
        manual: true,
      },
    };
    setManualJobOverrides(updated);
    saveManualJobOverrides(updated);
  }

  async function handleTriggerMarketSync() {
    setIsSyncingMarket(true);
    setSyncResultMsg("");
    setSyncProgress("正在连接求职市场检索 API……");
    try {
      const res = await runLiveMarketApiSync(apiConfig, marketFeed, setSyncProgress);
      setMarketFeed(res.feed);
      setSyncResultMsg(res.message);
    } catch {
      setSyncResultMsg("网络请求受限，已保留最近一次本地巡检快照。");
    } finally {
      setIsSyncingMarket(false);
      setSyncProgress("");
    }
  }

  const effectiveMarketCounts = useMemo(() => {
    const allIds = [
      ...opportunityJobs.map((j) => j.id),
      ...marketJobs.map((j) => j.id),
      ...bossMarketJobs.map((j) => j.id),
    ];
    let open = 0;
    let closed = 0;
    let verify = 0;
    for (const id of allIds) {
      const st = (manualJobOverrides[id] ?? marketFeed?.jobStatuses?.[id])?.status ?? (id.startsWith("boss-") ? "verify" : "open");
      if (st === "closed") closed += 1;
      else if (st === "verify") verify += 1;
      else open += 1;
    }
    return {
      open,
      closed,
      verify,
      announcements: marketFeed?.newAnnouncements?.length ?? 0,
    };
  }, [manualJobOverrides, marketFeed]);

  const filteredAnnouncements = useMemo(() => {
    const list = marketFeed?.newAnnouncements ?? [];
    return list.filter((item) => {
      if (annTrack !== "all" && item.track !== annTrack) return false;
      if (!annQuery.trim()) return true;
      const hay = normalize(`${item.organization} ${item.title} ${item.track} ${item.reason} ${item.location}`);
      return hay.includes(normalize(annQuery));
    });
  }, [marketFeed, annTrack, annQuery]);

  function renderLivenessBadge(jobId: string) {
    const rec = getJobStatus(jobId);
    const label =
      rec.status === "closed"
        ? "🔴 已关闭/下线"
        : rec.status === "verify"
          ? "🟡 需登录核验"
          : "🟢 入口有效";
    return (
      <span className={`liveness-pill lv-${rec.status}`} title={rec.note}>
        {label}
      </span>
    );
  }

  const filteredMarketJobs = useMemo(
    () =>
      marketJobs
        .filter((job) => {
          if (!passesClosedFilter(job.id)) return false;
          if (marketTier !== "all" && job.tier !== marketTier) return false;
          if (marketIndustry !== "all" && job.industry !== marketIndustry) return false;
          if (marketRegion !== "all" && job.region !== marketRegion) return false;
          if (marketRole !== "all" && job.roleFamily !== marketRole) return false;
          const haystack = normalize([job.company, job.role, job.location, job.reason, job.evidence.join(" ")].join(" "));
          return haystack.includes(normalize(marketQuery));
        })
        .sort((a, b) => b.fitScore - a.fitScore),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [marketTier, marketIndustry, marketRegion, marketRole, marketQuery, closedFilter, manualJobOverrides, marketFeed],
  );

  const filteredBossJobs = useMemo(
    () =>
      bossMarketJobs
        .filter((job) => {
          if (!passesClosedFilter(job.id)) return false;
          if (bossPriority !== "all" && job.priority !== bossPriority) return false;
          if (bossTrack !== "all" && job.track !== bossTrack) return false;
          if (bossCity !== "all" && !job.city.startsWith(bossCity)) return false;
          const haystack = normalize([job.company, job.role, job.city, job.track, job.reason, job.evidence.join(" ")].join(" "));
          return haystack.includes(normalize(bossQuery));
        })
        .sort((a, b) => b.fitScore - a.fitScore),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bossPriority, bossTrack, bossCity, bossQuery, closedFilter, manualJobOverrides, marketFeed],
  );

  const filteredOpportunityJobs = useMemo(
    () =>
      opportunityJobs
        .filter((job) => {
          if (!passesClosedFilter(job.id)) return false;
          if (opportunityRecruitment !== "all" && job.recruitment !== opportunityRecruitment) return false;
          if (opportunityPriority !== "all" && job.priority !== opportunityPriority) return false;
          if (opportunityDirection !== "all" && job.direction !== opportunityDirection) return false;
          if (opportunityFocus !== "all" && job.companyFocus !== opportunityFocus) return false;
          const haystack = normalize([job.company, job.role, job.location, job.industry, job.direction, job.reason].join(" "));
          return haystack.includes(normalize(opportunityQuery));
        })
        .sort((a, b) => b.fitScore - a.fitScore),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [opportunityRecruitment, opportunityPriority, opportunityDirection, opportunityFocus, opportunityQuery, closedFilter, manualJobOverrides, marketFeed],
  );

  function loadSample(nextRole: RoleId) {
    setRole(nextRole);
    setJDMode("single");
    setJd(roleProfiles[nextRole].sample);
    setAnalyzed(true);
    setResultTab("diagnosis");
  }

  function mergeJDEntries(current: JDEntry[], incoming: JDEntry[]) {
    const seen = new Set(current.map((entry) => normalize(entry.text)));
    return [
      ...current,
      ...incoming.filter((entry) => {
        const key = normalize(entry.text);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }),
    ];
  }

  function addBatchText() {
    const parsed = parseJDBatchInput(batchText);
    if (!parsed.length) {
      setJDImportError("未识别到完整 JD。请确保每份内容不少于 20 个字，并用 --- 分隔多份岗位。");
      return;
    }
    setJDEntries((items) => mergeJDEntries(items, parsed));
    setBatchText("");
    setJDImportError("");
    setAnalyzed(false);
  }

  async function handleJDFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
      .filter((file) => file.size <= 15 * 1024 * 1024)
      .slice(0, 100);
    event.target.value = "";
    if (!files.length) {
      setJDImportError("请选择图片、PDF、DOCX 或文本文件；单个文件不超过 15 MB。");
      return;
    }
    setIsReadingJDs(true);
    setJDImportError("");
    try {
      const results = await readJDFiles(files, setJDReadProgress);
      const parsed = results.flatMap((result) => parseJDBatchInput(result.text, `${result.name} · ${result.method}`));
      if (!parsed.length) throw new Error("empty");
      setJDEntries((items) => mergeJDEntries(items, parsed));
      setAnalyzed(false);
    } catch {
      setJDImportError("文件中没有识别到可分析的 JD，请检查格式后重试。");
    } finally {
      setIsReadingJDs(false);
      setJDReadProgress(null);
    }
  }

  async function handleSingleJDFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
      .filter((file) => file.size <= 15 * 1024 * 1024)
      .slice(0, 12);
    event.target.value = "";
    if (!files.length) {
      setJDImportError("请选择图片、PDF、DOCX 或文本文件；单个文件不超过 15 MB。");
      return;
    }
    setIsReadingJDs(true);
    setJDImportError("");
    setSingleJDSource("");
    try {
      const results = await readJDFiles(files, setJDReadProgress);
      if (!results.length) throw new Error("empty");
      setJd(results.map((result) => result.text).join("\n\n"));
      setSingleJDSource(
        `${results.map((result) => result.name).join("、")} · ${results
          .map((result) => result.method)
          .filter((method, index, list) => list.indexOf(method) === index)
          .join(" + ")}`,
      );
      setAnalyzed(false);
    } catch {
      setJDImportError("没有识别到足够的岗位文字。建议上传清晰原图后重试。");
    } finally {
      setIsReadingJDs(false);
      setJDReadProgress(null);
    }
  }

  function runBatchAnalysis() {
    const pending = parseJDBatchInput(batchText);
    const combined = mergeJDEntries(jdEntries, pending);
    if (!combined.length) {
      setJDImportError("请先粘贴或上传至少一份 JD。");
      return;
    }
    setJDEntries(combined);
    setBatchText("");
    setJDImportError("");
    setAnalyzed(true);
    setResultTab("diagnosis");
  }

  async function processFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList)
      .filter((file) => file.size <= 30 * 1024 * 1024)
      .slice(0, 500);
    if (!files.length) {
      setImportError("没有发现可处理的文件，单个文件需小于 30 MB。");
      return;
    }
    setImportError("");
    setIsParsing(true);
    try {
      const groups = await classifyInternshipFiles(files);
      setImportedInternships(groups);
    } catch {
      setImportError("解析过程中出现问题，请改用 DOCX、PDF、Markdown 或 TXT 总结文档重试。");
    } finally {
      setIsParsing(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) void processFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    if (event.dataTransfer.files.length) void processFiles(event.dataTransfer.files);
  }

  function updateImported(id: string, field: "company" | "role" | "period", value: string) {
    setImportedInternships((items) => items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function toggleImported(id: string) {
    setImportedInternships((items) => items.map((item) => (item.id === id ? { ...item, included: !item.included } : item)));
  }

  function toggleEntry(internshipId: string, entryId: string) {
    setImportedInternships((items) =>
      items.map((item) =>
        item.id !== internshipId
          ? item
          : {
              ...item,
              entries: item.entries.map((entry) => (entry.id === entryId ? { ...entry, included: !entry.included } : entry)),
            },
      ),
    );
  }

  function updateEntry(internshipId: string, entryId: string, field: "title" | "situation" | "action" | "result", value: string) {
    setImportedInternships((items) =>
      items.map((item) =>
        item.id !== internshipId
          ? item
          : {
              ...item,
              entries: item.entries.map((entry) =>
                entry.id === entryId ? { ...entry, [field]: value, ...(field === "result" ? { safeResult: value } : {}) } : entry,
              ),
            },
      ),
    );
  }

  function confirmToKnowledgeLibrary() {
    const confirmed = importedInternships.flatMap((internship) =>
      internship.included
        ? internship.entries
            .filter((entry) => entry.included)
            .map((entry): Story => ({
              id: `LOCAL-${crypto.randomUUID()}`,
              company: internship.company,
              role: internship.role,
              period: internship.period,
              title: entry.title,
              situation: entry.situation,
              action: entry.action,
              result: entry.result,
              safeResult: entry.safeResult,
              roles: entry.tags.some((tag) => /项目|供应链|流程|协同/.test(tag))
                ? ["pm", "data", "ai", "risk"]
                : ["data", "ai", "risk", "pm"],
              tags: [...new Set([...internship.tags, ...entry.tags])],
              status: "用户确认",
            }))
        : [],
    );
    if (!confirmed.length) {
      setLibraryMessage("请至少勾选一个候选经历条目。");
      return;
    }
    setLocalStories((items) => {
      const signatures = new Set(items.map((item) => normalize(`${item.company}${item.title}${item.action}`)));
      return [...items, ...confirmed.filter((item) => !signatures.has(normalize(`${item.company}${item.title}${item.action}`)))];
    });
    setLibraryMessage(`已确认 ${confirmed.length} 条经历；已保存到本设备并参与 JD 定制。`);
  }

  function removeLocalStory(id: string) {
    setLocalStories((items) => items.filter((item) => item.id !== id));
    setLibraryMessage("已从本地正式经历库删除。");
  }

  function exportKnowledgeLibrary() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), stories: localStories }, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "offer-os-local-knowledge-library.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importKnowledgeLibrary(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { stories?: Story[] };
      if (!Array.isArray(parsed.stories)) throw new Error("invalid");
      setLocalStories(parsed.stories.filter((item) => item.id && item.company && item.title));
      setLibraryMessage(`已导入 ${parsed.stories.length} 条本地经历。`);
    } catch {
      setLibraryMessage("导入失败：请选择由本网站导出的经历库 JSON。");
    }
  }

  const folderInputProps = {
    webkitdirectory: "",
    directory: "",
  } as InputHTMLAttributes<HTMLInputElement>;

  const NAV_ITEMS: { id: View; num: string; label: string; sub: string }[] = [
    { id: "overview", num: "01", label: "秋招总控台", sub: "多Offer全局作战" },
    { id: "study", num: "02", label: "情景研习室", sub: "115概念 · 2222题" },
    { id: "workbench", num: "03", label: "JD 定制简历", sub: "缺口联动 · A4导出" },
    { id: "pipeline", num: "04", label: "Offer 作战看板", sub: `${applications.length} 岗漏斗追踪` },
    { id: "market", num: "05", label: "精选求职市场", sub: "195 高胜率岗位" },
    { id: "archive", num: "06", label: "经历库与文件", sub: "4段实习 · 14份报告" },
  ];

  const HEADER_TITLES: Record<View, { eyebrow: string; title: string }> = {
    overview: {
      eyebrow: "2028 AUTUMN RECRUITMENT · MULTI-OFFER COMMAND CENTER",
      title: "把真实实习证据与情景实战，转化为 28 届秋招多个 Offer。",
    },
    study: {
      eyebrow: "SCENARIO STUDY ROOM × FSRS × RESUME EVIDENCE ANCHOR",
      title: "情景研习室：从业务判断、交付实训到真题追问闭环。",
    },
    workbench: {
      eyebrow: "RESUME-MATCHER × REACTIVE-RESUME · 4-TRACK TAILORING",
      title: "让每一段经历为目标岗位说话，缺口一键跳转研习补强。",
    },
    pipeline: {
      eyebrow: "COMPETING OFFERS KANBAN · 提前批 + 金九银十漏斗管理",
      title: "百投不乱：从锁定目标、面试复盘到多 Offer 谈薪比选。",
    },
    market: {
      eyebrow: "CURATED JOB POOLS · 统计学硕士 × 制造业项目 × 数据运营",
      title: "从 2,417 条校招与实习情报中，精选高胜率投递靶心。",
    },
    archive: {
      eyebrow: "VERIFIED STAR EVIDENCE & DELIVERABLES ARCHIVE",
      title: "四段实习证据台账、独立项目边界与可下载全景手册。",
    },
  };

  return (
    <main className="app-shell">
      <aside className="sidebar no-print">
        <div className="brand-block" onClick={() => navigateView("overview")} style={{ cursor: "pointer" }}>
          <div className="brand-mark">LK</div>
          <div>
            <p className="brand-name">Offer OS · 2028</p>
            <p className="brand-subtitle">鲁琨 · 秋招与研习一体化工作台</p>
          </div>
        </div>

        <nav className="nav-list" aria-label="主工作区导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => navigateView(item.id)}
            >
              <span>{item.num}</span>
              <div>
                <strong>{item.label}</strong>
                <small>{item.sub}</small>
              </div>
            </button>
          ))}
        </nav>

        <div className="sidebar-theme-box">
          <span className="theme-title">配色主题（护眼切换）</span>
          <div className="theme-pills">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={theme === opt.id ? "active" : ""}
                onClick={() => switchTheme(opt.id)}
                title={opt.desc}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-note">
          <span className="status-dot" />
          <div>
            <strong>100% 本地隐私架构</strong>
            <p>简历材料、JD 截图识别与 2,222 题学习记录均保存在当前浏览器。</p>
          </div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar no-print">
          <div className="topbar-title">
            <p className="eyebrow">{HEADER_TITLES[view].eyebrow}</p>
            <h1>{HEADER_TITLES[view].title}</h1>
          </div>
          <div className="topbar-actions">
            <nav className="workspace-tabs" aria-label="快捷切换">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={view === item.id ? "active" : ""}
                  onClick={() => navigateView(item.id)}
                >
                  <span>{item.num}</span>
                  <strong>{item.label}</strong>
                </button>
              ))}
            </nav>
            <div className="date-badge">{candidateProfile.graduationCohort} · 四段实习已归档</div>
          </div>
        </header>

        {/* ====================================================================
            01. OVERVIEW COMMAND CENTER (`#overview`)
        ==================================================================== */}
        {view === "overview" && (
          <section className="overview-section">
            <div className="overview-bento-kpis">
              <article className="bento-kpi accent-green" onClick={() => navigateView("archive")}>
                <span>VERIFIED EVIDENCE</span>
                <strong>4 段实习 · {allStories.length} 条 STAR</strong>
                <p>AUMOVIO · 一知智能 · Appen · 适趣 AI + 2 项独立项目经历，严格区分实习与项目边界。</p>
                <em>查看证据台账 →</em>
              </article>
              <article className="bento-kpi" onClick={() => navigateView("study")}>
                <span>SCENARIO STUDY ROOM</span>
                <strong>115 概念 · 2,222 题</strong>
                <p>5 大赛道、11 项四步交付实训、FSRS 记忆排期与 60s+3m 口述录音自检，实时锚定本人简历。</p>
                <em>进入情景研习室 →</em>
              </article>
              <article className="bento-kpi" onClick={() => navigateView("workbench")}>
                <span>ATS 1-PAGE BUILDER</span>
                <strong>4 赛道一页式简历</strong>
                <p>单份/百份 JD 本地 OCR 评分、缺口一键跳研习室补强，实时生成可打印 A4 一页 PDF 简历。</p>
                <em>开始 JD 定制 →</em>
              </article>
              <article className="bento-kpi accent-orange" onClick={() => navigateView("pipeline")}>
                <span>MULTI-OFFER FUNNEL</span>
                <strong>
                  {applications.filter((a) => a.stage === "offer").length} Offer / {applications.length} 跟进
                </strong>
                <p>串联 195 个精选岗位池与六阶段秋招投递看板，沉淀每场一面/二面真题复盘与谈薪筹码。</p>
                <em>打开作战看板 →</em>
              </article>
            </div>

            {/* 4-Track Multi-Offer Matrix */}
            <div className="overview-block">
              <div className="section-head-row">
                <div>
                  <span className="step">FOUR-TRACK OFFER MATRIX · 28届秋招多赛道协同收割策略</span>
                  <h2>不赌单一岗位：一套核心证据库，精准出击四大高胜率赛道</h2>
                </div>
                <button type="button" className="text-button" onClick={() => navigateView("market")}>
                  去 195 个岗位池按赛道选岗 →
                </button>
              </div>

              <div className="four-track-grid">
                {(["pm", "data", "ai", "risk"] as RoleId[]).map((rKey) => {
                  const prof = roleProfiles[rKey];
                  const topStories = allStories.filter((s) => s.roles[0] === rKey || s.roles[1] === rKey).slice(0, 3);
                  return (
                    <article className="track-strategy-card" key={rKey}>
                      <div className="tsc-top">
                        <span className="tsc-badge">{prof.badge}</span>
                        <small>{prof.short}</small>
                      </div>
                      <h3>{prof.name}</h3>
                      <p>{prof.description}</p>
                      <div className="tsc-stories">
                        {topStories.map((s) => (
                          <span key={s.id}>
                            ✓ {s.company.split("·")[0].split("（")[0].trim()}：{s.title}
                          </span>
                        ))}
                      </div>
                      <div className="tsc-actions">
                        <button
                          type="button"
                          className="tsc-btn-solid"
                          onClick={() => {
                            loadSample(rKey);
                            navigateView("workbench");
                          }}
                        >
                          定制该赛道简历 →
                        </button>
                        <button
                          type="button"
                          className="tsc-btn-ghost"
                          onClick={() => {
                            setStudyRoute({ kind: "home", track: prof.primaryStudyTracks[0] });
                            navigateView("study", `#course/${prof.primaryStudyTracks[0]}`);
                          }}
                        >
                          练对应研习室
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Open-Source GitHub Architecture & Learning Reference */}
            <div className="overview-block os-benchmark-box">
              <div className="section-head-row">
                <div>
                  <span className="step">OPEN-SOURCE ARCHITECTURE & BENCHMARKS · 开源项目吸收与工程融合</span>
                  <h2>深度融合 GitHub 五大高星开源项目范式</h2>
                </div>
              </div>
              <div className="os-grid">
                {openSourceBenchmarks.map((item) => (
                  <article className="os-card" key={item.name}>
                    <div className="os-card-top">
                      <a href={item.repo} target="_blank" rel="noreferrer">
                        {item.name} ↗
                      </a>
                      <span>{item.stars}</span>
                    </div>
                    <p>{item.borrowed}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            02. SCENARIO STUDY ROOM (`#learn`, `#concept/...`, `#interview`, etc.)
        ==================================================================== */}
        {view === "study" && (
          <StudyRoomPanel
            allStories={allStories}
            externalRoute={studyRoute}
            onConsumeExternalRoute={() => setStudyRoute(null)}
            onJumpToResumeWithRole={(targetRole) => {
              loadSample(targetRole);
              navigateView("workbench");
            }}
          />
        )}

        {/* ====================================================================
            03. JD TAILORING & LIVE 1-PAGE ATS RESUME BUILDER (`#resume`)
        ==================================================================== */}
        {view === "workbench" && (
          <>
            <section className="intro-grid no-print">
              <div className="intro-copy">
                <p>
                  粘贴或上传目标岗位 JD，系统将从 <strong>4 段真实实习（AUMOVIO · 一知智能 · Appen · 适趣 AI）</strong>与 <strong>2 项独立项目经历</strong>中自动优选证据，诊断能力缺口并支持 <strong>一键跳情景研习室补强</strong>，同时实时排版可导出的 <strong>一页式 A4 秋招简历</strong>。
                </p>
              </div>
              <div className="stat-strip">
                <div><strong>04</strong><span>认证实习经历</span></div>
                <div><strong>{allStories.length}</strong><span>STAR 证据条目</span></div>
                <div><strong>04</strong><span>秋招定制赛道</span></div>
              </div>
            </section>

            <section className={`workspace-grid ${resultTab === "resume" ? (fullWidthResume ? "resume-full" : "resume-wide") : ""}`}>
              {!(resultTab === "resume" && fullWidthResume) && (
              <div className="panel input-panel no-print">
                <div className="panel-heading">
                  <div><span className="step">STEP 01</span><h2>输入目标岗位</h2></div>
                  {jdMode === "single" && (
                    <div className="sample-actions">
                      <button type="button" onClick={() => loadSample(role)}>
                        载入当前赛道示例 JD
                      </button>
                    </div>
                  )}
                </div>

                <div className="jd-mode-switch" aria-label="JD 输入模式">
                  <button
                    className={jdMode === "single" ? "active" : ""}
                    type="button"
                    onClick={() => { setJDMode("single"); setAnalyzed(false); setJDImportError(""); }}
                  >
                    单份 JD 定制 + 一页简历
                  </button>
                  <button
                    className={jdMode === "batch" ? "active" : ""}
                    type="button"
                    onClick={() => { setJDMode("batch"); setAnalyzed(false); setJDImportError(""); }}
                  >
                    批量 JD 市场画像（≤100份）
                  </button>
                </div>

                <p className="field-label">四大秋招目标赛道</p>
                <div className="role-switch four-grid">
                  {(["pm", "data", "ai", "risk"] as RoleId[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={role === item ? "selected" : ""}
                      onClick={() => { setRole(item); setAnalyzed(Boolean(jd.trim())); }}
                    >
                      <strong>{roleProfiles[item].name}</strong>
                      <span>{roleProfiles[item].short}</span>
                    </button>
                  ))}
                </div>

                {jdMode === "single" ? (
                  <>
                    <div className="jd-screenshot-upload">
                      <input
                        ref={singleJDFileInputRef}
                        className="visually-hidden"
                        type="file"
                        multiple
                        accept={jdFileAccept}
                        onChange={handleSingleJDFiles}
                      />
                      <div>
                        <span className="upload-camera" aria-hidden="true">▣</span>
                        <p><strong>上传 JD 截图 / PDF / DOCX</strong><small>本地 OCR 合并识别，数据不出浏览器</small></p>
                      </div>
                      <button type="button" onClick={() => singleJDFileInputRef.current?.click()} disabled={isReadingJDs}>
                        {isReadingJDs ? "识别中…" : "选择文件"}
                      </button>
                    </div>
                    {isReadingJDs && jdReadProgress && (
                      <div className="ocr-progress" role="status">
                        <div><span>{jdReadProgress.message}</span><b>{jdReadProgress.percent}%</b></div>
                        <i><span style={{ width: `${jdReadProgress.percent}%` }} /></i>
                        <small>{jdReadProgress.fileName}</small>
                      </div>
                    )}
                    {singleJDSource && <p className="jd-source-note">已识别：{singleJDSource}。下方文字可继续修改。</p>}
                    {jdImportError && <p className="jd-import-error">{jdImportError}</p>}
                    <label className="field-label" htmlFor="jd-input">JD 正文</label>
                    <textarea
                      id="jd-input"
                      value={jd}
                      onChange={(event) => { setJd(event.target.value); setAnalyzed(false); }}
                      placeholder="粘贴岗位职责、任职要求和加分项（或点击右上角载入示例 JD）……"
                    />
                  </>
                ) : (
                  <div className="batch-jd-import">
                    <div className="batch-import-bar">
                      <div>
                        <strong>批量导入岗位样本</strong>
                        <span>支持截图、PDF、DOCX、TXT、MD、CSV、JSON，最多 100 个文件</span>
                      </div>
                      <button type="button" onClick={() => jdFileInputRef.current?.click()} disabled={isReadingJDs}>
                        {isReadingJDs ? "正在读取…" : "上传 JD 文件"}
                      </button>
                      <input
                        ref={jdFileInputRef}
                        className="visually-hidden"
                        type="file"
                        multiple
                        accept={jdFileAccept}
                        onChange={handleJDFiles}
                      />
                    </div>
                    {isReadingJDs && jdReadProgress && (
                      <div className="ocr-progress" role="status">
                        <div><span>{jdReadProgress.message}</span><b>{jdReadProgress.percent}%</b></div>
                        <i><span style={{ width: `${jdReadProgress.percent}%` }} /></i>
                        <small>{jdReadProgress.fileName}</small>
                      </div>
                    )}
                    <label className="field-label" htmlFor="batch-jd-input">或一次粘贴多份 JD</label>
                    <textarea
                      className="batch-jd-textarea"
                      id="batch-jd-input"
                      value={batchText}
                      onChange={(event) => { setBatchText(event.target.value); setAnalyzed(false); }}
                      placeholder={'每份之间用一行 --- 分隔\n\n岗位名称：汽车项目经理\n岗位职责：……\n---\n岗位名称：商业数据分析师\n……'}
                    />
                    <div className="batch-actions">
                      <button type="button" onClick={addBatchText} disabled={!batchText.trim()}>识别并加入列表</button>
                      <button type="button" className="subtle" onClick={() => { setJDEntries([]); setBatchText(""); setAnalyzed(false); }}>清空全部</button>
                    </div>
                    {jdImportError && <p className="jd-import-error">{jdImportError}</p>}
                    {jdEntries.length > 0 && (
                      <div className="jd-queue">
                        <div className="jd-queue-heading"><strong>待分析 JD</strong><span>{jdEntries.length} 份</span></div>
                        {jdEntries.map((entry, index) => (
                          <div className="jd-queue-item" key={entry.id}>
                            <span className="jd-index">{String(index + 1).padStart(2, "0")}</span>
                            <div><strong>{entry.title}</strong><small>{entry.source} · {entry.text.length} 字</small></div>
                            <button type="button" aria-label={`移除 ${entry.title}`} onClick={() => { setJDEntries((items) => items.filter((item) => item.id !== entry.id)); setAnalyzed(false); }}>×</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <label className="claim-toggle">
                  <input type="checkbox" checked={useStrongClaims} onChange={(event) => setUseStrongClaims(event.target.checked)} />
                  <span><strong>保留强结果叙事（投前人工终检）</strong>启用良率、提升比例、节省金额等强结论；关闭则切换为零争议安全口径。</span>
                </label>

                <button
                  type="button"
                  className="primary-button"
                  disabled={jdMode === "single" ? !jd.trim() : !jdEntries.length && !batchText.trim()}
                  onClick={() => (jdMode === "single" ? setAnalyzed(true) : runBatchAnalysis())}
                >
                  {jdMode === "single" ? "生成证据匹配 & 一页定制简历" : `分析 ${jdEntries.length + (batchText.trim() ? parseJDBatchInput(batchText).length : 0)} 份 JD`} <span>→</span>
                </button>
              </div>
              )}

              <div className="panel result-panel">
                <div className="panel-heading no-print">
                  <div><span className="step">STEP 02</span><h2>匹配选材与一页简历输出</h2></div>
                  <div className="result-mode-tabs">
                    <button
                      type="button"
                      className={resultTab === "diagnosis" ? "active" : ""}
                      onClick={() => setResultTab("diagnosis")}
                    >
                      匹配诊断 & 缺口补强
                    </button>
                    <button
                      type="button"
                      className={resultTab === "resume" ? "active" : ""}
                      onClick={() => setResultTab("resume")}
                    >
                      一页式 A4 简历预览
                    </button>
                    {resultTab === "resume" && (
                      <button
                        type="button"
                        onClick={() => setFullWidthResume((v) => !v)}
                      >
                        {fullWidthResume ? "显示左侧 JD 栏" : "展开宽屏 A4"}
                      </button>
                    )}
                    {analyzed && resultTab === "diagnosis" && <CopyButton text={copyText} />}
                  </div>
                </div>

                {resultTab === "resume" ? (
                  <AtsResumePreview
                    role={role}
                    recommendedStories={selectedStories}
                    allStories={allStories}
                    useStrongClaims={useStrongClaims}
                    onToggleStrongClaims={setUseStrongClaims}
                    targetJobHint={targetJobHint}
                  />
                ) : !analyzed ? (
                  <div className="empty-state">
                    <div className="empty-orbit"><span>JD</span></div>
                    <h3>等待岗位 JD 输入</h3>
                    <p>可点击左上角「载入当前赛道示例 JD」，或直接切换到「一页式 A4 简历预览」排版导出。</p>
                    <div className="empty-quick-btns">
                      <button type="button" className="tsc-btn-solid" onClick={() => loadSample(role)}>
                        一键载入 {roleProfiles[role].name} 示例 →
                      </button>
                      <button type="button" className="tsc-btn-ghost" onClick={() => setResultTab("resume")}>
                        直接打开一页式简历工坊
                      </button>
                    </div>
                  </div>
                ) : jdMode === "batch" ? (
                  <div className="analysis-content batch-analysis-content">
                    <div className="score-row batch-score-row">
                      <div className="score-ring" style={{ "--score": `${batchAnalysis.averageScore * 3.6}deg` } as React.CSSProperties}>
                        <div><strong>{batchAnalysis.averageScore}</strong><span>/ 100</span></div>
                      </div>
                      <div>
                        <p className="score-label">{jdEntries.length} 份 JD · 综合证据覆盖度</p>
                        <h3>识别主赛道：{roleProfiles[batchAnalysis.detectedRole].name}</h3>
                        <p className="score-note">右侧带缺口标记的技能可一键跳入情景研习室对应章节或实训项目针对性补齐。</p>
                      </div>
                    </div>

                    <section className="batch-section">
                      <div className="draft-title"><h4>高频技能覆盖与研习补强入口</h4><span>频次 / 状态 / 联动</span></div>
                      <div className="skill-frequency-list">
                        {batchAnalysis.skills.slice(0, 12).map((skill) => (
                          <div className="skill-frequency-row with-bridge" key={skill.id}>
                            <div className="skill-frequency-name"><strong>{skill.label}</strong><small>{skill.category}</small></div>
                            <div className="frequency-track"><span style={{ width: `${Math.max(skill.ratio * 100, 6)}%` }} /></div>
                            <b>{skill.count}/{jdEntries.length}</b>
                            <span className={`coverage-status ${skill.status === "直接命中" ? "direct" : skill.status === "部分命中" ? "partial" : "gap"}`}>
                              {skill.status}
                            </span>
                            {skill.studyBridge ? (
                              <button
                                type="button"
                                className="bridge-mini-btn"
                                onClick={() => openStudyBridge(skill.studyBridge!)}
                              >
                                去研习 →
                              </button>
                            ) : <span />}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="batch-section recommendation-section">
                      <div className="draft-title"><h4>秋招投递行动建议</h4><span>按优先级执行</span></div>
                      <ol className="suggestion-list">
                        {batchAnalysis.suggestions.map((suggestion, index) => (
                          <li key={`${index}-${suggestion}`}>
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <p>{suggestion}</p>
                          </li>
                        ))}
                      </ol>
                    </section>
                  </div>
                ) : (
                  <div className="analysis-content">
                    <div className="score-row">
                      <div className="score-ring" style={{ "--score": `${analysis.score * 3.6}deg` } as React.CSSProperties}>
                        <div><strong>{analysis.score}</strong><span>/ 100</span></div>
                      </div>
                      <div>
                        <p className="score-label">当前 JD 证据匹配度 · {roleProfiles[role].badge}</p>
                        <h3>{roleProfiles[role].description}</h3>
                        <div className="score-cta-row">
                          <button type="button" className="tsc-btn-solid" onClick={() => setResultTab("resume")}>
                            生成一页式 A4 简历 PDF →
                          </button>
                          <button
                            type="button"
                            className="tsc-btn-ghost"
                            onClick={() => {
                              addMarketJobToPipeline({
                                company: targetJobHint ? targetJobHint.split("·")[0].trim() : "待填目标公司",
                                role: targetJobHint ? (targetJobHint.split("·")[1]?.trim() || roleProfiles[role].name) : roleProfiles[role].name,
                                city: "上海 / 待定",
                                batch: "28届秋招提前批",
                                track: role,
                                priority: analysis.score >= 85 ? "P0" : "P1",
                                fitScore: analysis.score,
                              });
                              navigateView("pipeline");
                            }}
                          >
                            + 存入秋招投递看板
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="coverage-grid">
                      <div>
                        <h4>直接 / 高度命中（优先前置到简历首屏）</h4>
                        <div className="tag-list success">
                          {analysis.matches.map((item) => (
                            <span key={item.label}>✓ {item.label}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4>部分命中 / 面试重点防御（点击直接进研习室补强）</h4>
                        <div className="bridge-chip-list">
                          {analysis.partial.length ? (
                            analysis.partial.map((item) => (
                              <div className="bridge-gap-row" key={item.label}>
                                <span className="gap-badge">⚠ {item.label}</span>
                                {item.studyBridge && (
                                  <button
                                    type="button"
                                    className="bridge-jump-btn"
                                    onClick={() => openStudyBridge(item.studyBridge!)}
                                  >
                                    补强：{item.studyBridge.label} →
                                  </button>
                                )}
                              </div>
                            ))
                          ) : (
                            <span className="no-gap-pill">当前赛道核心能力全部高覆盖，建议直接进模拟面试练抗压追问！</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="draft-block">
                      <div className="draft-title">
                        <h4>推荐上表 STAR 经历（含 30 秒口述骨架与关联实训）</h4>
                        <span>已选最优 {selectedStories.length} 条</span>
                      </div>
                      {selectedStories.map((story) => (
                        <article className="draft-story" key={story.id}>
                          <div className="story-meta">
                            <span>{story.company}</span>
                            <em className={story.status === "已核验" ? "verified" : ""}>{story.status}</em>
                          </div>
                          <h3>{story.title}</h3>
                          <p><b>情境与任务：</b>{story.situation}</p>
                          <p><b>关键动作：</b>{story.action}</p>
                          <p className="result-line"><b>成果：</b>{useStrongClaims ? story.result : story.safeResult}</p>
                          {story.talkTrack && (
                            <details className="story-talk-details">
                              <summary>🎙️ 面试 30 秒高分讲法（{story.talkTrack.code}）与追问防线</summary>
                              <p>{story.talkTrack.thirtySec}</p>
                              <div className="follow-chips">
                                {story.talkTrack.followUps.map((f) => (
                                  <span key={f}>追问：{f}</span>
                                ))}
                              </div>
                            </details>
                          )}
                          {story.studyLinks && story.studyLinks.length > 0 && (
                            <div className="story-bridge-links">
                              {story.studyLinks.map((link) => (
                                <button
                                  key={link.label}
                                  type="button"
                                  onClick={() => openStudyBridge(link)}
                                >
                                  {link.label} →
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ====================================================================
            04. 2028 MULTI-OFFER PIPELINE KANBAN (`#pipeline`)
        ==================================================================== */}
        {view === "pipeline" && (
          <OfferPipelinePanel
            applications={applications}
            onChangeApplications={setApplications}
            onTailorForJob={(targetRole, hint) => {
              setRole(targetRole);
              setTargetJobHint(hint);
              if (!jd.trim()) setJd(roleProfiles[targetRole].sample);
              setAnalyzed(true);
              setResultTab("resume");
              navigateView("workbench");
            }}
            onPracticeForTrack={(targetRole) => {
              const studyTrack = roleProfiles[targetRole].primaryStudyTracks[0];
              setStudyRoute({ kind: "interview", track: studyTrack, sub: "bank" });
              navigateView("study", `#bank/${studyTrack}`);
            }}
            onBrowseMarket={() => navigateView("market")}
          />
        )}

        {/* ====================================================================
            05. CURATED JOB MARKET (`#market` · 195 Jobs + 1-Click Add to Kanban)
        ==================================================================== */}
        {view === "market" && (
          <section className="market-section">
            <div className="market-hero">
              <div>
                <span className="step">JOB MARKET · 2028 MASTER · 195 CURATED OPPORTUNITIES</span>
                <h2>精选求职市场（一键联动投递看板与简历定制）</h2>
                <p>
                  以统计学硕士、汽车量产项目管理与数据化运营能力为核心，从 {opportunityMarketMeta.sourceCount.toLocaleString()} 条记录中精选 {opportunityMarketMeta.total} 个岗位族 + {marketJobs.length} 个校招靶心 + {bossMarketMeta.total} 个 BOSS 高胜率日常实习。任一卡片可<strong>一键加入 28 届投递看板</strong>或<strong>直接定制该岗简历</strong>。
                </p>
              </div>
              <div className="market-score-note">
                <strong>多 Offer 选岗逻辑</strong>
                <p>岗位证据相关性优先于虚名：先用高匹配日常/暑期实习锁定转正保底，再在 28 届提前批横扫制造业 PM/供应链与互联网数据/AI 运营。</p>
                <small>岗位库基准更新至 {opportunityMarketMeta.sourceDate}</small>
              </div>
            </div>

            <MarketSyncToolbar
              feed={marketFeed}
              effectiveCounts={effectiveMarketCounts}
              closedFilter={closedFilter}
              onChangeClosedFilter={setClosedFilter}
              apiConfig={apiConfig}
              onChangeApiConfig={setApiConfig}
              isSyncing={isSyncingMarket}
              syncProgress={syncProgress}
              syncResultMsg={syncResultMsg}
              onTriggerSync={handleTriggerMarketSync}
              onOpenAnnouncementsTab={() => setMarketSource("announcements")}
            />

            <div className="market-source-tabs four" aria-label="岗位来源">
              <button type="button" className={marketSource === "announcements" ? "active announcements" : "announcements"} onClick={() => setMarketSource("announcements")}>
                <span>📢 最新招聘公告</span><strong>{effectiveMarketCounts.announcements}</strong><small>每周五自动采集 + API实时检索</small>
              </button>
              <button type="button" className={marketSource === "opportunity" ? "active opportunity" : "opportunity"} onClick={() => setMarketSource("opportunity")}>
                <span>个人精选岗位池</span><strong>{opportunityMarketMeta.total}</strong><small>日常实习 / 转正实习 / 校招</small>
              </button>
              <button type="button" className={marketSource === "campus" ? "active" : ""} onClick={() => setMarketSource("campus")}>
                <span>校招精选名企</span><strong>{marketJobs.length}</strong><small>A/B/C 梯度与官方投递直链</small>
              </button>
              <button type="button" className={marketSource === "boss" ? "active boss" : "boss"} onClick={() => setMarketSource("boss")}>
                <span>BOSS 高胜率实习</span><strong>{bossMarketMeta.total}</strong><small>按 JD 证据胜率排序直链</small>
              </button>
            </div>

            {marketSource === "announcements" && (
              <div className="announcements-panel">
                <div className="market-filters ann-filters">
                  <label>
                    搜索企业 / 公告关键词
                    <input
                      value={annQuery}
                      onChange={(e) => setAnnQuery(e.target.value)}
                      placeholder="如：博世、比亚迪、校招、暑期实习、数据分析……"
                    />
                  </label>
                  <label>
                    匹配方向
                    <select value={annTrack} onChange={(e) => setAnnTrack(e.target.value)}>
                      <option value="all">全部方向</option>
                      <option value="项目管理/PMO">项目管理/PMO</option>
                      <option value="采购/供应链">采购/供应链</option>
                      <option value="数据/经营分析">数据/经营分析</option>
                      <option value="AI应用/数据产品">AI应用/数据产品</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAnnQuery("");
                      setAnnTrack("all");
                    }}
                  >
                    重置
                  </button>
                </div>

                {filteredAnnouncements.length === 0 ? (
                  <div className="market-empty">
                    <h3>暂无匹配的招聘公告</h3>
                    <p>可点击上方「立即接入 API 检索更新」按钮获取最新校招与实习情报。</p>
                  </div>
                ) : (
                  <div className="market-job-grid">
                    {filteredAnnouncements.map((ann) => {
                      const inPipe = isJobInPipeline(ann.organization, ann.title);
                      const mappedRole = inferRoleIdFromText(`${ann.track} ${ann.title}`);
                      return (
                        <article className="market-job-card ann-job-card" key={ann.id}>
                          <div className="market-card-top">
                            <div>
                              <span className="new-ann-pill">🆕 {ann.category}</span>
                              <em>{ann.track}</em>
                            </div>
                            <div className="market-fit-score">
                              <strong>{ann.fitScore}</strong>
                              <small>匹配度</small>
                            </div>
                          </div>
                          <h3>{ann.organization}</h3>
                          <p className="market-role">{ann.title}</p>
                          <p className="market-location">覆盖地域 · {ann.location} ｜ 更新：{ann.publishedAt}</p>
                          <div className="market-reason">
                            <strong>检索摘要与投递价值</strong>
                            <p>{ann.reason}</p>
                          </div>
                          <div className="market-evidence">
                            {ann.evidence.map((ev) => (
                              <span key={ev}>{ev}</span>
                            ))}
                          </div>
                          <div className="market-card-footer">
                            <small>{ann.source}</small>
                            <div className="card-foot-btns">
                              <button
                                type="button"
                                className={`mkt-pipe-btn ${inPipe ? "added" : ""}`}
                                onClick={() =>
                                  addMarketJobToPipeline({
                                    company: ann.organization,
                                    role: ann.title,
                                    city: ann.location,
                                    batch: "28届秋招提前批",
                                    track: mappedRole,
                                    priority: ann.fitScore >= 90 ? "P0" : "P1",
                                    fitScore: ann.fitScore,
                                    applyUrl: ann.url,
                                    reason: ann.reason,
                                  })
                                }
                              >
                                {inPipe ? "✓ 已在看板" : "+ 加入看板"}
                              </button>
                              <a href={ann.url} target="_blank" rel="noreferrer">
                                查看公告 ↗
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {marketSource === "opportunity" && (
              <div className="opportunity-market-panel">
                <div className="recruitment-overview">
                  {(["日常实习", "转正实习", "校招/秋招"] as RecruitmentNature[]).map((nature, index) => {
                    const count = opportunityJobs.filter((job) => job.recruitment === nature).length;
                    const note = nature === "日常实习" ? "当前积累筹码重点" : nature === "转正实习" ? "冲击 28 届暑期留用保底" : "28 届提前批与秋招靶心跟踪";
                    return (
                      <button
                        type="button"
                        className={opportunityRecruitment === nature ? "active" : ""}
                        key={nature}
                        onClick={() => setOpportunityRecruitment(opportunityRecruitment === nature ? "all" : nature)}
                      >
                        <span>0{index + 1}</span>
                        <div><strong>{nature}</strong><small>{note}</small></div>
                        <b>{count}</b>
                      </button>
                    );
                  })}
                </div>

                <div className="market-filters opportunity-filters">
                  <label>搜索公司/城市<input value={opportunityQuery} onChange={(event) => setOpportunityQuery(event.target.value)} placeholder="例如：上海、汽车、采购" /></label>
                  <label>岗位方向<select value={opportunityDirection} onChange={(event) => setOpportunityDirection(event.target.value as OpportunityDirection | "all")}><option value="all">全部方向</option><option value="项目管理/PMO">项目管理/PMO</option><option value="采购/供应链">采购/供应链</option><option value="生产/质量/计划">生产/质量/计划</option><option value="业务/产品运营">业务/产品运营</option><option value="经营/数据支持">经营/数据支持</option></select></label>
                  <label>企业机会<select value={opportunityFocus} onChange={(event) => setOpportunityFocus(event.target.value as CompanyFocus | "all")}><option value="all">全部企业</option><option value="头部平台">头部平台</option><option value="成长制造">成长制造</option><option value="中小机会">中小机会</option></select></label>
                  <label>投递优先级<select value={opportunityPriority} onChange={(event) => setOpportunityPriority(event.target.value as OpportunityPriority | "all")}><option value="all">全部优先级</option><option value="P0 精准投递">P0 精准投递</option><option value="P1 重点海投">P1 重点海投</option><option value="P2 补量/观察">P2 补量/观察</option></select></label>
                  <button type="button" onClick={() => { setOpportunityRecruitment("all"); setOpportunityPriority("all"); setOpportunityDirection("all"); setOpportunityFocus("all"); setOpportunityQuery(""); }}>重置</button>
                </div>

                {(["P0 精准投递", "P1 重点海投", "P2 补量/观察"] as OpportunityPriority[]).map((priority) => {
                  const jobs = filteredOpportunityJobs.filter((job) => job.priority === priority);
                  if (!jobs.length) return null;
                  const pShort = priority.slice(0, 2) as "P0" | "P1" | "P2";
                  return (
                    <section className={`opportunity-priority-section priority-${priority.slice(1, 2)}`} key={priority}>
                      <div className="market-tier-heading">
                        <span>{pShort}</span>
                        <div><h3>{priority}</h3><p>支持一键排入投递看板并自动匹配对应赛道简历</p></div>
                        <b>{jobs.length} 个</b>
                      </div>
                      <div className="opportunity-job-list">
                        {jobs.map((job) => {
                          const inPipe = isJobInPipeline(job.company, job.role);
                          const mappedRole = inferRoleIdFromText(`${job.direction} ${job.role}`);
                          const isClosed = getJobStatus(job.id).status === "closed";
                          return (
                            <article className={`opportunity-job-row ${isClosed ? "job-is-closed" : ""}`} key={job.id}>
                              <div className="opportunity-score"><strong>{job.fitScore}</strong><small>适配度</small></div>
                              <div className="opportunity-company">
                                <div><span>{job.recruitment}</span><em>{job.companyFocus}</em>{renderLivenessBadge(job.id)}</div>
                                <h3>{job.company}</h3>
                                <p>{job.role}</p>
                              </div>
                              <div className="opportunity-meta">
                                <span>{job.direction}</span>
                                <p>地点 · {job.location}</p>
                                <small>{job.graduationRisk}</small>
                              </div>
                              <div className="opportunity-match">
                                <p>{job.reason}</p>
                                <div>{job.evidence.map((item) => <span key={item}>{item}</span>)}</div>
                              </div>
                              <div className="opportunity-action">
                                <div className="card-foot-btns">
                                  <button
                                    type="button"
                                    className={`mkt-pipe-btn ${inPipe ? "added" : ""}`}
                                    disabled={isClosed}
                                    onClick={() =>
                                      addMarketJobToPipeline({
                                        company: job.company,
                                        role: job.role,
                                        city: job.location,
                                        batch: job.recruitment === "日常实习" ? "27日常/暑期实习" : job.recruitment === "转正实习" ? "27日常/暑期实习" : "28届正式秋招",
                                        track: mappedRole,
                                        priority: pShort,
                                        fitScore: job.fitScore,
                                        applyUrl: job.applyUrl,
                                        reason: job.reason,
                                      })
                                    }
                                  >
                                    {inPipe ? "✓ 已在看板" : "+ 加入看板"}
                                  </button>
                                  <button
                                    type="button"
                                    className="closed-toggle-btn"
                                    onClick={() => toggleManualClosed(job.id)}
                                  >
                                    {isClosed ? "恢复在招" : "标记关闭"}
                                  </button>
                                </div>
                                <a href={job.applyUrl} target="_blank" rel="noreferrer">官方入口 ↗</a>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {marketSource === "boss" && (
              <div className="boss-market-panel">
                <div className="market-filters boss-filters">
                  <label>搜索公司/岗位<input value={bossQuery} onChange={(event) => setBossQuery(event.target.value)} placeholder="例如：上海、采购、项目管理" /></label>
                  <label>投递胜率<select value={bossPriority} onChange={(event) => setBossPriority(event.target.value as BossPriority | "all")}><option value="all">全部层级</option><option value="高胜率匹配">高胜率匹配</option><option value="重点海投">重点海投</option><option value="补量尝试">补量尝试</option></select></label>
                  <label>岗位方向<select value={bossTrack} onChange={(event) => setBossTrack(event.target.value as BossTrack | "all")}><option value="all">全部方向</option><option value="项目管理/PMO">项目管理/PMO</option><option value="采购/供应链">采购/供应链</option><option value="业务/产品运营">业务/产品运营</option><option value="经营/数据支持">经营/数据支持</option><option value="生产/质量支持">生产/质量支持</option></select></label>
                  <label>城市<select value={bossCity} onChange={(event) => setBossCity(event.target.value)}><option value="all">全部城市</option><option value="上海">上海</option><option value="杭州">杭州</option><option value="苏州">苏州</option><option value="常州">常州</option><option value="合肥">合肥</option><option value="深圳">深圳</option><option value="厦门">厦门</option><option value="西安">西安</option></select></label>
                  <button type="button" onClick={() => { setBossPriority("all"); setBossTrack("all"); setBossCity("all"); setBossQuery(""); }}>重置</button>
                </div>

                {(["高胜率匹配", "重点海投", "补量尝试"] as BossPriority[]).map((priority) => {
                  const jobs = filteredBossJobs.filter((job) => job.priority === priority);
                  if (!jobs.length) return null;
                  const pCode = priority === "高胜率匹配" ? "P0" : priority === "重点海投" ? "P1" : "P2";
                  return (
                    <section className={`boss-priority-section boss-${priority}`} key={priority}>
                      <div className="market-tier-heading"><span>{pCode}</span><div><h3>{priority}</h3><p>日常实习快速拿面筹码池</p></div><b>{jobs.length} 个</b></div>
                      <div className="market-job-grid">
                        {jobs.map((job) => {
                          const inPipe = isJobInPipeline(job.company, job.role);
                          const mappedRole = inferRoleIdFromText(`${job.track} ${job.role}`);
                          const isClosed = getJobStatus(job.id).status === "closed";
                          return (
                            <article className={`market-job-card boss-job-card ${isClosed ? "job-is-closed" : ""}`} key={job.id}>
                              <div className="market-card-top"><div><span>{job.track}</span>{renderLivenessBadge(job.id)}</div><div className="market-fit-score"><strong>{job.fitScore}</strong><small>JD适配</small></div></div>
                              <h3>{job.company}</h3><p className="market-role">{job.role}</p>
                              <p className="boss-salary">{job.salary}</p>
                              <p className="market-location">工作地点 · {job.city}</p>
                              <div className="market-reason"><strong>为什么值得投</strong><p>{job.reason}</p></div>
                              <div className="market-evidence">{job.evidence.map((item) => <span key={item}>{item}</span>)}</div>
                              <p className="boss-gap"><strong>投前动作：</strong>{job.gap}</p>
                              <div className="market-card-footer">
                                <div className="card-foot-btns">
                                  <button
                                    type="button"
                                    className={`mkt-pipe-btn ${inPipe ? "added" : ""}`}
                                    disabled={isClosed}
                                    onClick={() =>
                                      addMarketJobToPipeline({
                                        company: job.company,
                                        role: job.role,
                                        city: job.city,
                                        batch: "27日常/暑期实习",
                                        track: mappedRole,
                                        priority: pCode,
                                        fitScore: job.fitScore,
                                        applyUrl: job.bossUrl,
                                        reason: job.gap,
                                      })
                                    }
                                  >
                                    {inPipe ? "✓ 已在看板" : "+ 加入看板"}
                                  </button>
                                  <button
                                    type="button"
                                    className="closed-toggle-btn"
                                    onClick={() => toggleManualClosed(job.id)}
                                  >
                                    {isClosed ? "恢复在招" : "标记关闭"}
                                  </button>
                                </div>
                                <a href={job.bossUrl} target="_blank" rel="noreferrer">职位直链 ↗</a>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {marketSource === "campus" && (
              <>
                <div className="market-tier-overview">
                  {(["best", "volume", "safety"] as MarketTier[]).map((tier) => {
                    const count = marketJobs.filter((job) => job.tier === tier).length;
                    return (
                      <button type="button" className={marketTier === tier ? `active tier-${tier}` : `tier-${tier}`} key={tier} onClick={() => setMarketTier(marketTier === tier ? "all" : tier)}>
                        <span>{marketTierMeta[tier].index}</span>
                        <div><strong>{marketTierMeta[tier].label}</strong><small>{marketTierMeta[tier].short} · {count} 个</small></div>
                      </button>
                    );
                  })}
                </div>

                <div className="market-filters">
                  <label>搜索公司/岗位<input value={marketQuery} onChange={(event) => setMarketQuery(event.target.value)} placeholder="例如：上海、数据分析、供应链" /></label>
                  <label>行业<select value={marketIndustry} onChange={(event) => setMarketIndustry(event.target.value as MarketIndustry | "all")}><option value="all">全部行业</option><option value="互联网">互联网</option><option value="制造业">制造业</option></select></label>
                  <label>地区<select value={marketRegion} onChange={(event) => setMarketRegion(event.target.value)}><option value="all">全部地区</option><option value="上海">上海</option><option value="浙江">浙江</option><option value="江苏">江苏</option><option value="江浙沪多地">江浙沪多地</option></select></label>
                  <label>方向<select value={marketRole} onChange={(event) => setMarketRole(event.target.value)}><option value="all">全部方向</option><option value="数据/经营分析">数据/经营分析</option><option value="项目管理/PMO">项目管理/PMO</option><option value="产品/运营">产品/运营</option><option value="风控/策略">风控/策略</option><option value="供应链/质量">供应链/质量</option></select></label>
                  <button type="button" onClick={() => { setMarketTier("all"); setMarketIndustry("all"); setMarketRegion("all"); setMarketRole("all"); setMarketQuery(""); }}>重置</button>
                </div>

                {(["best", "volume", "safety"] as MarketTier[]).map((tier) => {
                  const jobs = filteredMarketJobs.filter((job) => job.tier === tier);
                  if (!jobs.length || (marketTier !== "all" && marketTier !== tier)) return null;
                  const meta = marketTierMeta[tier];
                  const pCode = tier === "best" ? "P0" : tier === "volume" ? "P1" : "P2";
                  return (
                    <section className={`market-tier-section tier-${tier}`} key={tier}>
                      <div className="market-tier-heading">
                        <span>{meta.index}</span>
                        <div><h3>{meta.label}</h3><p>{meta.description}</p></div>
                        <b>{jobs.length} 个</b>
                      </div>
                      <div className="market-job-grid">
                        {jobs.map((job) => {
                          const inPipe = isJobInPipeline(job.company, job.role);
                          const mappedRole = inferRoleIdFromText(`${job.roleFamily} ${job.role}`);
                          const isClosed = getJobStatus(job.id).status === "closed";
                          return (
                            <article className={`market-job-card ${isClosed ? "job-is-closed" : ""}`} key={job.id}>
                              <div className="market-card-top">
                                <div><span>{job.industry}</span><em>{job.region}</em>{renderLivenessBadge(job.id)}</div>
                                <div className="market-fit-score"><strong>{job.fitScore}</strong><small>适配度</small></div>
                              </div>
                              <h3>{job.company}</h3>
                              <p className="market-role">{job.role}</p>
                              <div className="market-metrics">
                                <span><small>专业匹配</small><b>{job.professionalScore}%</b></span>
                                <span><small>压力预估</small><b>{job.pressure}</b></span>
                                <span><small>薪资层级</small><b>{job.salary}</b></span>
                              </div>
                              <p className="market-location">工作地点 · {job.location}</p>
                              <div className="market-reason"><strong>推荐理由</strong><p>{job.reason}</p></div>
                              <div className="market-evidence">{job.evidence.map((item) => <span key={item}>{item}</span>)}</div>
                              <div className="market-card-footer">
                                <div className="card-foot-btns">
                                  <button
                                    type="button"
                                    className={`mkt-pipe-btn ${inPipe ? "added" : ""}`}
                                    disabled={isClosed}
                                    onClick={() =>
                                      addMarketJobToPipeline({
                                        company: job.company,
                                        role: job.role,
                                        city: job.location,
                                        batch: "28届正式秋招",
                                        track: mappedRole,
                                        priority: pCode,
                                        fitScore: job.fitScore,
                                        applyUrl: job.applyUrl,
                                        reason: job.reason,
                                      })
                                    }
                                  >
                                    {inPipe ? "✓ 已在看板" : "+ 加入看板"}
                                  </button>
                                  <button
                                    type="button"
                                    className="closed-toggle-btn"
                                    onClick={() => toggleManualClosed(job.id)}
                                  >
                                    {isClosed ? "恢复在招" : "标记关闭"}
                                  </button>
                                </div>
                                <a href={job.applyUrl} target="_blank" rel="noreferrer">前往投递 ↗</a>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                <div className="market-disclaimer">
                  <strong>使用说明</strong>
                  <p>{marketMethodology.pressureNote}</p>
                </div>
              </>
            )}
          </section>
        )}

        {/* ====================================================================
            06. EVIDENCE LIBRARY & DELIVERABLES (`#archive`)
        ==================================================================== */}
        {view === "archive" && (
          <section className="knowledge-section">
            <div className="archive-subtabs">
              <button
                type="button"
                className={archiveSubTab === "evidence" ? "active" : ""}
                onClick={() => setArchiveSubTab("evidence")}
              >
                01 实习与项目证据库（{allStories.length} 条 STAR + 材料拖拽归档）
              </button>
              <button
                type="button"
                className={archiveSubTab === "files" ? "active" : ""}
                onClick={() => setArchiveSubTab("files")}
              >
                02 全景复盘报告与 Overleaf 简历包（{downloads.length} 份）
              </button>
            </div>

            {archiveSubTab === "files" ? (
              <div className="files-section">
                <div className="files-intro">
                  <span className="step">DELIVERABLES & OVERLEAF LATEX PACKAGES</span>
                  <h2>四段实习全景报告、项目运营手册与可编译简历包</h2>
                  <p>先阅读全景报告掌握业务全貌，再用项目手册准备 90 秒主回答与二次追问防线。所有报告均已做客户与单价脱敏保护。</p>
                </div>
                <div className="file-list">
                  {downloads.map((file, index) => (
                    <a href={file.href} download className="file-row" key={file.href}>
                      <span className="file-index">{String(index + 1).padStart(2, "0")}</span>
                      <div><strong>{file.title}</strong><p>{file.detail}</p></div>
                      <em>{file.kind}</em>
                      <span className="download-arrow">↓</span>
                    </a>
                  ))}
                </div>
                <div className="privacy-callout">
                  <strong>隐私与合规边界</strong>
                  <p>遵循公开部署脱敏准则：仅展示汇总效能指标与方法论，不含客户原名、供应商底价、内部人员姓名与未公开机密字段。</p>
                </div>
              </div>
            ) : (
              <>
                <div className="archive-layout">
                  <div className="archive-copy">
                    <span className="step">LOCAL MATERIAL INTAKE</span>
                    <h2>新增实习文件夹？拖入自动拆解为 STAR 证据</h2>
                    <p>2027 年新完成的日常/暑期实习周报或总结文档，可直接拖入右侧在浏览器本地解析，审核后一键并入正式经历库参与 JD 匹配与一页简历排版。</p>
                    <div className="format-list">
                      <span>DOCX</span><span>PDF</span><span>MD</span><span>TXT</span><span>CSV</span><span>JSON</span><span>YAML</span><span>TEX</span>
                    </div>
                  </div>
                  <div
                    className={dragActive ? "upload-zone dragging" : "upload-zone"}
                    onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                  >
                    <input ref={folderInputRef} className="visually-hidden" type="file" multiple onChange={handleFileChange} {...folderInputProps} />
                    <input ref={documentInputRef} className="visually-hidden" type="file" multiple accept=".docx,.pdf,.md,.txt,.csv,.json,.yaml,.yml,.tex,.sql" onChange={handleFileChange} />
                    <div className="upload-symbol"><span>+</span></div>
                    <h3>{isParsing ? "正在本地读取与归类……" : "拖拽新实习文件夹或总结文档"}</h3>
                    <p>单次最多 500 个文件，单文件不超过 30 MB</p>
                    <div className="upload-actions">
                      <button type="button" onClick={() => folderInputRef.current?.click()} disabled={isParsing}>选择文件夹</button>
                      <button type="button" className="secondary" onClick={() => documentInputRef.current?.click()} disabled={isParsing}>上传总结文档</button>
                    </div>
                  </div>
                </div>

                {importError && <div className="import-error">{importError}</div>}

                {importedInternships.length > 0 && (
                  <div className="import-results">
                    <div className="result-summary">
                      <div>
                        <span className="step">AUTO CLASSIFICATION RESULT</span>
                        <h2>识别出 {importedInternships.length} 段候选实习经历</h2>
                        <p>确认后将保存到本设备 IndexedDB，并自动参与 JD 定制与模拟面试弹药提示。</p>
                      </div>
                      <div className="result-actions">
                        <button className="export-button" type="button" onClick={confirmToKnowledgeLibrary}>确认并写入正式经历库 →</button>
                      </div>
                    </div>
                    <div className="import-card-grid">
                      {importedInternships.map((item, index) => (
                        <article className={item.included ? "import-card" : "import-card excluded"} key={item.id}>
                          <div className="import-card-top">
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <label><input type="checkbox" checked={item.included} onChange={() => toggleImported(item.id)} />归入知识库</label>
                          </div>
                          <div className="editable-fields">
                            <label>公司 / 组织<input value={item.company} onChange={(event) => updateImported(item.id, "company", event.target.value)} /></label>
                            <label>岗位<input value={item.role} onChange={(event) => updateImported(item.id, "role", event.target.value)} /></label>
                            <label>时间<input value={item.period} onChange={(event) => updateImported(item.id, "period", event.target.value)} /></label>
                          </div>
                          <div className="candidate-entry-list">
                            <h4>拆分的 STAR 条目 · {item.entries.length}</h4>
                            {item.entries.map((entry) => (
                              <article className={entry.included ? "candidate-entry" : "candidate-entry excluded"} key={entry.id}>
                                <label className="entry-toggle"><input type="checkbox" checked={entry.included} onChange={() => toggleEntry(item.id, entry.id)} />写入正式经历库</label>
                                <label>标题<input value={entry.title} onChange={(event) => updateEntry(item.id, entry.id, "title", event.target.value)} /></label>
                                <label>情境与任务<textarea value={entry.situation} onChange={(event) => updateEntry(item.id, entry.id, "situation", event.target.value)} /></label>
                                <label>关键行动<textarea value={entry.action} onChange={(event) => updateEntry(item.id, entry.id, "action", event.target.value)} /></label>
                                <label>成果<textarea value={entry.result} onChange={(event) => updateEntry(item.id, entry.id, "result", event.target.value)} /></label>
                              </article>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                <div className="knowledge-toolbar">
                  <div>
                    <span className="step">INTERNSHIP STAR EVIDENCE LIBRARY · 实习经历专区</span>
                    <p>内置 4 段高质量实习（{stories.length} 条 STAR），本设备新增 {visibleLocalStories.length} 条；每条卡片均已绑定情景研习室实训课题。</p>
                  </div>
                  <div className="knowledge-tools">
                    <input aria-label="搜索经历" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 SQL、W-HUD、Appen、A/B 实验……" />
                    <input ref={knowledgeFileInputRef} className="visually-hidden" type="file" accept=".json" onChange={importKnowledgeLibrary} />
                    <button type="button" onClick={() => knowledgeFileInputRef.current?.click()}>导入 JSON</button>
                    <button type="button" onClick={exportKnowledgeLibrary} disabled={!localStories.length}>导出新增</button>
                  </div>
                </div>
                {libraryMessage && <div className="library-message">{libraryMessage}</div>}

                <div className="knowledge-grid">
                  {filteredStories.map((story, index) => (
                    <article className="knowledge-card" key={story.id}>
                      <div className="card-number">{String(index + 1).padStart(2, "0")}</div>
                      <div className="story-meta">
                        <span>{story.company}</span>
                        <em className={story.status === "已核验" ? "verified" : ""}>{story.status}</em>
                      </div>
                      <h2>{story.title}</h2>
                      <p className="card-role">{story.role} · {story.period}</p>
                      <div className="star-lines">
                        <p><b>业务场景</b>{story.situation}</p>
                        <p><b>核心动作</b>{story.action}</p>
                        <p><b>强结果版</b>{story.result}</p>
                        <p><b>安全口径</b>{story.safeResult}</p>
                        {story.learning && <p><b>方法沉淀</b>{story.learning}</p>}
                      </div>
                      <div className="tag-list neutral">{story.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                      {story.studyLinks && story.studyLinks.length > 0 && (
                        <div className="story-bridge-links">
                          {story.studyLinks.map((link) => (
                            <button key={link.label} type="button" onClick={() => openStudyBridge(link)}>
                              {link.label} →
                            </button>
                          ))}
                        </div>
                      )}
                      {story.id.startsWith("LOCAL-") && (
                        <button className="remove-story" type="button" onClick={() => removeLocalStory(story.id)}>
                          从本地经历库删除
                        </button>
                      )}
                    </article>
                  ))}
                </div>

                {/* Strictly Separated Project Experiences Section */}
                <div className="project-archive-section">
                  <span className="step">INDEPENDENT PROJECT EXPERIENCES · 独立项目经历专区（严禁与实习混淆）</span>
                  <h3>项目经历（按目标岗位在一页式简历中独立分栏展示）</h3>
                  <div className="knowledge-grid">
                    {projectExperiences.map((proj) => (
                      <article className="knowledge-card" key={proj.id}>
                        <div className="story-meta">
                          <span>项目经历 · 独立栏目</span>
                          <em className="verified">边界清晰</em>
                        </div>
                        <h2>{proj.name}</h2>
                        <p className="card-role">{proj.role} · {proj.period}</p>
                        <div className="star-lines">
                          {proj.bullets.map((b, i) => (
                            <p key={i}><b>要点 0{i + 1}</b>{b}</p>
                          ))}
                          <p><b>面试防线</b>{proj.boundaryNote}</p>
                        </div>
                        <div className="tag-list neutral">{proj.tags.map((t) => <span key={t}>{t}</span>)}</div>
                      </article>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
