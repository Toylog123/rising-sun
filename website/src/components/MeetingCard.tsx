import { Pencil, Eye } from "lucide-react";
import type { Meeting } from "@/store/meetings";
import {
  MEETING_KIND_STYLES,
  type MeetingKind,
  type MeetingDateParts,
} from "@/lib/meetingCard";

export interface MeetingCardProps {
  meeting: Meeting;
  kind: MeetingKind;
  date: MeetingDateParts;
  onEdit: (m: Meeting) => void;
  /** 点整行打开预览弹窗 */
  onOpen: (m: Meeting) => void;
}

/**
 * 组会记录：一行一条。
 *
 * 纪要 / 图示 / 材料不在列表里就地展开——展开后单条记录会把整页撑长，
 * 扫读「谁讲了啥」反而更难。点击标题或「预览」弹出 MeetingPreview。
 */
export default function MeetingCard({
  meeting: m,
  kind,
  date,
  onEdit,
  onOpen,
}: MeetingCardProps) {
  const style = MEETING_KIND_STYLES[kind];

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
        onClick={() => onOpen(m)}
        aria-haspopup="dialog"
        className="min-w-0 flex-1 text-left font-serif text-base font-semibold leading-snug text-ink transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        {m.topic}
      </button>

      <span className="card-meta shrink-0">主讲 {m.speaker}</span>
      {(m.attachments?.length ?? 0) > 0 && (
        <span className="card-meta shrink-0">{m.attachments!.length} 份材料</span>
      )}
      {(m.images?.length ?? 0) > 0 && (
        <span className="card-meta shrink-0">{m.images!.length} 张图</span>
      )}

      <button
        type="button"
        onClick={() => onOpen(m)}
        className="link-action shrink-0"
        aria-haspopup="dialog"
      >
        <Eye size={13} />
        预览
      </button>
      <button
        type="button"
        onClick={() => onEdit(m)}
        className="icon-btn shrink-0"
        title="编辑"
        aria-label={`编辑「${m.topic}」`}
      >
        <Pencil size={14} />
      </button>
    </article>
  );
}