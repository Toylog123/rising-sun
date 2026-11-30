import { useMemo, useState } from "react";
import {
  CalendarDays,
  ExternalLink,
  Clock3,
  BookOpen,
  Flame,
  CircleCheck,
  CircleSlash,
  Hourglass,
  RefreshCw,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import {
  CHECKED_AT,
  CFP_CATEGORIES,
  CFP_ENTRIES,
  type CfpCategory,
  type CfpEntry,
  type CfpStatus,
} from "@/data/cfpDeadlines";

/** 自然日差：截止日 - 今天（只看日期，不受时分秒影响） */
function daysUntil(deadline: string, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = deadline.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

type Resolved = { entry: CfpEntry; status: CfpStatus; days: number | null };

/** 状态排序权重：即将截止 0 → 滚动投稿 1 → 征稿中 2 → 已截止 3 → 待公布 4 */
function statusRank(s: CfpStatus): number {
  if (s === "closing") return 0;
  if (s === "rolling") return 1;
  if (s === "open") return 2;
  if (s === "closed") return 3;
  return 4;
}

function resolve(now: Date): Resolved[] {
  return CFP_ENTRIES.map((entry) => {
    if (entry.statusOverride) return { entry, status: entry.statusOverride, days: null };
    if (!entry.deadline) return { entry, status: "pending" as CfpStatus, days: null };
    const days = daysUntil(entry.deadline, now);
    const status: CfpStatus = days < 0 ? "closed" : days <= 7 ? "closing" : "open";
    return { entry, status, days };
  }).sort((a, b) => {
    const ra = statusRank(a.status);
    const rb = statusRank(b.status);
    if (ra !== rb) return ra - rb;
    // 未截止：越近越前；已截止：越近越前；其余按简称排
    if (a.days !== null && b.days !== null) {
      return a.status === "closed" ? b.days - a.days : a.days - b.days;
    }
    return a.entry.abbr.localeCompare(b.entry.abbr, "zh");
  });
}

const STATUS_META: Record<
  CfpStatus,
  { label: string; cls: string; icon: typeof Clock3 }
> = {
  closing: {
    label: "即将截止",
    cls: "bg-danger-wash text-danger-ink border-danger-line",
    icon: Flame,
  },
  open: {
    label: "征稿中",
    cls: "bg-success-wash text-success-ink border-success-line",
    icon: CircleCheck,
  },
  closed: {
    label: "已截止",
    cls: "bg-wash text-faint border-line",
    icon: CircleSlash,
  },
  pending: {
    label: "待公布",
    cls: "bg-info-wash text-info-ink border-info-line",
    icon: Hourglass,
  },
  rolling: {
    label: "滚动投稿",
    cls: "bg-wash text-muted border-line",
    icon: RefreshCw,
  },
};

function daysLabel(status: CfpStatus, days: number | null): string {
  if (status === "rolling") return "随时可投 · 无固定截止";
  if (status === "pending" || days === null) return "官方尚未公布下一届征稿";
  if (status === "closed") return `已截止 ${Math.abs(days)} 天`;
  if (days === 0) return "今天截止";
  if (days === 1) return "明天截止";
  return `还剩 ${days} 天`;
}

function TopicChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-md bg-info-wash px-1.5 py-0.5 text-[11px] leading-4 text-info-ink whitespace-nowrap">
      {children}
    </span>
  );
}

function CfpCard({ item, highlight }: { item: Resolved; highlight: boolean }) {
  const { entry, status, days } = item;
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <article
      className={`flex h-full flex-col rounded-2xl border bg-paper p-4 transition-colors sm:p-5 ${
        highlight
          ? "border-danger-line bg-danger-wash/30 ring-1 ring-danger/20"
          : "border-line hover:border-accent/40"
      }`}
    >
      {/* 标题行：简称 + 状态徽章（角标改为行内「最近截止」小标，避免溢出裁切） */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="font-serif text-[15px] font-semibold leading-snug text-ink">
              {entry.abbr}
            </h4>
            {highlight && (
              <span className="inline-flex items-center gap-0.5 rounded bg-danger px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                <Flame size={10} /> 最近截止
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 min-h-[2.3rem] text-xs leading-[1.15rem] text-muted" title={entry.name}>
            {entry.name}
          </p>
          <p className="mt-1 line-clamp-1 text-[11px] text-faint">{entry.edition}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${meta.cls}`}
        >
          <Icon size={11} /> {meta.label}
        </span>
      </div>

      {/* 投稿截止 + 开会时间 双栏 */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div
          className={`rounded-xl border px-3 py-2.5 ${
            highlight ? "border-danger-line bg-paper" : "border-line bg-wash/60"
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] text-faint">
            <CalendarDays size={12} /> {entry.deadlineLabel}
          </div>
          <div className="mt-1 font-serif text-base font-bold leading-none text-ink">
            {entry.deadline ?? "—"}
          </div>
          <div
            className={`mt-1 text-[11px] font-semibold ${
              status === "closing"
                ? "text-danger-ink"
                : status === "open"
                  ? "text-success-ink"
                  : "text-faint"
            }`}
          >
            {daysLabel(status, days)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-wash/60 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-faint">
            <CalendarDays size={12} /> 会议 / 刊期
          </div>
          <div className="mt-1 font-serif text-sm font-semibold leading-tight text-ink">
            {entry.conferenceDate ?? "—"}
          </div>
          <div className="mt-1 line-clamp-1 text-[11px] text-faint" title={entry.location}>
            {entry.location ? (
              <span className="inline-flex items-center gap-0.5">
                <MapPin size={10} /> {entry.location}
              </span>
            ) : (
              "—"
            )}
          </div>
        </div>
      </div>

      {entry.deadlineNote && (
        <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-faint">
          <Clock3 size={11} /> {entry.deadlineNote}
        </div>
      )}

      {/* 征稿方向 */}
      <div className="mt-3">
        <div className="mb-1.5 text-[11px] text-faint">征稿方向</div>
        <div className="flex flex-wrap gap-1">
          {entry.topics.map((t) => (
            <TopicChip key={t}>{t}</TopicChip>
          ))}
        </div>
      </div>

      {/* 说明：固定两行，让同排卡片高度一致、底栏对齐 */}
      <p className="mt-3 line-clamp-2 min-h-[2.4rem] text-xs leading-[1.2rem] text-muted">
        {entry.note}
      </p>

      {/* 底部操作区：链接左对齐，CCF 徽章右上角固定，不参与换行漂移 */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {entry.submitUrl ? (
            <a
              href={entry.submitUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              投稿入口 <ExternalLink size={11} />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-faint">
              <ExternalLink size={11} /> 投稿入口待公布
            </span>
          )}
          {entry.sourceUrl ? (
            <a
              href={entry.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent hover:underline"
            >
              <BookOpen size={11} /> 核对官网
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-faint">
              <BookOpen size={11} /> 官网待公布
            </span>
          )}
        </div>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] ${
            entry.ccf === "N"
              ? "bg-wash text-faint"
              : "bg-info-wash text-info-ink"
          }`}
        >
          {entry.kind === "会议" ? "会议" : "期刊"} ·{" "}
          {entry.ccf === "N" ? "非 CCF" : `CCF ${entry.ccf}`}
        </span>
      </div>
    </article>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex w-9 shrink-0 items-center gap-1 text-[11px] text-faint">
        {label === "类型" ? <SlidersHorizontal size={12} /> : null}
        {label}
      </span>
      {children}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
        active
          ? "border-accent bg-accent text-white"
          : "border-line bg-paper text-muted hover:border-accent/40 hover:text-accent"
      }`}
    >
      {label}
      {count !== undefined && (
        <span className={active ? "text-white/80" : "text-faint"}>{count}</span>
      )}
    </button>
  );
}

type KindFilter = "全部" | "会议" | "期刊";
type RankFilter = "全部" | "A" | "B" | "C" | "N";

export default function CfpCards() {
  const [category, setCategory] = useState<CfpCategory | "全部">("全部");
  const [kind, setKind] = useState<KindFilter>("全部");
  const [rank, setRank] = useState<RankFilter>("全部");
  const items = useMemo(() => resolve(new Date()), []);
  const highlightAbbr = items.find((i) => i.status === "closing" || i.status === "open")?.entry.abbr;

  // 分类计数（仅按分类维度，方便按钮上显示各分类总数）
  const counts = useMemo(() => {
    const m = new Map<CfpCategory, number>();
    items.forEach((i) => m.set(i.entry.category, (m.get(i.entry.category) ?? 0) + 1));
    return m;
  }, [items]);

  // 三个维度组合筛选
  const shown = items.filter((i) => {
    if (category !== "全部" && i.entry.category !== category) return false;
    // "期刊" 同时包含期刊与期刊专刊
    if (kind === "会议" && i.entry.kind !== "会议") return false;
    if (kind === "期刊" && i.entry.kind === "会议") return false;
    if (rank !== "全部" && i.entry.ccf !== rank) return false;
    return true;
  });

  // 等级计数（受分类 + 类型影响，便于直观看到每个等级下有多少）
  const rankCounts = useMemo(() => {
    const base = items.filter((i) => {
      if (category !== "全部" && i.entry.category !== category) return false;
      if (kind === "会议" && i.entry.kind !== "会议") return false;
      if (kind === "期刊" && i.entry.kind === "会议") return false;
      return true;
    });
    const m = new Map<RankFilter, number>();
    base.forEach((i) => m.set(i.entry.ccf, (m.get(i.entry.ccf) ?? 0) + 1));
    m.set("全部", base.length);
    return m;
  }, [items, category, kind]);

  const activeFilters = category !== "全部" || kind !== "全部" || rank !== "全部";
  const reset = () => { setCategory("全部"); setKind("全部"); setRank("全部"); };

  return (
    <div className="rounded-2xl border border-line bg-wash/40 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-semibold text-ink">近期征稿 · 截稿提醒</h3>
          <p className="mt-1 text-xs text-muted">
            共 {CFP_ENTRIES.length} 条对口会议 / 期刊，按截止日由近到远排列，最近截止的置顶高亮
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] text-faint">
          <Clock3 size={11} /> 官网核对于 {CHECKED_AT}
        </span>
      </div>

      {/* 三维筛选：类型 / 等级 / 分类 */}
      <div className="mb-4 space-y-2">
        <FilterRow label="类型">
          {(["全部", "会议", "期刊"] as const).map((k) => (
            <FilterChip
              key={k}
              active={kind === k}
              onClick={() => setKind(k)}
              label={k === "期刊" ? "期刊 / 专刊" : k}
            />
          ))}
        </FilterRow>
        <FilterRow label="等级">
          {(["全部", "A", "B", "C", "N"] as const).map((r) => (
            <FilterChip
              key={r}
              active={rank === r}
              onClick={() => setRank(r)}
              label={r === "N" ? "非 CCF" : r === "全部" ? "全部" : `CCF ${r}`}
              count={rankCounts.get(r) ?? 0}
            />
          ))}
        </FilterRow>
        <FilterRow label="分类">
          {(["全部", ...CFP_CATEGORIES] as const).map((c) => (
            <FilterChip
              key={c}
              active={category === c}
              onClick={() => setCategory(c)}
              label={c}
              count={c === "全部" ? items.length : counts.get(c) ?? 0}
            />
          ))}
        </FilterRow>
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[11px] text-muted">
            当前显示 <span className="font-semibold text-ink">{shown.length}</span> / {items.length} 条
          </span>
          {activeFilters && (
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-line bg-paper px-2 py-0.5 text-[11px] text-muted hover:border-accent/40 hover:text-accent"
            >
              清除筛选
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((item) => (
          <CfpCard
            key={`${item.entry.abbr}-${item.entry.edition}`}
            item={item}
            highlight={item.entry.abbr === highlightAbbr}
          />
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-faint">
        日期、开会时间与投稿链接摘自各会议 / 期刊征稿官网，核对于 {CHECKED_AT}；官网未公布的不填日期、标注待公布；征稿时间可能调整，投稿前请以官网最新公告为准。
      </p>
    </div>
  );
}
