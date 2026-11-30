/* 组会关键图示：单栏轮播 + 灯箱预览 验证（Playwright） */
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:5183/rising-sun";
let pass = 0;
let fail = 0;
function check(name, ok) {
  console.log(`${ok ? "✓" : "✗"} ${name}`);
  ok ? pass++ : fail++;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("https://api.github.com/**", (r) => r.abort());
  await page.goto(`${BASE}/meetings`, { waitUntil: "networkidle" });

  const article = page.locator("article", { hasText: "韬定律与逻辑折叠" }).first();
  check("周雨时记录卡片存在", await article.count() === 1);
  check("关键图示标题出现", (await article.innerText()).includes("关键图示"));
  check("标题显示共 23 张", (await article.innerText()).includes("共 23 张"));

  // 单栏轮播：23 张图叠放，只有当前一张 opacity-100
  const imgs = article.locator("img[alt]");
  check("轮播含 23 张图", await imgs.count() === 23);
  const visible = await imgs.evaluateAll((all) =>
    all.filter((i) => parseFloat(getComputedStyle(i).opacity) > 0.9 && i.complete && i.naturalWidth > 0).length
  );
  check("当前仅 1 张可见且真实加载", visible === 1);
  const failedImgs = await imgs.evaluateAll((all) => all.filter((i) => i.complete && i.naturalWidth === 0).length);
  check("无图片加载失败", failedImgs === 0);
  const counter = await article.locator("text=/^1 \\/ 23$/").count();
  check("计数显示 1/23", counter > 0);
  check("首图图注正确", (await article.innerText()).includes("时间尺度跨 12 个数量级"));

  // 下一张 / 上一张
  const next = article.getByTitle("下一张");
  await next.click();
  await page.waitForTimeout(600);
  check("下一张切到 2/23", (await article.innerText()).includes("2 / 23"));
  check("切换后图注更新", (await article.innerText()).includes("逻辑折叠结构"));
  await article.getByTitle("上一张").click();
  await page.waitForTimeout(600);
  check("上一张切回 1/23", (await article.innerText()).includes("1 / 23"));

  // 圆点跳转（最后一个圆点）
  const dots = article.locator('button[aria-label^="第 "]');
  check("圆点数量为 23", await dots.count() === 23);
  await dots.last().click();
  await page.waitForTimeout(600);
  check("圆点跳到 23/23", (await article.innerText()).includes("23 / 23"));
  check("末图图注正确", (await article.innerText()).includes("五条渠道推进时间表"));

  // 灯箱
  await article.locator("button[title='放大查看']").click();
  await page.waitForTimeout(200);
  check("灯箱打开显示 23/23", await page.locator("text=/^23 \\/ 23$/").count() > 0);
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(150);
  check("灯箱方向键切到 22/23", await page.locator("text=/^22 \\/ 23$/").count() > 0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  check("Esc 关闭灯箱", await page.locator("text=/^22 \\/ 23$/").count() === 0);

  // 图标方向回归
  const expandBtn = article.locator("button", { hasText: "展开全文" }).first();
  const downCls = await expandBtn.locator("svg").getAttribute("class");
  check("收起态箭头向下", downCls.includes("chevron-down"));
  await expandBtn.click();
  await page.waitForTimeout(150);
  const upBtn = article.locator("button", { hasText: "收起" }).first();
  const upCls = await upBtn.locator("svg").getAttribute("class");
  check("展开态箭头向上", upCls.includes("chevron-up"));

  check("无页面报错", errors.length === 0);

  // 移动端
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check("移动端无横向溢出", !hasOverflow);

  await browser.close();
  console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error("验证异常:", e);
  process.exit(1);
});
