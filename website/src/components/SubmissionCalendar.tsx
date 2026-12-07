import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Clock3, Search } from "lucide-react";
import {
  CFP_CATEGORIES, CFP_ENTRIES, CHECKED_AT,
  type CfpEntry, type SubmissionMilestone,
} from "@/data/cfpDeadlines";
import {
  beijingDate, beijingTime, daysToMilestone, getSubmissionSchedule, milestoneTime,
} from "@/lib/submissionSchedule";

type CalendarRow = { entry: CfpEntry } & ReturnType<typeof getSubmissionSchedule>;

const views = [
  { id: "upcoming", label: "近期投稿" },
  { id: "rolling", label: "常年投稿" },
  { id: "pending", label: "待公布" },
  { id: "closed", label: "历史征稿" },
] as const;

function OfficialTime({ node }: { node: SubmissionMilestone }) {
  return <>{[node.date, node.time, node.zone].filter(Boolean).join(" ")}{!node.time && " · 具体时刻待核"}</>;
}

function DateCell({ node, now, closed }: { node: SubmissionMilestone; now: number; closed: boolean }) {
  const date = beijingDate(node);
  const time = beijingTime(node);
  const days = daysToMilestone(node, now);
  return (
    <div className="shrink-0 border-r border-line pr-3 tabular-nums sm:min-w-[122px] sm:pr-5">
      <time dateTime={time ? new Date(milestoneTime(node)).toISOString() : date} className="block text-sm font-semibold text-ink sm:text-base">{date}</time>
      <p className="mt-1 text-[11px] text-muted">{time ? `${time} 北京时间` : `原公告日期${node.zone ? ` · ${node.zone}` : ""}`}</p>
      {!closed && time && days >= 0 && days <= 7 && (
        <p className="mt-1 text-xs font-medium text-danger-ink">{days === 0 ? "今天" : `${days} 天后`}</p>
      )}
    </div>
  );
}

function SubmissionRow({ row, now }: { row: CalendarRow; now: number }) {
  const { entry, next, phase } = row;
  const hasDates = Boolean(entry.milestones?.length);
  const stage = phase === "registered" ? "仅已提交摘要者可交全文"
    : phase === "closed" && entry.availabilityNote ? entry.availabilityNote
      : next?.required ? "必交摘要截止"
      : next?.label ?? entry.availabilityNote ?? (phase === "rolling" ? "随时可投" : "时间待公布");

  return (
    <article className="relative">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 px-3 py-4 transition-colors hover:bg-wash/40 [&::-webkit-details-marker]:hidden sm:items-center sm:gap-5 sm:pl-5 sm:pr-24">
          {next && !entry.availabilityNote && <DateCell node={next} now={now} closed={phase === "closed"} />}
          <span className="min-w-0 flex-1">
            <span className="block break-words text-base font-semibold leading-snug text-ink">{entry.abbr}</span>
            <span className="mt-1 block break-words text-xs leading-relaxed text-muted">
              {entry.kind} · {entry.category === entry.kind ? entry.edition : entry.category}
              {entry.ccf !== "N" && ` · CCF ${entry.ccf}`}
            </span>
            <span className={`mt-1.5 block text-xs font-medium ${phase === "registered" ? "text-warning-ink" : "text-accent"}`}>
              {stage}
            </span>
          </span>
          <ChevronDown aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-muted transition-transform group-open:rotate-180 sm:mt-0" />
        </summary>
        <div className="space-y-3 border-t border-line bg-wash/25 px-4 py-4 text-sm text-muted sm:px-5">
          <p className="font-semibold text-ink">{entry.name}</p>
          <p>{entry.edition}{entry.conferenceDate && ` · 会期 ${entry.conferenceDate}`}{entry.location && ` · ${entry.location}`}</p>
          {hasDates && (
            <dl className="space-y-1.5">
              {entry.milestones?.map((node) => (
                <div key={`${node.type}-${node.date}`} className="flex flex-wrap gap-x-3 gap-y-0.5">
                  <dt className="min-w-28 font-medium text-body-strong">{node.required ? "必交摘要截止" : node.label}</dt>
                  <dd className="tabular-nums"><OfficialTime node={node} /></dd>
                </div>
              ))}
            </dl>
          )}
          {entry.note && <p>{entry.note}</p>}
          {entry.topics.length > 0 && <p className="text-xs">{entry.topics.join(" · ")}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {entry.sourceUrl && <a className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" href={entry.sourceUrl} target="_blank" rel="noreferrer">征稿官网 <ArrowUpRight size={13} /></a>}
            {entry.submitUrl && (phase === "rolling" || phase === "registered" || (phase === "upcoming" && next?.type !== "open")) && (
              <a className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" href={entry.submitUrl} target="_blank" rel="noreferrer">投稿入口 <ArrowUpRight size={13} /></a>
            )}
            <span>核对日期 {entry.checkedAt ?? CHECKED_AT}</span>
          </div>
        </div>
      </details>
      {entry.sourceUrl && <a className="absolute right-4 top-4 hidden items-center gap-1 text-xs font-semibold text-accent hover:underline sm:inline-flex"
        href={entry.sourceUrl} target="_blank" rel="noreferrer" aria-label={`${entry.abbr} 征稿官网`}>官网 <ArrowUpRight aria-hidden="true" size={13} /></a>}
    </article>
  );
}

export default function SubmissionCalendar() {
  const [view, setView] = useState<(typeof views)[number]["id"]>("upcoming");
  const [range, setRange] = useState("30");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [category, setCategory] = useState("");
  const [rank, setRank] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refreshTime = () => setNow(Date.now());
    const timer = window.setInterval(refreshTime, 15_000);
    window.addEventListener("focus", refreshTime);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshTime);
    };
  }, []);

  const items = useMemo(() => CFP_ENTRIES.map((entry) => ({ entry, ...getSubmissionSchedule(entry, now) })), [now]);
  const text = query.trim().toLowerCase();
  const shown = items.filter(({ entry, phase, next }) => {
    if (view === "upcoming") {
      if (phase !== "upcoming" && phase !== "registered") return false;
      if (range && next && daysToMilestone(next, now) > Number(range)) return false;
    } else if (phase !== view) return false;
    if (kind && entry.kind !== kind) return false;
    if (category && entry.category !== category) return false;
    if (rank && entry.ccf !== rank) return false;
    return !text || [entry.abbr, entry.name, entry.edition, ...entry.topics].join(" ").toLowerCase().includes(text);
  }).sort((a, b) => {
    if (!a.next || !b.next) return a.entry.abbr.localeCompare(b.entry.abbr, "zh");
    const order = milestoneTime(a.next) - milestoneTime(b.next);
    return view === "closed" ? -order : order;
  });
  const nextForNewSubmission = shown.filter((row) => row.phase !== "registered");
  const registered = shown.filter((row) => row.phase === "registered");
  const clearFilters = () => { setQuery(""); setKind(""); setCategory(""); setRank(""); };

  return (
    <section aria-labelledby="calendar-heading" className="space-y-5">
      <div>
        <h2 id="calendar-heading" className="font-serif text-2xl font-semibold text-ink">投稿日历</h2>
        <p className="mt-1.5 flex items-start gap-2 text-sm text-muted">
          <Clock3 aria-hidden="true" size={15} className="mt-0.5 shrink-0" />
          按下一步投稿节点排序。已知时分和时区的节点换算为北京时间。
        </p>
      </div>

      <div className="space-y-3 rounded-card border border-line bg-paper p-3.5 sm:p-4">
        <div className="flex flex-wrap gap-1.5" aria-label="征稿状态">
          {views.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id}
              className={`rounded-control px-3 py-2 text-sm font-medium transition-colors ${view === id ? "bg-accent-wash text-accent-deep" : "text-muted hover:bg-wash"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          <label className="relative col-span-2 min-w-0 sm:flex-1">
            <span className="sr-only">搜索征稿</span>
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜会议或专刊"
              className="field w-full pl-9" />
          </label>
          {view === "upcoming" && (
            <select aria-label="时间范围" className="field min-w-0" value={range} onChange={(event) => setRange(event.target.value)}>
              <option value="30">近 30 天</option>
              <option value="">全部未截止</option>
            </select>
          )}
          <select aria-label="征稿类型" className="field min-w-0" value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="">全部类型</option>
            <option value="会议">会议</option>
            <option value="期刊专刊">期刊专刊</option>
            <option value="期刊">期刊</option>
          </select>
          <select aria-label="征稿方向" className="field min-w-0" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">全部方向</option>
            {CFP_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="征稿 CCF 等级" className="field min-w-0" value={rank} onChange={(event) => setRank(event.target.value)}>
            <option value="">CCF 全部</option>
            {["A", "B", "C"].map((item) => <option key={item} value={item}>CCF {item}</option>)}
            <option value="N">无 CCF 标注</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-1 text-xs text-muted">
        <p aria-live="polite">{shown.length} 条征稿</p>
        {(query || kind || category || rank) && <button type="button" onClick={clearFilters} className="text-accent hover:underline">清除筛选</button>}
      </div>
      {shown.length === 0 && (
        <div className="rounded-card border border-line bg-paper px-5 py-10 text-center">
          <p className="text-sm text-muted">当前条件下没有征稿。</p>
          {view === "upcoming" && range && (
            <button type="button" onClick={() => setRange("")} className="mt-2 text-sm text-accent hover:underline">查看全部未截止</button>
          )}
        </div>
      )}
      {nextForNewSubmission.length > 0 && (
        <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper">
          {nextForNewSubmission.map((row) => <SubmissionRow key={row.entry.abbr} row={row} now={now} />)}
        </div>
      )}
      {registered.length > 0 && (
        <section aria-labelledby="registered-heading" className="space-y-2.5">
          <h3 id="registered-heading" className="font-serif text-lg font-semibold text-ink">摘要已截止 · 全文仍可交</h3>
          <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper">
            {registered.map((row) => <SubmissionRow key={row.entry.abbr} row={row} now={now} />)}
          </div>
        </section>
      )}
    </section>
  );
}
