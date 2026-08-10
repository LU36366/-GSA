import mammoth from "mammoth";

export type ImportedInternship = {
  id: string;
  company: string;
  role: string;
  period: string;
  files: string[];
  bullets: string[];
  tags: string[];
  confidence: "高" | "中" | "待确认";
  included: boolean;
};

type ParsedFile = {
  name: string;
  path: string;
  text: string;
  parsed: boolean;
};

const companyAliases = [
  { company: "AUMOVIO（Continental）", pattern: /aumovio|continental|大陆集团|w-hud|mqb@cea/i },
  { company: "北京智乐活科技有限公司（适趣AI中文）", pattern: /适趣|智乐活|shiqu|ai中文/i },
  { company: "一知智能", pattern: /一知智能|一知|yizhi/i },
];

const tagRules = [
  { tag: "项目管理", pattern: /项目|里程碑|tracking|计划|交付|风险台账/i },
  { tag: "数据运营", pattern: /数据运营|指标|转化|订单|报表|异常|归因/i },
  { tag: "业务运营", pattern: /业务运营|经营|合同|客户|绩效|应收|sop/i },
  { tag: "Python", pattern: /python|pandas|numpy|scipy/i },
  { tag: "SQL", pattern: /\bsql\b|select|join|group by/i },
  { tag: "A/B实验", pattern: /a\/b|ab实验|实验组|对照组|显著性/i },
  { tag: "供应链", pattern: /供应链|pcn|ltb|库存|物料|采购|oes/i },
  { tag: "流程治理", pattern: /sop|流程|标准化|工单|审计|合规/i },
];

const readableTextExtensions = new Set([
  "md",
  "txt",
  "csv",
  "json",
  "yaml",
  "yml",
  "tex",
  "sql",
  "log",
]);

function extension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

async function readPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 80); pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ");
    pages.push(pageText);
  }

  return pages.join("\n");
}

async function parseFile(file: File): Promise<ParsedFile> {
  const ext = extension(file.name);
  const path = file.webkitRelativePath || file.name;

  try {
    if (readableTextExtensions.has(ext)) {
      return { name: file.name, path, text: await file.text(), parsed: true };
    }
    if (ext === "docx") {
      const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return { name: file.name, path, text: result.value, parsed: true };
    }
    if (ext === "pdf") {
      return { name: file.name, path, text: await readPdf(file), parsed: true };
    }
  } catch {
    return { name: file.name, path, text: "", parsed: false };
  }

  return { name: file.name, path, text: "", parsed: false };
}

function folderCandidate(path: string) {
  const parts = path.split(/[\\/]/).filter(Boolean);
  if (parts.length <= 1) return "";
  const folders = parts.slice(0, -1).filter((part) => !/^(实习|实习资料|资料|文件|总结|documents?|files?)$/i.test(part));
  return folders.length > 1 ? folders[1] : folders[0] ?? "";
}

function inferCompany(file: ParsedFile) {
  const combined = `${file.path}\n${file.text.slice(0, 30000)}`;
  const alias = companyAliases.find((item) => item.pattern.test(combined));
  if (alias) return { company: alias.company, confidence: "高" as const };

  const folder = folderCandidate(file.path);
  if (folder) return { company: folder, confidence: "中" as const };

  return {
    company: file.name.replace(/\.[^.]+$/, "").replace(/[-_](实习|总结|报告).*$/i, "") || "待确认实习",
    confidence: "待确认" as const,
  };
}

function inferRole(text: string) {
  if (/pm intern|项目管理|项目经理|pmo|里程碑|risk log/i.test(text)) return "项目管理 / PMO";
  if (/数据运营|python|pandas|指标体系|订单|异常归因|a\/b/i.test(text)) return "数据运营";
  if (/业务运营|合同|绩效|应收|客户运营|经营分析/i.test(text)) return "业务运营";
  if (/产品运营|产品经理|需求分析|产品迭代/i.test(text)) return "产品 / 产品运营";
  return "岗位待确认";
}

function inferPeriod(text: string) {
  const range = text.match(/20\d{2}[.\-/年]\d{1,2}(?:月)?\s*(?:--|—|–|-|至|~)\s*(?:20\d{2}[.\-/年]\d{1,2}(?:月)?|至今)/);
  if (range) return range[0].replace(/\s+/g, "");
  const dates = [...text.matchAll(/20\d{2}[.\-/年]\d{1,2}(?:月)?/g)].map((match) => match[0]);
  return dates.length >= 2 ? `${dates[0]}—${dates[1]}` : dates[0] ?? "时间待确认";
}

function extractBullets(text: string) {
  const cleaned = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, "").replace(/[#|]/g, " ").trim())
    .filter((line) => line.length >= 18 && line.length <= 220);

  const actionPattern = /负责|参与|搭建|建立|编写|设计|推动|协同|优化|完成|识别|提升|降低|缩短|节省|分析|跟踪|核对|沉淀|统一|重构|实现|主导|交付|结果/i;
  const scored = cleaned
    .map((line, index) => ({
      line,
      score: (actionPattern.test(line) ? 3 : 0) + (/\d|%|万|小时|分钟|客户|条/.test(line) ? 2 : 0) - index / 1000,
    }))
    .sort((a, b) => b.score - a.score);

  const unique: string[] = [];
  for (const item of scored) {
    if (!unique.some((line) => line.includes(item.line) || item.line.includes(line))) unique.push(item.line);
    if (unique.length === 4) break;
  }
  return unique;
}

export async function classifyInternshipFiles(files: File[]) {
  const parsed = await Promise.all(files.map(parseFile));
  const groups = new Map<string, ParsedFile[]>();

  for (const file of parsed) {
    const { company } = inferCompany(file);
    const bucket = groups.get(company) ?? [];
    bucket.push(file);
    groups.set(company, bucket);
  }

  return [...groups.entries()].map(([company, companyFiles], index): ImportedInternship => {
    const combinedText = companyFiles.map((file) => `${file.path}\n${file.text}`).join("\n");
    const confidenceLevels = companyFiles.map((file) => inferCompany(file).confidence);
    const confidence = confidenceLevels.includes("高")
      ? "高"
      : confidenceLevels.includes("中")
        ? "中"
        : "待确认";
    const tags = tagRules.filter((rule) => rule.pattern.test(combinedText)).map((rule) => rule.tag);
    const bullets = extractBullets(combinedText);

    return {
      id: `imported-${Date.now()}-${index}`,
      company,
      role: inferRole(combinedText),
      period: inferPeriod(combinedText),
      files: companyFiles.map((file) => file.path),
      bullets: bullets.length ? bullets : ["暂未从文档中提取到完整成果句，请人工补充职责、动作与结果。"],
      tags: tags.length ? tags : ["待人工标注"],
      confidence,
      included: true,
    };
  });
}
