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
    const map = new Map<string, number>();
    for (const m of sorted) map.set(m.speaker, (map.get(m.speaker) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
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

  const archive = useMemo(() => featured ? visible.filter((m) => m.id !== featured.id) : visible, [visible, featured]);

  // 按月分组 + 预计算每张卡片的分类/日期，避免渲染期重复推断
  const monthGroups = useMemo(
    () =>
      groupByMonth(archive).map((g) => ({
        ...g,
        cards: g.items.map((m) => ({
          meeting: m,
          kind: classifyMeeting(m),
          date: parseMeetingDate(m.date),
        })),
      })),
    [archive]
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
    <div className="mx-auto max-w-page px-4 py-6 sm:px-8 sm:py-8">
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

      {syncError && (
        meetings.length > 0 ? (
          <div role="status" className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-control border border-line bg-wash px-3 py-2 text-xs leading-relaxed text-muted" title={syncError}>
            <AlertCircle size={14} className="shrink-0 text-accent-deep" aria-hidden="true" />
            <span className="font-semibold text-ink">远端暂未同步</span>
            <span className="flex-1">正在显示当前可用的记录</span>
            <button onClick={() => pull()} disabled={syncStatus === "pulling"} className="rounded px-2 py-1 font-semibold text-accent-deep hover:bg-accent-wash disabled:opacity-50">
              {syncStatus === "pulling" ? "正在重试…" : "重试"}
            </button>
          </div>
        ) : (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-danger-line bg-danger-wash px-4 py-3 text-sm text-danger-ink">
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">同步失败，暂时没有可显示的组会记录：{syncError}</span>
            <button onClick={() => pull()} className="font-medium underline hover:no-underline">重试</button>
          </div>
        )
      )}

      {featured && (
        <section aria-labelledby="latest-meeting-heading" className="mb-6 grid gap-3 rounded-card border border-accent-line bg-gradient-to-r from-accent-wash/70 via-paper to-paper px-4 py-4 sm:grid-cols-[7.25rem_minmax(0,1fr)_auto] sm:items-center sm:px-5">
          <div className="flex items-center gap-2 border-accent-line sm:block sm:border-r sm:pr-4">
            <span className="text-xs font-semibold tracking-wide text-accent-deep">最新一期</span>
            <time dateTime={featured.date} className="font-mono text-xs tabular-nums text-muted sm:mt-1 sm:block">{featured.date}</time>
          </div>
          <div className="min-w-0">
            <h2 id="latest-meeting-heading" className="break-words font-serif text-lg font-bold leading-snug text-ink sm:text-[1.3rem]">{featured.topic}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {MEETING_KIND_STYLES[classifyMeeting(featured)].label} · 主讲 {featured.speaker}
              {!!featured.attachments?.length && <> · {featured.attachments.length} 份材料</>}
              {!!featured.images?.length && <> · {featured.images.length} 张图</>}
            </p>
          </div>
          <button type="button" onClick={() => setOpenCard(featured)} aria-haspopup="dialog" className="btn-primary w-fit shrink-0 !px-3 !py-2 text-sm">
            <Eye size={15} aria-hidden="true" />{featured.attachments?.length || featured.images?.length ? "预览材料" : "预览纪要"}
          </button>
        </section>
      )}

      {sorted.length > 0 && (
        <div className="mb-4 space-y-3 border-t border-line pt-4">
          <div><p className="mb-1 font-mono text-[10px] tracking-[0.16em] text-accent-deep" lang="en">MEETING ARCHIVE</p><h2 className="font-serif text-xl font-bold text-ink sm:text-2xl">历次组会</h2></div>
          <div className="grid grid-cols-2 gap-2 rounded-card border border-line bg-wash p-2.5 sm:grid-cols-[minmax(0,1fr)_11rem_11rem_auto] sm:items-center">
            <label className="relative col-span-2 min-w-0 sm:col-span-1">
              <span className="sr-only">搜索标题或主讲人</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索标题或主讲人"
                className="w-full rounded-control border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" />
            </label>
            <select aria-label="组会类型" value={kindFilter} onChange={(e) => setKindFilter(e.target.value as MeetingKind | "")}
              className="min-w-0 rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <option value="">全部类型</option>
              {Object.entries(MEETING_KIND_STYLES).map(([id, style]) => <option key={id} value={id}>{style.label}</option>)}
            </select>
            <select aria-label="主讲人" value={speakerFilter ?? ""} onChange={(e) => setSpeakerFilter(e.target.value || null)}
                className="min-w-0 rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <option value="">全部主讲人</option>
              {speakerStats.map(([name, count]) => <option value={name} key={name}>{name}（{count}）</option>)}
            </select>
            <span aria-live="polite" className={isFiltered ? "col-span-2 px-2 text-xs text-muted sm:col-span-1" : "hidden px-2 text-xs text-muted sm:block"}>
              {isFiltered ? <>匹配 {visible.length} 期 <button className="ml-2 font-semibold text-accent-deep underline" onClick={() => { setSearch(""); setKindFilter(""); setSpeakerFilter(null); }}>清除</button></> : <>往期 {archive.length} 期</>}
            </span>
          </div>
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
      ) : archive.length === 0 ? (
        <p className="rounded-control border border-line bg-paper px-4 py-8 text-center text-sm text-muted">暂无往期记录，最新一期在上方。</p>
      ) : (
        <div className="space-y-7">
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
