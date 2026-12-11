import { useMemo, useState } from "react";
import { Archive as ArchiveIcon, CheckCheck, Trash2, RotateCcw } from "lucide-react";
import { useTaskStore, statusTone, latestStatus, type Task } from "@/store/tasks";
import { confirmDialog } from "@/store/ui";
import PageHeader from "@/components/PageHeader";

type TabKey = "all" | "completed" | "removed";

const TABS: { key: TabKey; label: string; predicate: (t: Task) => boolean }[] = [
  { key: "all", label: "全部", predicate: () => true },
  { key: "completed", label: "已完成", predicate: (t) => !t.removedAt && latestStatus(t).includes("完成") },
  { key: "removed", label: "已删除", predicate: (t) => Boolean(t.removedAt) },
];

export default function Archive() {
  const tasks = useTaskStore((s) => s.tasks);
  const archiveCompleted = useTaskStore((s) => s.archiveCompleted);
  const removeTask = useTaskStore((s) => s.removeTask);
  const setArchived = useTaskStore((s) => s.setArchived);

  const [tab, setTab] = useState<TabKey>("all");

  const archived = useMemo(() => tasks.filter((t) => t.archived), [tasks]);

  const current = useMemo(() => {
    const def = TABS.find((x) => x.key === tab)!;
    return archived.filter(def.predicate);
  }, [archived, tab]);

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((x) => [x.key, archived.filter(x.predicate).length])) as Record<TabKey, number>,
    [archived]
  );

  const doneActive = tasks.filter(
    (t) => !t.archived && statusTone(latestStatus(t)) === "green"
  ).length;

  const groups = useMemo(
    () =>
      Array.from(
        new Set(
          [...current]
            .sort((a, b) => (b.removedAt || "").localeCompare(a.removedAt || ""))
            .flatMap((t) => t.assignees)
        )
      ),
    [current]
  );

  const handlePermanentRemove = async (t: Task) => {
    const first = await confirmDialog({
      title: `永久删除「${t.title}」？`,
      description: "该操作不可撤销：任务数据将从仓库的 tasks.json 中彻底删除。",
      confirmText: "我了解了，继续",
      cancelText: "取消",
      tone: "danger",
    });
    if (!first) return;
    const second = await confirmDialog({
      title: "再次确认",
      description: `真的要永久删除「${t.title}」吗？此操作不可撤销。`,
      confirmText: "永久删除",
      cancelText: "取消",
      tone: "danger",
    });
    if (!second) return;
    removeTask(t.id);
  };

  const handleRestore = (t: Task) => {
    setArchived(t.id, false);
  };

  const tabCls = (active: boolean) => `chip ${active ? "chip-active" : "chip-idle"}`;

  return (
    <div className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
      <PageHeader
        title="归档"
        description={`已归档 ${archived.length} 项 · 删除任务会归档在此，可恢复或永久删除`}
      />

      <div className="mb-7 flex flex-wrap items-center gap-2 border-b border-line pb-4">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key} className={tabCls(tab === t.key)}>
            {t.label} <span className="ml-1 text-xs opacity-70">({counts[t.key]})</span>
          </button>
        ))}
        {/* 批量归档是破坏性操作：用次按钮，放在筛选行里而不是页头 */}
        {doneActive > 0 && (
          <button onClick={archiveCompleted} className="btn-secondary ml-auto !min-h-9 !px-3 !py-1.5 !text-sm">
            <CheckCheck size={15} />
            归档全部已完成（{doneActive}）
          </button>
        )}
      </div>

      {current.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted">
          <ArchiveIcon size={40} className="mb-4 opacity-20" />
          <p className="text-base">
            {tab === "removed" ? "暂无已删除任务" : tab === "completed" ? "暂无已完成归档" : "暂无归档任务"}
          </p>
          <p className="mt-1 text-sm text-faint">在任务卡片点「归档」收起任务，或点「删除」归档到此处</p>
        </div>
      ) : (
        <div className="space-y-10">
          {groups.map((name) => {
            const list = current.filter((t) => t.assignees.includes(name));
            if (list.length === 0) return null;
            return (
              <div key={name}>
                <div className="flex items-center gap-2 mb-4">
                  <h2 className="font-serif text-xl font-bold text-ink">{name}</h2>
                  <span className="rounded-full bg-wash px-2 py-0.5 text-xs text-muted">{list.length} 项</span>
                </div>
                <div className="space-y-2.5">
                  {list.map((t) => (
                    <div key={t.id} className="relative">
                      {t.removedAt && (
                        <div className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-danger-wash border border-danger-line px-2 py-0.5 text-xs text-danger-ink">
                          <Trash2 size={12} /> 已删除于 {t.removedAt}
                        </div>
                      )}
                      <div className="rounded-xl bg-paper border border-dashed border-line-strong px-4 py-3.5 opacity-90">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-serif text-base font-semibold leading-snug text-ink">{t.title}</h3>
                          <span className="rounded-md bg-wash px-2 py-0.5 text-xs text-muted whitespace-nowrap">
                            {latestStatus(t)}
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                          <span>创建 {t.createdAt}</span>
                          <span>{t.updates.length} 次进展</span>
                          {t.advisor && <span>导师：{t.advisor}</span>}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
                          <button
                            onClick={() => handleRestore(t)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-deep transition-colors"
                          >
                            <RotateCcw size={13} /> 恢复
                          </button>
                          <button
                            onClick={() => handlePermanentRemove(t)}
                            className="ml-auto inline-flex items-center gap-1 text-xs text-danger-ink hover:text-danger-ink transition-colors"
                          >
                            <Trash2 size={13} /> 永久删除
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
