import { Pencil, Calendar, Users, Eye } from "lucide-react";
import type { Meeting } from "@/store/meetings";
import MeetingBody from "@/components/MeetingBody";
import {
  MEETING_KIND_STYLES,
  type MeetingKind,
  type MeetingDateParts,
} from "@/lib/meetingCard";
import { useAppearance } from "@/store/appearance";
import type { MeetingAttachment } from "@/lib/uploads";

export interface MeetingCardProps {
  meeting: Meeting;
  kind: MeetingKind;
  date: MeetingDateParts;
  onEdit: (m: Meeting) => void;
  onPreview: (a: MeetingAttachment) => void;
  onOpenImage: (key: string, index: number) => void;
  /** 紧凑列表版式：点整行打开预览弹窗 */
  onOpen?: (m: Meeting) => void;
}

/**
 * 组会卡片。
 *
 * 拆出来的原因：原来 Meetings.tsx 里一张卡片内联了 120 多行 JSX，
 * 现在要支持三种版式（时间轴 / 双栏网格 / 紧凑列表），内联写法会复制三份。
 *
 * 改造前卡片上的三处问题在这里一并修掉：
 *   1. 卡片是 bg-paper 压在 bg-canvas 的页面上，边框只有 border-line/70，
 *      加上四周 3 个不同底色的 blur 光晕，卡片边界其实是糊的。
 *      现在用 .surface（shadow-soft + 上缘高光）让纸面真正浮起来。
 *   2. 左侧那条「分类色条」用 h-full + rounded-l-2xl 贴在 overflow-visible 的
 *      容器上，视觉上像一条溢出到卡片外的细线。现在改成卡片内左侧实心条。
 *   3. 编辑按钮是 p-1.5（28px 命中区，图标 14px），点起来偏小。改用 icon-btn。
 *
 * 紧凑列表里纪要 / 图示 / 材料不再就地展开，改为点整行弹 MeetingPreview：
 * 展开后单条记录会把整页撑长，扫读「谁讲了啥」反而更难。
 */
export default function MeetingCard({
  meeting: m,
  kind,
  date,
  onEdit,
  onPreview,
  onOpenImage,
  onOpen,
}: MeetingCardProps) {
  const variant = useAppearance((s) => s.meetingCard);
  const style = MEETING_KIND_STYLES[kind];

  const meta = (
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
  );

  const editBtn = (
    <button
      type="button"
      onClick={() => onEdit(m)}
      className="icon-btn shrink-0"
      title="编辑"
      aria-label={`编辑「${m.topic}」`}
    >
      <Pencil size={14} />
    </button>
  );

  /* ---------- C 紧凑列表：一行一条，点整行打开预览 ---------- */
  if (variant === "compact") {
    return (
      <article className="surface surface-hover flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
        <span
          className={`w-14 shrink-0 rounded-tag border border-line/60 py-1 text-center ${style.dateBg}`}
          title={`${m.date} ${date.weekday}`}
        >
          <span className={`font-serif text-base font-bold leading-none tabular-nums ${style.dateText}`}>
            {date.day}
          </span>
          <span className="card-meta ml-1">{date.month}</span>
        </span>
        <span className={`card-chip inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 ${style.chip}`}>
          {style.label}
        </span>

        {/* 标题做成按钮：整行可点，键盘也能聚焦 */}
        <button
          type="button"
          onClick={() => onOpen?.(m)}
          aria-haspopup="dialog"
          className="min-w-0 flex-1 text-left font-serif text-base font-semibold leading-snug text-ink transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          {m.topic}
        </button>

        <span className="card-meta shrink-0">主讲 {m.speaker}</span>
        {(m.attachments?.length ?? 0) > 0 && (
          <span className="card-meta shrink-0">
            {m.attachments!.length} 份材料
          </span>
        )}
        {(m.images?.length ?? 0) > 0 && (
          <span className="card-meta shrink-0">{m.images!.length} 张图</span>
        )}

        <button
          type="button"
          onClick={() => onOpen?.(m)}
          className="link-action shrink-0"
          aria-haspopup="dialog"
        >
          <Eye size={13} />
          预览
        </button>
        {editBtn}
      </article>
    );
  }

  /* ---------- A 时间轴 / B 双栏网格共用同一张卡片 ---------- */
  return (
    <article
      className={`surface surface-hover relative overflow-hidden p-4 sm:p-5 ${
        variant === "grid" ? "flex h-full flex-col" : ""
      }`}
    >
      {/* 分类色条：改成卡片内部的左侧实心条，不再溢出到卡片外 */}
      <span
        className={`absolute inset-y-0 left-0 w-1 ${style.bar}`}
        aria-hidden="true"
      />

      <div className="flex items-start gap-3 sm:gap-4">
        {/* 大号日期块：整张卡片最强的视觉锚点 */}
        <div
          className={`w-14 shrink-0 rounded-control border border-line/60 py-1.5 text-center sm:w-16 ${style.dateBg}`}
          title={`${m.date} ${date.weekday}`}
        >
          <div className={`font-serif text-2xl font-bold leading-none tabular-nums sm:text-3xl ${style.dateText}`}>
            {date.day}
          </div>
          <div className="card-meta mt-1 font-semibold text-body-strong">{date.month}</div>
          <div className="card-meta">{date.weekday}</div>
        </div>

        <div className="min-w-0 flex-1">
          {meta}
          <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-ink sm:text-lg">
            {m.topic}
          </h3>
        </div>

        {editBtn}
      </div>

      <div className={variant === "grid" ? "flex-1" : ""}>
        <MeetingBody meeting={m} onPreview={onPreview} onOpenImage={onOpenImage} />
      </div>
    </article>
  );
}
