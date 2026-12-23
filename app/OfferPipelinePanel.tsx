import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { roleProfiles, type RoleId } from "./data";
import {
  AUTUMN_2028_TIMELINE,
  PIPELINE_STAGES,
  type OfferApplication,
  type PipelineStage,
  type RecruitmentBatch,
} from "./offer-pipeline-storage";

type Props = {
  applications: OfferApplication[];
  onChangeApplications: (next: OfferApplication[]) => void;
  onTailorForJob: (role: RoleId, companyRoleHint: string) => void;
  onPracticeForTrack: (role: RoleId) => void;
  onBrowseMarket: () => void;
};

export function OfferPipelinePanel({
  applications,
  onChangeApplications,
  onTailorForJob,
  onPracticeForTrack,
  onBrowseMarket,
}: Props) {
  const [batchFilter, setBatchFilter] = useState<RecruitmentBatch | "all">("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCompany, setNewCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newCity, setNewCity] = useState("上海");
  const [newBatch, setNewBatch] = useState<RecruitmentBatch>("28届秋招提前批");
  const [newTrack, setNewTrack] = useState<RoleId>("pm");
  const [newPriority, setNewPriority] = useState<"P0" | "P1" | "P2">("P0");
  const [newStage, setNewStage] = useState<PipelineStage>("wishlist");
  const [newNextAction, setNewNextAction] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => applications.filter((a) => batchFilter === "all" || a.batch === batchFilter),
    [applications, batchFilter],
  );

  const stats = useMemo(() => {
    const total = applications.length;
    const appliedOrBeyond = applications.filter((a) => a.stage !== "wishlist").length;
    const interviewing = applications.filter((a) => a.stage === "assessment" || a.stage === "interview").length;
    const offers = applications.filter((a) => a.stage === "offer").length;
    return { total, appliedOrBeyond, interviewing, offers };
  }, [applications]);

  function addApplication() {
    if (!newCompany.trim() || !newRole.trim()) return;
    const item: OfferApplication = {
      id: `APP-${crypto.randomUUID()}`,
      company: newCompany.trim(),
      role: newRole.trim(),
      city: newCity.trim() || "待定",
      batch: newBatch,
      track: newTrack,
      priority: newPriority,
      stage: newStage,
      resumeVersion: `${roleProfiles[newTrack].name} 定制一页版`,
      nextAction: newNextAction.trim() || "结合 JD 调整首段 STAR 并完成 1 场同方向模拟面试",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onChangeApplications([item, ...applications]);
    setNewCompany("");
    setNewRole("");
    setNewNextAction("");
    setShowAddForm(false);
  }

  function moveStage(id: string, delta: -1 | 1) {
    const order = PIPELINE_STAGES.map((s) => s.id);
    onChangeApplications(
      applications.map((item) => {
        if (item.id !== id) return item;
        const idx = order.indexOf(item.stage);
        const nextIdx = Math.min(order.length - 1, Math.max(0, idx + delta));
        return {
          ...item,
          stage: order[nextIdx],
          updatedAt: new Date().toISOString().slice(0, 10),
        };
      }),
    );
  }

  function updateField(id: string, field: keyof OfferApplication, value: string) {
    onChangeApplications(
      applications.map((item) =>
        item.id === id
          ? { ...item, [field]: value, updatedAt: new Date().toISOString().slice(0, 10) }
          : item,
      ),
    );
  }

  function removeApplication(id: string) {
    onChangeApplications(applications.filter((item) => item.id !== id));
  }

  function exportPipeline() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), applications }, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lk-2028-offer-pipeline.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importPipeline(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { applications?: OfferApplication[] };
      if (Array.isArray(parsed.applications)) {
        onChangeApplications(parsed.applications);
      }
    } catch {
      // ignore invalid file
    }
  }

  return (
    <section className="pipeline-section">
      {/* 28届秋招多 Offer 战略漏斗 Hero */}
      <div className="pipeline-hero">
        <div>
          <span className="step">2028 AUTUMN RECRUITMENT · MULTI-OFFER FUNNEL</span>
          <h2>28届秋招多 Offer 作战看板</h2>
          <p>
            目标不是“海投撞大运”，而是用 <strong>暑期转正留用保底 + 28届提前批抢跑 + 金九银十多赛道并行（汽车/硬件 PM × 互联网数据 × AI 产品 × 风控经营）</strong> 构建稳拿 3–5 个 Competing Offers 的确定性漏斗。
          </p>
        </div>
        <div className="pipeline-kpis">
          <div>
            <strong>{stats.total}</strong>
            <span>锁定目标池</span>
          </div>
          <div>
            <strong>{stats.appliedOrBeyond}</strong>
            <span>已投递推进</span>
          </div>
          <div>
            <strong>{stats.interviewing}</strong>
            <span>笔面攻坚中</span>
          </div>
          <div className="offer-highlight">
            <strong>{stats.offers}</strong>
            <span>Offer 意向 🎉</span>
          </div>
        </div>
      </div>

      {/* 28届四阶段节奏路线图 */}
      <div className="timeline-strip">
        {AUTUMN_2028_TIMELINE.map((t) => (
          <article className="timeline-card" key={t.phase}>
            <span>{t.phase}</span>
            <h3>{t.title}</h3>
            <p>{t.focus}</p>
            <small>{t.target}</small>
          </article>
        ))}
      </div>

      {/* Toolbar */}
      <div className="pipeline-toolbar">
        <div className="pipeline-batch-pills">
          {(["all", "27日常/暑期实习", "28届秋招提前批", "28届正式秋招", "28届春招/公考保底"] as const).map((b) => (
            <button
              key={b}
              type="button"
              className={batchFilter === b ? "active" : ""}
              onClick={() => setBatchFilter(b)}
            >
              {b === "all" ? `全部批次 (${applications.length})` : b}
            </button>
          ))}
        </div>
        <div className="pipeline-actions">
          <button type="button" className="pipe-btn-ghost" onClick={onBrowseMarket}>
            从 195 精选岗位池选岗 +
          </button>
          <button type="button" className="pipe-btn-primary" onClick={() => setShowAddForm((v) => !v)}>
            {showAddForm ? "收起新建" : "+ 手动新增投递目标"}
          </button>
          <input ref={importRef} type="file" accept=".json" className="visually-hidden" onChange={importPipeline} />
          <button type="button" className="pipe-btn-ghost" onClick={() => importRef.current?.click()}>
            导入
          </button>
          <button type="button" className="pipe-btn-ghost" onClick={exportPipeline}>
            导出备份
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="pipeline-add-card">
          <h3>新增 28届秋招 / 27暑期投递目标</h3>
          <div className="pipeline-form-grid">
            <label>
              目标企业 *
              <input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="如：比亚迪 / 字节跳动 / 博世" />
            </label>
            <label>
              岗位名称 *
              <input value={newRole} onChange={(e) => setNewRole(e.target.value)} placeholder="如：研发项目管理 / 商业数据分析" />
            </label>
            <label>
              城市
              <input value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="如：上海 / 深圳 / 杭州" />
            </label>
            <label>
              招聘批次
              <select value={newBatch} onChange={(e) => setNewBatch(e.target.value as RecruitmentBatch)}>
                <option value="27日常/暑期实习">27日常/暑期实习</option>
                <option value="28届秋招提前批">28届秋招提前批</option>
                <option value="28届正式秋招">28届正式秋招</option>
                <option value="28届春招/公考保底">28届春招/公考保底</option>
              </select>
            </label>
            <label>
              对应简历赛道
              <select value={newTrack} onChange={(e) => setNewTrack(e.target.value as RoleId)}>
                <option value="pm">项目管理 / PMO / 供应链</option>
                <option value="data">数据运营 / 数据分析</option>
                <option value="ai">AI 应用 / 数据产品运营</option>
                <option value="risk">经营分析 / 风控策略</option>
              </select>
            </label>
            <label>
              优先级
              <select value={newPriority} onChange={(e) => setNewPriority(e.target.value as "P0" | "P1" | "P2")}>
                <option value="P0">P0 核心必拿</option>
                <option value="P1">P1 重点冲刺</option>
                <option value="P2">P2 练手保底</option>
              </select>
            </label>
            <label>
              当前阶段
              <select value={newStage} onChange={(e) => setNewStage(e.target.value as PipelineStage)}>
                {PIPELINE_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              下一步备战动作
              <input value={newNextAction} onChange={(e) => setNewNextAction(e.target.value)} placeholder="如：周四前交内推简历 + 练3道供应链齐套题" />
            </label>
          </div>
          <div className="pipeline-form-submit">
            <button type="button" className="pipe-btn-primary" onClick={addApplication}>
              确认加入作战看板 →
            </button>
          </div>
        </div>
      )}

      {/* 6-Stage Kanban Columns */}
      <div className="kanban-board">
        {PIPELINE_STAGES.map((stage) => {
          const items = filtered.filter((a) => a.stage === stage.id);
          return (
            <div className={`kanban-col stage-${stage.id}`} key={stage.id}>
              <header className="kanban-col-head">
                <div>
                  <span className="stage-badge" style={{ background: stage.accent }}>
                    {stage.badge}
                  </span>
                  <strong>{stage.label}</strong>
                </div>
                <b>{items.length}</b>
              </header>

              <div className="kanban-cards">
                {items.length === 0 ? (
                  <p className="kanban-empty">暂无岗位</p>
                ) : (
                  items.map((app) => {
                    const isEditing = editingId === app.id;
                    return (
                      <article className="kanban-card" key={app.id}>
                        <div className="kanban-card-top">
                          <span className={`prio-tag prio-${app.priority}`}>{app.priority}</span>
                          <span className="batch-tag">{app.batch}</span>
                          {app.fitScore && <em className="fit-pill">适配 {app.fitScore}</em>}
                        </div>

                        <h4>{app.company}</h4>
                        <p className="kanban-role">{app.role}</p>
                        <small className="kanban-meta">
                          {app.city} · {roleProfiles[app.track].short}
                        </small>

                        {app.nextAction && (
                          <div className="kanban-note">
                            <strong>下一步：</strong>
                            {app.nextAction}
                          </div>
                        )}
                        {app.packageNote && (
                          <div className="kanban-offer-pkg">
                            <strong>薪资/意向：</strong>
                            {app.packageNote}
                          </div>
                        )}
                        {app.debriefNote && (
                          <div className="kanban-debrief">
                            <strong>面经/复盘：</strong>
                            {app.debriefNote}
                          </div>
                        )}

                        {isEditing && (
                          <div className="kanban-inline-edit">
                            <label>
                              阶段流转
                              <select
                                value={app.stage}
                                onChange={(e) => updateField(app.id, "stage", e.target.value)}
                              >
                                {PIPELINE_STAGES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label>
                              下一步动作
                              <input
                                value={app.nextAction ?? ""}
                                onChange={(e) => updateField(app.id, "nextAction", e.target.value)}
                              />
                            </label>
                            <label>
                              面试真题复盘 / 卡点记录
                              <textarea
                                rows={2}
                                value={app.debriefNote ?? ""}
                                onChange={(e) => updateField(app.id, "debriefNote", e.target.value)}
                                placeholder="记录一面/二面被追问的细节……"
                              />
                            </label>
                            <label>
                              薪资总包 / Offer 对比备注
                              <input
                                value={app.packageNote ?? ""}
                                onChange={(e) => updateField(app.id, "packageNote", e.target.value)}
                                placeholder="如：月薪×16 + 房补 / 户口打分"
                              />
                            </label>
                          </div>
                        )}

                        <div className="kanban-links">
                          <button
                            type="button"
                            onClick={() => onTailorForJob(app.track, `${app.company} · ${app.role}`)}
                          >
                            定制简历
                          </button>
                          <button type="button" onClick={() => onPracticeForTrack(app.track)}>
                            模拟面试
                          </button>
                          {app.applyUrl && (
                            <a href={app.applyUrl} target="_blank" rel="noreferrer">
                              投递页 ↗
                            </a>
                          )}
                        </div>

                        <div className="kanban-footer">
                          <button
                            type="button"
                            onClick={() => moveStage(app.id, -1)}
                            disabled={app.stage === "wishlist"}
                            title="退回上一阶段"
                          >
                            ←
                          </button>
                          <button type="button" onClick={() => setEditingId(isEditing ? null : app.id)}>
                            {isEditing ? "完成" : "复盘/编辑"}
                          </button>
                          <button type="button" className="danger" onClick={() => removeApplication(app.id)}>
                            删除
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStage(app.id, 1)}
                            disabled={app.stage === "archived"}
                            title="推进至下一阶段"
                          >
                            推进 →
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
