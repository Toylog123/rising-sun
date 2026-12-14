import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users, Download, AlertCircle, GraduationCap, Eye, Search } from "lucide-react";
import { useMeetingStore, type Meeting } from "@/store/meetings";
import PageHeader from "@/components/PageHeader";
import MeetingCard from "@/components/MeetingCard";
import { downloadText, timestamp, meetingsToMarkdown } from "@/lib/download";
import { type MeetingAttachment } from "@/lib/uploads";
import {
  classifyMeeting,
  groupByMonth,
  parseMeetingDate,
  MEETING_KIND_STYLES,
  type MeetingKind,
} from "@/lib/meetingCard";



const MeetingEditor = lazy(() => import("@/components/MeetingEditor"));
const MeetingPreview = lazy(() => import("@/components/MeetingPreview"));
const PdfPreview = lazy(() => import("@/components/PdfPreview"));
const ImageLightbox = lazy(() => import("@/components/ImageLightbox"));

function PanelLoading() {
  return <p role="status" className="pointer-events-none fixed bottom-6 left-1/2 z-[99] -translate-x-1/2 rounded-full border border-line bg-paper px-4 py-2 text-sm text-muted shadow">正在加载…</p>;
}

export default function Meetings() {
  const meetings = useMeetingStore((s) => s.meetings);
  const pull = useMeetingStore((s) => s.pull);
  const syncStatus = useMeetingStore((s) => s.syncStatus);
  const syncError = useMeetingStore((s) => s.syncError);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [preview, setPreview] = useState<MeetingAttachment | null>(null);
  const [lightbox, setLightbox] = useState<{ key: string; index: number } | null>(null);
  const [speakerFilter, setSpeakerFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<MeetingKind | "">("");
  const [openCard, setOpenCard] = useState<Meeting | null>(null);

  // Esc 只关最上面那层：灯箱 > PDF 预览 > 组会预览
  useEffect(() => {
    if (!openCard || preview || lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenCard(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openCard, preview, lightbox]);

  // 进页面自动拉一次远端，保证看到的是仓库里最新的记录
  useEffect(() => {
    if (syncStatus === "idle") pull();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sorted = useMemo(
    () => [...meetings].sort((a, b) => b.date.localeCompare(a.date)),
    [meetings]
  );

  // 所有主讲人 + 各自汇报次数，方便「看谁每次汇报了啥」
  const speakerStats = useMemo(() => {
    const map = new Map<string, { count: number; files: number; last: string }>();
    for (const m of sorted) {
      const cur = map.get(m.speaker) ?? { count: 0, files: 0, last: m.date };
      cur.count += 1;
      cur.files += m.attachments?.length ?? 0;
      if (m.date > cur.last) cur.last = m.date;
      map.set(m.speaker, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [sorted]);

  const query = search.trim().toLocaleLowerCase();
  const isFiltered = Boolean(speakerFilter || kindFilter || query);
  const featured = !isFiltered ? sorted[0] : undefined;
  const visible = useMemo(
    () => sorted.filter((m) =>
      (!speakerFilter || m.speaker === speakerFilter) &&
      (!kindFilter || classifyMeeting(m) === kindFilter) &&
      (!query || [m.topic, m.speaker].some((value) => value.toLocaleLowerCase().includes(query)))
    ),
    [sorted, speakerFilter, kindFilter, query]
  );

  // 按月分组 + 预计算每张卡片的分类/日期，避免渲染期重复推断
  const monthGroups = useMemo(
    () =>
      groupByMonth(visible).map((g) => ({
        ...g,
        cards: g.items.map((m) => ({
          meeting: m,
          kind: classifyMeeting(m),
          date: parseMeetingDate(m.date),
        })),
      })),
    [visible]
  );

  const openAdd = () => {
    setEditing(null);
    setEditorOpen(true);
  };
  const openEdit = (m: Meeting) => {
    setEditing(m);
    setEditorOpen(true);
  };

  return (
    <div className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
      <PageHeader
        title="组会记录"
        description={`每周组会的简要纪要与汇报材料 · 共 ${meetings.length} 期`}
        actions={
          <>
            <Link
              to="/degree-requirements"
              title="学位授予与评阅要求、紧密相关成果范围目录"
              className="btn-secondary !px-3 !py-2"
            >
              <GraduationCap size={14} />
              学位要求
            </Link>
            <button
              onClick={() => pull()}
              disabled={syncStatus === "pulling"}
              className="btn-secondary !px-3 !py-2 disabled:opacity-50"
            >
              {syncStatus === "pulling" ? "刷新中…" : "刷新"}
            </button>
            <button
              onClick={() =>
                downloadText(
                  `meetings-${timestamp()}.md`,
                  meetingsToMarkdown({ meetings })
                )
              }
              title="导出全部组会记录为 Markdown（可直接阅读）"
              className="btn-secondary !px-3 !py-2"
            >
              <Download size={14} />
              导出
            </button>
            <button onClick={openAdd} className="btn-primary">
              <Plus size={15} />
              新增组会
            </button>
          </>
        }
      />

      {/* 同步失败提示：拉不到远端时要说清楚，而不是让页面看起来就是空的 */}
      {syncError && (
        <div className="mb-5 rounded-xl border border-danger-line bg-danger-wash px-4 py-3 text-sm text-danger-ink flex items-center gap-2 flex-wrap">
          <AlertCircle size={15} className="shrink-0" />
          <span className="flex-1">同步失败：{syncError}</span>
          <button
            onClick={() => pull()}
            className="font-medium underline hover:no-underline"
          >
            重试
          </button>
        </div>
      )}

      {featured && (
        <section aria-labelledby="latest-meeting-heading"
          className="mb-9 flex flex-col items-start justify-between gap-5 rounded-card border border-line border-l-4 border-l-accent-solid bg-gradient-to-r from-paper via-paper to-accent-wash/45 px-5 py-6 sm:flex-row sm:items-center sm:px-7 sm:py-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-accent-deep">
              <span className="rounded-full border border-accent-line bg-accent-wash px-2.5 py-1 text-xs">最新一期</span>
              <time dateTime={featured.date} className="font-mono text-xs tabular-nums text-muted">{featured.date}</time>
            </div>
            <h2 id="latest-meeting-heading" className="mt-3 max-w-[34ch] break-words font-serif text-xl font-bold leading-snug text-ink sm:text-[1.65rem]">{featured.topic}</h2>
            <p className="mt-2 text-sm text-muted">
              {MEETING_KIND_STYLES[classifyMeeting(featured)].label} · 主讲 {featured.speaker}
              {!!featured.attachments?.length && <> · {featured.attachments.length} 份材料</>}
              {!!featured.images?.length && <> · {featured.images.length} 张图</>}
            </p>
          </div>
          <button type="button" onClick={() => setOpenCard(featured)} aria-haspopup="dialog" className="btn-primary shrink-0 rounded-full">
            <Eye size={16} aria-hidden="true" />{featured.attachments?.length || featured.images?.length ? "预览材料" : "预览纪要"}
          </button>
        </section>
      )}

      {sorted.length > 0 && (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
          <div><p className="mb-1 font-mono text-[10px] tracking-[0.16em] text-accent-deep" lang="en">MEETING ARCHIVE</p><h2 className="font-serif text-xl font-bold text-ink sm:text-2xl">历次组会</h2></div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative min-w-0 flex-1 sm:w-60">
              <span className="sr-only">搜索标题或主讲人</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索标题或主讲人"
                className="w-full rounded-control border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" />
            </label>
            <select aria-label="组会类型" value={kindFilter} onChange={(e) => setKindFilter(e.target.value as MeetingKind | "")}
              className="rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <option value="">全部类型</option>
              {Object.entries(MEETING_KIND_STYLES).map(([id, style]) => <option key={id} value={id}>{style.label}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* 按主讲人筛选：一眼看清谁汇报过几次、传了几份材料 */}
      {speakerStats.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-control border border-line bg-wash px-3 py-2">
          <span className="mr-1 text-xs font-medium text-muted">按主讲人：</span>
          <button
            type="button"
            onClick={() => setSpeakerFilter(null)}
            aria-pressed={speakerFilter === null}
            className={`chip !min-h-8 !px-3 !py-1 !text-xs ${speakerFilter === null ? "chip-active" : "chip-idle"}`}
          >
            全部 {sorted.length}
          </button>
          {speakerStats.map(([name, st]) => (
            <button
              key={name}
              type="button"
              onClick={() => setSpeakerFilter(speakerFilter === name ? null : name)}
              aria-pressed={speakerFilter === name}
              title={`最近一次：${st.last}`}
              className={`chip !min-h-8 !px-3 !py-1 !text-xs ${speakerFilter === name ? "chip-active" : "chip-idle"}`}
            >
              {name} {st.count}
              {st.files > 0 && <span className="ml-1 opacity-70">· {st.files} 份材料</span>}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="surface px-6 py-16 text-center">
          <Users size={32} className="mx-auto text-faint" />
          <p className="mt-3 text-sm text-muted">
            {isFiltered ? "没有符合当前筛选的组会记录" : "还没有组会记录"}
          </p>
          {isFiltered ? (
            <button type="button" className="btn-secondary mt-4" onClick={() => { setSearch(""); setKindFilter(""); setSpeakerFilter(null); }}>清除筛选</button>
          ) : (
            <button type="button" onClick={openAdd} className="btn-primary mt-4"><Plus size={15} />添加第一期组会</button>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {monthGroups.map((group) => (
            <section key={group.group}>
              {/* 月份分组标题 */}
              <header className="mb-3 flex items-baseline gap-3 border-b border-line pb-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="font-serif text-lg font-bold whitespace-nowrap text-ink lg:text-xl">
                    {group.label}
                  </h3>
                  <span className="card-meta whitespace-nowrap">
                    共 {group.items.length} 场
                  </span>
                </div>
              </header>

              <div className="space-y-2">
                {group.cards.map((c) => (
                  <MeetingCard key={c.meeting.id} {...c} onEdit={openEdit} onOpen={setOpenCard} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {editorOpen && (
        <Suspense fallback={<PanelLoading />}>
          <MeetingEditor
            open={editorOpen}
            initial={editing}
            onClose={() => setEditorOpen(false)}
          />
        </Suspense>
      )}

      {openCard && (
        <Suspense fallback={<PanelLoading />}>
          <MeetingPreview
            card={openCard ? { meeting: openCard, kind: classifyMeeting(openCard), date: parseMeetingDate(openCard.date) } : null}
            onClose={() => setOpenCard(null)}
            onEdit={openEdit}
            onPreview={setPreview}
            onOpenImage={(key, index) => setLightbox({ key, index })}
          />
        </Suspense>
      )}

      {preview && (
        <Suspense fallback={<PanelLoading />}>
          <PdfPreview attachment={preview} onClose={() => setPreview(null)} />
        </Suspense>
      )}

      {lightbox && (
        <Suspense fallback={<PanelLoading />}>
        <ImageLightbox
          images={meetings.find((m) => m.id === lightbox.key)?.images ?? []}
          index={lightbox.index}
          onIndexChange={(next) => setLightbox(next === null ? null : { ...lightbox, index: next })}
          title={meetings.find((m) => m.id === lightbox.key)?.topic}
        />
        </Suspense>
      )}
    </div>
  );
}
