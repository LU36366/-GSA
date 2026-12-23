import { useEffect, useMemo, useRef, useState } from "react";
import type { HydratedStudyBundle } from "./study-engine";

type Props = {
  bundle: HydratedStudyBundle;
  nodeStatuses: Map<string, 0 | 1 | 2>;
  initialTrack?: number | null;
  onOpenConcept: (conceptKey: string) => void;
  onOpenWorkshop: (workshopKey: string) => void;
  onOpenTopic: (track: number, topic: string) => void;
};

const GRAPH_COLORS = ["#205fa2", "#7d6438", "#8d5b4c", "#153d31", "#6b5488"];

function wrapLabel(label: string, maxUnits: number): string[] {
  const lines: string[] = [];
  let line = "";
  let size = 0;
  for (const c of label) {
    const unit = /[\u0000-\u00ff]/.test(c) ? 0.57 : 1;
    if (line && size + unit > maxUnits) {
      lines.push(line.trim());
      line = "";
      size = 0;
    }
    line += c;
    size += unit;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export function KnowledgeGraph({
  bundle,
  nodeStatuses,
  initialTrack = null,
  onOpenConcept,
  onOpenWorkshop,
  onOpenTopic,
}: Props) {
  const [track, setTrack] = useState<number | null>(initialTrack);
  const [chapter, setChapter] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [directoryMode, setDirectoryMode] = useState(false);
  const [width, setWidth] = useState(820);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 120) setWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [directoryMode]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const terms = q.split(/\s+/);
    const matchesAll = (text: string) => terms.every((t) => text.toLowerCase().includes(t));

    const concepts = [...bundle.courseNodes.values()]
      .filter((n) => matchesAll(`${n.name} ${n.topic} ${bundle.tracks[n.track]} ${bundle.courseTrees[n.track][n.chapter].name}`))
      .slice(0, 18);

    const workshops = bundle.workshops
      .filter((w) => matchesAll(`${w.title} ${w.brief} ${w.output} ${bundle.tracks[w.track]}`))
      .slice(0, 8);

    const seenTopics = new Set<string>();
    const topics: { track: number; topic: string }[] = [];
    for (const list of bundle.bankByTrack) {
      for (const item of list) {
        const k = `${item.track}/${item.topic}`;
        if (!seenTopics.has(k) && matchesAll(`${item.topic} ${bundle.tracks[item.track]}`)) {
          seenTopics.add(k);
          topics.push({ track: item.track, topic: item.topic });
        }
      }
    }

    return { concepts, workshops, topics: topics.slice(0, 12) };
  }, [query, bundle]);

  const small = width < 620;
  const narrow = width < 430;
  const height =
    chapter === null || track === null
      ? small
        ? 400
        : 440
      : Math.max(small ? 380 : 370, Math.ceil(bundle.courseTrees[track][chapter].nodes.length / 2) * (small ? 76 : 68) + 100);

  const graphScene = useMemo(() => {
    const links: { x1: number; y1: number; x2: number; y2: number; stroke: string; minor?: boolean }[] = [];
    const satellites: { cx: number; cy: number; r: number; fill: string; conceptKey?: string; label?: string }[] = [];
    const nodes: {
      id: string;
      x: number;
      y: number;
      r: number;
      title: string;
      color: string;
      wrap: number;
      fontSize: number;
      status?: 0 | 1 | 2;
      onClick?: () => void;
    }[] = [];

    const addCluster = (
      x: number,
      y: number,
      t: number,
      spread: number,
      leafNodes: { key: string; name: string }[] | null,
      chapterOnly = false,
    ) => {
      const chs = chapterOnly && leafNodes ? [leafNodes] : bundle.courseTrees[t].map((c) => c.nodes);
      const col = GRAPH_COLORS[t % GRAPH_COLORS.length];
      chs.forEach((cNodes, index) => {
        const angle = -Math.PI / 2 + (chapterOnly ? 0 : (index * 2 * Math.PI) / chs.length);
        const cx = chapterOnly ? x : x + Math.cos(angle) * spread * 0.58;
        const cy = chapterOnly ? y : y + Math.sin(angle) * spread * 0.58;
        if (!chapterOnly) {
          links.push({ x1: x, y1: y, x2: cx, y2: cy, stroke: col, minor: true });
          satellites.push({ cx, cy, r: 3, fill: col });
        }
        cNodes.forEach((n, i) => {
          const phi = chapterOnly
            ? (i / (cNodes.length || 1)) * 2 * Math.PI - Math.PI / 2
            : angle + (i - (cNodes.length - 1) / 2) * Math.min(0.38, 2.5 / Math.max(1, cNodes.length - 1));
          const radius = (chapterOnly ? 0.64 : 0.42) * spread * (1 + (i % 3) * 0.12);
          const ex = cx + Math.cos(phi) * radius;
          const ey = cy + Math.sin(phi) * radius;
          links.push({ x1: cx, y1: cy, x2: ex, y2: ey, stroke: col, minor: true });
          satellites.push({
            cx: ex,
            cy: ey,
            r: (nodeStatuses.get(n.key) ?? 0) === 2 ? 3.2 : 2.1,
            fill: (nodeStatuses.get(n.key) ?? 0) === 2 ? "#1e7a52" : col,
            conceptKey: n.key,
            label: n.name,
          });
        });
      });
    };

    if (track === null || chapter === null) {
      const overview = track === null;
      const tx = width * 0.5;
      const ty = height * (small ? 0.47 : 0.48);
      const items = overview ? bundle.trackOrder : bundle.courseTrees[track].map((_, i) => i);

      items.forEach((val, i) => {
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / items.length;
        const x = tx + Math.cos(angle) * width * (small ? 0.316 : 0.325);
        const y = ty + Math.sin(angle) * height * 0.33;
        const tIdx = overview ? val : track;
        const dye = GRAPH_COLORS[tIdx % GRAPH_COLORS.length];
        const display = overview ? bundle.tracks[val] : bundle.courseTrees[track][val].name;

        links.push({ x1: tx, y1: ty, x2: x, y2: y, stroke: dye });
        addCluster(
          x,
          y,
          tIdx,
          Math.min(small ? 32 : 56, width * 0.092),
          overview ? null : bundle.courseTrees[track][val].nodes,
          !overview,
        );
        nodes.push({
          id: overview ? `t-${val}` : `c-${track}-${val}`,
          x,
          y,
          r: overview ? 9 : 7.5,
          title: display,
          color: dye,
          wrap: narrow ? 10 : small ? 11 : 16,
          fontSize: small ? 12 : 14,
          onClick: () => {
            if (overview) {
              setTrack(val);
              setChapter(null);
            } else {
              setChapter(val);
            }
          },
        });
      });

      nodes.push({
        id: "center",
        x: tx,
        y: ty,
        r: overview ? 14 : 11.5,
        title: overview ? "28秋招知识全景" : bundle.tracks[track],
        color: overview ? "#153d31" : GRAPH_COLORS[track % GRAPH_COLORS.length],
        wrap: small ? 7 : 15,
        fontSize: small ? 13 : 16,
        onClick: overview
          ? undefined
          : () => {
              setTrack(null);
              setChapter(null);
            },
      });
    } else {
      const ch = bundle.courseTrees[track][chapter];
      const n = ch.nodes.length;
      const tx = width * 0.5;
      const ty = small ? 32 : height * 0.45;
      const centerColor = GRAPH_COLORS[track % GRAPH_COLORS.length];

      ch.nodes.forEach((node, i) => {
        const left = i % 2 === 0;
        const row = Math.floor(i / 2);
        const sideTotal = left ? Math.ceil(n / 2) : Math.floor(n / 2);
        const progress = sideTotal === 1 ? 0.5 : row / (sideTotal - 1);
        const y = small ? 96 + row * 76 : 48 + progress * (height - 124);
        const x = small ? width * (left ? 0.26 : 0.74) : tx + (left ? -1 : 1) * width * (0.265 + 0.088 * Math.sin(Math.PI * progress));
        links.push({ x1: tx, y1: ty, x2: x, y2: y, stroke: centerColor });
        nodes.push({
          id: `node-${node.key}`,
          x,
          y,
          r: 6,
          title: node.name,
          color: centerColor,
          wrap: small ? Math.max(9, Math.floor((width * 0.41) / 12)) : Math.max(12, Math.floor((width * 0.28) / 14)),
          fontSize: small ? 12 : 13.5,
          status: nodeStatuses.get(node.key) ?? 0,
          onClick: () => onOpenConcept(node.key),
        });
      });

      nodes.push({
        id: "chapter-center",
        x: tx,
        y: ty,
        r: 10.5,
        title: ch.name,
        color: centerColor,
        wrap: small ? 24 : Math.floor((width * 0.24) / 16),
        fontSize: small ? 13 : 15.5,
        onClick: () => setChapter(null),
      });
    }

    return { links, satellites, nodes };
  }, [bundle, track, chapter, width, height, small, narrow, nodeStatuses, onOpenConcept]);

  return (
    <section className="sr-kg-card" aria-label="互动课程知识图谱">
      <div className="sr-kg-toolbar">
        <nav className="sr-kg-breadcrumb" aria-label="图谱层级路径">
          <button
            type="button"
            className={track === null ? "current" : ""}
            onClick={() => {
              setTrack(null);
              setChapter(null);
            }}
          >
            全景星图（5 赛道 · 115 节点）
          </button>
          {track !== null && (
            <>
              <span>/</span>
              <button
                type="button"
                className={chapter === null ? "current" : ""}
                onClick={() => setChapter(null)}
              >
                {bundle.tracks[track]}
              </button>
            </>
          )}
          {track !== null && chapter !== null && (
            <>
              <span>/</span>
              <strong className="current">{bundle.courseTrees[track][chapter].name}</strong>
            </>
          )}
        </nav>

        <div className="sr-kg-controls">
          <label className="sr-kg-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜知识点 / 实训 / 面试主题（如：齐套、埋点、SOP）"
            />
          </label>
          <button type="button" className="sr-ghost-btn" onClick={() => setDirectoryMode((v) => !v)}>
            {directoryMode ? "切回星图" : "树状索引"}
          </button>
        </div>
      </div>

      {searchResults && (
        <div className="sr-kg-search-panel">
          <div className="sr-kg-search-meta">
            找到 {searchResults.concepts.length + searchResults.workshops.length + searchResults.topics.length} 项关联内容
          </div>
          {searchResults.concepts.length > 0 && (
            <div className="sr-kg-search-group">
              <h4>核心知识点</h4>
              {searchResults.concepts.map((n) => (
                <button
                  key={n.key}
                  type="button"
                  onClick={() => {
                    setQuery("");
                    onOpenConcept(n.key);
                  }}
                >
                  <span>{n.name}</span>
                  <small>{bundle.tracks[n.track]} · {(nodeStatuses.get(n.key) ?? 0) === 2 ? "已通关" : (nodeStatuses.get(n.key) ?? 0) === 1 ? "已读" : "未学"}</small>
                </button>
              ))}
            </div>
          )}
          {searchResults.workshops.length > 0 && (
            <div className="sr-kg-search-group">
              <h4>业务实训</h4>
              {searchResults.workshops.map((w) => (
                <button
                  key={w.key}
                  type="button"
                  onClick={() => {
                    setQuery("");
                    onOpenWorkshop(w.key);
                  }}
                >
                  <span>{w.title}</span>
                  <small>{bundle.tracks[w.track]}</small>
                </button>
              ))}
            </div>
          )}
          {searchResults.topics.length > 0 && (
            <div className="sr-kg-search-group">
              <h4>模拟面试主题</h4>
              {searchResults.topics.map((t) => (
                <button
                  key={`${t.track}-${t.topic}`}
                  type="button"
                  onClick={() => {
                    setQuery("");
                    onOpenTopic(t.track, t.topic);
                  }}
                >
                  <span>{t.topic}</span>
                  <small>{bundle.tracks[t.track]}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {directoryMode ? (
        <div className="sr-kg-directory">
          {bundle.trackOrder.map((t) => (
            <details key={t} open={t === 3 || t === 0}>
              <summary>
                <strong>{bundle.tracks[t]}</strong>
                <small>{bundle.courseTrees[t].reduce((s, c) => s + c.nodes.length, 0)} 个知识点</small>
              </summary>
              <div className="sr-kg-dir-chapters">
                {bundle.courseTrees[t].map((ch, idx) => (
                  <div key={idx}>
                    <h5>{ch.name}</h5>
                    <ul>
                      {ch.nodes.map((n) => {
                        const st = nodeStatuses.get(n.key) ?? 0;
                        return (
                          <li key={n.key}>
                            <button type="button" onClick={() => onOpenConcept(n.key)}>
                              <span>{n.name}</span>
                              <em className={`st-${st}`}>{st === 2 ? "已练" : st === 1 ? "已读" : ""}</em>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      ) : (
        <div className="sr-kg-stage" ref={stageRef}>
          <svg
            className="sr-kg-svg"
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            height={height}
            role="group"
            aria-label="课程知识关系拓扑图"
          >
            <g aria-hidden="true">
              {graphScene.links.map((l, i) => (
                <line
                  key={i}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke={l.stroke}
                  strokeWidth={l.minor ? 1 : 1.5}
                  opacity={l.minor ? 0.28 : 0.48}
                />
              ))}
            </g>
            <g>
              {graphScene.satellites.map((s, i) =>
                s.conceptKey ? (
                  <g
                    key={i}
                    style={{ cursor: "pointer" }}
                    onClick={() => onOpenConcept(s.conceptKey!)}
                  >
                    <title>{s.label}</title>
                    <circle cx={s.cx} cy={s.cy} r={6} fill="transparent" />
                    <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={0.82} />
                  </g>
                ) : (
                  <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={0.72} />
                ),
              )}
            </g>
            <g>
              {graphScene.nodes.map((node) => {
                const lines = wrapLabel(node.title, Math.max(6, node.wrap));
                const textY = node.y + node.r + node.fontSize + 5;
                const isDone = node.status === 2;
                const isRead = node.status === 1;
                return (
                  <g
                    key={node.id}
                    className={node.onClick ? "sr-kg-node clickable" : "sr-kg-node"}
                    onClick={node.onClick}
                    tabIndex={node.onClick ? 0 : undefined}
                    role={node.onClick ? "button" : undefined}
                    onKeyDown={(e) => {
                      if (node.onClick && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        node.onClick();
                      }
                    }}
                  >
                    <title>{node.title}</title>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.r + 6}
                      fill={isDone ? "rgba(200, 239, 108, 0.35)" : "transparent"}
                      stroke={isDone ? "#235a47" : isRead ? "#d9822b" : node.color}
                      strokeOpacity={isDone ? 0.9 : isRead ? 0.7 : 0.25}
                      strokeWidth={isDone ? 2 : 1.2}
                    />
                    <circle cx={node.x} cy={node.y} r={node.r} fill={isDone ? "#153d31" : node.color} />
                    <circle
                      cx={node.x - node.r * 0.22}
                      cy={node.y - node.r * 0.22}
                      r={Math.max(1.2, node.r * 0.25)}
                      fill="#fffefa"
                      opacity={0.75}
                    />
                    <text
                      x={node.x}
                      y={textY}
                      textAnchor="middle"
                      className="sr-kg-label"
                      fontSize={node.fontSize}
                    >
                      {lines.map((row, idx) => (
                        <tspan key={idx} x={node.x} dy={idx ? node.fontSize + 3 : 0}>
                          {row}
                        </tspan>
                      ))}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      )}

      <div className="sr-kg-footer">
        <span>
          {track === null
            ? "点击任意赛道节点展开章节星丛，绿圈代表已完成实操练习。"
            : chapter === null
              ? "点击章节查看双翼知识点拓扑，点击中心节点返回全景。"
              : "点击任一知识点进入原理、示范解法与迁移实操。"}
        </span>
        <div className="sr-kg-legend">
          <span><i className="dot done" /> 已练通关</span>
          <span><i className="dot read" /> 已读概念</span>
          <span><i className="dot idle" /> 待探索</span>
        </div>
      </div>
    </section>
  );
}
