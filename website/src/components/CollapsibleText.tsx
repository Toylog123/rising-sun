import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import MathText from "./MathText";

/**
 * 长的纪要默认只显示开头几行，点「展开」看全文。
 *
 * 为什么要这个：组会纪要如果写得很细（像论文笔记），一页会被单条记录撑满，
 * 扫一眼就知道「这次谁讲了啥」变得很费劲。默认折叠 + 可展开，两种需求都能满足。
 */
const PREVIEW_LINES = 4;

export default function CollapsibleText({
  text,
  defaultOpen = false,
}: {
  text: string;
  /** 预览弹窗里直接给全文，不折叠 */
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const lines = text.split("\n");
  const long = lines.length > PREVIEW_LINES;

  if (!long) {
    return (
      <p className="card-note whitespace-pre-wrap">
        <MathText text={text} />
      </p>
    );
  }

  return (
    <div>
      <p className={`card-note whitespace-pre-wrap ${open ? "" : "line-clamp-4"}`}>
        <MathText text={text} />
      </p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="link-action mt-1"
      >
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {open ? "收起" : `展开全文（${text.length} 字）`}
      </button>
    </div>
  );
}
