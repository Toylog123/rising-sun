import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users, Download, AlertCircle, GraduationCap } from "lucide-react";
import { useMeetingStore, type Meeting } from "@/store/meetings";
import MeetingEditor from "@/components/MeetingEditor";
import PageHeader from "@/components/PageHeader";
import MeetingCard from "@/components/MeetingCard";
import MeetingPreview from "@/components/MeetingPreview";
import { useAppearance } from "@/store/appearance";
import PdfPreview from "@/components/PdfPreview";
import ImageLightbox from "@/components/ImageLightbox";
import { downloadText, timestamp, meetingsToMarkdown } from "@/lib/download";
import { type MeetingAttachment } from "@/lib/uploads";
import {
  classifyMeeting,
  groupByMonth,
  MEETING_KIND_STYLES,
  parseMeetingDate,
} from "@/lib/meetingCard";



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
  const [openCard, setOpenCard] = useState<Meeting | null>(null);
  const cardVariant = useAppearance((s) => s.meetingCard);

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

  const visible = speakerFilter ? sorted.filter((m) => m.speaker === speakerFilter) : sorted;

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

      {/* 按主讲人筛选：一眼看清谁汇报过几次、传了几份材料 */}
      {speakerStats.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-card border border-line bg-paper px-3 py-2.5">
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
            {speakerFilter ? `「${speakerFilter}」还没有组会记录` : "还没有组会记录"}
          </p>
          <button onClick={openAdd} className="btn-primary mt-4">
            <Plus size={15} />
            添加第一期组会
          </button>
        </div>
      ) : cardVariant === "grid" ? (
        <div className="space-y-10">
          {monthGroups.map((group) => (
            <section key={group.group}>
              <header className="mb-4 flex items-baseline gap-3 border-b border-line pb-3">
                <h2 className="font-serif text-lg font-bold text-ink lg:text-xl">{group.label}</h2>
                <span className="card-meta">共 {group.items.length} 场</span>
              </header>
              <div className="grid gap-4 lg:grid-cols-2">
                {group.cards.map((c) => (
                  <MeetingCard key={c.meeting.id} {...c} onEdit={openEdit} onPreview={setPreview} onOpenImage={(key, index) => setLightbox({ key, index })} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {monthGroups.map((group) => (
            <section
              key={group.group}
              className={
                cardVariant === "compact"
                  ? ""
                  : "grid gap-4 border-t border-line pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[9rem_minmax(0,1fr)] lg:gap-8"
              }
            >
              {/* 月份分组标题：宽屏作为左侧日期栏，手机置于记录上方 */}
              <header
                className={
                  cardVariant === "compact"
                    ? "mb-3 flex items-baseline gap-3"
                    : "lg:sticky lg:top-24 lg:self-start"
                }
              >
                <div className="flex items-baseline gap-3 lg:block">
                  <h2 className="font-serif text-lg font-bold whitespace-nowrap text-ink lg:text-xl">
                    {group.label}
                  </h2>
                  <span className="card-meta whitespace-nowrap lg:mt-2 lg:block">
                    共 {group.items.length} 场
                  </span>
                </div>
                {cardVariant === "timeline" && (
                  <span className="mt-3 hidden h-px w-12 bg-accent-solid lg:block" aria-hidden="true" />
                )}
              </header>

              {cardVariant === "compact" ? (
                <div className="space-y-2">
                  {group.cards.map((c) => (
                    <MeetingCard key={c.meeting.id} {...c} onEdit={openEdit} onPreview={setPreview} onOpenImage={(key, index) => setLightbox({ key, index })} onOpen={setOpenCard} />
                  ))}
                </div>
              ) : (
                /* 时间轴：竖线贯穿整组，节点与卡片日期块对齐 */
                <div className="relative min-w-0 space-y-4 pl-9 sm:pl-11">
                  <span
                    className="absolute bottom-3 left-[11px] top-3 w-px bg-line-strong sm:left-[15px]"
                    aria-hidden="true"
                  />
                  {group.cards.map((c) => (
                    <div key={c.meeting.id} className="relative">
                      {/* 时间轴节点：与卡片类型同色，滚动时一眼分辨场次性质 */}
                      <span
                        className={`absolute -left-[31px] top-6 h-3 w-3 rounded-full ring-4 ring-canvas sm:-left-[35px] ${
                          MEETING_KIND_STYLES[c.kind].node
                        }`}
                        aria-hidden="true"
                      />
                      <MeetingCard {...c} onEdit={openEdit} onPreview={setPreview} onOpenImage={(key, index) => setLightbox({ key, index })} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <MeetingEditor
        open={editorOpen}
        initial={editing}
        onClose={() => setEditorOpen(false)}
      />

      <MeetingPreview
        card={openCard ? { meeting: openCard, kind: classifyMeeting(openCard), date: parseMeetingDate(openCard.date) } : null}
        onClose={() => setOpenCard(null)}
        onEdit={openEdit}
        onPreview={setPreview}
        onOpenImage={(key, index) => setLightbox({ key, index })}
      />

      <PdfPreview attachment={preview} onClose={() => setPreview(null)} />

      {lightbox && (
        <ImageLightbox
          images={meetings.find((m) => m.id === lightbox.key)?.images ?? []}
          index={lightbox.index}
          onIndexChange={(next) => setLightbox(next === null ? null : { ...lightbox, index: next })}
          title={meetings.find((m) => m.id === lightbox.key)?.topic}
        />
      )}
    </div>
  );
}
