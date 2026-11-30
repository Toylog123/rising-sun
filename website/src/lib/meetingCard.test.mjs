/**
 * 组会卡片分类 / 日期解析自检脚本。
 * 运行：见 package.json 的 test 脚本
 */
import { classifyMeeting, parseMeetingDate, groupByMonth } from "./meetingCard.ts";
import seed from "../data/meetings.json" with { type: "json" };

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

console.log("meetingCard 分类与日期自检：");

// 用仓库里真实的 6 条记录验证，确保分类符合每场的实际性质
const expectedKinds = {
  "m-2026-11-27": "tech", // 技术调研汇报
  "m-2026-11-13": "discussion", // 竞赛课题集体讨论
  "m-2026-11-06": "paper", // 论文汇报
  "m-2026-10-30": "proposal", // 文献调研 + 开题汇报 → 取更具体的开题
  "m-2026-10-23": "survey", // 六篇论文综述
  "m-2026-10-16": "survey", // 文献调研
};
for (const meeting of seed.meetings) {
  check(
    `${meeting.date} ${meeting.speaker} → ${expectedKinds[meeting.id]}`,
    classifyMeeting(meeting),
    expectedKinds[meeting.id]
  );
}

// 优先级：同时含开题与文献调研时应归开题
check(
  "开题优先于文献调研",
  classifyMeeting({ topic: "x", notes: "文献调研 + 开题汇报" }),
  "proposal"
);

// 无关键词时归为常规组会
check("无关键词归常规", classifyMeeting({ topic: "周会", notes: "讨论了进度" }), "discussion");
check("全空归常规", classifyMeeting({}), "general");

// 日期解析
check(
  "日期解析 2026-11-27",
  parseMeetingDate("2026-11-27"),
  {
    day: "27",
    month: "11 月",
    year: "2026",
    weekday: "周五",
    group: "2026-11",
    groupLabel: "2026 年 11 月",
  }
);
check(
  "非法日期安全回退",
  parseMeetingDate("bad-date").day,
  "—"
);

// 月份分组：按传入顺序切分
const sample = [
  { date: "2026-11-27" },
  { date: "2026-11-13" },
  { date: "2026-10-30" },
];
check(
  "按月份分组",
  groupByMonth(sample).map((g) => ({ label: g.label, count: g.items.length })),
  [
    { label: "2026 年 11 月", count: 2 },
    { label: "2026 年 10 月", count: 1 },
  ]
);

if (failed > 0) {
  console.error(`\n${failed} 项检查未通过`);
  process.exit(1);
}
console.log("\n全部通过 ✔");
