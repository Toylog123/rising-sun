/* 直接验证 KaTeX 渲染能力：分式、根号、希腊字母、上下标、求和 */
const katex = require("katex");

const cases = [
  { name: "分式", tex: "\\frac{a}{b}", expect: "mfrac" },
  { name: "根号", tex: "\\sqrt{x}", expect: "sqrt" },
  { name: "希腊字母", tex: "\\alpha + \\beta + \\tau", expect: "alpha" },
  { name: "上下标", tex: "x_i^2", expect: "msupsub" },
  { name: "求和", tex: "\\sum_{i=1}^{n} i", expect: "msupsub" },
  { name: "矩阵环境", tex: "\\begin{matrix} a & b \\\\ c & d \\end{matrix}", expect: "mtable" },
];

let failed = 0;
for (const c of cases) {
  const html = katex.renderToString(c.tex, {
    displayMode: false,
    throwOnError: false,
    strict: "ignore",
    trust: false,
  });
  const pass = html.includes(c.expect) && !html.includes("katex-error");
  console.log(`  ${pass ? "✔" : "✘"} ${c.name} (${c.tex}) → 含 ${c.expect}`);
  if (!pass) failed++;
}
if (failed) {
  console.error(`${failed} 项未通过`);
  process.exit(1);
}
console.log("KaTeX 渲染能力全部通过 ✔");
