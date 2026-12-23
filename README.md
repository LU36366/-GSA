# LK · Offer OS · 2028 届秋招多 Offer 备战与简历工作台

将 **情景研习室（`scenario-study-room`）** 与 **个人经历知识库 & JD 定制工作台（`-GSA / Resume OS`）** 深度融合、重构并美化的 **2028 届秋招一体化作战系统**。100% 纯浏览器本地运行，零后端隐私外传，可直接部署至任意 GitHub Pages 路径。

---

## 一、六大核心工作区（Unified Architecture）

1. **`01 秋招总控台` (`#overview`)**
   - 汇聚四段实习 STAR 证据台账、情景研习室进度、四大秋招出击赛道（`项目管理/PMO/供应链` · `数据运营/分析` · `AI应用/数据产品` · `经营分析/风控策略`）与多 Offer 转化漏斗。
2. **`02 情景研习室` (`#learn`)**
   - **信息架构重组**：按 28 届秋招拿 Offer 投资回报率拆分为 **三大主攻高胜率赛道**（制造业 PM·供应链 / 互联网数据与 AI 运营 / 高情商跨部门协同）与 **两大拓展双保险赛道**（ToB 解决方案售前 / 2028 国考与统计调查队）。
   - **无损保留并升级全量题库**：5 大赛道、115 核心知识点、52 节情景课（2 选择 + 1 实作）、11 大四步业务交付实训（含多维数据切片与报告导出）、2,222 道高频情景模拟题、互动放射状 SVG 知识星图、124 项精选资源。
   - **新增简历证据锚点（Resume Evidence Anchor）**：学习任一概念或回答任意模拟面试题时，自动匹配并展示本人最贴合的真实实习 STAR 卡片与 30 秒口述骨架（`S1–S8`）及反追问防线。
   - **新增 `ts-fsrs` 风格四档间隔重复（1d 重来 / 3d 巩固 / 7d 熟练 / 14d 掌握）** + **60s 提纲 + 3m 口述倒计时与 WebRTC 本地录音回放自检**。
3. **`03 JD 定制与一页式简历工坊` (`#resume`)**
   - 支持单份 JD / 批量 100 份 JD 本地 OCR（`tesseract.js`）、PDF（`pdfjs-dist`）、DOCX（`mammoth`）解析评分。
   - **缺口一键跳研习室补强**：诊断出的「部分命中 / 面试重点防御」能力项，点击即可直达对应研习室知识点或业务实训。
   - **实时一页式 A4 秋招 ATS 简历预览与 PDF 导出**：严格保持 `教育背景` / `实习经历` / `项目经历` / `专业技能` 独立分栏（绝不混淆实习与项目），支持勾选上表条目、切换「强结果叙事（人工终检）」与「保守核验口径」，一键打印 A4 PDF 或导出 Markdown。
4. **`04 28届多 Offer 作战看板` (`#pipeline`)**
   - 覆盖 28 届秋招四阶段时间轴（27 暑期留用卡位 → 28 届提前批抢跑 → 金九银十多赛道收割 → 多 Offer 谈薪比选）与六列投递漏斗看板，支持记录每轮真题复盘与薪资包对比。
5. **`05 精选求职市场` (`#market`)**
   - 195 个定制岗位池（110 个人岗位族 + 35 校招名企梯度 + 50 BOSS 高胜率日常实习），每张岗位卡支持 **一键加入投递看板**。
6. **`06 经历库与文件中心` (`#archive`)**
   - 支持拖拽实习文件夹本地拆分归档、检索 4 段实习（AUMOVIO · 一知智能 · Appen · 适趣 AI）与 2 项独立项目经历，并下载 14 份全景报告、项目手册与 Overleaf LaTeX 简历源码包。

---

## 二、参考与融合的 GitHub 开源项目范式

- [`AmruthPillai/Reactive-Resume`](https://github.com/AmruthPillai/Reactive-Resume)（46.7k+ ★）：左控右显一页式 A4 简历实时排版预览与投递追踪一体化。
- [`srbhr/Resume-Matcher`](https://github.com/srbhr/Resume-Matcher)（29.6k+ ★）：本地隐私优先的确定性 JD 关键词覆盖度评分与缺口归因。
- [`kamranahmedse/developer-roadmap`](https://github.com/kamranahmedse/developer-roadmap)（310k+ ★）：角色优先的模块化学习路线图、节点掌握度状态与快速摸底免修。
- [`open-spaced-repetition/ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs)：现代 FSRS 四档间隔重复记忆排期机制。
- [`JOYCEQL/magic-resume`](https://github.com/JOYCEQL/magic-resume)：中文校招高信息密度一页式 ATS 简历规范。

---

## 三、本地运行与 GitHub Pages 部署

```bash
npm install

# 构建 GitHub Pages 静态产物（输出至 pages-dist/，采用相对路径 ./，兼容任意子路径部署）
npm run build:pages

# 本地预览生产静态站点
npx vite preview --config vite.pages.config.ts --port 4173
```

### 一键发布至 GitHub Pages
- **发布到 `-GSA` 仓库**：提交并推送至 `agent/resume-os` 或合并至 `main` 分支，内置 `.github/workflows/deploy-pages.yml` 会自动运行 `npm run build:pages` 并部署上线。
- **同步覆盖 `scenario-study-room` 仓库**：将构建生成的 `pages-dist/` 目录内容推送至 `scenario-study-room` 的 `main` 分支（原 `#learn`、`#concept/...`、`#interview` 等书签路由 100% 向下兼容，且旧版浏览器 `localStorage` 学习记录无缝继承）。
