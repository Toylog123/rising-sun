/**
 * LaTeX 数学文本解析：把一段文本切成「普通文本 / 行内公式 / 独立公式」三类片段。
 * 从 React 组件中抽离成纯函数，方便单独测试与复用。
 *
 * 支持的定界符（覆盖常见 Markdown / LaTeX 习惯）：
 *   行内：$...$   \(...\)
 *   独立：$$...$$  \[...\]
 *
 * 关键约束：
 *   - 只有成对的定界符才会被识别，落单的 $ 保持为普通文本（避免误伤价格等）。
 *   - 行内公式不允许跨行，避免一个落单的 $ 吞掉后面整段文字。
 *   - 每次调用新建正则，避免 g 标志的 lastIndex 在多次调用间串状态。
 */

export type Segment =
  | { type: "text"; value: string }
  | { type: "inline"; value: string }
  | { type: "block"; value: string };

const TOKEN_SOURCE =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/.source;

export function tokenizeMathText(input: string): Segment[] {
  const segments: Segment[] = [];
  if (!input) return segments;

  const re = new RegExp(TOKEN_SOURCE, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: input.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ type: "block", value: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ type: "block", value: match[2] });
    } else if (match[3] !== undefined) {
      segments.push({ type: "inline", value: match[3] });
    } else if (match[4] !== undefined) {
      segments.push({ type: "inline", value: match[4] });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: "text", value: input.slice(lastIndex) });
  }
  return segments;
}
