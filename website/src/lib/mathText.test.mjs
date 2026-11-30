/**
 * LaTeX 解析器的自检脚本（不依赖测试框架，直接 node 跑）。
 *
 * 覆盖：行内/独立公式的四种定界符、普通文本不误伤、
 *       公式片段内容正确、空串与落单定界符的安全降级。
 *
 * 运行：见 package.json 的 test 脚本
 */
import { tokenizeMathText } from "./mathText.ts";

let failed = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`  ✔ ${name}`);
  } else {
    failed++;
    console.log(`  ✘ ${name}\n      期望: ${e}\n      实际: ${a}`);
  }
}

console.log("mathText 解析器自检：");

// 1. 纯普通文本原样返回，不产生任何公式片段
check(
  "纯中文文本不误伤",
  tokenizeMathText("用功能等价的重综合网表作补丁，SAT 判等价线网"),
  [{ type: "text", value: "用功能等价的重综合网表作补丁，SAT 判等价线网" }]
);

// 2. 行内公式 $...$
check(
  "行内公式 $G_L$ 替换 $F_L$",
  tokenizeMathText("关键路径最小割 → $G_L$ 替换 $F_L$，切割失败重试"),
  [
    { type: "text", value: "关键路径最小割 → " },
    { type: "inline", value: "G_L" },
    { type: "text", value: " 替换 " },
    { type: "inline", value: "F_L" },
    { type: "text", value: "，切割失败重试" },
  ]
);

// 3. 行内公式 \(...\)
check(
  "行内公式 \\(...\\)",
  tokenizeMathText("希腊字母 \\(\\alpha\\) 与 \\(\\beta\\)"),
  [
    { type: "text", value: "希腊字母 " },
    { type: "inline", value: "\\alpha" },
    { type: "text", value: " 与 " },
    { type: "inline", value: "\\beta" },
  ]
);

// 4. 独立公式 $$...$$
check(
  "独立公式 $$...$$",
  tokenizeMathText("分成如下：\n$$E = mc^2$$\n结束"),
  [
    { type: "text", value: "分成如下：\n" },
    { type: "block", value: "E = mc^2" },
    { type: "text", value: "\n结束" },
  ]
);

// 5. 独立公式 \[...\]
check(
  "独立公式 \\[...\\]",
  tokenizeMathText("\\[\\frac{a}{b}\\]"),
  [{ type: "block", value: "\\frac{a}{b}" }]
);

// 6. 落单的 $ 不算公式（价格场景）
check(
  "落单的 $ 保持普通文本",
  tokenizeMathText("价格是 $100 美元，不渲染"),
  [{ type: "text", value: "价格是 $100 美元，不渲染" }]
);

// 7. 行内公式不跨行：一个 $ 后面隔了换行不会有公式
check(
  "行内公式不跨行吞并",
  tokenizeMathText("开头 $12\n下一行文字 34$"),
  [{ type: "text", value: "开头 $12\n下一行文字 34$" }]
);

// 8. 空串安全
check("空串", tokenizeMathText(""), []);

// 9. 常见 LaTeX 符号/分式/根号内容被完整保留为公式体
check(
  "分式与根号内容完整保留",
  tokenizeMathText("$\\frac{1}{\\sqrt{x}} + \\sum_{i=1}^{n} \\tau_i$"),
  [{ type: "inline", value: "\\frac{1}{\\sqrt{x}} + \\sum_{i=1}^{n} \\tau_i" }]
);

// 10. 连续两处公式中间无文本
check(
  "相邻公式正确切分",
  tokenizeMathText("$a$ $b$"),
  [
    { type: "inline", value: "a" },
    { type: "text", value: " " },
    { type: "inline", value: "b" },
  ]
);

if (failed > 0) {
  console.error(`\n${failed} 项检查未通过`);
  process.exit(1);
}
console.log("\n全部通过 ✔");
