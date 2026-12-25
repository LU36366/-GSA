import mammoth from "mammoth";

export type JDReadProgress = {
  fileName: string;
  percent: number;
  message: string;
};

export type JDFileText = {
  name: string;
  text: string;
  method: "文本提取" | "图片 OCR" | "扫描 PDF OCR";
};

type OCRWorker = {
  recognize: (image: File | HTMLCanvasElement) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
};

const imageExtensions = new Set(["png", "jpg", "jpeg", "webp", "bmp", "gif"]);
const textExtensions = new Set(["txt", "md", "csv", "json", "yaml", "yml", "tex"]);

function extension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function cleanOCRText(text: string) {
  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    .trim();
}

async function readPDF(
  file: File,
  getWorker: () => Promise<OCRWorker>,
  report: (percent: number, message: string) => void,
) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pageCount = Math.min(pdf.numPages, 20);
  const extracted: string[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    extracted.push(content.items.map((item) => ("str" in item ? item.str : "")).filter(Boolean).join(" "));
  }

  const selectableText = extracted.join("\n").trim();
  if (selectableText.replace(/\s/g, "").length >= 60) {
    report(100, `已提取 ${pageCount} 页 PDF 文本`);
    return { text: selectableText, method: "文本提取" as const };
  }

  const worker = await getWorker();
  const scannedPages: string[] = [];
  const ocrPageCount = Math.min(pageCount, 10);
  for (let pageNumber = 1; pageNumber <= ocrPageCount; pageNumber += 1) {
    report(Math.round(((pageNumber - 1) / ocrPageCount) * 100), `正在识别扫描 PDF 第 ${pageNumber}/${ocrPageCount} 页`);
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) continue;
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const result = await worker.recognize(canvas);
    scannedPages.push(cleanOCRText(result.data.text));
  }
  report(100, `已识别 ${ocrPageCount} 页扫描 PDF`);
  return { text: scannedPages.join("\n"), method: "扫描 PDF OCR" as const };
}

export async function readJDFiles(
  files: File[],
  onProgress?: (progress: JDReadProgress) => void,
): Promise<JDFileText[]> {
  let activeFile = "";
  let worker: OCRWorker | null = null;
  let ocrProgress = 0;

  const getWorker = async () => {
    if (worker) return worker;
    const { createWorker } = await import("tesseract.js");
    worker = await createWorker(["chi_sim", "eng"], undefined, {
      logger: (message) => {
        if (message.status === "recognizing text") {
          ocrProgress = Math.round(message.progress * 100);
          onProgress?.({ fileName: activeFile, percent: ocrProgress, message: "正在识别图片文字" });
        }
      },
    });
    return worker;
  };

  const results: JDFileText[] = [];
  try {
    for (const file of files) {
      activeFile = file.name;
      ocrProgress = 0;
      const ext = extension(file.name);
      onProgress?.({ fileName: file.name, percent: 0, message: "正在读取文件" });

      if (imageExtensions.has(ext) || file.type.startsWith("image/")) {
        const ocrWorker = await getWorker();
        const result = await ocrWorker.recognize(file);
        results.push({ name: file.name, text: cleanOCRText(result.data.text), method: "图片 OCR" });
      } else if (ext === "pdf") {
        const result = await readPDF(file, getWorker, (percent, message) => onProgress?.({ fileName: file.name, percent, message }));
        results.push({ name: file.name, ...result });
      } else if (ext === "docx") {
        const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        results.push({ name: file.name, text: result.value.trim(), method: "文本提取" });
      } else if (textExtensions.has(ext)) {
        results.push({ name: file.name, text: (await file.text()).trim(), method: "文本提取" });
      }

      onProgress?.({ fileName: file.name, percent: 100, message: "识别完成" });
    }
  } finally {
    if (worker) await worker.terminate();
  }

  return results.filter((result) => result.text.replace(/\s/g, "").length >= 20);
}

export const jdFileAccept = ".png,.jpg,.jpeg,.webp,.bmp,.gif,.pdf,.docx,.txt,.md,.csv,.json,.yaml,.yml,.tex,image/*";
