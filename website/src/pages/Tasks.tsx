import { useEffect, useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Users, Plus, Archive, Download } from "lucide-react";
import { useTaskStore, latestStatus } from "@/store/tasks";
import TaskCard from "@/components/TaskCard";
import PageHeader from "@/components/PageHeader";
import { downloadText, timestamp, tasksToMarkdown } from "@/lib/download";

const STATUS_OPTIONS = ["全部", "进行中", "挂起", "已完成", "未开始"];

export default function Tasks() {
  const allTasks = useTaskStore((s) => s.tasks);
  const tasks = allTasks.filter((t) => !t.archived);
  const members = useTaskStore((s) => s.members);
  const advisor = useTaskStore((s) => s.advisor);
  const syncStatus = useTaskStore((s) => s.syncStatus);
  const pullNow = useTaskStore((s) => s.pullNow);
  const [params, setParams] = useSearchParams();
  const member = params.get("member") || "全部";
  const setMember = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "全部") next.delete("member");
    else next.set("member", value);
    setParams(next, { preventScrollReset: true });
  };
  const [statusFilter, setStatusFilter] = useState("全部");
  const [q, setQ] = useState("");

  // 进页面自动拉一次远端（首页之外直接进本页也能拿到最新任务）
  useEffect(() => {
    if (syncStatus === "idle") void pullNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    // 排除老师（role=teacher）：只让学生出现在成员筛选里
    const studentNames = members
      .filter((m) => m.role !== "teacher")
      .map((m) => m.name);
    const names = Array.from(new Set([...studentNames, ...tasks.flatMap((t) => t.assignees)]));
    return names.sort((a, b) => (a === "多人任务" ? 1 : b === "多人任务" ? -1 : 0));
  }, [tasks, members]);

  const memberChips = ["全部", ...groups];
  const query = q.trim().toLowerCase();
  const matchQ = (t: (typeof tasks)[number]) =>
    t.title.toLowerCase().includes(query) || t.assignees.some((name) => name.toLowerCase().includes(query));
  const visible = tasks.filter(
    (t) =>
      (member === "全部" || t.assignees.includes(member)) &&
      (statusFilter === "全部" || latestStatus(t) === statusFilter) &&
      matchQ(t)
  );

  const visibleMembers = member === "全部" ? groups : [member];

  const hasFilters = Boolean(q || member !== memberChips[0] || statusFilter !== STATUS_OPTIONS[0]);

  return (
    <div className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
      <PageHeader
        title="任务"
        description={`共 ${visible.length} 项任务 · 按成员分组查看进展`}
        actions={
          <>
            <button
              onClick={() =>
                downloadText(
                  `tasks-${timestamp()}.md`,
                  tasksToMarkdown({ advisor, members, tasks: allTasks })
                )
              }
              title="导出全部任务 + 成员为 Markdown（可直接阅读）"
              className="btn-secondary !px-3 !py-2"
            >
              <Download size={14} />
              导出
            </button>
            <Link to="/archive" className="btn-secondary !px-3 !py-2">
              <Archive size={15} />
              归档
            </Link>
            <Link to="/new" className="btn-primary">
              <Plus size={15} />
              新建任务
            </Link>
          </>
        }
      />

      <section aria-label="任务筛选" className="mb-7 rounded-card border border-line bg-paper p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">筛选任务</h2>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="text-xs tabular-nums text-muted">已显示 {visible.length} / {tasks.length} 项</span>
            {hasFilters && (
              <button type="button" className="text-xs font-semibold text-accent-deep hover:underline"
                onClick={() => { setQ(""); setStatusFilter(STATUS_OPTIONS[0]); setMember(memberChips[0]); }}>清除筛选</button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(120px,0.35fr)_minmax(120px,0.45fr)]">
          <label className="col-span-2 min-w-0 sm:col-span-1">
            <span className="mb-1.5 block text-xs font-medium text-muted">关键词</span>
            <span className="relative block">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input type="search" value={q} onChange={(event) => setQ(event.target.value)}
                placeholder="搜索任务名称或成员" className="field w-full !pl-9" />
            </span>
          </label>
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-muted">任务状态</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="field w-full">
              {STATUS_OPTIONS.map((item, index) => <option key={item} value={item}>{index === 0 ? "全部状态" : item}</option>)}
            </select>
          </label>
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-muted">成员</span>
            <select value={member} onChange={(event) => setMember(event.target.value)} className="field w-full">
              {!memberChips.includes(member) && <option value={member}>{member}</option>}
              {memberChips.map((item, index) => <option key={item} value={item}>{index === 0 ? "全部成员" : item}</option>)}
            </select>
          </label>
        </div>
      </section>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-paper px-5 py-12 text-muted">
          <Search size={40} className="mb-4 opacity-20" />
          <p className="text-base">没有匹配的任务</p>
        </div>
      ) : (
        <div className="space-y-7">
          {visibleMembers.map((name) => {
            const list = visible.filter((t) => t.assignees.includes(name));
            if (list.length === 0) return null;
            return (
              <div key={name}>
                <div className="mb-3 flex items-center gap-2 border-b border-line pb-2.5">
                  <Users size={18} className="text-accent" />
                  <h2 className="font-serif text-xl font-bold text-ink">{name}</h2>
                  <span className="rounded-full bg-wash px-2 py-0.5 text-xs text-muted">{list.length} 项</span>
                </div>
                <div className="space-y-2.5">
                  {list.map((t) => (
                    <TaskCard key={t.id} task={t} />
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
