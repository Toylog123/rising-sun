import { Pencil, Eye, Ellipsis } from "lucide-react";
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
    <article className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-control border border-line bg-paper px-3 py-2.5 transition-colors hover:border-accent-line sm:grid-cols-[3.5rem_auto_minmax(0,1fr)_auto_auto_auto] sm:px-4">
      <span
        className="row-span-2 rounded-tag bg-wash py-1 text-center sm:row-span-1"
        title={`${m.date} ${date.weekday}`}
      >
        <span className="font-serif text-base font-bold leading-none tabular-nums text-accent-deep">
          {date.day}
        </span>
        <span className="card-meta ml-1">{date.month}</span>
      </span>
      <span className="card-chip hidden w-fit shrink-0 items-center rounded-full border border-line bg-wash px-2 py-0.5 text-muted sm:inline-flex">
        {style.label}
      </span>

      {/* 标题做成按钮：整行可点，键盘也能聚焦 */}
      <button
        type="button"
        onClick={() => onOpen(m)}
        aria-haspopup="dialog"
        className="min-w-0 break-words text-left font-serif text-base font-semibold leading-snug text-ink transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        {m.topic}
      </button>

      <span className="card-meta col-start-2 row-start-2 min-w-0 sm:col-auto sm:row-auto">
        主讲 {m.speaker}
        {!!m.attachments?.length && <> · {m.attachments.length} 份材料</>}
        {!!m.images?.length && <> · {m.images.length} 张图</>}
      </span>
      <button type="button" onClick={() => onOpen(m)}
        className="link-action col-start-3 row-start-1 shrink-0 rounded-control bg-accent-wash px-2.5 py-1.5 font-medium text-accent-deep hover:bg-accent-soft sm:col-auto sm:row-auto"
        aria-haspopup="dialog">
        <Eye size={13} aria-hidden="true" />
        {m.attachments?.length || m.images?.length ? "预览材料" : "预览纪要"}
      </button>
      <details className="relative col-start-3 row-start-2 justify-self-end sm:col-auto sm:row-auto">
        <summary className="icon-btn cursor-pointer list-none [&::-webkit-details-marker]:hidden"
          aria-label={"更多操作：" + m.topic} title="更多操作">
          <Ellipsis size={17} aria-hidden="true" />
        </summary>
        <div className="absolute right-0 z-10 mt-1 min-w-24 rounded-control border border-line bg-paper p-1 shadow-lg">
          <button type="button" className="link-action w-full whitespace-nowrap rounded-control px-2 py-1.5 hover:bg-wash"
            onClick={(event) => {
              event.currentTarget.closest("details")?.removeAttribute("open");
              onEdit(m);
            }}>
            <Pencil size={14} aria-hidden="true" /> 编辑
          </button>
        </div>
      </details>
    </article>
  );
}