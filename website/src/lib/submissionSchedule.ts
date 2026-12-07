import type { CfpEntry, SubmissionMilestone } from "@/data/cfpDeadlines";

const DAY = 86_400_000;
const BEIJING_OFFSET = 8 * 60 * 60_000;
const ZONE_OFFSET: Record<string, string> = {
  AoE: "-12:00", PST: "-08:00", EDT: "-04:00", JST: "+09:00", "UTC+8": "+08:00",
};

type DateFields = Pick<SubmissionMilestone, "date" | "time" | "zone">;

export type SubmissionPhase = "upcoming" | "registered" | "closed" | "pending" | "rolling";

export function milestoneTime(node: DateFields): number {
  const offset = node.zone && ZONE_OFFSET[node.zone];
  return Date.parse(`${node.date}T${node.time ?? "23:59:59.999"}${offset ?? "+08:00"}`);
}

export function beijingDate(node: DateFields): string {
  if (!node.zone || !ZONE_OFFSET[node.zone] || !node.time) return node.date;
  return new Date(milestoneTime(node) + BEIJING_OFFSET).toISOString().slice(0, 10);
}

export function beijingTime(node: DateFields): string | null {
  if (!node.zone || !ZONE_OFFSET[node.zone] || !node.time) return null;
  return new Date(milestoneTime(node) + BEIJING_OFFSET).toISOString().slice(11, node.time.length === 8 ? 19 : 16);
}

export function daysToMilestone(node: DateFields, now: number): number {
  const today = Math.floor((now + BEIJING_OFFSET) / DAY);
  const date = node.zone && ZONE_OFFSET[node.zone]
    ? Math.floor((milestoneTime(node) + BEIJING_OFFSET) / DAY)
    : Date.parse(node.date) / DAY;
  return date - today;
}

export function getSubmissionSchedule(
  entry: Pick<CfpEntry, "milestones" | "availability">,
  now: number,
): { phase: SubmissionPhase; next?: SubmissionMilestone } {
  if (entry.availability && entry.availability !== "closed") return { phase: entry.availability };

  const nodes = [...(entry.milestones ?? [])].sort((a, b) => milestoneTime(a) - milestoneTime(b));
  const deadlines = nodes.filter((node) => node.type !== "open");
  if (!deadlines.length) return { phase: "pending" };

  if (entry.availability === "closed") return { phase: "closed", next: deadlines.at(-1) };

  const nextDeadline = deadlines.find((node) => milestoneTime(node) >= now);
  if (!nextDeadline) return { phase: "closed", next: deadlines.at(-1) };

  const abstractClosed = deadlines.some((node) => node.required && milestoneTime(node) < now);
  if (abstractClosed) return { phase: "registered", next: nextDeadline };

  const opening = nodes.find((node) => node.type === "open" && milestoneTime(node) > now);
  return {
    phase: "upcoming",
    next: opening && milestoneTime(opening) < milestoneTime(nextDeadline) ? opening : nextDeadline,
  };
}
