import { useEffect, useMemo, useState } from "react";
import {
  candidateProfile,
  projectExperiences,
  roleProfiles,
  type RoleId,
  type Story,
} from "./data";

type Props = {
  role: RoleId;
  recommendedStories: Story[];
  allStories: Story[];
  useStrongClaims: boolean;
  onToggleStrongClaims: (next: boolean) => void;
  targetJobHint?: string;
};

const HEADER_PREF_KEY = "lk-offer-os-resume-header-v1";

export function AtsResumePreview({
  role,
  recommendedStories,
  allStories,
  useStrongClaims,
  onToggleStrongClaims,
  targetJobHint,
}: Props) {
  const [targetTitle, setTargetTitle] = useState(
    targetJobHint || `${roleProfiles[role].name}（2028届校招 / 实习）`,
  );
  const [contactLine, setContactLine] = useState(candidateProfile.contactPlaceholder);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>(() =>
    recommendedStories.map((s) => s.id),
  );
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(["PROJ-001"]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HEADER_PREF_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { contactLine?: string };
        if (parsed.contactLine) setContactLine(parsed.contactLine);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setTargetTitle(targetJobHint || `${roleProfiles[role].name}（2028届校招 / 实习）`);
    setSelectedStoryIds(recommendedStories.map((s) => s.id));
    setSelectedProjectIds(role === "data" || role === "ai" ? ["PROJ-001", "PROJ-002"] : ["PROJ-001"]);
  }, [role, recommendedStories, targetJobHint]);

  function saveContact(next: string) {
    setContactLine(next);
    try {
      localStorage.setItem(HEADER_PREF_KEY, JSON.stringify({ contactLine: next }));
    } catch {
      // ignore
    }
  }

  function toggleStory(id: string) {
    setSelectedStoryIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleProject(id: string) {
    setSelectedProjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const groupedInternships = useMemo(() => {
    const active = allStories.filter((s) => selectedStoryIds.includes(s.id));
    const map = new Map<string, { company: string; role: string; period: string; items: Story[] }>();
    for (const s of active) {
      const existing = map.get(s.company);
      if (existing) existing.items.push(s);
      else map.set(s.company, { company: s.company, role: s.role, period: s.period, items: [s] });
    }
    return [...map.values()];
  }, [allStories, selectedStoryIds]);

  const activeProjects = useMemo(
    () => projectExperiences.filter((p) => selectedProjectIds.includes(p.id)),
    [selectedProjectIds],
  );

  const skillLines = candidateProfile.skillMatrix[role];

  function exportMarkdown() {
    const lines: string[] = [
      `# ${candidateProfile.name} ｜ 求职意向：${targetTitle}`,
      `${contactLine}`,
      "",
      "## 教育背景",
      ...candidateProfile.education.map((e) => `- **${e.school}** ｜ ${e.degree}（${e.period}）\n  ${e.detail}`),
      "",
      "## 实习经历",
      ...groupedInternships.flatMap((g) => [
        `### ${g.company} ｜ ${g.role}（${g.period}）`,
        ...g.items.map(
          (item) =>
            `- **${item.title}**：${item.situation}${item.action}${useStrongClaims ? item.result : item.safeResult}`,
        ),
      ]),
      "",
      "## 项目经历",
      ...activeProjects.flatMap((p) => [
        `### ${p.name} ｜ ${p.role}（${p.period}）`,
        ...(useStrongClaims ? p.bullets : p.safeBullets).map((b) => `- ${b}`),
      ]),
      "",
      "## 专业技能",
      ...skillLines.map((s) => `- ${s}`),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `鲁琨-2028届定制简历-${role}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printA4Resume() {
    document.body.classList.add("printing-a4-resume");
    const cleanup = () => document.body.classList.remove("printing-a4-resume");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 1200);
  }

  return (
    <div className="ats-builder-wrap">
      <div className="ats-builder-controls no-print">
        <div className="ats-control-header">
          <div>
            <span className="step">REACTIVE-RESUME × MAGIC-RESUME ENGINE</span>
            <h3>一页式秋招 ATS 定制简历预览</h3>
          </div>
          <div className="ats-export-btns">
            <button type="button" className="ats-btn-outline" onClick={exportMarkdown}>
              导出 Markdown ↓
            </button>
            <button type="button" className="ats-btn-primary" onClick={printA4Resume}>
              打印 / 导出 A4 PDF ↗
            </button>
          </div>
        </div>

        <div className="ats-field-row">
          <label>
            求职意向标题
            <input value={targetTitle} onChange={(e) => setTargetTitle(e.target.value)} />
          </label>
          <label>
            联系方式栏（仅保存在本地浏览器）
            <input value={contactLine} onChange={(e) => saveContact(e.target.value)} />
          </label>
        </div>

        <div className="ats-picker-grid">
          <div>
            <span className="ats-picker-label">勾选上表「实习经历」（严守真实任职边界 · 已选 {selectedStoryIds.length} 条）</span>
            <div className="ats-chip-selector">
              {allStories.map((s) => {
                const on = selectedStoryIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={on ? "on" : ""}
                    onClick={() => toggleStory(s.id)}
                  >
                    {on ? "✓ " : "+ "}
                    {s.company.split("·")[0].split("（")[0].trim()} · {s.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="ats-picker-label">勾选独立「项目经历」（与实习严格分栏）</span>
            <div className="ats-chip-selector">
              {projectExperiences.map((p) => {
                const on = selectedProjectIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={on ? "on" : ""}
                    onClick={() => toggleProject(p.id)}
                  >
                    {on ? "✓ " : "+ "}
                    {p.name.slice(0, 16)}…
                  </button>
                );
              })}
              <button
                type="button"
                className={useStrongClaims ? "claim-chip strong" : "claim-chip safe"}
                onClick={() => onToggleStrongClaims(!useStrongClaims)}
              >
                {useStrongClaims ? "当前：强结果口径（投前人工终检）" : "当前：保守已核验口径"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable 1-Page A4 Sheet */}
      <article className="a4-resume-sheet" aria-label="一页式定制简历预览">
        <header className="a4-header">
          <div>
            <h1>{candidateProfile.name}</h1>
            <p className="a4-intent">求职意向：{targetTitle}</p>
          </div>
          <div className="a4-contact">
            <p>{contactLine}</p>
            <p>{candidateProfile.positioning}</p>
          </div>
        </header>

        <section className="a4-section">
          <h2>教育背景</h2>
          {candidateProfile.education.map((edu) => (
            <div className="a4-edu-item" key={edu.school}>
              <div className="a4-row-head">
                <strong>{edu.school}</strong>
                <span>{edu.degree}</span>
                <em>{edu.period}</em>
              </div>
              <p>{edu.detail}</p>
            </div>
          ))}
        </section>

        <section className="a4-section">
          <h2>实习经历</h2>
          {groupedInternships.length === 0 ? (
            <p className="a4-empty">请在上方至少勾选 1 条实习经历。</p>
          ) : (
            groupedInternships.map((group) => (
              <div className="a4-exp-block" key={group.company}>
                <div className="a4-row-head">
                  <strong>{group.company}</strong>
                  <span>{group.role}</span>
                  <em>{group.period}</em>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <b>{item.title}：</b>
                      {item.situation}
                      {item.action}
                      {useStrongClaims ? item.result : item.safeResult}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        {activeProjects.length > 0 && (
          <section className="a4-section">
            <h2>项目经历</h2>
            {activeProjects.map((proj) => (
              <div className="a4-exp-block" key={proj.id}>
                <div className="a4-row-head">
                  <strong>{proj.name}</strong>
                  <span>{proj.role}</span>
                  <em>{proj.period}</em>
                </div>
                <ul>
                  {(useStrongClaims ? proj.bullets : proj.safeBullets).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        <section className="a4-section">
          <h2>专业技能与荣誉</h2>
          <ul className="a4-skills">
            {skillLines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
