import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { RoleId, Story } from "./data";
import { KnowledgeGraph } from "./KnowledgeGraph";
import { OralTimerWidget } from "./OralTimerWidget";
import {
  FSRS_INTERVAL_DAYS,
  MOCK_ROUND_PREFIX,
  PROGRESS_PREFIX,
  STUDY_INTERVIEW_KEY,
  STUDY_SAVED_KEY,
  buildAIInterviewerPrompt,
  classifyResourceType,
  computeReviewSchedule,
  computeWrongQuestions,
  extractResourceTags,
  generateAdaptiveProbe,
  getResourceTypeList,
  loadInterviewBook,
  loadNodeStatuses,
  loadSavedState,
  loadStudyBundle,
  markNodeProgress,
  matchResumeStoriesForStudy,
  pickRandomRoundQuestions,
  readTrackRounds,
  saveInterviewBook,
  saveSavedState,
  trackStrategyMeta,
  writeTrackRounds,
  type HydratedStudyBundle,
  type InterviewBookState,
  type SingleInterviewDraft,
  type StudySavedState,
} from "./study-engine";

export type StudySubRoute =
  | { kind: "home"; track?: number; mode?: "roadmap" | "graph" | "workshops" }
  | { kind: "concept"; conceptKey: string }
  | { kind: "lesson"; lessonId: string }
  | { kind: "workshop"; workshopKey: string }
  | { kind: "interview"; track?: number; topic?: string; questionId?: string; sub?: "bank" | "mock" | "result" | "wrong"; setId?: string }
  | { kind: "review"; tab?: "due" | "single" | "rounds" | "quiz" | "saved" }
  | { kind: "resources"; track?: number };

type Props = {
  allStories: Story[];
  externalRoute: StudySubRoute | null;
  onConsumeExternalRoute: () => void;
  onJumpToResumeWithRole: (role: RoleId) => void;
};

export function StudyRoomPanel({
  allStories,
  externalRoute,
  onConsumeExternalRoute,
  onJumpToResumeWithRole,
}: Props) {
  const [bundle, setBundle] = useState<HydratedStudyBundle | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saved, setSaved] = useState<StudySavedState>(() => loadSavedState());
  const [book, setBook] = useState<InterviewBookState>(() => loadInterviewBook());
  const [nodeStatuses, setNodeStatuses] = useState<Map<string, 0 | 1 | 2>>(new Map());
  const [roundsTick, setRoundsTick] = useState(0);
  const [toastMsg, setToastMsg] = useState("");

  // Navigation state inside Study Room
  const [tab, setTab] = useState<"learn" | "interview" | "workshops" | "review" | "resources">("learn");
  const [learnDisplay, setLearnDisplay] = useState<"roadmap" | "graph">("roadmap");
  const [activeTrack, setActiveTrack] = useState<number>(() => saved.catalogTrack ?? 3);
  const [activeConceptKey, setActiveConceptKey] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [activeWorkshopKey, setActiveWorkshopKey] = useState<string | null>(null);
  const [labSliceIndex, setLabSliceIndex] = useState(0);

  // Interview sub-state
  const [ivMode, setIvMode] = useState<"bank" | "mock" | "result" | "wrong">("bank");
  const [ivTrack, setIvTrack] = useState<number>(3);
  const [ivTopic, setIvTopic] = useState<string>("");
  const [ivStateFilter, setIvStateFilter] = useState<"" | "new" | "doing" | "weak">("");
  const [ivSearch, setIvSearch] = useState<string>("");
  const [ivPage, setIvPage] = useState(0);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [activeResultSetId, setActiveResultSetId] = useState<string>("");
  const [roundDraftText, setRoundDraftText] = useState("");

  // Review & Resource filters
  const [reviewTab, setReviewTab] = useState<"due" | "single" | "rounds" | "quiz" | "saved">("due");
  const [resTrack, setResTrack] = useState<string>("");
  const [resType, setResType] = useState<string>("");
  const [resSearch, setResSearch] = useState<string>("");
  const archiveInputRef = useRef<HTMLInputElement>(null);

  function notify(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? "" : cur)), 2600);
  }

  useEffect(() => {
    loadStudyBundle()
      .then((b) => {
        setBundle(b);
        setNodeStatuses(loadNodeStatuses(b, loadSavedState()));
      })
      .catch(() => setLoadError("加载情景研习室题库失败，请刷新页面重试。"));
  }, []);

  // Handle deep-links from JD gaps, Offer Pipeline, or URL hashes
  useEffect(() => {
    if (!externalRoute || !bundle) return;
    setActiveConceptKey(null);
    setActiveLessonId(null);
    setActiveWorkshopKey(null);

    if (externalRoute.kind === "home") {
      if (externalRoute.track !== undefined) setActiveTrack(externalRoute.track);
      if (externalRoute.mode === "workshops") {
        setTab("workshops");
      } else {
        setTab("learn");
        setLearnDisplay(externalRoute.mode === "graph" ? "graph" : "roadmap");
      }
    } else if (externalRoute.kind === "concept") {
      const node = bundle.courseNodes.get(externalRoute.conceptKey);
      if (node) {
        setTab("learn");
        setActiveTrack(node.track);
        setActiveConceptKey(node.key);
        recordProgress(node.key, 1);
      }
    } else if (externalRoute.kind === "lesson") {
      if (bundle.allLessonIds.includes(externalRoute.lessonId)) {
        setTab("learn");
        setActiveTrack(Number(externalRoute.lessonId.split("-")[0]));
        setActiveLessonId(externalRoute.lessonId);
      }
    } else if (externalRoute.kind === "workshop") {
      const ws = bundle.workshopsByKey.get(externalRoute.workshopKey);
      if (ws) {
        setTab("workshops");
        setActiveWorkshopKey(ws.key);
        setLabSliceIndex(0);
      }
    } else if (externalRoute.kind === "interview") {
      setTab("interview");
      if (externalRoute.track !== undefined) setIvTrack(externalRoute.track);
      setIvTopic(externalRoute.topic ?? "");
      setIvPage(0);
      if (externalRoute.questionId && bundle.bankMap[externalRoute.questionId]) {
        setActiveQuestionId(externalRoute.questionId);
        setIvTrack(bundle.bankMap[externalRoute.questionId].track);
        setIvMode("bank");
      } else {
        setActiveQuestionId(null);
        setIvMode(externalRoute.sub ?? "bank");
        if (externalRoute.setId) setActiveResultSetId(externalRoute.setId);
      }
    } else if (externalRoute.kind === "review") {
      setTab("review");
      setReviewTab(externalRoute.tab ?? "due");
    } else if (externalRoute.kind === "resources") {
      setTab("resources");
      if (externalRoute.track !== undefined) setResTrack(String(externalRoute.track));
    }
    onConsumeExternalRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalRoute, bundle]);

  function updateSaved(updater: (prev: StudySavedState) => StudySavedState) {
    setSaved((prev) => {
      const next = updater(prev);
      saveSavedState(next);
      return next;
    });
  }

  function updateBook(updater: (prev: InterviewBookState) => InterviewBookState) {
    setBook((prev) => {
      const next = updater(prev);
      saveInterviewBook(next);
      return next;
    });
  }

  function recordProgress(conceptKey: string, level: 1 | 2) {
    markNodeProgress(conceptKey, level);
    setNodeStatuses((prev) => {
      const cur = prev.get(conceptKey) ?? 0;
      if (cur >= level) return prev;
      const next = new Map(prev);
      next.set(conceptKey, level);
      return next;
    });
  }

  function openConcept(key: string) {
    if (!bundle) return;
    const node = bundle.courseNodes.get(key);
    if (!node) return;
    setTab("learn");
    setActiveTrack(node.track);
    setActiveLessonId(null);
    setActiveWorkshopKey(null);
    setActiveConceptKey(key);
    recordProgress(key, 1);
    updateSaved((prev) => ({ ...prev, catalogTrack: node.track, lastCoursePath: `concept/${key}` }));
  }

  function openLesson(lessonId: string) {
    if (!bundle) return;
    const t = Number(lessonId.split("-")[0]);
    setTab("learn");
    setActiveTrack(t);
    setActiveConceptKey(null);
    setActiveWorkshopKey(null);
    setActiveLessonId(lessonId);
    const pt = bundle.practiceTopic[lessonId];
    const concept = pt ? bundle.primaryCourseForTopic.get(`${pt.track}/${pt.topic}`) : undefined;
    if (concept) recordProgress(concept.key, 1);
    updateSaved((prev) => ({ ...prev, catalogTrack: t, last: lessonId, lastVisit: true, lastCoursePath: `lesson/${lessonId}` }));
  }

  function openWorkshop(workshopKey: string) {
    setTab("workshops");
    setActiveConceptKey(null);
    setActiveLessonId(null);
    setActiveWorkshopKey(workshopKey);
    setLabSliceIndex(0);
    updateSaved((prev) => ({ ...prev, lastCoursePath: `project/${workshopKey}` }));
  }

  function openTopicQuestions(track: number, topic: string) {
    setTab("interview");
    setIvMode("bank");
    setIvTrack(track);
    setIvTopic(topic);
    setIvStateFilter("");
    setIvSearch("");
    setIvPage(0);
    setActiveQuestionId(null);
  }

  function openSingleQuestion(qid: string) {
    if (!bundle || !bundle.bankMap[qid]) return;
    const q = bundle.bankMap[qid];
    setTab("interview");
    setIvMode("bank");
    setIvTrack(q.track);
    setActiveQuestionId(qid);
    updateBook((prev) => ({ ...prev, cursor: qid }));
  }

  function toggleStar(kind: "node" | "question" | "resource", id: string) {
    const key = `${kind}/${id}`;
    updateSaved((prev) => {
      const favs = { ...(prev.favorites ?? {}) };
      if (favs[key]) delete favs[key];
      else favs[key] = true;
      return { ...prev, favorites: favs };
    });
  }

  function insertAnswerFrame(track: number, currentVal: string, setter: (val: string) => void) {
    if (!bundle) return;
    const skeleton = bundle.answerFrames[track][0]
      .split("｜")
      .map((label) => `${label}：`)
      .join("\n");
    if (currentVal.includes(skeleton)) return;
    setter(currentVal.trim() ? `${currentVal}\n\n${skeleton}\n` : `${skeleton}\n`);
  }

  const schedule = useMemo(() => {
    if (!bundle) return { due: [], weak: [] };
    return computeReviewSchedule(bundle, book, saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle, book, saved, roundsTick]);

  const progressStats = useMemo(() => {
    if (!bundle) return { rows: [], totalNodes: 115, totalDone: 0, totalRead: 0, totalRounds: 0, pct: 0 };
    const rows = bundle.trackOrder.map((t) => {
      const nodes = [...bundle.courseNodes.values()].filter((n) => n.track === t);
      const read = nodes.filter((n) => (nodeStatuses.get(n.key) ?? 0) >= 1).length;
      const done = nodes.filter((n) => nodeStatuses.get(n.key) === 2).length;
      const db = readTrackRounds(t);
      const rounds = db.sets.filter((s) => s.completed).length;
      const wrong = computeWrongQuestions(db).size;
      return { track: t, total: nodes.length, read, done, rounds, wrong };
    });
    const totalNodes = rows.reduce((s, r) => s + r.total, 0);
    const totalDone = rows.reduce((s, r) => s + r.done, 0);
    const totalRead = rows.reduce((s, r) => s + r.read, 0);
    const totalRounds = rows.reduce((s, r) => s + r.rounds, 0);
    return {
      rows,
      totalNodes,
      totalDone,
      totalRead,
      totalRounds,
      pct: totalNodes ? Math.round((totalDone / totalNodes) * 100) : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle, nodeStatuses, roundsTick]);

  // Start or resume a 3-question Random Mock Exam
  function startRandomMockRound(track: number, preferredTopics: string[] = []) {
    if (!bundle) return;
    const db = readTrackRounds(track);
    const live = db.sets.find((s) => s.answers.length < 3);
    if (!live) {
      db.sets.push({
        id: crypto.randomUUID(),
        qids: pickRandomRoundQuestions(bundle, track, preferredTopics),
        answers: [],
        started: Date.now(),
      });
      writeTrackRounds(track, db);
      setRoundsTick((x) => x + 1);
    }
    setTab("interview");
    setIvTrack(track);
    setActiveQuestionId(null);
    setRoundDraftText("");
    setIvMode("mock");
  }

  function submitMockRoundAnswer(e: FormEvent) {
    e.preventDefault();
    if (!bundle || !roundDraftText.trim()) {
      notify("请先写下本题作答思路与执行动作。");
      return;
    }
    const db = readTrackRounds(ivTrack);
    const live = db.sets.find((s) => s.answers.length < 3);
    if (!live) return;
    const qid = live.qids[live.answers.length];
    live.answers.push({ qid, text: roundDraftText.trim(), time: Date.now() });
    setRoundDraftText("");
    if (live.answers.length === 3) {
      live.completed = Date.now();
      writeTrackRounds(ivTrack, db);
      setRoundsTick((x) => x + 1);
      setActiveResultSetId(live.id);
      setIvMode("result");
      notify("已完成本场 3 题模拟面试！请对照采分点自评。");
    } else {
      writeTrackRounds(ivTrack, db);
      setRoundsTick((x) => x + 1);
    }
  }

  // Export / Import full Study Room Archive (100% compatible with original format)
  function exportStudyJson() {
    const entries: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k === STUDY_SAVED_KEY ||
          k === STUDY_INTERVIEW_KEY ||
          k.startsWith(PROGRESS_PREFIX) ||
          k.startsWith(MOCK_ROUND_PREFIX))
      ) {
        entries[k] = localStorage.getItem(k) ?? "";
      }
    }
    entries[STUDY_SAVED_KEY] = JSON.stringify(saved);
    entries[STUDY_INTERVIEW_KEY] = JSON.stringify(book);
    const blob = new Blob([JSON.stringify({ format: "scenario-study-room", version: 1, entries }, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "情景研习室-学习备份.json";
    a.click();
    URL.revokeObjectURL(url);
    notify("已导出研习室完整学习记录 JSON。");
  }

  function exportStudyMarkdown() {
    if (!bundle) return;
    const lines: string[] = ["# 2028届秋招 · 情景研习室复盘笔记", ""];
    lines.push("## 一、单题深挖与追问复盘");
    for (const log of book.logs) {
      const q = bundle.bankMap[log.id];
      if (!q) continue;
      lines.push(`### ${bundle.tracks[q.track]} · ${q.topic}`);
      lines.push(`- **题目**：${q.prompt}`);
      lines.push(`- **主答**：${log.answer}`);
      lines.push(`- **追问**：${log.probe}`);
      lines.push(`- **追答**：${log.follow}`);
      lines.push(`- **改进计划**：${log.note || "待补充"}`);
      lines.push("");
    }
    lines.push("## 二、随堂测试复盘");
    for (const a of saved.history) {
      const [t, idx] = a.id.split("-").map(Number);
      const lesson = bundle.courses[t]?.[idx];
      if (!lesson) continue;
      lines.push(`### ${lesson.title}（客观题 ${a.score}/2 · ${a.self}）`);
      lines.push(`- **作答**：${a.w}`);
      lines.push(`- **错因复盘**：${a.note || "待补充"}`);
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "情景研习室-复盘笔记.md";
    a.click();
    URL.revokeObjectURL(url);
    notify("已导出复盘笔记 Markdown。");
  }

  async function importStudyJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !bundle) return;
    try {
      const parsed = JSON.parse(await file.text()) as { format?: string; entries?: Record<string, string> };
      if (parsed.format !== "scenario-study-room" || !parsed.entries) throw new Error("invalid");
      for (const [k, v] of Object.entries(parsed.entries)) {
        if (typeof v === "string") localStorage.setItem(k, v);
      }
      const nextSaved = loadSavedState();
      const nextBook = loadInterviewBook();
      setSaved(nextSaved);
      setBook(nextBook);
      setNodeStatuses(loadNodeStatuses(bundle, nextSaved));
      setRoundsTick((x) => x + 1);
      notify("学习备份恢复成功！");
    } catch {
      notify("备份格式不匹配，未能导入。");
    }
  }

  if (loadError) {
    return <div className="sr-loading-card">{loadError}</div>;
  }

  if (!bundle) {
    return (
      <div className="sr-loading-card">
        <div className="empty-orbit"><span>STUDY</span></div>
        <h3>正在载入情景研习室引擎……</h3>
        <p>5 大赛道 · 115 核心知识点 · 11 项业务交付实训 · 2,222 道高频情景面试题</p>
      </div>
    );
  }

  // Helper Component: Resume Evidence Anchor Card (bridges study topic -> real resume STAR!)
  const renderResumeAnchor = (track: number, topicText: string, extraPrompt = "") => {
    const matched = matchResumeStoriesForStudy(allStories, track, topicText, extraPrompt);
    if (!matched.length) return null;
    const roleForTrack: RoleId = track === 3 ? "pm" : track === 2 ? "ai" : "data";
    return (
      <aside className="sr-resume-anchor" aria-label="关联我的真实简历证据">
        <div className="sr-anchor-head">
          <div>
            <span>RESUME EVIDENCE ANCHOR · 简历弹药联动</span>
            <h4>作答时可自然嵌入的本人真实经历</h4>
          </div>
          <button
            type="button"
            className="sr-ghost-btn"
            onClick={() => onJumpToResumeWithRole(roleForTrack)}
          >
            去定制该方向简历 →
          </button>
        </div>
        <div className="sr-anchor-grid">
          {matched.map((story) => (
            <article className="sr-anchor-card" key={story.id}>
              <div className="sr-anchor-meta">
                <strong>{story.company}</strong>
                <em>{story.status}</em>
              </div>
              <h5>{story.title}</h5>
              <p><b>本人动作：</b>{story.action}</p>
              <p className="sr-anchor-res"><b>可验证结果：</b>{story.safeResult}</p>
              {story.talkTrack && (
                <details className="sr-anchor-script">
                  <summary>展开 30 秒口述骨架（{story.talkTrack.code}）与高频反追问</summary>
                  <p>{story.talkTrack.thirtySec}</p>
                  <ul>
                    {story.talkTrack.followUps.map((f) => (
                      <li key={f}>追问防线：{f}</li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        </div>
      </aside>
    );
  };

  // ============================================================================
  // Sub-View A: Concept Detail (`#concept/<key>`)
  // ============================================================================
  const renderConceptDetail = (conceptKey: string) => {
    const node = bundle.courseNodes.get(conceptKey);
    if (!node) return null;
    const t = node.track;
    const trackNodes = [...bundle.courseNodes.values()].filter((n) => n.track === t);
    const idx = trackNodes.findIndex((n) => n.key === node.key);
    const prevNode = trackNodes[idx - 1];
    const nextNode = trackNodes[idx + 1];
    const analogy = bundle.exactAnalogies[node.key] ?? bundle.chapterAnalogies[t]?.[node.chapter];
    const note = bundle.methodNotes[node.key];
    const linkedLessons = bundle.lessonLinksByNode.get(node.key) ?? [];
    const linkedWorkshops = bundle.workshops.filter((w) => w.steps.some((s) => s.node === node.key));
    const topicQuestionCount = bundle.bankByTrack[t].filter((q) => q.topic === node.topic).length;
    const tryItem = saved.tryCases?.[node.key] ?? { answer: "", checked: false };
    const isStarred = Boolean(saved.favorites?.[`node/${node.key}`]);

    return (
      <div className="sr-detail-layout">
        <aside className="sr-tree-sidebar">
          <button
            type="button"
            className="sr-back-pill"
            onClick={() => setActiveConceptKey(null)}
          >
            ← 返回 {bundle.tracks[t]} 路线图
          </button>
          <h3>本赛道知识树</h3>
          <div className="sr-tree-chapters">
            {bundle.courseTrees[t].map((ch, cIdx) => (
              <details key={cIdx} open={cIdx === node.chapter}>
                <summary>
                  <span>第 {cIdx + 1} 章 · {ch.name}</span>
                  <small>{ch.nodes.length}</small>
                </summary>
                <ul>
                  {ch.nodes.map((item) => {
                    const st = nodeStatuses.get(item.key) ?? 0;
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          className={item.key === node.key ? "active" : ""}
                          onClick={() => openConcept(item.key)}
                        >
                          <i className={`sr-dot st-${st}`} />
                          <span>{item.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
        </aside>

        <div className="sr-detail-main">
          <article className="sr-article-card">
            <header className="sr-article-hero">
              <div>
                <span className="sr-kicker">
                  {bundle.tracks[t]} · 第 {node.chapter + 1} 章 {bundle.courseTrees[t][node.chapter].name}
                </span>
                <h2>{node.name}</h2>
                <p>{node.concept}</p>
              </div>
              <button
                type="button"
                className={`sr-star-btn ${isStarred ? "on" : ""}`}
                onClick={() => toggleStar("node", node.key)}
              >
                {isStarred ? "★ 已收藏" : "☆ 收藏"}
              </button>
            </header>

            <div className="sr-article-body">
              {analogy && (
                <details className="sr-analogy-box" open>
                  <summary>💡 直觉类比 · {analogy[0]}</summary>
                  <p>{analogy[1]}</p>
                  <p className="sr-analogy-limit"><strong>类比边界：</strong>{analogy[2]}</p>
                </details>
              )}

              <section className="sr-block">
                <h3>现场执行步骤（SOP）</h3>
                <p className="sr-lead">{node.method}</p>
                <ol className="sr-step-list">
                  {node.steps.map((step, i) => (
                    <li key={i}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <p>{step}</p>
                    </li>
                  ))}
                </ol>
              </section>

              {note && (
                <div className="sr-method-cite">
                  <strong>方法论基准：</strong>
                  <span>{note[0]}</span>
                  <a href={note[2]} target="_blank" rel="noreferrer">
                    {note[1]} ↗
                  </a>
                </div>
              )}

              <section className="sr-worked-box">
                <div className="sr-worked-case">
                  <span>真实业务情境</span>
                  <p>{node.situation}</p>
                </div>
                <div className="sr-worked-solution">
                  <span>高分示范解法</span>
                  <p>{node.worked}</p>
                </div>
              </section>

              <div className="sr-contrast-grid">
                <div className="sr-contrast-bad">
                  <strong>⚠️ 面试常见踩坑空话</strong>
                  <p>{bundle.weakExamples[t]}</p>
                </div>
                <div className="sr-contrast-good">
                  <strong>✅ 可落地的结构化表达</strong>
                  <p>{node.worked}</p>
                </div>
              </div>

              {renderResumeAnchor(t, `${node.name} ${node.topic}`, node.situation)}

              {/* Interactive Transfer Drill */}
              <section className="sr-transfer-box">
                <div className="sr-transfer-head">
                  <span className="step">ACTIVE RECALL · 迁移实操</span>
                  <h3>换个变体场景，独立推演一次</h3>
                </div>
                <p className="sr-prompt-text">{node.transfer[0]}</p>
                <div className="sr-hint-bar">
                  <button
                    type="button"
                    onClick={() =>
                      insertAnswerFrame(t, tryItem.answer, (val) =>
                        updateSaved((prev) => ({
                          ...prev,
                          tryCases: { ...(prev.tryCases ?? {}), [node.key]: { answer: val, checked: false } },
                        })),
                      )
                    }
                  >
                    + 插入答题四步骨架
                  </button>
                  <details>
                    <summary>提示 1 · 切入点</summary>
                    <p>{bundle.answerFrames[t][1]}</p>
                  </details>
                  <details>
                    <summary>提示 2 · 易漏边界</summary>
                    <p>{bundle.answerFrames[t][2]}</p>
                  </details>
                </div>

                <textarea
                  rows={4}
                  value={tryItem.answer}
                  onChange={(e) =>
                    updateSaved((prev) => ({
                      ...prev,
                      tryCases: {
                        ...(prev.tryCases ?? {}),
                        [node.key]: { answer: e.target.value, checked: false },
                      },
                    }))
                  }
                  placeholder="写下你的核查顺序、判断依据与落地动作……"
                />

                <div className="sr-action-row">
                  <button
                    type="button"
                    className="sr-primary-btn"
                    onClick={() => {
                      if (!tryItem.answer.trim()) {
                        notify("请先写下你的做法，再对照示范解法。");
                        return;
                      }
                      recordProgress(node.key, 2);
                      updateSaved((prev) => ({
                        ...prev,
                        tryCases: { ...(prev.tryCases ?? {}), [node.key]: { answer: tryItem.answer, checked: true } },
                      }));
                      notify("已标记该知识点为「已练通关」！");
                    }}
                  >
                    提交并对照示范解法 →
                  </button>
                  <button
                    type="button"
                    className="sr-ghost-btn"
                    onClick={() => openTopicQuestions(t, node.topic)}
                  >
                    刷本主题面试题（{topicQuestionCount} 题）
                  </button>
                  {linkedLessons.map((lid) => (
                    <button key={lid} type="button" className="sr-ghost-btn" onClick={() => openLesson(lid)}>
                      随堂情景测 · {bundle.courses[Number(lid.split("-")[0])][Number(lid.split("-")[1])].title}
                    </button>
                  ))}
                  {linkedWorkshops.map((ws) => (
                    <button key={ws.key} type="button" className="sr-ghost-btn" onClick={() => openWorkshop(ws.key)}>
                      业务实训 · {ws.title}
                    </button>
                  ))}
                </div>

                {tryItem.checked && (
                  <div className="sr-sample-reveal">
                    <strong>参考示范拆解：</strong>
                    <p>{node.transfer[1]}</p>
                  </div>
                )}
              </section>
            </div>
          </article>

          <nav className="sr-pager-nav">
            {prevNode ? (
              <button type="button" className="sr-ghost-btn" onClick={() => openConcept(prevNode.key)}>
                ← 上一节：{prevNode.name}
              </button>
            ) : <span />}
            {nextNode && (
              <button type="button" className="sr-primary-btn" onClick={() => openConcept(nextNode.key)}>
                下一节：{nextNode.name} →
              </button>
            )}
          </nav>
        </div>
      </div>
    );
  };

  // ============================================================================
  // Sub-View B: Scenario Lesson (`#lesson/<id>`)
  // ============================================================================
  const renderLessonDetail = (lessonId: string) => {
    const [t, idx] = lessonId.split("-").map(Number);
    const lesson = bundle.courses[t]?.[idx];
    if (!lesson) return null;
    const pt = bundle.practiceTopic[lessonId];
    const concept = pt ? bundle.primaryCourseForTopic.get(`${pt.track}/${pt.topic}`) : undefined;
    const draft = saved.drafts[lessonId] ?? { a: [null, null], w: "" };
    const latestAttempt = [...saved.history].reverse().find((a) => a.id === lessonId);
    const graded = Boolean(latestAttempt && !saved.drafts[lessonId]);
    const prov = bundle.evidence[lessonId];
    const nextId = bundle.allLessonIds[bundle.allLessonIds.indexOf(lessonId) + 1];

    function submitLessonQuiz(e: FormEvent) {
      e.preventDefault();
      if (draft.a[0] === null || draft.a[1] === null || !draft.w.trim()) {
        notify("请完成 2 道选择题并填写情景实作回答。");
        return;
      }
      const score = lesson.qs.filter((q, i) => q[2] === draft.a[i]).length;
      if (concept) recordProgress(concept.key, 2);
      updateSaved((prev) => {
        const nextDrafts = { ...prev.drafts };
        delete nextDrafts[lessonId];
        return {
          ...prev,
          drafts: nextDrafts,
          history: [
            ...prev.history,
            {
              id: lessonId,
              time: Date.now(),
              a: [draft.a[0]!, draft.a[1]!],
              w: draft.w.trim(),
              score,
              note: "",
              self: "待自评",
            },
          ],
        };
      });
      notify("已完成随堂情景测试！");
    }

    return (
      <div className="sr-detail-main single">
        <div className="sr-top-crumb">
          <button type="button" className="sr-back-pill" onClick={() => setActiveLessonId(null)}>
            ← 返回 {bundle.tracks[t]}
          </button>
          {concept && (
            <button type="button" className="sr-ghost-btn" onClick={() => openConcept(concept.key)}>
              关联核心概念：{concept.name}
            </button>
          )}
        </div>

        <article className="sr-article-card">
          <header className="sr-article-hero">
            <div>
              <span className="sr-kicker">{bundle.tracks[t]} · {lesson.type}</span>
              <h2>{lesson.title}</h2>
              <p>{lesson.case}</p>
            </div>
          </header>

          <div className="sr-article-body">
            {lesson.data && (
              <div className="sr-table-wrap">
                <table>
                  <thead>
                    <tr>
                      {lesson.data[0].map((cell, i) => (
                        <th key={i}>{cell}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lesson.data.slice(1).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <section className="sr-block">
              <h3>处置策略与行动顺序</h3>
              <ol className="sr-step-list">
                {lesson.steps.map((s, i) => (
                  <li key={i}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <p>{s}</p>
                  </li>
                ))}
              </ol>
            </section>

            {prov && (
              <div className="sr-method-cite">
                <strong>案例依据：</strong>
                <span>{prov[1]}（{prov[2]}）</span>
              </div>
            )}

            {renderResumeAnchor(t, `${lesson.title} ${pt?.topic ?? ""}`, lesson.case)}

            {/* Quiz */}
            <section className="sr-transfer-box">
              <div className="sr-transfer-head">
                <span className="step">SCENARIO QUIZ · 随堂测试</span>
                <h3>{graded ? `测试解析与自评（客观题 ${latestAttempt!.score} / 2）` : "2 道判断选择 + 1 项现场实作"}</h3>
              </div>

              {graded && latestAttempt ? (
                <div className="sr-graded-panel">
                  {lesson.qs.map(([qText, optsStr, ansIdx, why], i) => {
                    const opts = optsStr.split("|");
                    const ok = latestAttempt.a[i] === ansIdx;
                    return (
                      <div key={i} className={`sr-quiz-feedback ${ok ? "ok" : "miss"}`}>
                        <strong>{ok ? "✓ 判断准确" : "⚠ 易错点"} · {qText}</strong>
                        <p>你的选择：{opts[latestAttempt.a[i]]} {!ok && `｜ 推荐选项：${opts[ansIdx]}`}</p>
                        <p className="muted">{why}</p>
                      </div>
                    );
                  })}

                  <div className="sr-contrast-grid">
                    <div className="sr-contrast-bad">
                      <strong>我的现场实作</strong>
                      <p className="pre-wrap">{latestAttempt.w}</p>
                    </div>
                    <div className="sr-contrast-good">
                      <strong>高分示范作答</strong>
                      <p>{lesson.model}</p>
                    </div>
                  </div>

                  <div className="sr-self-eval-row">
                    <label>
                      实作完成度自评
                      <select
                        value={latestAttempt.self}
                        onChange={(e) =>
                          updateSaved((prev) => ({
                            ...prev,
                            history: prev.history.map((h) =>
                              h.time === latestAttempt.time ? { ...h, self: e.target.value } : h,
                            ),
                          }))
                        }
                      >
                        {["待自评", "已覆盖要点", "还缺要点", "需要重写"].map((v) => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                    <label className="grow">
                      错因与下次改进一句话
                      <input
                        value={latestAttempt.note}
                        onChange={(e) =>
                          updateSaved((prev) => ({
                            ...prev,
                            history: prev.history.map((h) =>
                              h.time === latestAttempt.time ? { ...h, note: e.target.value } : h,
                            ),
                          }))
                        }
                        placeholder="记录漏掉的边界条件或单位口径……"
                      />
                    </label>
                  </div>

                  <div className="sr-action-row">
                    <button
                      type="button"
                      className="sr-ghost-btn"
                      onClick={() =>
                        updateSaved((prev) => ({
                          ...prev,
                          drafts: { ...prev.drafts, [lessonId]: { a: [null, null], w: "" } },
                        }))
                      }
                    >
                      重做本节测试
                    </button>
                    {pt && (
                      <button
                        type="button"
                        className="sr-ghost-btn"
                        onClick={() => openTopicQuestions(pt.track, pt.topic)}
                      >
                        刷配套模拟面试题 →
                      </button>
                    )}
                    {nextId && (
                      <button type="button" className="sr-primary-btn" onClick={() => openLesson(nextId)}>
                        学习下一情景课 →
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={submitLessonQuiz} className="sr-quiz-form">
                  {lesson.qs.map(([qText, optsStr], i) => (
                    <fieldset key={i} className="sr-mcq">
                      <legend>{i + 1}. {qText}</legend>
                      {optsStr.split("|").map((opt, j) => (
                        <label key={j} className={draft.a[i] === j ? "chosen" : ""}>
                          <input
                            type="radio"
                            name={`q-${lessonId}-${i}`}
                            checked={draft.a[i] === j}
                            onChange={() => {
                              const nextA = [...draft.a];
                              nextA[i] = j;
                              updateSaved((prev) => ({
                                ...prev,
                                drafts: { ...prev.drafts, [lessonId]: { ...draft, a: nextA } },
                              }));
                            }}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </fieldset>
                  ))}

                  <label className="sr-written-label">
                    3. 情景实作任务：{lesson.task}
                  </label>
                  <div className="sr-hint-bar">
                    <button
                      type="button"
                      onClick={() =>
                        insertAnswerFrame(t, draft.w, (val) =>
                          updateSaved((prev) => ({
                            ...prev,
                            drafts: { ...prev.drafts, [lessonId]: { ...draft, w: val } },
                          })),
                        )
                      }
                    >
                      + 插入答题骨架
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={draft.w}
                    onChange={(e) =>
                      updateSaved((prev) => ({
                        ...prev,
                        drafts: { ...prev.drafts, [lessonId]: { ...draft, w: e.target.value } },
                      }))
                    }
                    placeholder="写出你的现场沟通原话或分步处置动作……"
                  />
                  <button type="submit" className="sr-primary-btn">
                    提交测试并查看示范解析 →
                  </button>
                </form>
              )}
            </section>
          </div>
        </article>
      </div>
    );
  };

  // ============================================================================
  // Sub-View C: 11 Business Labs (`#project/<key>` & Gallery)
  // ============================================================================
  const renderWorkshops = () => {
    if (activeWorkshopKey) {
      const ws = bundle.workshopsByKey.get(activeWorkshopKey);
      if (!ws) return null;
      const slices = bundle.labSlices[ws.key];

      const exportLabMarkdown = () => {
        const drafts = ws.steps.map((s, i) => [s, saved.workDrafts?.[`${ws.key}-${i}`]?.trim() || ""]);
        if (!drafts.some(([, r]) => r)) {
          notify("请至少填写一步交付草稿后再导出报告。");
          return;
        }
        const md = [
          `# 业务交付实训报告：${ws.title}`,
          `- **所属赛道**：${bundle.tracks[ws.track]}`,
          `- **业务情境**：${ws.brief}`,
          `- **目标交付物**：${ws.output}`,
          "",
          ...drafts.flatMap(([s, r], i) => [
            `## Step 0${i + 1} · ${(s as typeof ws.steps[number]).task}`,
            `> 输入条件：${(s as typeof ws.steps[number]).inputs}`,
            "",
            (r as string) || "（尚未填写）",
            "",
          ]),
        ].join("\n");
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `业务实训交付-${ws.key}.md`;
        a.click();
        URL.revokeObjectURL(url);
        notify("已导出业务实训交付报告 Markdown！");
      };

      return (
        <div className="sr-detail-main single">
          <div className="sr-top-crumb">
            <button type="button" className="sr-back-pill" onClick={() => setActiveWorkshopKey(null)}>
              ← 返回 11 大业务实训总览
            </button>
            <div className="sr-action-row">
              <button type="button" className="sr-ghost-btn" onClick={exportLabMarkdown}>
                导出 Markdown 交付报告 ↓
              </button>
              <button type="button" className="sr-ghost-btn" onClick={() => window.print()}>
                打印 / 另存 PDF
              </button>
            </div>
          </div>

          <section className="sr-lab-hero">
            <span className="step">BUSINESS DELIVERABLE LAB · {bundle.tracks[ws.track]}</span>
            <h2>{ws.title}</h2>
            <p>{ws.brief}</p>
            <div className="sr-lab-output-pill">
              <strong>本次目标交付物：</strong>
              <span>{ws.output}</span>
            </div>
          </section>

          {renderResumeAnchor(ws.track, ws.title, ws.brief)}

          {slices && (
            <section className="sr-article-card sr-slice-card">
              <div className="sr-slice-head">
                <div>
                  <span className="step">INTERACTIVE DATA SLICE</span>
                  <h3>切换业务切片观察模拟数据</h3>
                </div>
                <div className="sr-slice-tabs">
                  {slices.map(([sliceName], idx) => (
                    <button
                      key={sliceName}
                      type="button"
                      className={labSliceIndex === idx ? "active" : ""}
                      onClick={() => setLabSliceIndex(idx)}
                    >
                      {sliceName}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sr-table-wrap">
                <table>
                  <thead>
                    <tr>
                      {slices[labSliceIndex][1].split("|").map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {slices[labSliceIndex][2].map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.split("|").map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="sr-lab-steps">
            {ws.steps.map((step, i) => {
              const draftKey = `${ws.key}-${i}`;
              const val = saved.workDrafts?.[draftKey] ?? "";
              const linkedNode = bundle.courseNodes.get(step.node);
              return (
                <article className="sr-lab-step-card" key={draftKey}>
                  <div className="sr-lab-num">{String(i + 1).padStart(2, "0")}</div>
                  <div className="sr-lab-step-body">
                    <div className="sr-lab-step-top">
                      <h3>{step.task}</h3>
                      {linkedNode && (
                        <button type="button" className="sr-ghost-btn" onClick={() => openConcept(linkedNode.key)}>
                          前置概念：{linkedNode.name} →
                        </button>
                      )}
                    </div>
                    <p className="sr-lab-inputs"><strong>手头材料：</strong>{step.inputs}</p>
                    {linkedNode && (
                      <details className="sr-lab-recipe">
                        <summary>查看本步标准核查清单（{linkedNode.steps.length} 步）</summary>
                        <ol>
                          {linkedNode.steps.map((st, idx) => (
                            <li key={idx}>{st}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                    <label className="sr-written-label">{step.assignment}</label>
                    <textarea
                      rows={3}
                      value={val}
                      onChange={(e) =>
                        updateSaved((prev) => ({
                          ...prev,
                          workDrafts: { ...(prev.workDrafts ?? {}), [draftKey]: e.target.value },
                        }))
                      }
                      placeholder="写下你的测算结果、口径定义或给业务方的结论消息……"
                    />
                    <details className="sr-lab-sample">
                      <summary>对照示范交付物</summary>
                      <p>{step.sample}</p>
                    </details>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="sr-workshops-gallery">
        <div className="sr-gallery-intro">
          <div>
            <span className="step">11 GUIDED DELIVERABLE WORKSHOPS</span>
            <h3>11 大业务交付实训室（把知识点练成面试可展示的交付件）</h3>
            <p>
              参考 GitHub 实战项目驱动学习范式：每个实训拆为 3–5 步真实工作流（定口径 → 算增量/查齐套 → 写验收/报风险），完成后可直接导出为个人案例复盘 Markdown 或 PDF。
            </p>
          </div>
        </div>

        <div className="sr-workshop-grid">
          {bundle.workshops.map((ws) => {
            const doneSteps = ws.steps.filter((_, i) => saved.workDrafts?.[`${ws.key}-${i}`]?.trim()).length;
            const meta = trackStrategyMeta[ws.track];
            return (
              <article className="sr-workshop-card" key={ws.key}>
                <div className="sr-ws-top">
                  <span className="sr-track-pill">{bundle.tracks[ws.track]}</span>
                  <em>{doneSteps} / {ws.steps.length} 步已写</em>
                </div>
                <h4>{ws.title}</h4>
                <p>{ws.brief}</p>
                <div className="sr-ws-deliverable">
                  <strong>产出物：</strong>{ws.output}
                </div>
                <div className="sr-ws-foot">
                  <small>关联：{meta.linkedCompanies[0]}</small>
                  <button type="button" className="sr-primary-btn" onClick={() => openWorkshop(ws.key)}>
                    进入实训 →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================================
  // Sub-View D: Mock Interview Engine (`#interview` · 2,222 Questions)
  // ============================================================================
  const renderInterview = () => {
    const db = readTrackRounds(ivTrack);
    const wrongMap = computeWrongQuestions(db);
    const liveRound = db.sets.find((s) => s.answers.length < 3);

    // 1. Single Question 2-Stage Adaptive Probe Drill
    if (activeQuestionId && bundle.bankMap[activeQuestionId]) {
      const q = bundle.bankMap[activeQuestionId];
      const d: SingleInterviewDraft = book.draft[q.id] ?? {
        stage: 0,
        answer: "",
        follow: "",
        angle: "case",
        note: "",
        ai: "",
        ticks: q.rubric.map(() => false),
      };
      const setDraft = (patch: Partial<SingleInterviewDraft>) => {
        updateBook((prev) => ({
          ...prev,
          draft: { ...prev.draft, [q.id]: { ...d, ...patch } },
        }));
      };
      const isStarred = Boolean(saved.favorites?.[`question/${q.id}`]);
      const matchedStories = matchResumeStoriesForStudy(allStories, q.track, q.topic, q.prompt);
      const adaptiveProbe = generateAdaptiveProbe(q, d.answer || "暂无主答", d.angle);
      const curFsrs = saved.fsrsGrades?.[q.id];

      return (
        <div className="sr-detail-main single">
          <div className="sr-top-crumb">
            <button type="button" className="sr-back-pill" onClick={() => setActiveQuestionId(null)}>
              ← 返回 {bundle.tracks[q.track]} 题库列表
            </button>
            <div className="sr-action-row">
              <button
                type="button"
                className={`sr-star-btn ${isStarred ? "on" : ""}`}
                onClick={() => toggleStar("question", q.id)}
              >
                {isStarred ? "★ 已收藏本题" : "☆ 收藏本题"}
              </button>
            </div>
          </div>

          <article className="sr-article-card">
            <header className="sr-article-hero">
              <div>
                <span className="sr-kicker">
                  {bundle.tracks[q.track]} · {q.topic} {q.skill ? `· ${q.skill}` : ""}
                </span>
                <h2>
                  {d.stage === 0 ? "第一轮：结构化主答" : d.stage === 1 ? "第二轮：面试官压力追问" : "第三轮：采分点核对与 FSRS 记忆排期"}
                </h2>
                <p className="sr-question-big">{q.prompt}</p>
              </div>
            </header>

            <div className="sr-article-body">
              {renderResumeAnchor(q.track, q.topic, q.prompt)}

              {d.stage === 0 && (
                <div className="sr-stage-box">
                  <OralTimerWidget
                    noteKey={q.id}
                    initialNote={saved.oralNotes?.[q.id] ?? ""}
                    onSaveNote={(k, v) =>
                      updateSaved((prev) => ({ ...prev, oralNotes: { ...(prev.oralNotes ?? {}), [k]: v } }))
                    }
                  />
                  <div className="sr-hint-bar">
                    <button
                      type="button"
                      onClick={() => insertAnswerFrame(q.track, d.answer, (val) => setDraft({ answer: val }))}
                    >
                      + 插入本赛道高分答题骨架
                    </button>
                    <details>
                      <summary>切入提示</summary>
                      <p>{bundle.answerFrames[q.track][1]}</p>
                    </details>
                    <details>
                      <summary>易漏条件</summary>
                      <p>{bundle.answerFrames[q.track][2]}</p>
                    </details>
                  </div>
                  <textarea
                    rows={6}
                    value={d.answer}
                    onChange={(e) => setDraft({ answer: e.target.value })}
                    placeholder="先给核心判断与排查优先级，再说明具体数据/动作与验收边界（可自然融入上方你的实习STAR）……"
                  />
                  <div className="sr-action-row">
                    <label className="sr-inline-select">
                      追问压力方向：
                      <select
                        value={d.angle}
                        onChange={(e) => setDraft({ angle: e.target.value as SingleInterviewDraft["angle"] })}
                      >
                        <option value="case">情景突变与边界挑战</option>
                        <option value="evidence">数据口径与证据核验</option>
                        <option value="risk">失效风险与备选折中</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="sr-primary-btn"
                      onClick={() => {
                        if (!d.answer.trim()) {
                          notify("请先填写第一轮主答，面试官将基于你的原话生成追问。");
                          return;
                        }
                        setDraft({ stage: 1 });
                      }}
                    >
                      提交主答，接受面试官追问 →
                    </button>
                  </div>
                </div>
              )}

              {d.stage === 1 && (
                <div className="sr-stage-box">
                  <div className="sr-probe-callout">
                    <span>🎯 面试官基于你首句原话的追问</span>
                    <p>{adaptiveProbe}</p>
                  </div>
                  <OralTimerWidget
                    noteKey={`${q.id}-follow`}
                    initialNote={saved.oralNotes?.[`${q.id}-follow`] ?? ""}
                    onSaveNote={(k, v) =>
                      updateSaved((prev) => ({ ...prev, oralNotes: { ...(prev.oralNotes ?? {}), [k]: v } }))
                    }
                  />
                  <textarea
                    rows={5}
                    value={d.follow}
                    onChange={(e) => setDraft({ follow: e.target.value })}
                    placeholder="直接回应面试官质疑的口径、反例或优先级取舍……"
                  />
                  <div className="sr-action-row">
                    <button type="button" className="sr-ghost-btn" onClick={() => setDraft({ stage: 0 })}>
                      ← 返回修改主答
                    </button>
                    <button
                      type="button"
                      className="sr-primary-btn"
                      onClick={() => {
                        if (!d.follow.trim()) {
                          notify("请先完成追问回应再打开采分点。");
                          return;
                        }
                        setDraft({ stage: 2 });
                      }}
                    >
                      提交追答，打开采分标准与 FSRS 复盘 →
                    </button>
                  </div>
                </div>
              )}

              {d.stage === 2 && (
                <div className="sr-stage-box">
                  <div className="sr-contrast-grid">
                    <div className="sr-contrast-bad">
                      <strong>第一轮主答</strong>
                      <p className="pre-wrap">{d.answer}</p>
                    </div>
                    <div className="sr-contrast-good">
                      <strong>二轮追问回应</strong>
                      <p className="muted">{adaptiveProbe}</p>
                      <p className="pre-wrap">{d.follow}</p>
                    </div>
                  </div>

                  <div className="sr-rubric-box">
                    <h4>逐项核对本题采分点（仅勾选原话已讲清的要点）</h4>
                    {q.rubric.map((pt, i) => (
                      <label key={i} className="sr-rubric-item">
                        <input
                          type="checkbox"
                          checked={Boolean(d.ticks[i])}
                          onChange={(e) => {
                            const nextTicks = [...d.ticks];
                            nextTicks[i] = e.target.checked;
                            setDraft({ ticks: nextTicks });
                          }}
                        />
                        <span>{pt}</span>
                      </label>
                    ))}
                  </div>

                  {/* FSRS 4-Grade Spaced Repetition Buttons */}
                  <div className="sr-fsrs-box">
                    <div className="sr-fsrs-head">
                      <span>TS-FSRS SPACED REPETITION · 记忆排期</span>
                      <strong>选择掌握度，自动排入复习队列</strong>
                    </div>
                    <div className="sr-fsrs-grid">
                      {([1, 2, 3, 4] as const).map((grade) => {
                        const info = FSRS_INTERVAL_DAYS[grade];
                        const active = curFsrs?.grade === grade;
                        return (
                          <button
                            key={grade}
                            type="button"
                            className={`sr-fsrs-btn g-${grade} ${active ? "active" : ""}`}
                            onClick={() => {
                              const due = new Date();
                              due.setHours(0, 0, 0, 0);
                              due.setDate(due.getDate() + info.days);
                              updateSaved((prev) => ({
                                ...prev,
                                fsrsGrades: {
                                  ...(prev.fsrsGrades ?? {}),
                                  [q.id]: { grade, dueAt: due.getTime(), updatedAt: Date.now() },
                                },
                              }));
                              notify(`已按 FSRS 设定：${info.label}复习`);
                            }}
                          >
                            <strong>{info.label}</strong>
                            <small>{info.hint}</small>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="sr-written-label">
                    迭代改写句（把刚才漏掉的采分点浓缩成下次必说的 1–2 句金句）
                  </label>
                  <textarea
                    rows={2}
                    value={d.note}
                    onChange={(e) => setDraft({ note: e.target.value })}
                    placeholder="下次开口前先补：……"
                  />

                  <div className="sr-action-row">
                    <button type="button" className="sr-ghost-btn" onClick={() => setDraft({ stage: 1 })}>
                      ← 回看追问
                    </button>
                    <button
                      type="button"
                      className="sr-ghost-btn"
                      onClick={async () => {
                        const prompt = buildAIInterviewerPrompt(
                          bundle.tracks,
                          q,
                          d.answer,
                          d.angle,
                          d.follow,
                          matchedStories[0],
                        );
                        await navigator.clipboard.writeText(prompt);
                        notify("已复制完整面试官深挖提示词（含你的真实实习STAR对照）！");
                      }}
                    >
                      📋 复制给 AI 面试官深挖（含本人简历锚点）
                    </button>
                    <button
                      type="button"
                      className="sr-primary-btn"
                      onClick={() => {
                        updateBook((prev) => {
                          const nextDraft = { ...prev.draft };
                          delete nextDraft[q.id];
                          return {
                            ...prev,
                            cursor: "",
                            draft: nextDraft,
                            logs: [
                              ...prev.logs,
                              {
                                ...d,
                                ticks: [...d.ticks],
                                id: q.id,
                                time: Date.now(),
                                probe: adaptiveProbe,
                              },
                            ],
                          };
                        });
                        setActiveQuestionId(null);
                        setTab("review");
                        setReviewTab("single");
                        notify("已归档本次两轮模拟面试复盘！");
                      }}
                    >
                      保存复盘并归档 →
                    </button>
                  </div>
                </div>
              )}

              <details className="sr-source-foot">
                <summary>选题面经来源 · {q.source[0]}（{q.source[2]}）</summary>
                <p>{q.source[3]}</p>
                <a href={q.source[1]} target="_blank" rel="noreferrer">
                  查看原始参考链接 ↗
                </a>
              </details>
            </div>
          </article>
        </div>
      );
    }

    // 2. Active 3-Question Random Mock Round (`ivMode === "mock"`)
    if (ivMode === "mock" && liveRound) {
      const stepIdx = liveRound.answers.length;
      const q = bundle.bankMap[liveRound.qids[stepIdx]];
      return (
        <div className="sr-detail-main single">
          <div className="sr-top-crumb">
            <button type="button" className="sr-back-pill" onClick={() => setIvMode("bank")}>
              ← 暂存并退出模拟考场
            </button>
            <span>{bundle.tracks[ivTrack]} · 3题实战连答 · 第 {stepIdx + 1} / 3 题</span>
          </div>

          <div className="sr-exam-bars">
            {[0, 1, 2].map((k) => (
              <span key={k} className={k <= stepIdx ? "filled" : ""} />
            ))}
          </div>

          <article className="sr-article-card">
            <header className="sr-article-hero">
              <div>
                <span className="sr-kicker">第 {stepIdx + 1} 题 · {q.topic}</span>
                <h2>{q.prompt}</h2>
                <p className="sr-probe-inline"><strong>并请一并回应追问：</strong>{q.probe}</p>
              </div>
            </header>
            <div className="sr-article-body">
              {renderResumeAnchor(q.track, q.topic, q.prompt)}
              <OralTimerWidget
                noteKey={`round-${liveRound.id}-${q.id}`}
                initialNote=""
                onSaveNote={() => {}}
              />
              <form onSubmit={submitMockRoundAnswer}>
                <div className="sr-hint-bar">
                  <button
                    type="button"
                    onClick={() => insertAnswerFrame(q.track, roundDraftText, setRoundDraftText)}
                  >
                    + 插入答题四步骨架
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={roundDraftText}
                  onChange={(e) => setRoundDraftText(e.target.value)}
                  placeholder="限时写清核查口径、分步处置动作与风险兜底……"
                />
                <div className="sr-action-row">
                  <button type="submit" className="sr-primary-btn">
                    {stepIdx === 2 ? "交卷并查看整场采分点拆解 →" : "提交本题，进入下一题 →"}
                  </button>
                </div>
              </form>
            </div>
          </article>
        </div>
      );
    }

    // 3. Completed 3-Question Mock Round Result (`ivMode === "result"`)
    if (ivMode === "result") {
      const targetSet =
        db.sets.find((s) => s.id === activeResultSetId && s.answers.length === 3) ??
        [...db.sets].reverse().find((s) => s.answers.length === 3);
      if (targetSet) {
        return (
          <div className="sr-detail-main single">
            <div className="sr-top-crumb">
              <button type="button" className="sr-back-pill" onClick={() => setIvMode("bank")}>
                ← 返回模拟面试大厅
              </button>
              <button type="button" className="sr-primary-btn" onClick={() => startRandomMockRound(ivTrack)}>
                再开一场 3 题模拟 →
              </button>
            </div>

            <div className="sr-result-list">
              {targetSet.answers.map((ans, idx) => {
                const q = bundle.bankMap[ans.qid];
                const ticks = ans.ticks ?? q.rubric.map(() => false);
                const inWrong = wrongMap.has(q.id);
                return (
                  <article className="sr-article-card" key={ans.qid}>
                    <div className="sr-article-body">
                      <div className="sr-ws-top">
                        <span className="sr-track-pill">第 {idx + 1} 题 · {q.topic}</span>
                        <strong>已覆盖 {ticks.filter(Boolean).length} / {q.rubric.length} 项采分点</strong>
                      </div>
                      <h3>{q.prompt}</h3>
                      <p className="muted">追加追问：{q.probe}</p>
                      <blockquote className="sr-user-quote">{ans.text}</blockquote>
                      <div className="sr-rubric-box">
                        {q.rubric.map((pt, rIdx) => (
                          <label key={rIdx} className="sr-rubric-item">
                            <input
                              type="checkbox"
                              checked={Boolean(ticks[rIdx])}
                              onChange={(e) => {
                                const curDb = readTrackRounds(ivTrack);
                                const s = curDb.sets.find((x) => x.id === targetSet.id);
                                const a = s?.answers.find((x) => x.qid === q.id);
                                if (a) {
                                  a.ticks = a.ticks ?? q.rubric.map(() => false);
                                  a.ticks[rIdx] = e.target.checked;
                                  writeTrackRounds(ivTrack, curDb);
                                  setRoundsTick((x) => x + 1);
                                }
                              }}
                            />
                            <span>{pt}</span>
                          </label>
                        ))}
                      </div>
                      <div className="sr-action-row">
                        <button
                          type="button"
                          className="sr-ghost-btn"
                          onClick={() => {
                            const curDb = readTrackRounds(ivTrack);
                            curDb.selections = curDb.selections ?? {};
                            curDb.selections[q.id] = { keep: !inWrong, set: targetSet.id };
                            writeTrackRounds(ivTrack, curDb);
                            setRoundsTick((x) => x + 1);
                            notify(!inWrong ? "已加入本赛道错题集" : "已移出错题集");
                          }}
                        >
                          {inWrong ? "✓ 已在错题集（点击移出）" : "+ 加入错题集重点重练"}
                        </button>
                        <button type="button" className="sr-ghost-btn" onClick={() => openSingleQuestion(q.id)}>
                          进入两轮追问深挖 →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      }
    }

    // 4. Wrong Questions Notebook (`ivMode === "wrong"`)
    if (ivMode === "wrong") {
      const wrongItems = [...wrongMap.values()].reverse();
      return (
        <div className="sr-detail-main single">
          <div className="sr-top-crumb">
            <button type="button" className="sr-back-pill" onClick={() => setIvMode("bank")}>
              ← 返回 {bundle.tracks[ivTrack]} 题库
            </button>
            <strong>{bundle.tracks[ivTrack]} 错题本 · 共 {wrongItems.length} 题</strong>
          </div>
          {wrongItems.length === 0 ? (
            <div className="sr-empty-box">
              <p>当前赛道暂无收录错题。在 3 题模拟场自评时可将薄弱题一键收入此处。</p>
            </div>
          ) : (
            <div className="sr-q-list">
              {wrongItems.map((item) => {
                const q = bundle.bankMap[item.id];
                return (
                  <article className="sr-q-card" key={item.id}>
                    <div className="sr-ws-top">
                      <span className="sr-track-pill">{q.topic}</span>
                      <small>{new Date(item.last.time).toLocaleDateString("zh-CN")}</small>
                    </div>
                    <p className="sr-q-prompt">{q.prompt}</p>
                    <div className="sr-action-row">
                      <button type="button" className="sr-primary-btn" onClick={() => openSingleQuestion(q.id)}>
                        重练两轮追问 →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // 5. Default Question Bank Hub (`ivMode === "bank"`)
    const trackQuestions = bundle.bankByTrack[ivTrack] ?? [];
    const topics = [...new Set(trackQuestions.map((q) => q.topic))];
    const filteredQs = trackQuestions.filter((q) => {
      if (ivTopic && q.topic !== ivTopic) return false;
      if (ivSearch) {
        const hay = `${q.topic} ${q.skill ?? ""} ${q.prompt} ${q.source[0]}`.toLowerCase();
        if (!hay.includes(ivSearch.toLowerCase())) return false;
      }
      if (ivStateFilter) {
        const lastLog = [...book.logs].reverse().find((l) => l.id === q.id);
        const hasDraft = Boolean(book.draft[q.id]?.answer.trim());
        if (ivStateFilter === "new" && lastLog) return false;
        if (ivStateFilter === "doing" && !hasDraft) return false;
        if (ivStateFilter === "weak" && (!lastLog || lastLog.ticks.filter(Boolean).length >= q.rubric.length)) return false;
      }
      return true;
    });
    const pageSize = 10;
    const maxPage = Math.max(0, Math.ceil(filteredQs.length / pageSize) - 1);
    const curPage = Math.min(ivPage, maxPage);
    const completedSets = db.sets.filter((s) => s.answers.length === 3);

    return (
      <div className="sr-interview-hub">
        <div className="sr-track-selector">
          {bundle.trackOrder.map((t) => (
            <button
              key={t}
              type="button"
              className={ivTrack === t ? "active" : ""}
              onClick={() => {
                setIvTrack(t);
                setIvTopic("");
                setIvPage(0);
              }}
            >
              <strong>{bundle.tracks[t]}</strong>
              <small>{bundle.bankByTrack[t].length} 题</small>
            </button>
          ))}
        </div>

        <div className="sr-mock-banner">
          <div>
            <span className="step">3-QUESTION TIMED MOCK EXAM · 随机抽三题不同主题连答</span>
            <h3>{bundle.tracks[ivTrack]} · 实战模拟考场</h3>
            <p>
              已完成 <strong>{completedSets.length}</strong> 场整套模拟 ｜ 错题本 <strong>{wrongMap.size}</strong> 题。支持 60s+3m 口述计时、录音自检与本人简历 STAR 实时提示。
            </p>
          </div>
          <div className="sr-action-row">
            <button type="button" className="sr-primary-btn" onClick={() => startRandomMockRound(ivTrack)}>
              {liveRound ? `继续未完模拟（第 ${liveRound.answers.length + 1}/3 题）→` : "开启一场 3 题随机面试 →"}
            </button>
            <button type="button" className="sr-ghost-btn" onClick={() => setIvMode("wrong")}>
              错题集 ({wrongMap.size})
            </button>
            {completedSets.length > 0 && (
              <button
                type="button"
                className="sr-ghost-btn"
                onClick={() => {
                  setActiveResultSetId(completedSets.at(-1)!.id);
                  setIvMode("result");
                }}
              >
                最近一场报告
              </button>
            )}
          </div>
        </div>

        <div className="sr-filter-bar">
          <label>
            情景主题
            <select
              value={ivTopic}
              onChange={(e) => {
                setIvTopic(e.target.value);
                setIvPage(0);
              }}
            >
              <option value="">全部主题（{topics.length} 类）</option>
              {topics.map((top) => (
                <option key={top} value={top}>
                  {top}（{trackQuestions.filter((q) => q.topic === top).length}）
                </option>
              ))}
            </select>
          </label>
          <label>
            练习状态
            <select
              value={ivStateFilter}
              onChange={(e) => {
                setIvStateFilter(e.target.value as typeof ivStateFilter);
                setIvPage(0);
              }}
            >
              <option value="">全部状态</option>
              <option value="new">未练新题</option>
              <option value="doing">草稿进行中</option>
              <option value="weak">自评尚缺采分点</option>
            </select>
          </label>
          <label className="grow">
            搜索场景关键词
            <input
              type="search"
              value={ivSearch}
              onChange={(e) => {
                setIvSearch(e.target.value);
                setIvPage(0);
              }}
              placeholder="如：缺料、退款、漏斗、SOP、投诉……"
            />
          </label>
          <button
            type="button"
            className="sr-ghost-btn"
            onClick={() => {
              if (filteredQs.length) {
                openSingleQuestion(filteredQs[Math.floor(Math.random() * filteredQs.length)].id);
              }
            }}
          >
            🎲 随机抽 1 题深挖
          </button>
        </div>

        <div className="sr-list-meta">
          <span>筛选出 <strong>{filteredQs.length}</strong> 道情景题 · 第 {curPage + 1} / {maxPage + 1} 页</span>
          {book.cursor && bundle.bankMap[book.cursor] && (
            <button type="button" className="sr-text-link" onClick={() => openSingleQuestion(book.cursor)}>
              继续上次未完题目：{bundle.bankMap[book.cursor].topic} →
            </button>
          )}
        </div>

        <div className="sr-q-list">
          {filteredQs.slice(curPage * pageSize, (curPage + 1) * pageSize).map((q) => {
            const lastLog = [...book.logs].reverse().find((l) => l.id === q.id);
            const hasDraft = Boolean(book.draft[q.id]?.answer.trim());
            const fsrs = saved.fsrsGrades?.[q.id];
            return (
              <article className="sr-q-card" key={q.id}>
                <div className="sr-ws-top">
                  <div>
                    <span className="sr-track-pill">{q.topic}</span>
                    {q.skill && <span className="sr-sub-pill">{q.skill}</span>}
                  </div>
                  <div className="sr-q-badges">
                    {fsrs && <em className="fsrs-tag">{FSRS_INTERVAL_DAYS[fsrs.grade].label}</em>}
                    <span className="state-tag">{hasDraft ? "草稿中" : lastLog ? "已复盘" : "未练"}</span>
                  </div>
                </div>
                <p className="sr-q-prompt">{q.prompt}</p>
                <div className="sr-ws-foot">
                  <small>{q.source[0]} · {q.skill ? "多决策推演" : "面经改编"}</small>
                  <button type="button" className="sr-ghost-btn" onClick={() => openSingleQuestion(q.id)}>
                    {hasDraft ? "继续作答 →" : "两轮追问练习 →"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="sr-pager-nav">
          <button
            type="button"
            className="sr-ghost-btn"
            disabled={curPage === 0}
            onClick={() => setIvPage((p) => Math.max(0, p - 1))}
          >
            ← 上一页
          </button>
          <button
            type="button"
            className="sr-ghost-btn"
            disabled={curPage >= maxPage}
            onClick={() => setIvPage((p) => Math.min(maxPage, p + 1))}
          >
            下一页 →
          </button>
        </div>
      </div>
    );
  };

  // ============================================================================
  // Sub-View E: Review & FSRS Center (`#review`)
  // ============================================================================
  const renderReview = () => {
    const favorites = Object.keys(saved.favorites ?? {})
      .map((k) => k.split("/") as ["node" | "question" | "resource", string])
      .filter(([kind, id]) =>
        kind === "node" ? bundle.courseNodes.has(id) : kind === "question" ? Boolean(bundle.bankMap[id]) : Boolean(bundle.resources[id]),
      );

    return (
      <div className="sr-review-wrap">
        <div className="sr-review-header">
          <div className="sr-review-tabs">
            {(
              [
                ["due", `FSRS 今日待复习 (${schedule.due.length})`],
                ["single", `单题追问复盘 (${book.logs.length})`],
                ["rounds", `3题模拟场次 (${progressStats.totalRounds})`],
                ["quiz", `随堂测记录 (${saved.history.length})`],
                ["saved", `★ 星标收藏 (${favorites.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={reviewTab === id ? "active" : ""}
                onClick={() => setReviewTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="sr-archive-btns">
            <input ref={archiveInputRef} type="file" accept=".json" className="visually-hidden" onChange={importStudyJson} />
            <button type="button" className="sr-ghost-btn" onClick={() => archiveInputRef.current?.click()}>
              恢复 JSON 备份
            </button>
            <button type="button" className="sr-ghost-btn" onClick={exportStudyJson}>
              备份 JSON
            </button>
            <button type="button" className="sr-ghost-btn" onClick={exportStudyMarkdown}>
              导出 Markdown 笔记
            </button>
          </div>
        </div>

        {schedule.weak.length > 0 && (
          <div className="sr-weak-banner">
            <div>
              <span className="step">WEAK TOPIC RADAR · 薄弱主题雷达</span>
              <h4>高频失分点：{schedule.weak.map((w) => `${bundle.tracks[w.track]}·${w.topic}(缺${w.missing}项)`).join(" ｜ ")}</h4>
            </div>
            <button
              type="button"
              className="sr-primary-btn"
              onClick={() =>
                startRandomMockRound(
                  schedule.weak[0].track,
                  schedule.weak.filter((w) => w.track === schedule.weak[0].track).map((w) => w.topic),
                )
              }
            >
              按最薄弱主题抽 3 题强化 →
            </button>
          </div>
        )}

        {reviewTab === "due" && (
          <div className="sr-q-list">
            {schedule.due.length === 0 ? (
              <div className="sr-empty-box">
                <h4>今日 FSRS 复习队列已清空 🎉</h4>
                <p>完成单题追问自评或标记 FSRS 记忆档位（1d / 3d / 7d / 14d）后，到期题目会自动出现在此处。</p>
              </div>
            ) : (
              schedule.due.map((item) => {
                const q = bundle.bankMap[item.id];
                return (
                  <article className="sr-q-card" key={item.id}>
                    <div className="sr-ws-top">
                      <span className="sr-track-pill">{bundle.tracks[q.track]} · {q.topic}</span>
                      <em>{item.missing ? `${item.missing} 项采分点待补` : "到期记忆巩固"}</em>
                    </div>
                    <p className="sr-q-prompt">{q.prompt}</p>
                    <button type="button" className="sr-primary-btn" onClick={() => openSingleQuestion(q.id)}>
                      立即重练巩固 →
                    </button>
                  </article>
                );
              })
            )}
          </div>
        )}

        {reviewTab === "single" && (
          <div className="sr-q-list">
            {book.logs.length === 0 ? (
              <div className="sr-empty-box"><p>完成任意单题两轮追问后，这里可对比初答与改答。</p></div>
            ) : (
              [...book.logs].reverse().map((log, idx) => {
                const q = bundle.bankMap[log.id];
                if (!q) return null;
                return (
                  <article className="sr-q-card" key={`${log.id}-${idx}`}>
                    <div className="sr-ws-top">
                      <span className="sr-track-pill">{bundle.tracks[q.track]} · {q.topic}</span>
                      <small>{new Date(log.time).toLocaleString("zh-CN", { hour12: false })} · 覆盖 {log.ticks.filter(Boolean).length}/{q.rubric.length}</small>
                    </div>
                    <p className="sr-q-prompt">{q.prompt}</p>
                    <details className="sr-log-detail">
                      <summary>展开主答、追问回应与下次改写</summary>
                      <p><strong>主答：</strong>{log.answer}</p>
                      <p><strong>追问：</strong>{log.probe}</p>
                      <p><strong>追答：</strong>{log.follow}</p>
                      {log.note && <p><strong>浓缩金句：</strong>{log.note}</p>}
                    </details>
                    <button type="button" className="sr-ghost-btn" onClick={() => openSingleQuestion(q.id)}>
                      再练一次 →
                    </button>
                  </article>
                );
              })
            )}
          </div>
        )}

        {reviewTab === "rounds" && (
          <div className="sr-q-list">
            {bundle.trackOrder.map((t) => {
              const tDb = readTrackRounds(t);
              const doneSets = tDb.sets.filter((s) => s.answers.length === 3);
              const wCount = computeWrongQuestions(tDb).size;
              return (
                <article className="sr-q-card" key={t}>
                  <div className="sr-ws-top">
                    <strong>{bundle.tracks[t]}</strong>
                    <span>已完成 {doneSets.length} 场 · 错题 {wCount} 道</span>
                  </div>
                  <div className="sr-action-row">
                    <button type="button" className="sr-primary-btn" onClick={() => startRandomMockRound(t)}>
                      新开 3 题模拟 →
                    </button>
                    <button
                      type="button"
                      className="sr-ghost-btn"
                      onClick={() => {
                        setIvTrack(t);
                        setIvMode("wrong");
                        setTab("interview");
                      }}
                    >
                      查看错题集 ({wCount})
                    </button>
                    {doneSets.slice(-3).reverse().map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className="sr-ghost-btn"
                        onClick={() => {
                          setIvTrack(t);
                          setActiveResultSetId(s.id);
                          setIvMode("result");
                          setTab("interview");
                        }}
                      >
                        复盘 {new Date(s.completed!).toLocaleDateString("zh-CN")} 场次
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {reviewTab === "quiz" && (
          <div className="sr-q-list">
            {saved.history.length === 0 ? (
              <div className="sr-empty-box"><p>暂无随堂情景测记录。</p></div>
            ) : (
              [...saved.history].reverse().map((h, idx) => {
                const [t, lIdx] = h.id.split("-").map(Number);
                const lesson = bundle.courses[t]?.[lIdx];
                if (!lesson) return null;
                return (
                  <article className="sr-q-card" key={`${h.id}-${idx}`}>
                    <div className="sr-ws-top">
                      <span className="sr-track-pill">{bundle.tracks[t]}</span>
                      <small>客观题 {h.score}/2 · {h.self}</small>
                    </div>
                    <h4>{lesson.title}</h4>
                    <p className="muted">{h.w}</p>
                    <button type="button" className="sr-ghost-btn" onClick={() => openLesson(h.id)}>
                      打开本课 →
                    </button>
                  </article>
                );
              })
            )}
          </div>
        )}

        {reviewTab === "saved" && (
          <div className="sr-q-list">
            {favorites.length === 0 ? (
              <div className="sr-empty-box"><p>在知识点、模拟题或资源卡片上点「☆ 收藏」，可集中在此冲刺回看。</p></div>
            ) : (
              favorites.map(([kind, id]) => {
                const title =
                  kind === "node"
                    ? bundle.courseNodes.get(id)?.name
                    : kind === "question"
                      ? `${bundle.bankMap[id].topic} · ${bundle.bankMap[id].prompt}`
                      : bundle.resources[id]?.t;
                return (
                  <article className="sr-q-card" key={`${kind}/${id}`}>
                    <div className="sr-ws-top">
                      <span className="sr-track-pill">
                        {kind === "node" ? "核心知识点" : kind === "question" ? "模拟面试题" : "外部精选资源"}
                      </span>
                      <button type="button" className="sr-text-link" onClick={() => toggleStar(kind, id)}>
                        取消收藏
                      </button>
                    </div>
                    <p className="sr-q-prompt">{title}</p>
                    {kind === "node" && (
                      <button type="button" className="sr-ghost-btn" onClick={() => openConcept(id)}>
                        进入学习 →
                      </button>
                    )}
                    {kind === "question" && (
                      <button type="button" className="sr-ghost-btn" onClick={() => openSingleQuestion(id)}>
                        进入答题 →
                      </button>
                    )}
                    {kind === "resource" && (
                      <a href={bundle.resources[id].url} target="_blank" rel="noreferrer" className="sr-ext-link">
                        打开外部资源 ↗
                      </a>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  // ============================================================================
  // Sub-View F: 124 Curated Resources (`#resources`)
  // ============================================================================
  const renderResources = () => {
    const entries = Object.entries(bundle.resources).filter(([, r]) => {
      if (resTrack !== "" && Number(resTrack) !== r.track) return false;
      const rType = classifyResourceType(r);
      if (resType && rType !== resType) return false;
      if (resSearch) {
        const hay = `${r.t} ${r.d} ${r.k} ${rType}`.toLowerCase();
        if (!hay.includes(resSearch.toLowerCase())) return false;
      }
      return true;
    });

    return (
      <div className="sr-resources-wrap">
        <div className="sr-filter-bar">
          <label>
            所属方向
            <select value={resTrack} onChange={(e) => setResTrack(e.target.value)}>
              <option value="">全部方向（124 项）</option>
              {bundle.trackOrder.map((t) => (
                <option key={t} value={String(t)}>{bundle.tracks[t]}</option>
              ))}
            </select>
          </label>
          <label>
            资料类型
            <select value={resType} onChange={(e) => setResType(e.target.value)}>
              <option value="">全部类型</option>
              {getResourceTypeList().map((tp) => (
                <option key={tp} value={tp}>{tp}</option>
              ))}
            </select>
          </label>
          <label className="grow">
            搜索课程 / 面经 / 官方手册
            <input
              type="search"
              value={resSearch}
              onChange={(e) => setResSearch(e.target.value)}
              placeholder="如：SQL、神策漏斗、离散制造、行测、沟通……"
            />
          </label>
          <span className="sr-count-badge">{entries.length} 项匹配</span>
        </div>

        <div className="sr-resource-grid">
          {entries.map(([rid, r]) => {
            const isStarred = Boolean(saved.favorites?.[`resource/${rid}`]);
            return (
              <article className="sr-resource-card" key={rid}>
                <div className="sr-ws-top">
                  <div>
                    <span className="sr-track-pill">{classifyResourceType(r)}</span>
                    {extractResourceTags(r).map((tg) => (
                      <span key={tg} className="sr-sub-pill">{tg}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`sr-star-mini ${isStarred ? "on" : ""}`}
                    onClick={() => toggleStar("resource", rid)}
                  >
                    {isStarred ? "★" : "☆"}
                  </button>
                </div>
                <a href={r.url} target="_blank" rel="noreferrer" className="sr-res-title">
                  {r.t} ↗
                </a>
                <p>{r.d}</p>
                <small>{bundle.tracks[r.track]}</small>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================================
  // Sub-View G: Reorganized & Beautified Roadmap Home (`#learn`)
  // ============================================================================
  const renderLearnHome = () => {
    const primaryTracks = [3, 0, 4];
    const secondaryTracks = [2, 1];
    const studyMode = saved.catalogModes?.[activeTrack] ?? "system";
    const chapters = bundle.courseTrees[activeTrack];
    const trackWorkshops = bundle.workshops.filter((w) => w.track === activeTrack);

    // 15 Cram Starter Questions
    const cramQuestions = (() => {
      const byTopic = new Map<string, typeof bundle.bankByTrack[number][number]>();
      for (const q of bundle.bankByTrack[activeTrack]) {
        if (!byTopic.has(q.topic)) byTopic.set(q.topic, q);
      }
      return [...byTopic.values()].slice(0, 15);
    })();

    return (
      <div className="sr-home">
        {/* Bento Mastery & FSRS Due Strip */}
        <div className="sr-bento-top">
          <div className="sr-ring-card">
            <div
              className="sr-conic-ring"
              style={{ "--pct": `${progressStats.pct * 3.6}deg` } as React.CSSProperties}
            >
              <div>
                <strong>{progressStats.pct}%</strong>
                <span>实操通关</span>
              </div>
            </div>
            <div>
              <span className="step">MASTERY PROGRESS</span>
              <h3>{progressStats.totalDone} / {progressStats.totalNodes} 核心知识点已练</h3>
              <p>已读 {progressStats.totalRead} 节 ｜ 累计完成 {progressStats.totalRounds} 场三题实战面试</p>
            </div>
          </div>

          <div className="sr-due-card">
            <div>
              <span className="step">FSRS SPACED REPETITION</span>
              <h3>今日待复习 {schedule.due.length} 题</h3>
              <p>
                {schedule.due.length > 0
                  ? "按记忆衰减曲线优先推演高遗忘风险情景题。"
                  : "今日到期复习已清零！可挑一个主攻赛道推进 2–3 个新概念。"}
              </p>
            </div>
            <div className="sr-due-actions">
              <button
                type="button"
                className="sr-primary-btn"
                onClick={() => {
                  if (schedule.due.length > 0) {
                    setTab("review");
                    setReviewTab("due");
                  } else {
                    startRandomMockRound(activeTrack);
                  }
                }}
              >
                {schedule.due.length > 0 ? "开始今日 FSRS 复习 →" : "抽 3 题实战模拟 →"}
              </button>
            </div>
          </div>
        </div>

        {/* Reorganized 2-Tier 28届秋招 Track Matrix (eliminating old cluttered table & nav overlap!) */}
        <section className="sr-tier-block">
          <div className="sr-tier-head">
            <div>
              <span className="step">TIER 01 · 2028 秋招主攻拿 OFFER 三大支柱（直接绑定 4 段实习 STAR）</span>
              <h3>主攻高胜率赛道</h3>
            </div>
            <div className="sr-view-toggle">
              <button
                type="button"
                className={learnDisplay === "roadmap" ? "active" : ""}
                onClick={() => setLearnDisplay("roadmap")}
              >
                路线目录视图
              </button>
              <button
                type="button"
                className={learnDisplay === "graph" ? "active" : ""}
                onClick={() => setLearnDisplay("graph")}
              >
                互动知识星图
              </button>
            </div>
          </div>

          <div className="sr-track-cards primary">
            {primaryTracks.map((t) => {
              const row = progressStats.rows.find((r) => r.track === t)!;
              const meta = trackStrategyMeta[t];
              const pct = row.total ? Math.round((row.done / row.total) * 100) : 0;
              return (
                <article
                  key={t}
                  className={`sr-track-card ${activeTrack === t ? "selected" : ""}`}
                  onClick={() => {
                    setActiveTrack(t);
                    updateSaved((prev) => ({ ...prev, catalogTrack: t }));
                  }}
                >
                  <div className="sr-tc-top">
                    <span className="sr-tc-badge">{meta.badge}</span>
                    <strong>{pct}%</strong>
                  </div>
                  <h4>{bundle.tracks[t]}</h4>
                  <p>{meta.autumnRole}</p>
                  <div className="sr-tc-bar">
                    <span style={{ width: `${Math.max(pct, row.read ? 6 : 0)}%` }} />
                  </div>
                  <div className="sr-tc-meta">
                    <span>已读 {row.read}/{row.total}</span>
                    <span>已练 {row.done}</span>
                    <span>模拟 {row.rounds} 场</span>
                  </div>
                  <div className="sr-tc-companies">
                    {meta.linkedCompanies.map((c) => (
                      <em key={c}>{c}</em>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="sr-secondary-tracks">
            <span className="sr-sec-label">拓展与体制内双保险赛道：</span>
            {secondaryTracks.map((t) => {
              const row = progressStats.rows.find((r) => r.track === t)!;
              const meta = trackStrategyMeta[t];
              return (
                <button
                  key={t}
                  type="button"
                  className={`sr-sec-track-pill ${activeTrack === t ? "selected" : ""}`}
                  onClick={() => {
                    setActiveTrack(t);
                    updateSaved((prev) => ({ ...prev, catalogTrack: t }));
                  }}
                >
                  <strong>{bundle.tracks[t]}</strong>
                  <span>{meta.badge} · {row.done}/{row.total} 已练</span>
                </button>
              );
            })}
          </div>
        </section>

        {learnDisplay === "graph" ? (
          <KnowledgeGraph
            bundle={bundle}
            nodeStatuses={nodeStatuses}
            initialTrack={activeTrack}
            onOpenConcept={openConcept}
            onOpenWorkshop={openWorkshop}
            onOpenTopic={openTopicQuestions}
          />
        ) : (
          <section className="sr-roadmap-panel">
            <header className="sr-roadmap-head">
              <div>
                <span className="step">{trackStrategyMeta[activeTrack].badge}</span>
                <h3>{bundle.tracks[activeTrack]} · 学习路线与章节闯关</h3>
                <p>{bundle.trackDescriptions[activeTrack]}</p>
              </div>
              <div className="sr-mode-pills" role="group" aria-label="学习模式切换">
                {(
                  [
                    ["system", "全量系统路线"],
                    ["cram", "15题面试急救"],
                    ["project", "业务实训驱动"],
                  ] as const
                ).map(([mKey, mLabel]) => (
                  <button
                    key={mKey}
                    type="button"
                    className={studyMode === mKey ? "active" : ""}
                    onClick={() =>
                      updateSaved((prev) => ({
                        ...prev,
                        catalogModes: { ...(prev.catalogModes ?? {}), [activeTrack]: mKey },
                      }))
                    }
                  >
                    {mLabel}
                  </button>
                ))}
              </div>
            </header>

            {studyMode === "cram" ? (
              <div className="sr-cram-panel">
                <div className="sr-ws-top">
                  <h4>⚡ 面试前 48 小时急救：15 道跨章节核心母题</h4>
                  <button type="button" className="sr-primary-btn" onClick={() => startRandomMockRound(activeTrack)}>
                    直接进 3 题限时考场 →
                  </button>
                </div>
                <ol className="sr-cram-list">
                  {cramQuestions.map((q) => (
                    <li key={q.id}>
                      <button type="button" onClick={() => openSingleQuestion(q.id)}>
                        <strong>{q.topic}</strong>
                        <span>{q.prompt}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            ) : studyMode === "project" ? (
              <div className="sr-workshop-grid">
                {trackWorkshops.map((ws) => (
                  <article className="sr-workshop-card" key={ws.key}>
                    <span className="sr-track-pill">{bundle.tracks[ws.track]}</span>
                    <h4>{ws.title}</h4>
                    <p>{ws.brief}</p>
                    <div className="sr-ws-deliverable"><strong>交付物：</strong>{ws.output}</div>
                    <button type="button" className="sr-primary-btn" onClick={() => openWorkshop(ws.key)}>
                      从该交付实训切入 →
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sr-roadmap-columns">
                <div className="sr-chapters-col">
                  {chapters.map((ch, cIdx) => {
                    const doneInCh = ch.nodes.filter((n) => nodeStatuses.get(n.key) === 2).length;
                    const diagKey = `${activeTrack}/${cIdx}`;
                    const diagItems = bundle.chapterDiagnostics[diagKey];
                    const diagSaved = saved.chapterChecks?.[diagKey];

                    return (
                      <details className="sr-chapter-card" key={cIdx} open={cIdx === 0}>
                        <summary>
                          <div className="sr-ch-title">
                            <span className="sr-ch-num">0{cIdx + 1}</span>
                            <div>
                              <strong>{ch.name}</strong>
                              <small>{ch.aim}</small>
                            </div>
                          </div>
                          <em className="sr-ch-progress">{doneInCh} / {ch.nodes.length} 已练</em>
                        </summary>

                        <div className="sr-chapter-body">
                          <div className="sr-chapter-output">
                            <strong>本章实操产出要求：</strong>
                            {bundle.chapterExercises[activeTrack]?.[cIdx]}
                          </div>

                          {diagItems && (
                            <details className="sr-diag-box">
                              <summary>
                                ⚡ 三题快速摸底 {diagSaved?.passed ? "（已全对免修前 2 项基础概念）" : diagSaved ? `（上次 ${diagSaved.score}/3）` : ""}
                              </summary>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const fd = new FormData(e.currentTarget);
                                  const score = diagItems.filter((_, i) => fd.get(`d-${i}`) === "0").length;
                                  updateSaved((prev) => ({
                                    ...prev,
                                    chapterChecks: {
                                      ...(prev.chapterChecks ?? {}),
                                      [diagKey]: { score, passed: score === 3 || Boolean(prev.chapterChecks?.[diagKey]?.passed) },
                                    },
                                  }));
                                  notify(score === 3 ? "三题全对！本章前两项基础已标记免修通过。" : `本次摸底 ${score}/3，建议按顺序学习。`);
                                }}
                              >
                                {diagItems.map(([prompt, correct, w1, w2], qIdx) => {
                                  const choices = [correct, w1, w2];
                                  const offset = (qIdx + cIdx * 2 + activeTrack) % 3;
                                  return (
                                    <fieldset key={qIdx} className="sr-diag-q">
                                      <legend>{qIdx + 1}. {prompt}</legend>
                                      {[0, 1, 2].map((ord) => {
                                        const pick = (ord + offset) % 3;
                                        return (
                                          <label key={pick}>
                            <input type="radio" name={`d-${qIdx}`} value={String(pick)} required />
                                            <span>{choices[pick]}</span>
                                          </label>
                                        );
                                      })}
                                    </fieldset>
                                  );
                                })}
                                <button type="submit" className="sr-ghost-btn">核对摸底答案</button>
                              </form>
                            </details>
                          )}

                          <ul className="sr-node-list">
                            {ch.nodes.map((node, nIdx) => {
                              const st = nodeStatuses.get(node.key) ?? 0;
                              const exempt = diagSaved?.passed && nIdx < 2 && st === 0;
                              const lessons = bundle.lessonLinksByNode.get(node.key) ?? [];
                              return (
                                <li key={node.key} className="sr-node-row">
                                  <div className="sr-node-main">
                                    <button type="button" className="sr-node-btn" onClick={() => openConcept(node.key)}>
                                      <i className={`sr-dot st-${st}`} />
                                      <span>{node.name}</span>
                                    </button>
                                    <em className={`sr-node-badge st-${st}`}>
                                      {st === 2 ? "已练通关" : st === 1 ? "已读" : exempt ? "摸底免修" : "待学"}
                                    </em>
                                  </div>
                                  {lessons.length > 0 && (
                                    <div className="sr-node-lessons">
                                      {lessons.map((lid) => {
                                        const [lt, li] = lid.split("-").map(Number);
                                        return (
                                          <button key={lid} type="button" onClick={() => openLesson(lid)}>
                                            情景课 · {bundle.courses[lt][li].title}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </details>
                    );
                  })}
                </div>

                <aside className="sr-side-col">
                  {activeTrack === 3 && bundle.roleGuides.length > 0 && (
                    <div className="sr-side-card">
                      <span className="step">ROLE TRACKS · 制造业四岗位分工视角</span>
                      <h4>PM / 采购 / BD / NPL 专题切入</h4>
                      {bundle.roleGuides.map((rg) => (
                        <details key={rg.title} className="sr-role-guide">
                          <summary>{rg.title}</summary>
                          <p>{rg.entry}</p>
                          <p className="muted">面试高分反问：{rg.pressure}</p>
                          <div className="sr-rg-links">
                            {rg.lessonIds.map((lid) => {
                              const [lt, li] = lid.split("-").map(Number);
                              return (
                                <button key={lid} type="button" onClick={() => openLesson(lid)}>
                                  {bundle.courses[lt][li].title} →
                                </button>
                              );
                            })}
                          </div>
                        </details>
                      ))}
                    </div>
                  )}

                  <div className="sr-side-card">
                    <span className="step">DELIVERABLE LABS · 本赛道配套实训</span>
                    <h4>先做一份可讲的业务交付</h4>
                    {trackWorkshops.map((ws) => (
                      <div className="sr-mini-ws" key={ws.key}>
                        <strong>{ws.title}</strong>
                        <p>{ws.output}</p>
                        <button type="button" className="sr-ghost-btn" onClick={() => openWorkshop(ws.key)}>
                          开始实训 →
                        </button>
                      </div>
                    ))}
                  </div>

                  {renderResumeAnchor(activeTrack, bundle.tracks[activeTrack])}
                </aside>
              </div>
            )}
          </section>
        )}
      </div>
    );
  };

  return (
    <section className="sr-shell">
      {toastMsg && (
        <div className="sr-toast" role="status">
          {toastMsg}
        </div>
      )}

      {/* Clean Unified Sub-Navigation for Scenario Study Room */}
      <nav className="sr-subnav" aria-label="情景研习室模块导航">
        <button
          type="button"
          className={tab === "learn" ? "active" : ""}
          onClick={() => {
            setTab("learn");
            setActiveConceptKey(null);
            setActiveLessonId(null);
          }}
        >
          <span>01</span>
          <strong>路线与星图</strong>
          <small>115 知识点</small>
        </button>
        <button
          type="button"
          className={tab === "interview" ? "active" : ""}
          onClick={() => {
            setTab("interview");
            setActiveQuestionId(null);
          }}
        >
          <span>02</span>
          <strong>模拟面试场</strong>
          <small>2,222 题</small>
        </button>
        <button
          type="button"
          className={tab === "workshops" ? "active" : ""}
          onClick={() => {
            setTab("workshops");
            setActiveWorkshopKey(null);
          }}
        >
          <span>03</span>
          <strong>业务实训室</strong>
          <small>11 交付项目</small>
        </button>
        <button
          type="button"
          className={tab === "review" ? "active" : ""}
          onClick={() => setTab("review")}
        >
          <span>04</span>
          <strong>FSRS 复盘</strong>
          <small>{schedule.due.length} 待复习</small>
        </button>
        <button
          type="button"
          className={tab === "resources" ? "active" : ""}
          onClick={() => setTab("resources")}
        >
          <span>05</span>
          <strong>精选资源库</strong>
          <small>124 项</small>
        </button>
      </nav>

      {tab === "learn" &&
        (activeConceptKey
          ? renderConceptDetail(activeConceptKey)
          : activeLessonId
            ? renderLessonDetail(activeLessonId)
            : renderLearnHome())}
      {tab === "workshops" && renderWorkshops()}
      {tab === "interview" && renderInterview()}
      {tab === "review" && renderReview()}
      {tab === "resources" && renderResources()}
    </section>
  );
}
