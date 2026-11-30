/**
 * 组会卡片的视觉分类与日期呈现逻辑。
 *
 * 抽成纯函数（不依赖 React / DOM），原因有二：
 *   1. 便于单测覆盖：分类规则直接决定卡片颜色，错了会误导读者。
 *   2. Tailwind 只扫描源码里的完整 class 字符串，颜色映射必须写成静态字面量，
 *      不能运行时拼 `bg-${color}`——所以集中放在这张表里维护。
 *
 * 分类依据只用记录里已有的 topic / notes 文本，不臆造任何字段。
 */

export type MeetingKind =
  | "paper"
  | "proposal"
  | "survey"
  | "tech"
  | "discussion"
  | "general";

export interface MeetingKindStyle {
  label: string;
  /** 卡片左侧色标 + 时间轴节点 */
  bar: string;
  node: string;
  /** 日期块 */
  dateBg: string;
  dateText: string;
  /** 分类徽标 */
  chip: string;
}

export const MEETING_KIND_STYLES: Record<MeetingKind, MeetingKindStyle> = {
  paper: {
    label: "论文汇报",
    bar: "bg-accent",
    node: "bg-accent ring-accent/25",
    dateBg: "bg-accent-wash",
    dateText: "text-accent-deep",
    chip: "bg-accent-wash text-accent-deep border-accent-line",
  },
  proposal: {
    label: "开题汇报",
    bar: "bg-danger-ink",
    node: "bg-danger-ink ring-danger-ink/20",
    dateBg: "bg-danger-wash",
    dateText: "text-danger-ink",
    chip: "bg-danger-wash text-danger-ink border-danger-line",
  },
  survey: {
    label: "文献调研",
    bar: "bg-info-ink",
    node: "bg-info-ink ring-info-ink/20",
    dateBg: "bg-info-wash",
    dateText: "text-info-ink",
    chip: "bg-info-wash text-info-ink border-info-line",
  },
  tech: {
    label: "技术调研",
    bar: "bg-warning-ink",
    node: "bg-warning-ink ring-warning-ink/20",
    dateBg: "bg-warning-wash",
    dateText: "text-warning-ink",
    chip: "bg-warning-wash text-warning-ink border-warning-line",
  },
  discussion: {
    label: "组内讨论",
    bar: "bg-success-ink",
    node: "bg-success-ink ring-success-ink/20",
    dateBg: "bg-success-wash",
    dateText: "text-success-ink",
    chip: "bg-success-wash text-success-ink border-success-line",
  },
  general: {
    label: "常规组会",
    bar: "bg-line-strong",
    node: "bg-line-strong ring-line-strong/20",
    dateBg: "bg-wash",
    dateText: "text-muted",
    chip: "bg-wash text-muted border-line",
  },
};

/**
 * 根据标题 + 纪要推断会议类型。
 * 优先级从「最具体」到「最宽泛」，避免一场同时含「文献调研 + 开题汇报」时被归到后者。
 */
export function classifyMeeting(m: { topic?: string; notes?: string }): MeetingKind {
  const text = `${m.topic ?? ""}\n${m.notes ?? ""}`;
  if (/开题/.test(text)) return "proposal";
  if (/论文汇报/.test(text)) return "paper";
  if (/技术调研/.test(text)) return "tech";
  if (/讨论|研讨|竞赛课题/.test(text)) return "discussion";
  if (/文献调研|综述/.test(text)) return "survey";
  return "general";
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export interface MeetingDateParts {
  day: string;
  month: string;
  year: string;
  weekday: string;
  /** 分组键，如 "2026-11" */
  group: string;
  /** 分组标题，如 "2026 年 11 月" */
  groupLabel: string;
}

/** 解析 YYYY-MM-DD，非法日期回退到原串，保证卡片不塌。 */
export function parseMeetingDate(date: string): MeetingDateParts {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? "");
  if (!m) {
    return {
      day: "—",
      month: "",
      year: date || "",
      weekday: "",
      group: "unknown",
      groupLabel: "未标注日期",
    };
  }
  const [, year, month, day] = m;
  // 用 UTC 构造，避免本地时区把日期推到前一天
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return {
    day,
    month: `${Number(month)} 月`,
    year,
    weekday: WEEKDAYS[d.getUTCDay()] ?? "",
    group: `${year}-${month}`,
    groupLabel: `${year} 年 ${Number(month)} 月`,
  };
}

/** 把会议按月份分组，保持传入顺序（调用方已按日期倒序排好）。 */
export function groupByMonth<T extends { date: string }>(items: T[]): Array<{
  group: string;
  label: string;
  items: T[];
}> {
  const groups: Array<{ group: string; label: string; items: T[] }> = [];
  for (const item of items) {
    const { group, groupLabel } = parseMeetingDate(item.date);
    let last = groups[groups.length - 1];
    if (!last || last.group !== group) {
      last = { group, label: groupLabel, items: [] };
      groups.push(last);
    }
    last.items.push(item);
  }
  return groups;
}
