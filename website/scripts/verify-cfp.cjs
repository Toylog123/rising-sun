const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));

  // 拦截 GitHub pull，保证看到 seed 数据
  await page.route("https://api.github.com/**", (r) => r.abort());

  await page.goto("http://127.0.0.1:5183/rising-sun/degree-requirements", { waitUntil: "networkidle" });
  const guideBtn = page.locator("h2", { hasText: "投稿指南" }).locator("..");
  await guideBtn.click();
  await page.waitForTimeout(300);
  const cfpSection = page.locator("h2", { hasText: "二、近期征稿与截稿提醒" }).locator("..");
  if (await cfpSection.count()) { await cfpSection.click(); await page.waitForTimeout(300); }

  const results = [];
  const check = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} | ${name}`);

  check("近期征稿标题出现", await page.locator("h3", { hasText: "近期征稿" }).count() > 0);
  const cards = page.locator("article");
  const cardCount = await cards.count();
  check(`征稿卡片数量=60（实际 ${cardCount}）`, cardCount === 60);
  check("总数标注出现", (await page.locator("body").innerText()).includes("共 60 条"));

  // 即将截止置顶；高亮即首卡；滚动投稿紧随其后
  const highlight = page.locator("article", { has: page.locator("text=最近截止") });
  check("存在唯一高亮卡片", await highlight.count() === 1);
  const firstCardText = await cards.first().innerText();
  check("首卡为即将截止（置顶）", /今天截止|明天截止|还剩 \d+ 天/.test(firstCardText));
  check("首卡即高亮卡", await cards.first().locator("text=最近截止").count() > 0);
  const highlightText = await highlight.first().innerText();
  check("高亮卡为 DATE 2027 通道", highlightText.includes("DATE 2027"));

  // 开会时间字段（高亮卡是会议）
  check("开会时间标签出现", highlightText.includes("会议 / 刊期") || highlightText.includes("2027-03-22"));
  check("地点字段出现", (await page.locator("body").innerText()).includes("Dresden"));

  // —— 三维筛选：类型 / 等级 / 分类 ——
  const typeRow = page.locator("div").filter({ has: page.locator("span", { hasText: "类型" }) });
  check("类型筛选行存在", await page.getByText("类型", { exact: true }).count() > 0);
  check("等级筛选行存在", await page.getByText("等级", { exact: true }).count() > 0);

  // 等级筛选：CCF A
  await page.getByRole("button", { name: /^CCF A/ }).click();
  await page.waitForTimeout(250);
  const aCount = await cards.count();
  check(`CCF A 筛选生效（实际 ${aCount}）`, aCount > 0 && aCount < 60);
  const aTexts = await cards.allInnerTexts();
  check("CCF A 卡片全部为 A", aTexts.every((t) => t.includes("CCF A")));

  // 等级筛选：非 CCF
  await page.getByRole("button", { name: /^非 CCF/ }).click();
  await page.waitForTimeout(250);
  const nCount = await cards.count();
  const nTexts = await cards.allInnerTexts();
  check(`非 CCF 筛选生效（实际 ${nCount}）`, nCount > 0 && nTexts.every((t) => t.includes("非 CCF")));

  // 类型筛选：会议（先清除等级）
  await page.getByRole("button", { name: /^全部/ }).first().click(); // 等级行全部
  await page.getByRole("button", { name: "会议", exact: true }).click();
  await page.waitForTimeout(250);
  const confCount = await cards.count();
  const confTexts = await cards.allInnerTexts();
  check(`会议类型筛选生效（实际 ${confCount}）`, confCount > 0 && confTexts.every((t) => t.includes("会议 ·")));

  // 类型筛选：期刊 / 专刊
  await page.getByRole("button", { name: /期刊 \/ 专刊/ }).click();
  await page.waitForTimeout(250);
  const jourCount = await cards.count();
  const jourTexts = await cards.allInnerTexts();
  check(`期刊类型筛选生效（实际 ${jourCount}）`, jourCount > 0 && jourTexts.every((t) => t.includes("期刊 ·")));

  // 类型 + 分类组合：期刊类型 + 期刊专刊分类（应全部命中）
  await page.getByRole("button", { name: /^期刊专刊/ }).click();
  await page.waitForTimeout(250);
  const comboCount = await cards.count();
  check(`期刊+期刊专刊分类组合生效（实际 ${comboCount}）`, comboCount > 0 && comboCount <= jourCount);
  const comboTexts = await cards.allInnerTexts();
  check("组合结果均为期刊", comboTexts.every((t) => t.includes("期刊 ·")));

  // 清除筛选恢复全部
  await page.getByRole("button", { name: "清除筛选" }).click();
  await page.waitForTimeout(250);
  check("清除筛选恢复=60", await cards.count() === 60);

  // 分类筛选（原逻辑）
  const filterBar = page.locator("button", { hasText: "EDA 设计自动化" });
  check("分类筛选按钮存在", await filterBar.count() > 0);
  await filterBar.first().click();
  await page.waitForTimeout(250);
  const edaCount = await cards.count();
  check(`EDA 分类筛选生效（实际 ${edaCount}）`, edaCount > 0 && edaCount < 60);
  await page.getByRole("button", { name: "清除筛选" }).click();
  await page.waitForTimeout(250);
  check("恢复全部=60", await cards.count() === 60);

  // 无国内查会渠道模块（用户要求只用于查数据，不展示）
  const allText = await page.locator("body").innerText();
  check("国内查会渠道已移除", !allText.includes("国内查会渠道"));
  check("无会伴页面链接", await page.locator('a[href*="myhuiban.com"]').count() === 0);
  check("无期刊罗盘页面链接", await page.locator('a[href*="journalcompass.com"]').count() === 0);

  // 征稿方向 / 投稿入口 / 核对官网
  check("征稿方向区块存在", allText.includes("征稿方向"));
  check("投稿入口链接存在", await page.locator("a", { hasText: "投稿入口" }).count() > 0);
  check("核对官网链接存在", await page.locator("a", { hasText: "核对官网" }).count() >= 30);
  check("核对日期标注", allText.includes("2026-11-29"));

  // 滚动投稿状态（视为可投稿，排在已截止之前）
  check("滚动投稿卡片存在", await page.locator("text=滚动投稿").count() > 0);
  check("待公布卡片存在", await page.locator("text=待公布").count() > 0);
  const orderTexts = await cards.allInnerTexts();
  // 用滚动投稿独有文案「随时可投」精确识别，避免已截止卡片备注里的「滚动投稿」字样误判
  const firstRolling = orderTexts.findIndex((t) => t.includes("随时可投"));
  const lastRolling = orderTexts.reduce((acc, t, i) => t.includes("随时可投") ? i : acc, -1);
  const firstClosed = orderTexts.findIndex((t) => /已截止 \d+ 天/.test(t));
  check(`即将截止排在滚动投稿前（首卡0 / 滚动首位 ${firstRolling}）`,
    firstRolling > 0);
  check(`滚动投稿在已截止前（滚动末位 ${lastRolling} / 已截止首位 ${firstClosed}）`,
    lastRolling > -1 && firstClosed > -1 && lastRolling < firstClosed);

  // 编号连贯性
  const h2Texts = await page.locator("h2").allInnerTexts();
  const numIdx = ["一、", "二、", "三、", "四、"].map((p) => h2Texts.findIndex((t) => t.includes(p)));
  check("编号一二三四依次出现", numIdx.every((v, i) => v > -1 && (i === 0 || v > numIdx[i - 1])));
  check("无旧编号残留", !h2Texts.some((t) => t.includes("二、期刊与会议清单") || t.includes("三、数据来源")));

  // 全称两行 + 角标在卡内
  const nameEl = cards.first().locator("p").first();
  const clamped = await nameEl.evaluate((el) => el.className.includes("line-clamp-2"));
  check("全称两行截断生效", clamped);
  const cardBox = await highlight.first().boundingBox();
  const badgeBox = await highlight.first().locator("text=最近截止").boundingBox();
  check("高亮角标在卡片内", badgeBox && cardBox && badgeBox.y >= cardBox.y - 1);

  // 原有功能仍在
  check("期刊与会议清单仍在", allText.includes("期刊与会议清单"));
  check("学生毕业要求仍在", allText.includes("学生毕业要求"));

  // 移动端布局
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const boxes = await cards.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x }; }));
  check("移动端卡片单列", boxes.every((b) => Math.abs(b.x - boxes[0].x) < 2));
  check("移动端无横向溢出", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  check("无控制台报错", errors.length === 0);
  if (errors.length) console.log("ERRORS:", errors);

  await page.screenshot({ path: "scripts/cfp-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: "scripts/cfp-desktop.png", fullPage: true });

  console.log(results.join("\n"));
  console.log(`\n总计 ${results.filter((r) => r.startsWith("PASS")).length}/${results.length} 通过`);
  await browser.close();
  if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
})();
