"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type InputHTMLAttributes } from "react";
import { downloads, roleProfiles, stories, type RoleId, type Story } from "./data";
import { classifyInternshipFiles, type ImportedInternship } from "./file-import";
import { loadLocalStories, saveLocalStories } from "./knowledge-storage";
import {
  analyzeJDBatch,
  formatBatchAnalysis,
  parseJDBatchInput,
  type JDEntry,
} from "./jd-analysis";
import { jdFileAccept, readJDFiles, type JDReadProgress } from "./jd-file-reader";
import { marketJobs, marketMethodology, marketTierMeta, type MarketIndustry, type MarketTier } from "./market-data";
import { bossMarketJobs, bossMarketMeta, type BossPriority, type BossTrack } from "./boss-market-data";
import {
  opportunityJobs,
  opportunityMarketMeta,
  type CompanyFocus,
  type OpportunityDirection,
  type OpportunityPriority,
  type RecruitmentNature,
} from "./opportunity-market-data";

type View = "workbench" | "knowledge" | "files" | "market";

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
    (detected.reduce((sum, capability) => sum + capability.coverage, 0) /
      detected.length) *
      100,
  );
  const matches = detected.filter((item) => item.coverage >= 0.75);
  const partial = detected.filter((item) => item.coverage < 0.75);
  const matchedTerms = profile.capabilities
    .filter((capability) =>
      capability.terms.some((term) => text.includes(normalize(term))),
    )
    .map((capability) => capability.label);

  return { score, matches, partial, matchedTerms };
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
      {copied ? "已复制" : "复制文本"}
    </button>
  );
}

export function ResumeWorkbench() {
  const [view, setView] = useState<View>("workbench");
  const [role, setRole] = useState<RoleId>("pm");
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
  const [query, setQuery] = useState("");
  const [importedInternships, setImportedInternships] = useState<ImportedInternship[]>([]);
  const [localStories, setLocalStories] = useState<Story[]>([]);
  const [libraryMessage, setLibraryMessage] = useState("");
  const [libraryReady, setLibraryReady] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [importError, setImportError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [marketTier, setMarketTier] = useState<MarketTier | "all">("all");
  const [marketIndustry, setMarketIndustry] = useState<MarketIndustry | "all">("all");
  const [marketRegion, setMarketRegion] = useState("all");
  const [marketRole, setMarketRole] = useState("all");
  const [marketQuery, setMarketQuery] = useState("");
  const [marketSource, setMarketSource] = useState<"opportunity" | "campus" | "boss">("opportunity");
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

  useEffect(() => {
    void loadLocalStories().then((items) => setLocalStories(items)).finally(() => setLibraryReady(true));
  }, []);

  useEffect(() => {
    if (!libraryReady) return;
    void saveLocalStories(localStories);
  }, [localStories, libraryReady]);

  // Appen 已整理为四条内置高质量经历。保留浏览器中的旧导入数据，
  // 但不再把零散、重复的审计条目展示到正式经历库或用于 JD 选材。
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
          role === story.roles[0] ? 2 : 1,
        ),
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 4)
      .map(({ story }) => story);
  }, [activeJDText, role, allStories]);

  const generatedDraft = selectedStories
    .map(
      (story) =>
        `【${story.title}】${story.situation}${story.action}${useStrongClaims ? story.result : story.safeResult}`,
    )
    .join("\n\n");
  const copyText = jdMode === "batch" ? formatBatchAnalysis(batchAnalysis, jdEntries.length) : generatedDraft;

  const filteredStories = allStories.filter((story) => {
    const haystack = normalize(
      [story.company, story.title, story.tags.join(" "), story.situation, story.action, story.result, story.learning ?? ""].join(" "),
    );
    return haystack.includes(normalize(query));
  });

  const filteredMarketJobs = useMemo(() => marketJobs.filter((job) => {
    if (marketTier !== "all" && job.tier !== marketTier) return false;
    if (marketIndustry !== "all" && job.industry !== marketIndustry) return false;
    if (marketRegion !== "all" && job.region !== marketRegion) return false;
    if (marketRole !== "all" && job.roleFamily !== marketRole) return false;
    const haystack = normalize([job.company, job.role, job.location, job.reason, job.evidence.join(" ")].join(" "));
    return haystack.includes(normalize(marketQuery));
  }).sort((a, b) => b.fitScore - a.fitScore), [marketTier, marketIndustry, marketRegion, marketRole, marketQuery]);

  const filteredBossJobs = useMemo(() => bossMarketJobs.filter((job) => {
    if (bossPriority !== "all" && job.priority !== bossPriority) return false;
    if (bossTrack !== "all" && job.track !== bossTrack) return false;
    if (bossCity !== "all" && !job.city.startsWith(bossCity)) return false;
    const haystack = normalize([job.company, job.role, job.city, job.track, job.reason, job.evidence.join(" ")].join(" "));
    return haystack.includes(normalize(bossQuery));
  }).sort((a, b) => b.fitScore - a.fitScore), [bossPriority, bossTrack, bossCity, bossQuery]);

  const filteredOpportunityJobs = useMemo(() => opportunityJobs.filter((job) => {
    if (opportunityRecruitment !== "all" && job.recruitment !== opportunityRecruitment) return false;
    if (opportunityPriority !== "all" && job.priority !== opportunityPriority) return false;
    if (opportunityDirection !== "all" && job.direction !== opportunityDirection) return false;
    if (opportunityFocus !== "all" && job.companyFocus !== opportunityFocus) return false;
    const haystack = normalize([job.company, job.role, job.location, job.industry, job.direction, job.reason].join(" "));
    return haystack.includes(normalize(opportunityQuery));
  }).sort((a, b) => b.fitScore - a.fitScore), [opportunityRecruitment, opportunityPriority, opportunityDirection, opportunityFocus, opportunityQuery]);

  function loadSample(nextRole: RoleId) {
    setRole(nextRole);
    setJDMode("single");
    setJd(roleProfiles[nextRole].sample);
    setAnalyzed(false);
  }

  function mergeJDEntries(current: JDEntry[], incoming: JDEntry[]) {
    const seen = new Set(current.map((entry) => normalize(entry.text)));
    return [...current, ...incoming.filter((entry) => {
      const key = normalize(entry.text);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })];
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
    const files = Array.from(event.target.files ?? []).filter((file) => file.size <= 15 * 1024 * 1024).slice(0, 100);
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
    const files = Array.from(event.target.files ?? []).filter((file) => file.size <= 15 * 1024 * 1024).slice(0, 12);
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
      setSingleJDSource(`${results.map((result) => result.name).join("、")} · ${results.map((result) => result.method).filter((method, index, list) => list.indexOf(method) === index).join(" + ")}`);
      setAnalyzed(false);
    } catch {
      setJDImportError("没有识别到足够的岗位文字。建议上传清晰原图，或将图片裁剪到 JD 正文区域后重试。");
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
  }

  async function processFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => file.size <= 30 * 1024 * 1024).slice(0, 500);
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
    setImportedInternships((items) => items.map((item) => item.id !== internshipId ? item : {
      ...item,
      entries: item.entries.map((entry) => entry.id === entryId ? { ...entry, included: !entry.included } : entry),
    }));
  }

  function updateEntry(internshipId: string, entryId: string, field: "title" | "situation" | "action" | "result", value: string) {
    setImportedInternships((items) => items.map((item) => item.id !== internshipId ? item : {
      ...item,
      entries: item.entries.map((entry) => entry.id === entryId ? { ...entry, [field]: value, ...(field === "result" ? { safeResult: value } : {}) } : entry),
    }));
  }

  function confirmToKnowledgeLibrary() {
    const confirmed = importedInternships.flatMap((internship) => internship.included
      ? internship.entries.filter((entry) => entry.included).map((entry): Story => ({
        id: `LOCAL-${crypto.randomUUID()}`,
        company: internship.company,
        role: internship.role,
        period: internship.period,
        title: entry.title,
        situation: entry.situation,
        action: entry.action,
        result: entry.result,
        safeResult: entry.safeResult,
        roles: entry.tags.some((tag) => /项目|供应链|流程|协同/.test(tag)) ? ["pm", "data"] : ["data", "pm"],
        tags: [...new Set([...internship.tags, ...entry.tags])],
        status: "用户确认",
      }))
      : []);
    if (!confirmed.length) {
      setLibraryMessage("请至少勾选一个候选经历条目。 ");
      return;
    }
    setLocalStories((items) => {
      const signatures = new Set(items.map((item) => normalize(`${item.company}${item.title}${item.action}`)));
      return [...items, ...confirmed.filter((item) => !signatures.has(normalize(`${item.company}${item.title}${item.action}`)))];
    });
    setLibraryMessage(`已确认 ${confirmed.length} 条经历；已保存到本设备并参与 JD 匹配。`);
  }

  function removeLocalStory(id: string) {
    setLocalStories((items) => items.filter((item) => item.id !== id));
    setLibraryMessage("已从本地正式经历库删除。 ");
  }

  function exportKnowledgeLibrary() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), stories: localStories }, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "resume-os-local-knowledge-library.json";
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
      setLibraryMessage("导入失败：请选择由本网站导出的经历库 JSON。 ");
    }
  }

  function downloadImportResult() {
    const selected = importedInternships.filter((item) => item.included);
    const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), internships: selected }, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "internship-knowledge-import.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const folderInputProps = {
    webkitdirectory: "",
    directory: "",
  } as InputHTMLAttributes<HTMLInputElement>;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">LK</div>
          <div>
            <p className="brand-name">Resume OS</p>
            <p className="brand-subtitle">鲁琨 · 个人工作台</p>
          </div>
        </div>

        <div className="sidebar-flow">
          <span>PERSONAL PIPELINE</span>
          <p>材料归档</p><i>↓</i>
          <p>经历知识库</p><i>↓</i>
          <p>JD 定制简历</p>
        </div>

        <div className="sidebar-note">
          <span className="status-dot" />
          <div>
            <strong>本地隐私模式</strong>
            <p>上传材料与 JD 仅在浏览器本地处理。</p>
          </div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="topbar-title">
            <p className="eyebrow">EXPERIENCE → EVIDENCE → RESUME</p>
            <h1>{view === "workbench" ? "让每一段经历，为目标岗位说话。" : view === "knowledge" ? "把实习材料，自动整理成经历。" : view === "files" ? "报告与可投递文件" : "从市场岗位，反推投递优先级。"}</h1>
          </div>
          <div className="topbar-actions">
            <nav className="workspace-tabs" aria-label="功能区">
              <button className={view === "workbench" ? "active" : ""} onClick={() => setView("workbench")}>
                <span>01</span><strong>JD 定制</strong>
              </button>
              <button className={view === "knowledge" ? "active" : ""} onClick={() => setView("knowledge")}>
                <span>02</span><strong>实习归档</strong>
              </button>
              <button className={view === "files" ? "active" : ""} onClick={() => setView("files")}>
                <span>03</span><strong>文件中心</strong>
              </button>
              <button className={view === "market" ? "active" : ""} onClick={() => setView("market")}>
                <span>04</span><strong>求职市场</strong>
              </button>
            </nav>
            <div className="date-badge">知识库 · 2026.08</div>
          </div>
        </header>

        {view === "workbench" && (
          <>
            <section className="intro-grid">
              <div className="intro-copy">
                <p>
                  粘贴岗位 JD，系统会从三段实习和项目成果中选择最相关的 STAR 故事，给出能力覆盖、缺口与简历草稿。第一版采用透明的本地规则匹配，方便个人持续维护。
                </p>
              </div>
              <div className="stat-strip">
                <div><strong>03</strong><span>实习报告</span></div>
                <div><strong>14</strong><span>证据条目</span></div>
                <div><strong>02</strong><span>岗位画像</span></div>
              </div>
            </section>

            <section className="workspace-grid">
              <div className="panel input-panel">
                <div className="panel-heading">
                  <div><span className="step">STEP 01</span><h2>输入目标岗位</h2></div>
                  {jdMode === "single" && (
                    <div className="sample-actions">
                      <button onClick={() => loadSample("pm")}>载入 PM 示例</button>
                      <button onClick={() => loadSample("data")}>载入数据示例</button>
                    </div>
                  )}
                </div>

                <div className="jd-mode-switch" aria-label="JD 输入模式">
                  <button
                    className={jdMode === "single" ? "active" : ""}
                    type="button"
                    onClick={() => { setJDMode("single"); setAnalyzed(false); setJDImportError(""); }}
                  >
                    单份 JD 定制
                  </button>
                  <button
                    className={jdMode === "batch" ? "active" : ""}
                    type="button"
                    onClick={() => { setJDMode("batch"); setAnalyzed(false); setJDImportError(""); }}
                  >
                    批量 JD 洞察
                  </button>
                </div>

                <p className="field-label">岗位方向</p>
                <div className="role-switch">
                  {(["pm", "data"] as RoleId[]).map((item) => (
                    <button key={item} className={role === item ? "selected" : ""} onClick={() => { setRole(item); setAnalyzed(false); }}>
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
                        <p><strong>上传 JD 截图或文档</strong><small>支持多张截图合并识别，也可上传 PDF、DOCX 和文本文件</small></p>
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
                      placeholder="粘贴岗位职责、任职要求和加分项……"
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
                      placeholder={'粘贴多份岗位信息，每份之间用一行 --- 分隔\n\n岗位名称：产品经理\n岗位职责：……\n任职要求：……\n---\n岗位名称：项目经理\n……'}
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
                  <span><strong>保留强结果叙事</strong>使用良率、提升比例、节省金额等成果，正式投递前进入人工终检。</span>
                </label>

                <button
                  className="primary-button"
                  disabled={jdMode === "single" ? !jd.trim() : !jdEntries.length && !batchText.trim()}
                  onClick={() => jdMode === "single" ? setAnalyzed(true) : runBatchAnalysis()}
                >
                  {jdMode === "single" ? "生成匹配结果" : `分析 ${jdEntries.length + (batchText.trim() ? parseJDBatchInput(batchText).length : 0)} 份 JD`} <span>→</span>
                </button>
              </div>

              <div className="panel result-panel">
                <div className="panel-heading">
                  <div><span className="step">STEP 02</span><h2>匹配与选材</h2></div>
                  {analyzed && <CopyButton text={copyText} />}
                </div>

                {!analyzed ? (
                  <div className="empty-state">
                    <div className="empty-orbit"><span>JD</span></div>
                    <h3>等待岗位信息</h3>
                    <p>{jdMode === "single" ? "可以直接粘贴真实 JD，也可以先载入示例体验。" : "批量导入岗位后，将汇总高频技能、硬性要求、证据覆盖与补强建议。"}</p>
                  </div>
                ) : jdMode === "batch" ? (
                  <div className="analysis-content batch-analysis-content">
                    <div className="score-row batch-score-row">
                      <div className="score-ring" style={{ "--score": `${batchAnalysis.averageScore * 3.6}deg` } as React.CSSProperties}>
                        <div><strong>{batchAnalysis.averageScore}</strong><span>/ 100</span></div>
                      </div>
                      <div>
                        <p className="score-label">{jdEntries.length} 份 JD · 综合证据覆盖</p>
                        <h3>{batchAnalysis.detectedRole === "pm" ? "项目管理 / PMO 岗位群" : "数据运营 / 业务运营岗位群"}</h3>
                        <p className="score-note">按岗位样本出现频率、硬性要求权重与现有经历证据计算，用于判断市场共性，不替代逐岗定制。</p>
                      </div>
                    </div>

                    <section className="batch-section">
                      <div className="draft-title"><h4>高频技能要求</h4><span>出现岗位数 / 样本总数</span></div>
                      <div className="skill-frequency-list">
                        {batchAnalysis.skills.slice(0, 10).map((skill) => (
                          <div className="skill-frequency-row" key={skill.id}>
                            <div className="skill-frequency-name"><strong>{skill.label}</strong><small>{skill.category}</small></div>
                            <div className="frequency-track"><span style={{ width: `${Math.max(skill.ratio * 100, 5)}%` }} /></div>
                            <b>{skill.count}/{jdEntries.length}</b>
                            <span className={`coverage-status ${skill.status === "直接命中" ? "direct" : skill.status === "部分命中" ? "partial" : "gap"}`}>{skill.status}</span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <div className="batch-requirements">
                      <section>
                        <h4>明确硬性要求</h4>
                        <div className="tag-list warning">
                          {batchAnalysis.mandatory.length ? batchAnalysis.mandatory.slice(0, 8).map((skill) => <span key={skill.id}>{skill.label} · {skill.mandatoryCount} 份</span>) : <span>样本未明确标注硬性项</span>}
                        </div>
                      </section>
                      <section>
                        <h4>加分项</h4>
                        <div className="tag-list neutral">
                          {batchAnalysis.bonus.length ? batchAnalysis.bonus.slice(0, 8).map((skill) => <span key={skill.id}>{skill.label} · {skill.bonusCount} 份</span>) : <span>样本未明确标注加分项</span>}
                        </div>
                      </section>
                    </div>

                    <section className="batch-section recommendation-section">
                      <div className="draft-title"><h4>针对你的建议</h4><span>按优先级执行</span></div>
                      <ol className="suggestion-list">
                        {batchAnalysis.suggestions.map((suggestion, index) => <li key={`${index}-${suggestion}`}><span>{String(index + 1).padStart(2, "0")}</span><p>{suggestion}</p></li>)}
                      </ol>
                    </section>

                    <section className="batch-section">
                      <div className="draft-title"><h4>逐份 JD 匹配</h4><span>{batchAnalysis.items.length} 份</span></div>
                      <div className="jd-breakdown-grid">
                        {batchAnalysis.items.map((item) => (
                          <article className="jd-breakdown-card" key={item.id}>
                            <div><span>{item.source}</span><b>{item.score}</b></div>
                            <h3>{item.title}</h3>
                            <p>命中：{item.skills.slice(0, 5).map((skill) => skill.label).join("、") || "暂未识别关键词"}</p>
                            {item.gaps.length > 0 && <small>优先补强：{item.gaps.slice(0, 3).map((skill) => skill.label).join("、")}</small>}
                          </article>
                        ))}
                      </div>
                    </section>

                    <div className="draft-block">
                      <div className="draft-title"><h4>推荐面试证据</h4><span>{selectedStories.length} 条</span></div>
                      {selectedStories.slice(0, 3).map((story) => (
                        <article className="draft-story" key={story.id}>
                          <div className="story-meta"><span>{story.company}</span><em>{story.status}</em></div>
                          <h3>{story.title}</h3>
                          <p><b>情境与任务：</b>{story.situation}</p>
                          <p><b>关键动作：</b>{story.action}</p>
                          <p className="result-line"><b>成果：</b>{useStrongClaims ? story.result : story.safeResult}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="analysis-content">
                    <div className="score-row">
                      <div className="score-ring" style={{ "--score": `${analysis.score * 3.6}deg` } as React.CSSProperties}>
                        <div><strong>{analysis.score}</strong><span>/ 100</span></div>
                      </div>
                      <div>
                        <p className="score-label">当前证据匹配度</p>
                        <h3>{roleProfiles[role].description}</h3>
                        <p className="score-note">评分来自 JD 关键词与现有证据覆盖，不因文字润色虚增。</p>
                      </div>
                    </div>

                    <div className="coverage-grid">
                      <div>
                        <h4>直接 / 高度命中</h4>
                        <div className="tag-list success">
                          {analysis.matches.map((item) => <span key={item.label}>{item.label}</span>)}
                        </div>
                      </div>
                      <div>
                        <h4>部分命中 / 建议补强</h4>
                        <div className="tag-list warning">
                          {analysis.partial.length ? analysis.partial.map((item) => <span key={item.label}>{item.label}</span>) : <span>暂无明显硬缺口</span>}
                        </div>
                      </div>
                    </div>

                    <div className="draft-block">
                      <div className="draft-title"><h4>推荐 STAR 经历</h4><span>{selectedStories.length} 条</span></div>
                      {selectedStories.map((story) => (
                        <article className="draft-story" key={story.id}>
                          <div className="story-meta"><span>{story.company}</span><em>{story.status}</em></div>
                          <h3>{story.title}</h3>
                          <p><b>情境与任务：</b>{story.situation}</p>
                          <p><b>关键动作：</b>{story.action}</p>
                          <p className="result-line"><b>成果：</b>{useStrongClaims ? story.result : story.safeResult}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {view === "knowledge" && (
          <section className="knowledge-section">
            <div className="archive-layout">
              <div className="archive-copy">
                <span className="step">LOCAL MATERIAL INTAKE</span>
                <h2>上传材料，自动拆分实习经历</h2>
                <p>系统会读取文件夹层级、公司名称、岗位、时间、行动句和量化结果，将混合材料归并为独立实习段落。所有解析均在当前浏览器完成。</p>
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
                <input
                  ref={folderInputRef}
                  className="visually-hidden"
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  {...folderInputProps}
                />
                <input
                  ref={documentInputRef}
                  className="visually-hidden"
                  type="file"
                  multiple
                  accept=".docx,.pdf,.md,.txt,.csv,.json,.yaml,.yml,.tex,.sql"
                  onChange={handleFileChange}
                />
                <div className="upload-symbol"><span>+</span></div>
                <h3>{isParsing ? "正在读取与归类……" : "拖拽实习文件夹或总结文档"}</h3>
                <p>单次最多 500 个文件，单文件不超过 30 MB</p>
                <div className="upload-actions">
                  <button type="button" onClick={() => folderInputRef.current?.click()} disabled={isParsing}>选择文件夹</button>
                  <button type="button" className="secondary" onClick={() => documentInputRef.current?.click()} disabled={isParsing}>上传总结文档</button>
                </div>
                <small>无法读取的二进制文件仍会依据文件夹和文件名归类，并标记为待确认。</small>
              </div>
            </div>

            {importError && <div className="import-error">{importError}</div>}

            {importedInternships.length > 0 && (
              <div className="import-results">
                <div className="result-summary">
                  <div>
                    <span className="step">AUTO CLASSIFICATION RESULT</span>
                    <h2>识别出 {importedInternships.length} 段实习经历</h2>
                    <p>请检查公司、岗位、时间及每个 STAR 条目；确认后会保存到本设备，并立即参与 JD 定制。</p>
                  </div>
                  <div className="result-actions"><button className="export-button" type="button" onClick={confirmToKnowledgeLibrary}>确认并写入经历库 →</button><button className="export-button secondary" type="button" onClick={downloadImportResult}>导出候选 JSON ↓</button></div>
                </div>
                {libraryMessage && <div className="library-message">{libraryMessage}</div>}
                <div className="import-card-grid">
                  {importedInternships.map((item, index) => (
                    <article className={item.included ? "import-card" : "import-card excluded"} key={item.id}>
                      <div className="import-card-top">
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <label>
                          <input type="checkbox" checked={item.included} onChange={() => toggleImported(item.id)} />
                          归入知识库
                        </label>
                      </div>
                      <div className="editable-fields">
                        <label>公司 / 组织<input value={item.company} onChange={(event) => updateImported(item.id, "company", event.target.value)} /></label>
                        <label>岗位<input value={item.role} onChange={(event) => updateImported(item.id, "role", event.target.value)} /></label>
                        <label>时间<input value={item.period} onChange={(event) => updateImported(item.id, "period", event.target.value)} /></label>
                      </div>
                      <div className="confidence-line"><span className={`confidence confidence-${item.confidence}`}>识别置信度 · {item.confidence}</span><em>{item.files.length} 个文件</em></div>
                      <div className="extracted-bullets">
                        <h4>提取的职责与成果</h4>
                        <ul>{item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
                      </div>
                      <div className="candidate-entry-list">
                        <h4>自动拆分的经历条目 · {item.entries.length}</h4>
                        {item.entries.map((entry) => <article className={entry.included ? "candidate-entry" : "candidate-entry excluded"} key={entry.id}>
                          <label className="entry-toggle"><input type="checkbox" checked={entry.included} onChange={() => toggleEntry(item.id, entry.id)} />写入正式经历库</label>
                          <label>项目 / 经历标题<input value={entry.title} onChange={(event) => updateEntry(item.id, entry.id, "title", event.target.value)} /></label>
                          <label>情境与任务<textarea value={entry.situation} onChange={(event) => updateEntry(item.id, entry.id, "situation", event.target.value)} /></label>
                          <label>关键行动<textarea value={entry.action} onChange={(event) => updateEntry(item.id, entry.id, "action", event.target.value)} /></label>
                          <label>成果与业务意义<textarea value={entry.result} onChange={(event) => updateEntry(item.id, entry.id, "result", event.target.value)} /></label>
                          <div className="entry-audit"><span>核验状态 · {entry.evidenceStatus}</span><span>个人归属 · {entry.ownership}</span><span>来源 · {entry.sourceFiles.length} 个文件</span></div>
                        </article>)}
                      </div>
                      <details>
                        <summary>查看来源文件</summary>
                        <ul>{item.files.slice(0, 18).map((file) => <li key={file}>{file}</li>)}</ul>
                      </details>
                      <div className="tag-list neutral">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            <div className="knowledge-toolbar">
              <div><span className="step">CURRENT EVIDENCE LIBRARY</span><p>正式经历库：预置 {stories.length} 条，本设备新增 {visibleLocalStories.length} 条；Appen 已合并为 4 条岗位化经历，全部参与 JD 匹配。</p></div>
              <div className="knowledge-tools"><input aria-label="搜索经历" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 SQL、供应链、A/B 实验……" /><input ref={knowledgeFileInputRef} className="visually-hidden" type="file" accept=".json" onChange={importKnowledgeLibrary} /><button type="button" onClick={() => knowledgeFileInputRef.current?.click()}>导入</button><button type="button" onClick={exportKnowledgeLibrary} disabled={!localStories.length}>导出</button></div>
            </div>
            {libraryMessage && <div className="library-message">{libraryMessage}</div>}
            <div className="knowledge-grid">
              {filteredStories.map((story, index) => (
                <article className="knowledge-card" key={story.id}>
                  <div className="card-number">{String(index + 1).padStart(2, "0")}</div>
                  <div className="story-meta"><span>{story.company}</span><em className={story.status === "已核验" ? "verified" : ""}>{story.status}</em></div>
                  <h2>{story.title}</h2>
                  <p className="card-role">{story.role} · {story.period}</p>
                  <div className="star-lines">
                    <p><b>业务场景</b>{story.situation}</p>
                    <p><b>核心动作</b>{story.action}</p>
                    <p><b>产出价值</b>{story.result}</p>
                    {story.learning && <p><b>能力沉淀</b>{story.learning}</p>}
                  </div>
                  <div className="tag-list neutral">{story.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                  {story.id.startsWith("LOCAL-") && <button className="remove-story" type="button" onClick={() => removeLocalStory(story.id)}>从本地经历库删除</button>}
                </article>
              ))}
            </div>
          </section>
        )}

        {view === "files" && (
          <section className="files-section">
            <div className="files-intro">
              <span className="step">DELIVERABLES</span>
              <h2>从完整项目复盘到可投递简历</h2>
              <p>先阅读每段实习的全景报告，再用项目运营手册准备完整生命周期、90 秒主回答与二次追问。Markdown 文件可下载后继续批注；上传材料仍只在当前浏览器内解析。</p>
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
              <strong>隐私提示</strong>
              <p>网站不包含原始实习文件、客户名称、供应商价格或内部人员信息。若未来公开部署，建议继续保持“只发布汇总证据”的原则。</p>
            </div>
          </section>
        )}

        {view === "market" && (
          <section className="market-section">
            <div className="market-hero">
              <div>
                <span className="step">JOB MARKET · 2028 MASTER</span>
                <h2>求职市场</h2>
                <p>以统计学硕士、汽车项目管理与数据化运营能力为核心，从 {opportunityMarketMeta.sourceCount.toLocaleString()} 条校招与内推记录中精选 {opportunityMarketMeta.total} 个岗位族。当前主投日常实习，并跟踪转正实习与校招机会。</p>
              </div>
              <div className="market-score-note">
                <strong>评分逻辑</strong>
                <p>岗位相关性优先于企业名气：制造业 PM/PMO、采购供应链、生产质量计划和业务运营优先；数据技能作为流程、判断与协同工具。</p>
                <small>岗位池更新至 {opportunityMarketMeta.sourceDate}</small>
              </div>
            </div>

            <div className="market-source-tabs three" aria-label="岗位来源">
              <button type="button" className={marketSource === "opportunity" ? "active opportunity" : "opportunity"} onClick={() => setMarketSource("opportunity")}>
                <span>个人岗位池</span><strong>{opportunityMarketMeta.total}</strong><small>日常实习 / 转正实习 / 校招</small>
              </button>
              <button type="button" className={marketSource === "campus" ? "active" : ""} onClick={() => setMarketSource("campus")}>
                <span>校招精选</span><strong>{marketJobs.length}</strong><small>校招表与官方投递入口</small>
              </button>
              <button type="button" className={marketSource === "boss" ? "active boss" : "boss"} onClick={() => setMarketSource("boss")}>
                <span>BOSS 日常实习</span><strong>{bossMarketMeta.total}</strong><small>按 JD 胜率排序的在招机会</small>
              </button>
            </div>

            {marketSource === "opportunity" && (
              <div className="opportunity-market-panel">
                <div className="candidate-positioning">
                  <div><span>YOUR POSITIONING</span><h3>统计学硕士 × 制造业业务项目</h3><p>不把你限制在纯数分岗位：优先选择能够使用数据做进度、成本、质量、供应和运营判断的 PM、采购、供应链、生产计划、质量项目及业务运营岗位。</p></div>
                  <div className="candidate-status"><strong>2028.06</strong><small>预计毕业</small><b>日常实习主投</b></div>
                </div>

                <div className="recruitment-overview">
                  {(["日常实习", "转正实习", "校招/秋招"] as RecruitmentNature[]).map((nature, index) => {
                    const count = opportunityJobs.filter((job) => job.recruitment === nature).length;
                    const note = nature === "日常实习" ? "当前重点投递；优先确认到岗周期" : nature === "转正实习" ? "确认是否接受2028届及留用批次" : "2027岗位主要用于市场跟踪";
                    return <button type="button" className={opportunityRecruitment === nature ? "active" : ""} key={nature} onClick={() => setOpportunityRecruitment(opportunityRecruitment === nature ? "all" : nature)}><span>0{index + 1}</span><div><strong>{nature}</strong><small>{note}</small></div><b>{count}</b></button>;
                  })}
                </div>

                <div className="market-filters opportunity-filters">
                  <label>搜索公司/城市<input value={opportunityQuery} onChange={(event) => setOpportunityQuery(event.target.value)} placeholder="例如：上海、汽车、采购" /></label>
                  <label>岗位方向<select value={opportunityDirection} onChange={(event) => setOpportunityDirection(event.target.value as OpportunityDirection | "all")}><option value="all">全部方向</option><option value="项目管理/PMO">项目管理/PMO</option><option value="采购/供应链">采购/供应链</option><option value="生产/质量/计划">生产/质量/计划</option><option value="业务/产品运营">业务/产品运营</option><option value="经营/数据支持">经营/数据支持</option></select></label>
                  <label>企业机会<select value={opportunityFocus} onChange={(event) => setOpportunityFocus(event.target.value as CompanyFocus | "all")}><option value="all">全部企业</option><option value="头部平台">头部平台</option><option value="成长制造">成长制造</option><option value="中小机会">中小机会</option></select></label>
                  <label>投递优先级<select value={opportunityPriority} onChange={(event) => setOpportunityPriority(event.target.value as OpportunityPriority | "all")}><option value="all">全部优先级</option><option value="P0 精准投递">P0 精准投递</option><option value="P1 重点海投">P1 重点海投</option><option value="P2 补量/观察">P2 补量/观察</option></select></label>
                  <button type="button" onClick={() => { setOpportunityRecruitment("all"); setOpportunityPriority("all"); setOpportunityDirection("all"); setOpportunityFocus("all"); setOpportunityQuery(""); }}>重置</button>
                </div>

                <div className="market-result-line"><p>当前显示 <strong>{filteredOpportunityJobs.length}</strong> / {opportunityMarketMeta.total} 个岗位族</p><span>成长制造与中小机会共 {opportunityJobs.filter((job) => job.companyFocus !== "头部平台").length} 个 · 按适配度排序</span></div>

                {(["P0 精准投递", "P1 重点海投", "P2 补量/观察"] as OpportunityPriority[]).map((priority) => {
                  const jobs = filteredOpportunityJobs.filter((job) => job.priority === priority);
                  if (!jobs.length) return null;
                  const detail = priority === "P0 精准投递" ? "优先逐个改简历并尽快投递" : priority === "P1 重点海投" ? "能力可迁移，建议批量投递并根据反馈迭代" : "补充样本或跟踪未来批次，注意毕业年份限制";
                  return <section className={`opportunity-priority-section priority-${priority.slice(1,2)}`} key={priority}>
                    <div className="market-tier-heading"><span>{priority.slice(0,2)}</span><div><h3>{priority}</h3><p>{detail}</p></div><b>{jobs.length} 个</b></div>
                    <div className="opportunity-job-list">
                      {jobs.map((job) => <article className="opportunity-job-row" key={job.id}>
                        <div className="opportunity-score"><strong>{job.fitScore}</strong><small>适配度</small></div>
                        <div className="opportunity-company"><div><span>{job.recruitment}</span><em>{job.companyFocus}</em></div><h3>{job.company}</h3><p>{job.role}</p></div>
                        <div className="opportunity-meta"><span>{job.direction}</span><p>地点 · {job.location}</p><small>{job.graduationRisk}</small></div>
                        <div className="opportunity-match"><p>{job.reason}</p><div>{job.evidence.map((item) => <span key={item}>{item}</span>)}</div></div>
                        <div className="opportunity-action"><small>{job.source}<br />更新 {job.updated}</small><a href={job.applyUrl} target="_blank" rel="noreferrer">查看岗位 ↗</a></div>
                      </article>)}
                    </div>
                  </section>;
                })}
                {!filteredOpportunityJobs.length && <div className="market-empty"><h3>没有符合当前筛选的岗位</h3><p>放宽招聘类型、企业机会或投递优先级后再查看。</p></div>}
                <div className="market-disclaimer opportunity-disclaimer"><strong>毕业年份与岗位状态说明</strong><p>{opportunityMarketMeta.note}</p></div>
              </div>
            )}

            {marketSource === "boss" && (
              <div className="boss-market-panel">
                <div className="boss-market-intro">
                  <div><span>BOSS DIRECT · DAILY INTERNSHIP</span><h3>只看日常实习的高胜率岗位池</h3><p>不限制岗位名称，以你的证据覆盖为核心筛选：AUMOVIO 对应项目管理、生产与供应链，适趣 AI 和一知智能对应运营、数据支持与流程岗位。已排除明显正式岗、高年限岗和仅限 2026/2027 届的岗位。</p></div>
                  <div><strong>{bossMarketMeta.highFit}</strong><small>高胜率匹配</small><strong>{bossMarketMeta.recent}</strong><small>职位详情直链</small></div>
                </div>

                <div className="market-filters boss-filters">
                  <label>搜索公司/岗位<input value={bossQuery} onChange={(event) => setBossQuery(event.target.value)} placeholder="例如：上海、采购、项目管理" /></label>
                  <label>投递胜率<select value={bossPriority} onChange={(event) => setBossPriority(event.target.value as BossPriority | "all")}><option value="all">全部层级</option><option value="高胜率匹配">高胜率匹配</option><option value="重点海投">重点海投</option><option value="补量尝试">补量尝试</option></select></label>
                  <label>岗位方向<select value={bossTrack} onChange={(event) => setBossTrack(event.target.value as BossTrack | "all")}><option value="all">全部方向</option><option value="项目管理/PMO">项目管理/PMO</option><option value="采购/供应链">采购/供应链</option><option value="业务/产品运营">业务/产品运营</option><option value="经营/数据支持">经营/数据支持</option><option value="生产/质量支持">生产/质量支持</option></select></label>
                  <label>城市<select value={bossCity} onChange={(event) => setBossCity(event.target.value)}><option value="all">全部城市</option><option value="上海">上海</option><option value="杭州">杭州</option><option value="苏州">苏州</option><option value="常州">常州</option><option value="合肥">合肥</option><option value="深圳">深圳</option><option value="厦门">厦门</option><option value="西安">西安</option></select></label>
                  <button type="button" onClick={() => { setBossPriority("all"); setBossTrack("all"); setBossCity("all"); setBossQuery(""); }}>重置</button>
                </div>

                <div className="market-result-line">
                  <p>当前显示 <strong>{filteredBossJobs.length}</strong> / {bossMarketMeta.total} 个 BOSS 岗位</p>
                  <span>全部为日常实习 · 核验于 {bossMarketMeta.sourceDate} · 按 JD 适配度排序</span>
                </div>

                {(["高胜率匹配", "重点海投", "补量尝试"] as BossPriority[]).map((priority) => {
                  const jobs = filteredBossJobs.filter((job) => job.priority === priority);
                  if (!jobs.length) return null;
                  const detail = priority === "高胜率匹配" ? "JD 与现有经历形成直接证据链，建议逐岗定制后优先沟通" : priority === "重点海投" ? "核心能力可迁移，建议按岗位方向批量投递并迭代反馈" : "门槛较低或方向相邻，用于补充投递量并验证市场反馈";
                  return (
                    <section className={`boss-priority-section boss-${priority}`} key={priority}>
                      <div className="market-tier-heading"><span>{priority === "高胜率匹配" ? "P0" : priority === "重点海投" ? "P1" : "P2"}</span><div><h3>{priority}</h3><p>{detail}</p></div><b>{jobs.length} 个</b></div>
                      <div className="market-job-grid">
                        {jobs.map((job) => (
                          <article className="market-job-card boss-job-card" key={job.id}>
                            <div className="market-card-top"><div><span>{job.track}</span><em>{job.availability}</em></div><div className="market-fit-score"><strong>{job.fitScore}</strong><small>JD适配</small></div></div>
                            <h3>{job.company}</h3><p className="market-role">{job.role}</p>
                            <p className="boss-salary">{job.salary}</p>
                            <div className="market-metrics"><span><small>类型</small><b>日常实习</b></span><span><small>规模</small><b>{job.companySize}</b></span><span><small>城市</small><b>{job.city.split("·")[0]}</b></span></div>
                            <p className="market-location">工作地点 · {job.city}</p>
                            <div className="market-reason"><strong>为什么值得投</strong><p>{job.reason}</p></div>
                            <div className="market-evidence">{job.evidence.map((item) => <span key={item}>{item}</span>)}</div>
                            <p className="boss-gap"><strong>投前动作：</strong>{job.gap}</p>
                            <div className="market-card-footer"><small>{job.availability} · 核验 {bossMarketMeta.sourceDate}</small><a href={job.bossUrl} target="_blank" rel="noreferrer">打开职位详情 ↗</a></div>
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })}
                {!filteredBossJobs.length && <div className="market-empty"><h3>没有符合当前筛选的岗位</h3><p>放宽城市、方向或投递级别后再查看。</p></div>}
                <div className="market-disclaimer boss-disclaimer"><strong>岗位状态与“胜率”说明</strong><p>{bossMarketMeta.note} 本页只做筛选与投递辅助，不会自动向招聘方发送简历或消息。</p></div>
              </div>
            )}

            {marketSource === "campus" && <>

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

            <div className="market-result-line">
              <p>当前显示 <strong>{filteredMarketJobs.length}</strong> 个岗位方向</p>
              <span>薪资均未披露具体数值；展示的是相对市场层级</span>
            </div>

            {(["best", "volume", "safety"] as MarketTier[]).map((tier) => {
              const jobs = filteredMarketJobs.filter((job) => job.tier === tier);
              if (!jobs.length || (marketTier !== "all" && marketTier !== tier)) return null;
              const meta = marketTierMeta[tier];
              return (
                <section className={`market-tier-section tier-${tier}`} key={tier}>
                  <div className="market-tier-heading">
                    <span>{meta.index}</span>
                    <div><h3>{meta.label}</h3><p>{meta.description}</p></div>
                    <b>{jobs.length} 个</b>
                  </div>
                  <div className="market-job-grid">
                    {jobs.map((job) => (
                      <article className="market-job-card" key={job.id}>
                        <div className="market-card-top">
                          <div><span>{job.industry}</span><em>{job.region}</em></div>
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
                          <small>{job.source} · {job.updated}</small>
                          <a href={job.applyUrl} target="_blank" rel="noreferrer">前往投递 ↗</a>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}

            {!filteredMarketJobs.length && <div className="market-empty"><h3>没有符合当前筛选的岗位</h3><p>放宽地区或岗位方向后再查看。</p></div>}

            <div className="market-disclaimer">
              <strong>使用说明</strong>
              <p>{marketMethodology.pressureNote} 投递前请在官方页面再次确认岗位仍开放、毕业时间和专业限制；内推码可能随时间失效。</p>
            </div>
            </>}
          </section>
        )}
      </section>
    </main>
  );
}
