import type { AchievementTotals } from "@/components/AchievementOverview";

// Use null until the full category total is verified; 0 means verified empty.
// Count each paper once by DOI or official paper ID, each granted patent once
// by grant number, and each competition award once by event/year/award record.
export const achievementTotals: AchievementTotals = {
  publishedPapers: null,
  grantedPatents: null,
  competitionAwards: null,
};
