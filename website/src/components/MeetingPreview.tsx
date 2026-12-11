import { useEffect } from "react";
import { Calendar, Pencil, Users, X } from "lucide-react";
import type { Meeting } from "@/store/meetings";
import MeetingBody from "@/components/MeetingBody";
import {
  MEETING_KIND_STYLES,
  type MeetingKind,
  type MeetingDateParts,
} from "@/lib/meetingCard";
import type { MeetingAttachment } from "@/lib/uploads";

export interface MeetingPreviewCard {
  meeting: Meeting;
  kind: MeetingKind;
  date: MeetingDateParts;
}

interface MeetingPreviewProps {
  card: MeetingPreviewCard | null;
  onClose: () => void;
  onEdit: (m: Meeting) => void;
  onPreview: (a: MeetingAttachment) => void;
  onOpenImage: (key: string, index: number) => void;
}

/**
 * 组会预览弹窗：紧凑列表里点一行，这里显示完整的纪要 / 图示 / 材料。
 *
 * 层级 z-[100] 故意低于 PdfPreview（z-[110]）和 ImageLightbox（z-[120]），
 * 这样在弹窗里点材料或图片时，预览层叠在上面，关掉后回到本弹窗。
 *
 * Esc 关闭由调用方统一处理：图片灯箱或 PDF 预览开着时，Esc 只关最上面那层。
 */
export default function MeetingPreview({
  card,
  onClose,
  onEdit,
  onPreview,
  onOpenImage,
}: MeetingPreviewProps) {
  // 弹窗打开期间锁住页面滚动，避免背景跟着滚
  useEffect(() => {
    if (!card) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [card]);

  if (!card) return null;

  const { meeting: m, kind, date } = card;
  const style = MEETING_KIND_STYLES[kind];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`组会预览：${m.topic}`}
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏：日期块 + 分类 + 主讲 + 关闭 */}
        <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:gap-4">
          <div
            className={`w-14 shrink-0 rounded-control border border-line/60 py-1.5 text-center ${style.dateBg}`}
            title={`${m.date} ${date.weekday}`}
          >
            <div
              className={`font-serif text-2xl font-bold leading-none tabular-nums ${style.dateText}`}
            >
              {date.day}
            </div>
            <div className="card-meta mt-1 font-semibold text-body-strong">{date.month}</div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`card-chip inline-flex items-center rounded-md border px-2 py-0.5 ${style.chip}`}
              >
                {style.label}
              </span>
              <span className="card-meta inline-flex items-center gap-1">
                <Users size={12} />
                主讲：<span className="font-semibold text-body-strong">{m.speaker}</span>
              </span>
              <span className="card-meta inline-flex items-center gap-1 text-faint">
                <Calendar size={11} />
                {m.date} {date.weekday}
              </span>
            </div>
            <h2 className="mt-2 font-serif text-lg font-semibold leading-snug text-ink sm:text-xl">
              {m.topic}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="icon-btn shrink-0"
            title="关闭（Esc）"
            aria-label="关闭预览"
          >
            <X size={16} />
          </button>
        </div>

        {/* 正文：纪要 / 图示 / 材料，纪要直接给全文 */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          <MeetingBody
            meeting={m}
            onPreview={onPreview}
            onOpenImage={onOpenImage}
            notesExpanded
          />
          {!m.notes && !m.images?.length && !m.attachments?.length && (
            <p className="py-10 text-center text-sm text-faint">这期组会还没有纪要和材料</p>
          )}
        </div>

        {/* 底栏：编辑入口 */}
        <div className="flex items-center justify-end gap-2 border-t border-wash px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(m);
            }}
            className="btn-secondary !py-2"
          >
            <Pencil size={14} />
            编辑这期
          </button>
          <button type="button" onClick={onClose} className="btn-primary !py-2">
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
