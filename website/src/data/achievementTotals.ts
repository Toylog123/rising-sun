import type { AchievementTotals } from "@/components/AchievementOverview";
import { publicOutputMaterials } from "@/data/publicOutputMaterials";

// These are verified public entries since 2025-10-01, not exhaustive group totals.
// An empty verified list remains unknown unless an exhaustive count has been confirmed.
const count = (kind: (typeof publicOutputMaterials)[number]["kind"]) => {
  const size = new Set(publicOutputMaterials.filter((item) => item.kind === kind).map((item) => item.id)).size;
  return size || null;
};

export const achievementTotals: AchievementTotals = {
  publishedPapers: count("论文"),
  grantedPatents: count("专利"),
  competitionAwards: count("竞赛获奖"),
};
