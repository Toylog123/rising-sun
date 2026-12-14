import type { PublicOutput } from "@/components/PublicOutputMaterials";

// Verified public records only. Confirmed by the member's public profile and
// dated organizer announcements. Do not mirror personally identifying certificates.
export const publicOutputMaterials: readonly PublicOutput[] = [
  {
    id: "2026-ciciec-central-second",
    kind: "竞赛获奖",
    title: "第十届全国大学生集成电路创新创业大赛 · 华中赛区二等奖",
    year: 2026,
    summary: "佟亚龙 · 七星微企业命题。主办方于 2026 年 7 月 28 日公布华中分赛区决赛获奖名单。",
    officialUrl: "https://univ.ciciec.com/h-nd-1090.html",
    material: { status: "missing" },
  },
  {
    id: "2025-eda-challenge-national-third",
    kind: "竞赛获奖",
    title: "中国研究生创“芯”大赛·EDA 精英挑战赛 · 全国三等奖",
    year: 2025,
    summary: "佟亚龙 · 全国总决赛三等奖。竞赛秘书处于 2025 年 12 月 2 日发布获奖公示。",
    officialUrl: "https://cpipc.acge.org.cn/cw/contestNews/detail/2c9080158ee9c272018f229208b610a6/2c9080179ac2cc93019addd36604182b?page=0",
    material: { status: "missing" },
  },
];
