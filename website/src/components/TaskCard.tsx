import { lazy, Suspense, useId, useState, type FormEvent } from "react";
import { Pencil, CalendarClock, History, ChevronDown, Plus, Trash2, Archive, ArchiveRestore } from "lucide-react";
import {
  useTaskStore,
  latestStatus,
  todayStr,
  STATUS_OPTIONS,
  type Task,
  type TaskUpdate,
} from "@/store/tasks";
import { confirmDialog, showToast } from "@/store/ui";
import { stalenessOf, updatedAgoLabel, STALE_TONE, STALE_DOT } from "@/lib/staleness";
import { useDayTick } from "@/lib/useDayTick";
import StatusBadge from "./StatusBadge";
const TaskEditor = lazy(() => import("./TaskEditor"));
const TaskDatePicker = lazy(() => import("./TaskDatePicker"));

export default function TaskCard({ task }: { task: Task }) {
  const timelineId = useId();
  const progressFormId = useId();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(todayStr);
  const [status, setStatus] = useState("进行中");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);

  const addUpdate = useTaskStore((s) => s.addUpdate);
  const removeUpdate = useTaskStore((s) => s.removeUpdate);
  const softRemoveTask = useTaskStore((s) => s.softRemoveTask);
  const setArchived = useTaskStore((s) => s.setArchived);
  const cur = latestStatus(task);
  const timeline = [...task.updates].reverse();
  const now = useDayTick();
  const stale = stalenessOf(task, now);

  const toggleOpen = () => setOpen((v) => !v);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date) return;
    addUpdate(task.id, { date, status, note: note.trim() || undefined });
    setDate(todayStr());
    setStatus("进行中");
    setNote("");
    setAdding(false);
    showToast({ kind: "success", message: "已添加进展" });
  };

  const handleSoftRemove = async () => {
    const ok = await confirmDialog({
      title: `删除任务「${task.title}」？`,
      description: "删除后会归档到「归档」页面，可在「已删除」Tab 恢复或永久删除。",
      confirmText: "删除",
      cancelText: "取消",
      tone: "danger",
    });
    if (!ok) return;
    softRemoveTask(task.id);
  };

  const handleRemoveUpdate = async (update: TaskUpdate) => {
    const detail = update.note?.trim();
    const notePreview = detail && detail.length > 120 ? `${detail.slice(0, 120)}…` : detail;
    const ok = await confirmDialog({
      title: "删除这条进展？",
      description: [`${task.title} · ${update.date} · ${update.status}`, notePreview].filter(Boolean).join("\n"),
      confirmText: "删除进展",
      tone: "danger",
    });
    if (!ok) return;
    if (removeUpdate(task.id, update)) {
      showToast({ kind: "success", message: "已删除该条进展" });
    } else {
      showToast({ kind: "info", message: "这条进展已变动，请重新选择" });
    }
  };

  const assigneeText =
    task.assignees.length === 1
      ? task.assignees[0]
      : task.assignees.length > 2
      ? `${task.assignees.slice(0, 2).join("、")} 等 ${task.assignees.length} 人`
      : task.assignees.join("、");

  return (
    <article
      className={`rounded-xl bg-paper border px-3.5 py-3 transition-colors duration-200 hover:border-accent/30 hover:shadow-sm sm:px-4 sm:py-3.5 ${task.archived ? "border-dashed border-line-strong opacity-90" : "border-line"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-sm font-semibold leading-snug text-ink">
          <button type="button" onClick={toggleOpen} aria-expanded={open} aria-controls={open ? timelineId : undefined}
            className="text-left hover:text-accent-deep">
            {task.title}
          </button>
        </h3>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={cur} />
          {!task.archived && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="编辑任务"
              title="编辑"
              className="p-1 rounded-md text-muted hover:text-accent hover:bg-paper transition-colors"
            >
              <Pencil size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <CalendarClock size={13} className="text-accent" />
          {assigneeText}
        </span>
        <span className="flex items-center gap-1">
          <CalendarClock size={13} />
          创建 {task.createdAt}
        </span>
        <span className="flex items-center gap-1">
          <History size={13} />
          {task.updates.length} 次进展
        </span>
        {stale && (
          <span
            title={`上次更新：${stale.lastDate}`}
            className={`ml-auto inline-flex items-center gap-1.5 text-xs ${STALE_TONE[stale.level]}`}
          >
            {STALE_DOT[stale.level] && (
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${STALE_DOT[stale.level]}`}
              />
            )}
            {updatedAgoLabel(stale.days)}
          </span>
        )}
      </div>

      <div
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3"
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? timelineId : undefined}
          onClick={toggleOpen}
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-deep transition-colors"
        >
          <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          {open ? "收起进展" : "查看进展"}
        </button>
        {!task.archived && (
          <button
            type="button"
            aria-expanded={adding}
            aria-controls={adding ? progressFormId : undefined}
            onClick={() => setAdding((value) => !value)}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            <Plus size={14} />
            {adding ? "收起添加" : "添加进展"}
          </button>
        )}
        {task.archived ? (
          <button
            onClick={() => setArchived(task.id, false)}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-deep transition-colors"
          >
            <ArchiveRestore size={13} />
            恢复
          </button>
        ) : (
          <button
            onClick={() => setArchived(task.id, true)}
            className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-accent transition-colors"
          >
            <Archive size={13} />
            归档
          </button>
        )}
        <button
          onClick={handleSoftRemove}
          className="inline-flex items-center gap-1 text-xs text-faint hover:text-danger-ink transition-colors"
        >
          <Trash2 size={13} />
          删除任务
        </button>
      </div>

      {adding && !task.archived && (
        <Suspense fallback={<p role="status" className="mt-3 text-xs text-muted">正在加载进展表单…</p>}>
        <form id={progressFormId} onSubmit={submit}
            className="mt-3 rounded-xl border border-line bg-wash/50 p-3"
        >
          <div className="flex flex-wrap gap-2">
            <TaskDatePicker label="进展日期" value={date} onChange={setDate} className="min-h-9 text-xs" />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent/40">
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="备注（可选）" className="flex-1 min-w-[140px] rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink placeholder-faint outline-none focus:border-accent/40" />
            <button type="submit" className="rounded-lg bg-accent-solid px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-solid-deep transition-colors">保存</button>
          </div>
        </form>
        </Suspense>
      )}

      {open && (
        <div id={timelineId} className="mt-4 border-t border-line pt-3">
          {timeline.length === 0 && <p className="py-1 text-xs text-muted">暂无进展记录</p>}
          <div className="relative space-y-3 border-l border-line pl-4">
            {timeline.map((u, i) => (
              <div key={i} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted">{u.date}</span>
                  <StatusBadge status={u.status} />
                  {u.note && <span className="text-xs text-faint">（{u.note}）</span>}
                  {!task.archived && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveUpdate(u)}
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-danger-wash hover:text-danger-ink"
                      aria-label={`删除 ${u.date} 的${u.status}进展${u.note ? `（${u.note}）` : ""}`}
                    >
                      <Trash2 size={12} aria-hidden="true" /> 删除该条
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editing && (
        <Suspense fallback={<p role="status" className="mt-3 text-xs text-muted">正在加载任务编辑…</p>}>
          <TaskEditor task={task} onClose={() => setEditing(false)} />
        </Suspense>
      )}
    </article>
  );
}
