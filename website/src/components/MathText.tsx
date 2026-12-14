import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { tokenizeMathText } from "@/lib/mathText";

/**
 * 把一段文本里的 LaTeX 公式渲染成数学公式，其余部分保持原样。
 *
 * 支持的写法（覆盖常见 Markdown / LaTeX 习惯）：
 *   - 行内公式：$...$  或  \(...\)
 *   - 独立公式：$$...$$ 或  \[...\]
 *
 * 设计原则：
 *   1. 安全优先——公式语法有误时用 katex 的 throwOnError:false 降级显示原文，
 *      绝不因为一条坏公式让整页崩掉。
 *   2. 不误伤普通文本——只有成对出现的定界符才会被当作公式；
 *      文本里的「¥100 $ 折扣」这类单个 $ 不会触发渲染。
 *   3. 保留换行——普通文本片段按 \n 原样输出，交给外层的 whitespace-pre-wrap 处理。
 */
function renderMath(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false, // 语法错误时渲染成红色原文，而不是抛异常
    strict: "ignore", // 容忍 \dfrac 等非严格命令，兼容论文里常见写法
    trust: false, // 禁用 \href 等可能带来副作用的命令
    // 默认 htmlAndMathml：视觉渲染用 HTML，同时输出 MathML 供屏幕阅读器识别
  });
}

export default function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const segments = useMemo(() => tokenizeMathText(text ?? ""), [text]);

  // 没有公式时走最简路径，和原来的纯文本渲染完全一致
  if (!segments.some((s) => s.type !== "text")) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          return <span key={i}>{seg.value}</span>;
        }
        const html = renderMath(seg.value, seg.type === "block");
        if (seg.type === "block") {
          return (
            <span
              key={i}
              className="math-block my-2 block overflow-x-auto text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={i}
            className="math-inline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
