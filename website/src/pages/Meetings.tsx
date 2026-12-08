import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Calendar, Users, FileText, Download, Paperclip, Eye, AlertCircle, GraduationCap, Images } from "lucide-react";
import { useMeetingStore, type Meeting } from "@/store/meetings";
import MeetingEditor from "@/components/MeetingEditor";
import PdfPreview from "@/components/PdfPreview";
import CollapsibleText from "@/components/CollapsibleText";
import ImageLightbox from "@/components/ImageLightbox";
import FigureCarousel from "@/components/FigureCarousel";
import { downloadText, timestamp, meetingsToMarkdown } from "@/lib/download";
import { formatBytes, type MeetingAttachment } from "@/lib/uploads";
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
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12">
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-control bg-gradient-to-br from-accent to-accent-deep text-white shadow-brand shadow-hairline ring-1 ring-inset ring-white/15">
            <Users size={20} />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink">组会记录</h1>
            <p className="text-sm text-muted mt-1">
              每周组会的简要纪要与汇报材料 · 共 {meetings.length} 期
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/degree-requirements"
            title="学位授予与评阅要求、紧密相关成果范围目录"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-sm text-muted hover:border-accent/40 hover:text-accent transition-colors"
          >
            <GraduationCap size={14} />
            学位要求
          </Link>
          <button
            onClick={() => pull()}
            disabled={syncStatus === "pulling"}
            className="rounded-xl border border-line bg-paper px-3 py-2 text-sm text-muted hover:border-accent/40 transition-colors disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-sm text-muted hover:border-accent/40 hover:text-accent transition-colors"
          >
            <Download size={14} />
            导出
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-accent-deep"
          >
            <Plus size={15} />
            新增组会
          </button>
        </div>
      </div>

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
        <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-line/70 bg-paper px-3 py-2.5">
          <span className="mr-1 text-xs font-medium text-muted">按主讲人：</span>
          <button
            onClick={() => setSpeakerFilter(null)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              speakerFilter === null
                ? "bg-accent text-white"
                : "border border-line bg-paper text-muted hover:border-accent/40"
            }`}
          >
            全部 {sorted.length}
          </button>
          {speakerStats.map(([name, st]) => (
            <button
              key={name}
              onClick={() => setSpeakerFilter(speakerFilter === name ? null : name)}
              title={`最近一次：${st.last}`}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                speakerFilter === name
                  ? "bg-accent text-white"
                  : "border border-line bg-paper text-muted hover:border-accent/40"
              }`}
            >
              {name} {st.count}
              {st.files > 0 && (
                <span className="ml-1 opacity-70">· {st.files} 份材料</span>
              )}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-paper border border-line px-6 py-16 text-center">
          <Users size={32} className="mx-auto text-faint" />
          <p className="mt-3 text-sm text-muted">
            {speakerFilter ? `「${speakerFilter}」还没有组会记录` : "还没有组会记录"}
          </p>
          <button
            onClick={openAdd}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white"
          >
            <Plus size={15} />
            添加第一期组会
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {monthGroups.map((group) => (
            <section
              key={group.group}
              className="grid gap-4 border-t border-line pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[9rem_minmax(0,1fr)] lg:gap-8"
            >
              {/* 月份分组标题：宽屏作为左侧日期栏，手机置于记录上方 */}
              <header className="lg:sticky lg:top-24 lg:self-start">
                <div className="flex items-baseline gap-3 lg:block">
                  <h2 className="font-serif text-lg font-bold text-ink whitespace-nowrap lg:text-xl">
                    {group.label}
                  </h2>
                  <span className="card-meta whitespace-nowrap lg:mt-2 lg:block">
                    共 {group.items.length} 场
                  </span>
                </div>
                <span className="mt-3 hidden h-px w-12 bg-accent lg:block" aria-hidden="true" />
              </header>

              {/* 时间轴：竖线贯穿整组，节点与卡片日期块对齐 */}
              <div className="relative min-w-0 space-y-4 pl-9 sm:pl-11">
                <span className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-px bg-line-strong" aria-hidden="true" />

                {group.cards.map(({ meeting: m, kind, date }) => {
                  const style = MEETING_KIND_STYLES[kind];
                  return (
                    <article
                      key={m.id}
                      className="relative rounded-2xl bg-paper border border-line/70 p-4 sm:p-5 transition-colors hover:shadow-sm hover:border-accent/40 overflow-visible"
                    >
                      {/* 时间轴节点：与卡片类型同色，滚动时一眼分辨场次性质 */}
                      <span
                        className={`absolute -left-[31px] sm:-left-[35px] top-6 h-3 w-3 rounded-full ring-4 ring-canvas ${style.node}`}
                        aria-hidden="true"
                      />
                      {/* 顶部分类色条：每类不同颜色，强化卡片间差异 */}
                      <span className={`absolute left-0 top-0 h-full w-1 rounded-l-2xl ${style.bar}`} aria-hidden="true" />

                      <div className="flex items-start gap-3 sm:gap-4">
                        {/* 大号日期块：整张卡片最强的视觉锚点 */}
                        <div
                          className={`shrink-0 w-14 sm:w-16 rounded-lg border border-line/60 py-1.5 text-center ${style.dateBg}`}
                          title={`${m.date} ${date.weekday}`}
                        >
                          <div className={`font-serif text-2xl sm:text-3xl font-bold leading-none ${style.dateText}`}>
                            {date.day}
                          </div>
                          <div className="card-meta mt-1 font-semibold text-body-strong">
                            {date.month}
                          </div>
                          <div className="card-meta text-[10px]">{date.weekday}</div>
                        </div>

                        {/* 主内容：分类 / 主讲人 / 主题 */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`card-chip inline-flex items-center rounded-md border px-2 py-0.5 ${style.chip}`}>
                              {style.label}
                            </span>
                            <span className="card-meta inline-flex items-center gap-1">
                              <Users size={12} />
                              主讲：<span className="font-semibold text-body-strong">{m.speaker}</span>
                            </span>
                            <span className="card-meta inline-flex items-center gap-1 text-faint">
                              <Calendar size={11} />
                              {date.year}
                            </span>
                          </div>
                          <h3 className="mt-2 font-serif text-base sm:text-lg font-semibold text-ink leading-snug">
                            {m.topic}
                          </h3>
                        </div>

                        <button
                          onClick={() => openEdit(m)}
                          className="shrink-0 p-1.5 rounded-md text-muted hover:text-accent hover:bg-wash transition-colors"
                          title="编辑"
                        >
                          <Pencil size={14} />
                        </button>
                      </div>

                      {m.notes && (
                        <div className="mt-3 pt-3 border-t border-wash">
                          <div className="card-label flex items-center gap-1.5 mb-1.5">
                            <FileText size={12} />
                            纪要
                          </div>
                          <CollapsibleText text={m.notes} />
                        </div>
                      )}

                      {/* 关键图示：单栏轮播，点击放大看大图 */}
                      {m.images && m.images.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-wash">
                          <div className="card-label flex items-center gap-1.5 mb-2">
                            <Images size={12} />
                            关键图示 <span className="card-meta ml-1 font-normal tracking-normal">· 共 {m.images.length} 张，点击放大</span>
                          </div>
                          <FigureCarousel
                            images={m.images}
                            onOpen={(idx) => setLightbox({ key: m.id, index: idx })}
                          />
                        </div>
                      )}

                      {m.attachments && m.attachments.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-wash">
                          <div className="card-label flex items-center gap-1.5 mb-2">
                            <Paperclip size={12} />
                            汇报材料
                          </div>
                          <ul className="flex flex-wrap gap-2">
                            {m.attachments.map((a) => (
                              <li key={a.path}>
                                <button
                                  onClick={() => setPreview(a)}
                                  title="点击预览 PDF"
                                  className="card-meta inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-body-strong hover:border-accent/50 hover:text-accent transition-colors max-w-[260px]"
                                >
                                  <Eye size={12} className="shrink-0 text-accent" />
                                  <span className="truncate">{a.name}</span>
                                  <span className="shrink-0 text-faint">{formatBytes(a.size)}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <MeetingEditor
        open={editorOpen}
        initial={editing}
        onClose={() => setEditorOpen(false)}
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
