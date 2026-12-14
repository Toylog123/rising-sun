import { BookOpen, Lightbulb, Trophy } from "lucide-react";

export type AchievementTotals = Readonly<{
  publishedPapers: number | null;
  grantedPatents: number | null;
  competitionAwards: number | null;
}>;

const metrics = [
  { key: "publishedPapers", title: "已发表论文", unit: "篇", description: "以正式出版或在线发表为准", icon: BookOpen },
  { key: "grantedPatents", title: "授权专利", unit: "项", description: "以正式授权为准", icon: Lightbulb },
  { key: "competitionAwards", title: "竞赛获奖", unit: "项", description: "以正式获奖结果为准", icon: Trophy },
] as const;

export default function AchievementOverview({ totals }: { totals: AchievementTotals }) {
  return (
    <section aria-labelledby="achievement-overview" className="mb-8 rounded-2xl border border-line bg-wash/60 px-4 py-5 sm:px-6">
      <p className="mb-1 font-mono text-[11px] tracking-[0.15em] text-accent-deep" lang="en">AT A GLANCE</p>
      <h2 id="achievement-overview" className="font-serif text-2xl font-bold text-ink">成果总览</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">自 2025 年 10 月起已核验的公开收录，并非课题组全部成果。</p>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {metrics.map(({ key, title, unit, description, icon: Icon }) => {
          const count = totals[key];
          return (
            <div key={key} className="min-w-0 rounded-xl border border-line bg-paper p-4 sm:p-5">
              <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Icon size={17} aria-hidden="true" className="shrink-0 text-accent-deep" /> {title}
              </dt>
              <dd className="mt-3 flex items-baseline gap-1.5">
                {count === null ? (
                  <><span aria-hidden="true" className="font-serif text-4xl font-bold leading-none text-ink">—</span><span className="text-xs text-muted">待核定</span></>
                ) : (
                  <><span className="font-serif text-4xl font-bold leading-none tabular-nums text-ink">{count}</span><span className="text-sm text-muted">{unit}</span></>
                )}
              </dd>
              <p className="mt-3 text-xs leading-relaxed text-muted">{description}</p>
            </div>
          );
        })}
      </dl>
      {metrics.some(({ key }) => totals[key] === null) && (
        <p className="mt-3 text-xs leading-relaxed text-muted">待核定不等于零；投稿中、申请中和未核验记录不计入。</p>
      )}
    </section>
  );
}
