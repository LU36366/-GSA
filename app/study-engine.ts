import type { Story } from "./data";

export type StudyLesson = {
  title: string;
  type: string;
  case: string;
  steps: string[];
  qs: [string, string, number, string][];
  task: string;
  model: string;
  refs: string;
  data?: string[][];
};

export type StudyResource = {
  url: string;
  t: string;
  k: string;
  d: string;
  track: number;
};

export type RawMockQuestion = {
  id: string;
  track: number;
  topic: string;
  skill?: string;
  prompt: string;
  probe: string;
  rubric: string[];
  s: number;
};

export type MockQuestion = Omit<RawMockQuestion, "s"> & {
  source: [string, string, string, string];
};

export type ConceptNode = {
  key: string;
  name: string;
  topic: string;
  concept: string;
  method: string;
  steps: string[];
  situation: string;
  worked: string;
  transfer: [string, string];
  track: number;
  chapter: number;
};

export type CourseChapter = {
  name: string;
  aim: string;
  nodes: Omit<ConceptNode, "track" | "chapter">[];
};

export type WorkshopStep = {
  node: string;
  task: string;
  inputs: string;
  assignment: string;
  sample: string;
};

export type Workshop = {
  key: string;
  track: number;
  title: string;
  brief: string;
  output: string;
  steps: WorkshopStep[];
};

export type RoleGuide = {
  role?: string;
  title: string;
  entry: string;
  pressure: string;
  lessonIds: string[];
};

export type RawStudyBundle = {
  tracks: string[];
  trackOrder: number[];
  trackDescriptions: string[];
  teachingLinks: [string, string][][];
  courses: StudyLesson[][];
  resources: Record<string, StudyResource>;
  evidence: Record<string, [string[], string, string]>;
  bankByTrack: RawMockQuestion[][];
  questionSources: [string, string, string, string][];
  roleModules: { role: string; title: string; entry: string }[];
  roleGuides: RoleGuide[];
  practiceTopic: Record<string, { track: number; topic: string }>;
  courseTrees: CourseChapter[][];
  chapterDiagnostics: Record<string, [string, string, string, string][]>;
  workshops: Workshop[];
  chapterAnalogies: [string, string, string][][];
  exactAnalogies: Record<string, [string, string, string]>;
  methodNotes: Record<string, [string, string, string]>;
  chapterExercises: string[][];
  answerFrames: [string, string, string][];
  weakExamples: string[];
  labSlices: Record<string, [string, string, string[]][]>;
};

export type HydratedStudyBundle = Omit<RawStudyBundle, "bankByTrack"> & {
  bankByTrack: MockQuestion[][];
  bankMap: Record<string, MockQuestion>;
  courseNodes: Map<string, ConceptNode>;
  primaryCourseForTopic: Map<string, ConceptNode>;
  lessonLinksByNode: Map<string, string[]>;
  allLessonIds: string[];
  workshopsByKey: Map<string, Workshop>;
};

// Track Autumn-2028 Strategic Meta (prioritizing multi-offer harvest!)
export const trackStrategyMeta: Record<
  number,
  {
    tier: "primary" | "secondary";
    badge: string;
    autumnRole: string;
    linkedCompanies: string[];
    accent: string;
  }
> = {
  3: {
    tier: "primary",
    badge: "28秋招核心赛道 A",
    autumnRole: "制造业 PM / PMO / 采购供应链 / 新品导入(NPL)",
    linkedCompanies: ["AUMOVIO · Continental", "Appen 项目映射"],
    accent: "#153d31",
  },
  0: {
    tier: "primary",
    badge: "28秋招核心赛道 B",
    autumnRole: "互联网数据运营 / 商业分析 / AI 产品增长",
    linkedCompanies: ["适趣 AI 中文", "一知智能", "Appen 数据底表"],
    accent: "#205fa2",
  },
  4: {
    tier: "primary",
    badge: "主管面 / HR面必杀",
    autumnRole: "跨部门冲突对齐 / 风险汇报 / 高情商职场协同",
    linkedCompanies: ["30人矩阵协同", "销售/运营/财务SOP"],
    accent: "#8a4b29",
  },
  2: {
    tier: "secondary",
    badge: "ToB 拓展赛道",
    autumnRole: "ToB 解决方案 / 售前 POC / 客户交付验收",
    linkedCompanies: ["Appen Survey Pool 产品", "一知智能 ToB"],
    accent: "#526057",
  },
  1: {
    tier: "secondary",
    badge: "体制内双保险",
    autumnRole: "2028 国考 / 国家统计局调查队（统计学对口保底）",
    linkedCompanies: ["统计学硕士专业对口"],
    accent: "#6e5a3a",
  },
};

let cachedBundlePromise: Promise<HydratedStudyBundle> | null = null;

export function loadStudyBundle(): Promise<HydratedStudyBundle> {
  if (cachedBundlePromise) return cachedBundlePromise;
  cachedBundlePromise = fetch(`${import.meta.env.BASE_URL}data/study-room-bundle.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load study bundle (${res.status})`);
      return res.json() as Promise<RawStudyBundle>;
    })
    .then((raw) => {
      const bankMap: Record<string, MockQuestion> = {};
      const bankByTrack: MockQuestion[][] = raw.bankByTrack.map((list) =>
        list.map((q) => {
          const hydrated: MockQuestion = {
            id: q.id,
            track: q.track,
            topic: q.topic,
            skill: q.skill,
            prompt: q.prompt,
            probe: q.probe,
            rubric: q.rubric,
            source: raw.questionSources[q.s] ?? ["题库参考", "#", "情景案例", ""],
          };
          bankMap[q.id] = hydrated;
          return hydrated;
        }),
      );

      const courseNodes = new Map<string, ConceptNode>();
      const primaryCourseForTopic = new Map<string, ConceptNode>();
      raw.courseTrees.forEach((chapters, track) => {
        chapters.forEach((ch, chapterIdx) => {
          ch.nodes.forEach((node) => {
            const full: ConceptNode = { ...node, track, chapter: chapterIdx };
            courseNodes.set(node.key, full);
            if (node.name === node.topic || !primaryCourseForTopic.has(`${track}/${node.topic}`)) {
              primaryCourseForTopic.set(`${track}/${node.topic}`, full);
            }
          });
        });
      });

      const allLessonIds = raw.trackOrder.flatMap((t) => raw.courses[t].map((_, i) => `${t}-${i}`));
      const lessonLinksByNode = new Map<string, string[]>();
      for (const lessonId of allLessonIds) {
        const pt = raw.practiceTopic[lessonId];
        const concept = pt ? primaryCourseForTopic.get(`${pt.track}/${pt.topic}`) : undefined;
        if (concept) {
          const arr = lessonLinksByNode.get(concept.key) ?? [];
          arr.push(lessonId);
          lessonLinksByNode.set(concept.key, arr);
        }
      }

      const workshopsByKey = new Map<string, Workshop>(raw.workshops.map((w) => [w.key, w]));

      return {
        ...raw,
        bankByTrack,
        bankMap,
        courseNodes,
        primaryCourseForTopic,
        lessonLinksByNode,
        allLessonIds,
        workshopsByKey,
      };
    });
  return cachedBundlePromise;
}

// ============================================================================
// Backward-Compatible LocalStorage Keys & State Persistence
// ============================================================================
export const STUDY_SAVED_KEY = "studyroom-2028-v1";
export const STUDY_INTERVIEW_KEY = "study-room-interview-v1";
export const PROGRESS_PREFIX = "study-room-course-progress-v1/";
export const MOCK_ROUND_PREFIX = "study-room-random-rounds-v1/";
export const THEME_PREF_KEY = "study-room-color-theme-v1";

export type QuizAttempt = {
  id: string;
  time: number;
  a: number[];
  w: string;
  score: number;
  note: string;
  self: string;
};

export type StudySavedState = {
  history: QuizAttempt[];
  drafts: Record<string, { a: (number | null)[]; w: string }>;
  last: string;
  lastVisit?: boolean;
  lastCoursePath?: string;
  catalogTrack?: number;
  catalogModes?: Record<number, "system" | "cram" | "project">;
  tryCases?: Record<string, { answer: string; checked: boolean }>;
  workDrafts?: Record<string, string>;
  favorites?: Record<string, boolean>;
  chapterChecks?: Record<string, { score: number; passed: boolean }>;
  oralNotes?: Record<string, string>;
  fsrsGrades?: Record<string, { grade: 1 | 2 | 3 | 4; dueAt: number; updatedAt: number }>;
};

export type SingleInterviewDraft = {
  stage: 0 | 1 | 2;
  answer: string;
  follow: string;
  angle: "case" | "evidence" | "risk";
  note: string;
  ai?: string;
  ticks: boolean[];
};

export type SingleInterviewLog = SingleInterviewDraft & {
  id: string;
  time: number;
  probe: string;
};

export type InterviewBookState = {
  draft: Record<string, SingleInterviewDraft>;
  logs: SingleInterviewLog[];
  cursor: string;
};

export type MockRoundAnswer = {
  qid: string;
  text: string;
  time: number;
  ticks?: boolean[];
  score?: number;
};

export type MockRoundSet = {
  id: string;
  qids: string[];
  answers: MockRoundAnswer[];
  started?: number;
  completed?: number;
};

export type TrackRoundsDB = {
  sets: MockRoundSet[];
  retries: Record<string, MockRoundAnswer[]>;
  selections?: Record<string, { keep: boolean; set: string }>;
};

export function loadSavedState(): StudySavedState {
  try {
    const raw = JSON.parse(localStorage.getItem(STUDY_SAVED_KEY) || "null");
    if (raw && Array.isArray(raw.history) && raw.drafts) {
      return raw as StudySavedState;
    }
  } catch {
    // fallback
  }
  return { history: [], drafts: {}, last: "3-0", catalogTrack: 3 };
}

export function saveSavedState(state: StudySavedState) {
  try {
    localStorage.setItem(STUDY_SAVED_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInterviewBook(): InterviewBookState {
  try {
    const raw = JSON.parse(localStorage.getItem(STUDY_INTERVIEW_KEY) || "null");
    if (raw && Array.isArray(raw.logs) && raw.draft) {
      return raw as InterviewBookState;
    }
  } catch {
    // fallback
  }
  return { draft: {}, logs: [], cursor: "" };
}

export function saveInterviewBook(book: InterviewBookState) {
  try {
    localStorage.setItem(STUDY_INTERVIEW_KEY, JSON.stringify(book));
  } catch {
    // ignore
  }
}

export function loadNodeStatuses(bundle: HydratedStudyBundle, saved: StudySavedState): Map<string, 0 | 1 | 2> {
  const map = new Map<string, 0 | 1 | 2>();
  const record = (key: string, level: 1 | 2) => {
    if (!bundle.courseNodes.has(key)) return;
    const prev = map.get(key) ?? 0;
    if (level > prev) map.set(key, level);
  };
  for (const key of bundle.courseNodes.keys()) {
    try {
      const level = localStorage.getItem(`${PROGRESS_PREFIX}2/${key}`)
        ? 2
        : localStorage.getItem(`${PROGRESS_PREFIX}1/${key}`)
          ? 1
          : 0;
      if (level) record(key, level);
    } catch {
      break;
    }
  }
  const importLesson = (lessonId: string, level: 1 | 2) => {
    const pt = bundle.practiceTopic[lessonId];
    const node = pt ? bundle.primaryCourseForTopic.get(`${pt.track}/${pt.topic}`) : undefined;
    if (node) record(node.key, level);
  };
  for (const a of saved.history) importLesson(a.id, 2);
  for (const [k, item] of Object.entries(saved.tryCases ?? {})) {
    if (item.checked || item.answer?.trim()) record(k, item.checked ? 2 : 1);
  }
  for (const [id, d] of Object.entries(saved.drafts ?? {})) {
    if (d.w?.trim() || d.a?.some((x) => x != null)) importLesson(id, 1);
  }
  return map;
}

export function markNodeProgress(key: string, level: 1 | 2) {
  try {
    localStorage.setItem(`${PROGRESS_PREFIX}${level}/${key}`, "1");
  } catch {
    // ignore
  }
}

export function readTrackRounds(track: number): TrackRoundsDB {
  try {
    const raw = localStorage.getItem(`${MOCK_ROUND_PREFIX}${track}`);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.sets) && parsed.retries) {
      return parsed as TrackRoundsDB;
    }
  } catch {
    // ignore
  }
  return { sets: [], retries: {}, selections: {} };
}

export function writeTrackRounds(track: number, db: TrackRoundsDB) {
  try {
    localStorage.setItem(`${MOCK_ROUND_PREFIX}${track}`, JSON.stringify(db));
  } catch {
    // ignore
  }
}

export function computeWrongQuestions(db: TrackRoundsDB): Map<string, { id: string; last: MockRoundAnswer; setRef: string }> {
  const records = new Map<string, { id: string; last: MockRoundAnswer; setRef: string }>();
  for (const s of db.sets) {
    const failedWhole =
      s.answers.length === 3 &&
      s.answers.every((a) => Number.isFinite(a.score)) &&
      s.answers.reduce((sum, a) => sum + (a.score ?? 0), 0) < 180;
    for (const a of s.answers) {
      if (!failedWhole && !(Number.isFinite(a.score) && (a.score ?? 100) < 60)) continue;
      records.set(a.qid, { id: a.qid, last: a, setRef: s.id });
    }
  }
  for (const [qid, sel] of Object.entries(db.selections ?? {})) {
    if (!sel.keep) {
      records.delete(qid);
      continue;
    }
    const set = db.sets.find((s) => s.id === sel.set);
    const ans = sel.set === "retry" ? db.retries[qid]?.at(-1) : set?.answers.find((a) => a.qid === qid);
    if (ans) records.set(qid, { id: qid, last: ans, setRef: sel.set });
  }
  return records;
}

// ============================================================================
// Adaptive Probe, FSRS-Inspired Spaced Repetition & Real-Resume STAR Matcher
// ============================================================================
export function generateAdaptiveProbe(q: MockQuestion, answer: string, angle: "case" | "evidence" | "risk"): string {
  const firstSentence = (answer.split(/[。！？\n]/).find((v) => v.trim()) || answer).trim();
  const excerpt = firstSentence.length > 62 ? `${firstSentence.slice(0, 62)}…` : firstSentence;
  const bridgeMap = {
    case: "请结合你刚才的做法，回应本题的追加条件。",
    evidence: "请先指出上句判断依赖的一条记录、数据或材料，再回应追问。",
    risk: "请先说明什么情况会使上句做法失效，再回应追问。",
  };
  let bridgeText = bridgeMap[angle] || bridgeMap.case;
  if (angle === "case") {
    if (/一定|肯定|全部归|必然|绝对/.test(answer)) {
      bridgeText = "你给出了很强的判断。请说明哪条反例或新证据会改变它，再处理追加条件。";
    } else if (/\d/.test(answer)) {
      bridgeText = "你用了数字。请说明其中一个数字的单位、口径或依据，再处理追加条件。";
    } else if (/加强沟通|提高效率|优化流程|加强管理|持续关注/.test(answer)) {
      bridgeText = "请把这条做法落实到一个负责人、一个动作和一个验收条件，再处理追加情况。";
    } else if (/核实|核查|核对|验证|对账/.test(answer)) {
      bridgeText = "如果你要核对的两份记录互相矛盾，先信哪一份，为什么？请据此处理本题追问。";
    }
  }
  return `你刚才说「${excerpt}」。${bridgeText} ${q.probe}`;
}

export function buildAIInterviewerPrompt(
  tracks: string[],
  q: MockQuestion,
  answer: string,
  angle: "case" | "evidence" | "risk",
  follow: string,
  linkedStory?: Story,
): string {
  const lines = [
    "请充当我的 2028 届秋招中文模拟面试官（严格、专业、追问具体口径与边界），一次只问一题并等待我的回答。请引用我的原话检验证据，重点追问我没说清的业务判断，最后按复盘要点逐项给评分与改写建议。",
    `岗位方向：${tracks[q.track]} · ${q.topic}`,
    `情景问题：${q.prompt}`,
    `面经参考来源：${q.source[0]} (${q.source[1]})`,
    `我的第一轮回答：${answer || "（尚未填写）"}`,
    `第一次追问：${generateAdaptiveProbe(q, answer || "暂无", angle)}`,
    `我的追问补充：${follow || "（尚未填写）"}`,
    `本题采分要点：${q.rubric.join("；")}`,
  ];
  if (linkedStory) {
    lines.push(
      `可结合的本人真实简历经历（请顺带检查我能否自然迁移该经历而不编造）：【${linkedStory.company} · ${linkedStory.title}】${linkedStory.action} 成果：${linkedStory.safeResult}`,
    );
  }
  return lines.join("\n");
}

export const FSRS_INTERVAL_DAYS: Record<1 | 2 | 3 | 4, { days: number; label: string; hint: string }> = {
  1: { days: 1, label: "重来 · 1天后", hint: "卡壳或漏掉核心采分点" },
  2: { days: 3, label: "巩固 · 3天后", hint: "能答框架但口径/边界不稳" },
  3: { days: 7, label: "熟练 · 7天后", hint: "要点完整，能接住追问" },
  4: { days: 14, label: "掌握 · 14天后", hint: "能结合本人实习STAR秒答" },
};

export function computeReviewSchedule(
  bundle: HydratedStudyBundle,
  book: InterviewBookState,
  saved: StudySavedState,
  now = Date.now(),
) {
  const history = new Map<string, { time: number; missing: number }[]>();
  const add = (id: string, a: { time: number; ticks?: boolean[] }) => {
    const q = bundle.bankMap[id];
    if (!q || !Number.isFinite(a.time) || !Array.isArray(a.ticks)) return;
    const missing = q.rubric.length - q.rubric.filter((_, i) => a.ticks?.[i]).length;
    const arr = history.get(id) ?? [];
    arr.push({ time: a.time, missing });
    history.set(id, arr);
  };

  for (const a of book.logs) add(a.id, a);
  for (const t of bundle.trackOrder) {
    const db = readTrackRounds(t);
    for (const set of db.sets) for (const a of set.answers) add(a.qid, a);
    for (const rows of Object.values(db.retries)) for (const a of rows) add(a.qid, a);
  }

  const due: { id: string; at: number; missing: number; fsrsGrade?: 1 | 2 | 3 | 4 }[] = [];
  const topics = new Map<string, { track: number; topic: string; missing: number; questions: number }>();

  const allIds = new Set<string>([...history.keys(), ...Object.keys(saved.fsrsGrades ?? {})]);
  for (const id of allIds) {
    const q = bundle.bankMap[id];
    if (!q) continue;
    const attempts = (history.get(id) ?? []).sort((a, b) => a.time - b.time);
    const fsrs = saved.fsrsGrades?.[id];
    let readyTime = Infinity;
    let lastMissing = 0;

    if (fsrs) {
      readyTime = fsrs.dueAt;
      lastMissing = attempts.at(-1)?.missing ?? (fsrs.grade <= 2 ? 1 : 0);
    } else if (attempts.length) {
      let streak = 0;
      for (const a of attempts) streak = a.missing ? 0 : streak + 1;
      const last = attempts.at(-1)!;
      lastMissing = last.missing;
      const days = streak >= 2 ? 7 : streak === 1 ? 3 : 1;
      const ready = new Date(last.time);
      ready.setHours(0, 0, 0, 0);
      ready.setDate(ready.getDate() + days);
      readyTime = ready.getTime();
    }

    if (readyTime <= now) {
      due.push({ id, at: readyTime, missing: lastMissing, fsrsGrade: fsrs?.grade });
    }
    if (lastMissing > 0) {
      const key = `${q.track}/${q.topic}`;
      const group = topics.get(key) ?? { track: q.track, topic: q.topic, missing: 0, questions: 0 };
      group.missing += lastMissing;
      group.questions += 1;
      topics.set(key, group);
    }
  }

  due.sort((a, b) => b.missing - a.missing || a.at - b.at);
  const weak = [...topics.values()].sort((a, b) => b.missing - a.missing || b.questions - a.questions).slice(0, 4);
  return { due, weak };
}

export function pickRandomRoundQuestions(bundle: HydratedStudyBundle, track: number, preferredTopics: string[] = []): string[] {
  const pool = [...(bundle.bankByTrack[track] ?? [])];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const topic of preferredTopics) {
    const candidates = pool.filter((q) => q.topic === topic);
    if (!candidates.length || seen.has(topic) || result.length === 3) continue;
    result.push(candidates[Math.floor(Math.random() * candidates.length)].id);
    seen.add(topic);
  }
  for (let i = pool.length - 1; i >= 0 && result.length < 3; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    const q = pool[i];
    if (seen.has(q.topic)) continue;
    seen.add(q.topic);
    result.push(q.id);
  }
  return result;
}

/**
 * Matches any Scenario Study Room track/topic/question to Lu Kun's real internship STAR stories
 * so that theoretical drills connect directly to real resume ammunition!
 */
export function matchResumeStoriesForStudy(
  allStories: Story[],
  track: number,
  topicText: string,
  extraPrompt = "",
): Story[] {
  const combined = `${topicText} ${extraPrompt}`.toLowerCase();
  const trackRoleWeight = (story: Story) => {
    if (track === 3) return /aumovio/i.test(story.company) ? 6 : story.roles[0] === "pm" ? 4 : 1;
    if (track === 0) return /适趣|一知|appen/i.test(story.company) ? 5 : 2;
    if (track === 2) return /appen|一知/i.test(story.company) ? 5 : 2;
    if (track === 4) return /aumovio|一知|appen/i.test(story.company) ? 4 : 2;
    return 2;
  };

  const keywordPairs: [RegExp, RegExp][] = [
    [/齐套|缺料|物料|bom|供应商|报价|采购|库存|排产|交期/, /pcn|ltb|物料|供应链|里程碑|样件/i],
    [/试产|样件|导入|里程碑|节点|质量|良率/, /w-hud|里程碑|样件|跨职能/i],
    [/漏斗|转化|埋点|支付|留存|sql|对账|连接|粒度|口径/, /sql|指标体系|多平台|核对|主键/i],
    [/实验|促销|发券|因果|波动|异常|归因|退款/, /a\/b|置信区间|异常|实验/i],
    [/看板|大屏|验收|poc|访谈|客户|故障|工单|预警/, /survey pool|可视化|飞书|sop|多格式/i],
    [/交接|冲突|批评|投诉|坏消息|优先级|协同|沟通/, /矩阵|sop|跨部门|预警|核对/i],
  ];

  return allStories
    .map((story) => {
      let score = trackRoleWeight(story);
      const storyText = `${story.title} ${story.tags.join(" ")} ${story.action} ${story.situation}`.toLowerCase();
      for (const tag of story.tags) {
        if (combined.includes(tag.toLowerCase())) score += 4;
      }
      for (const [qPat, sPat] of keywordPairs) {
        if (qPat.test(combined) && sPat.test(storyText)) score += 5;
      }
      if (story.studyLinks?.some((l) => l.track === track && (l.topic && combined.includes(l.topic.toLowerCase())))) {
        score += 6;
      }
      return { story, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.story);
}

const RESOURCE_TYPES: [string, RegExp][] = [
  ["面经与经验复盘", /面经|复盘|经验|回忆题/],
  ["课程与讲义", /课程|讲义|教程/],
  ["练习、工具与数据", /练习|数据集|沙盘|工具|题库/],
  ["行业与考情观察", /报道|报告|观察|行业/],
  ["公告与官方文档", /公告|大纲|官方|手册|指南|文档/],
  ["书籍与专栏", /图书|书籍|专栏/],
  ["岗位与招录条件", /岗位|招聘|招录|专业条件/],
];

export function classifyResourceType(r: StudyResource): string {
  return RESOURCE_TYPES.find(([, pat]) => pat.test(r.k))?.[0] ?? "公告与官方文档";
}

export function getResourceTypeList(): string[] {
  return RESOURCE_TYPES.map(([label]) => label);
}

export function extractResourceTags(r: StudyResource): string[] {
  const fields = `${r.k} ${r.t} ${r.d}`;
  return (
    [
      ["免费", /免费/],
      ["校招", /校招|校园招聘/],
      ["社招", /社招|社会招聘/],
    ] as [string, RegExp][]
  )
    .filter(([, pat]) => pat.test(fields))
    .map(([tag]) => tag);
}
