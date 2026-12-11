import { Eye, FileText, Images, Paperclip } from "lucide-react";
import type { Meeting } from "@/store/meetings";
import CollapsibleText from "@/components/CollapsibleText";
import FigureCarousel from "@/components/FigureCarousel";
import { formatBytes, type MeetingAttachment } from "@/lib/uploads";

export interface MeetingBodyProps {
  meeting: Meeting;
  onPreview: (a: MeetingAttachment) => void;
  onOpenImage: (key: string, index: number) => void;
  /** 弹窗里纪要直接给全文，不再折叠 */
  notesExpanded?: boolean;
}

/**
 * 组会卡片正文的三段：纪要 / 关键图示 / 汇报材料。
 *
 * 抽出来给 MeetingCard（时间轴、网格版式）和 MeetingPreview（紧凑列表的预览弹窗）共用：
 * 两处要显示的内容完全一样，只是外框不同，复制一份就会各改各的。
 */
export default function MeetingBody({
  meeting: m,
  onPreview,
  onOpenImage,
  notesExpanded,
}: MeetingBodyProps) {
  return (
    <>
      {m.notes ? (
        <div className="mt-3 border-t border-line pt-3">
          <div className="card-label mb-1.5 flex items-center gap-1.5">
            <FileText size={12} />
            纪要
          </div>
          <CollapsibleText text={m.notes} defaultOpen={notesExpanded} />
        </div>
      ) : null}

      {m.images && m.images.length > 0 ? (
        <div className="mt-3 border-t border-line pt-3">
          <div className="card-label mb-2 flex items-center gap-1.5">
            <Images size={12} />
            关键图示
            <span className="card-meta ml-1 font-normal tracking-normal">
              · 共 {m.images.length} 张，点击放大
            </span>
          </div>
          <FigureCarousel images={m.images} onOpen={(idx) => onOpenImage(m.id, idx)} />
        </div>
      ) : null}

      {m.attachments && m.attachments.length > 0 ? (
        <div className="mt-3 border-t border-line pt-3">
          <div className="card-label mb-2 flex items-center gap-1.5">
            <Paperclip size={12} />
            汇报材料
          </div>
          <ul className="flex flex-wrap gap-2">
            {m.attachments.map((a) => (
              <li key={a.path}>
                <button
                  type="button"
                  onClick={() => onPreview(a)}
                  title="点击预览 PDF"
                  className="card-meta inline-flex max-w-[260px] items-center gap-1.5 rounded-control border border-line bg-paper px-2.5 py-1.5 text-body-strong transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Eye size={12} className="shrink-0 text-accent" />
                  <span className="truncate">{a.name}</span>
                  <span className="shrink-0 text-faint">{formatBytes(a.size)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
