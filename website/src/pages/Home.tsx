import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users, TrendingUp, FlaskConical, Cpu, Sparkles, BookOpen,
  AlertCircle, RefreshCw, CloudOff, Calendar, ArrowRight,
} from "lucide-react";
import { useTaskStore, latestUpdate } from "@/store/tasks";
import { useAppearance } from "@/store/appearance";
import { timeAgo } from "@/lib/github";
import StatusBadge from "@/components/StatusBadge";
import SiteLogo from "@/components/SiteLogo";
import { groupIdentity } from "@/data/groupIdentity";
import MembersSection from "@/components/MembersSection";

const DIRECTIONS = [
  {
    icon: Cpu,
    title: "芯片设计自动化",
    desc: "聚焦物理设计、布局布线、时序分析等关键环节，用算法和机器学习替代传统人工迭代，缩短设计周期、提升芯片性能与良率。",
  },
  {
    icon: Sparkles,
    title: "AI for EDA",
    desc: "将大模型、强化学习、图神经网络等前沿 AI 技术应用于 EDA 工具链，探索智能布图、跨层优化、可解释性分析等新范式。",
  },
  {
    icon: FlaskConical,
    title: "工程变更优化（ECO）",
    desc: "面向设计后期的工程变更场景，研究高效、低代价的 ECO 求解方法，自动化修复时序、功耗、拥塞违例，加速流片进程。",
  },
];

const INTRO = (
  <>
    我们是一个年轻的课题组，成立于 2025 年，由郭阳研究员担任学术带头人，专注于
    <strong className="font-semibold text-ink decoration-accent/40 underline-offset-4 hover:underline">
      芯片设计自动化（EDA）
    </strong>
    方向。围绕物理设计、布局布线、工程变更优化（ECO）等关键环节，结合机器学习与运筹优化方法，
    探索更智能、更高效的 EDA 算法与工具。
  </>
);

const NAME_ORIGIN = (
  <>
    <p>“曜”象征太阳、光明与智慧，呼应老师姓名中的“阳”。“芯”代表集成电路科研方向。</p>
    <p>LumiCore 由 Lumi（光芒）与 Core（核心）组合而成，首字母 LC 又与老师姓名及课题组标志相呼应。</p>
  </>
);

const HERO_LINKS = (
  <>
    <a href="#members" className="btn-primary group rounded-full px-6">
      <Users size={16} />
      了解团队成员
      <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
    </a>
    <Link to="/meetings" className="btn-secondary rounded-full px-6">
      <Calendar size={16} />
      组会记录
    </Link>
    <Link to="/tasks" className="btn-secondary rounded-full px-6">
      <BookOpen size={16} />
      研究进展
    </Link>
  </>
);

export default function Home() {
  const allTasks = useTaskStore((s) => s.tasks);
  const tasks = allTasks.filter((t) => !t.archived);
  const syncStatus = useTaskStore((s) => s.syncStatus);
  const syncError = useTaskStore((s) => s.syncError);
  const lastSyncedAt = useTaskStore((s) => s.lastSyncedAt);
  const ghToken = useTaskStore((s) => s.ghToken);
  const pull = useTaskStore((s) => s.pull);
  const hero = useAppearance((s) => s.hero);

  useEffect(() => {
    if (syncStatus === "idle") pull();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const feed = tasks
    .map((t) => ({ t, u: latestUpdate(t) }))
    .filter((x) => x.u)
    .sort((a, b) => (b.u!.date).localeCompare(a.u!.date))
    .slice(0, 6);

  return (
    <div className="font-sans">
      {/* 同步状态横幅 */}
      {syncStatus === "pulling" && (
        <div className="border-b border-warning-line bg-warning-wash">
          <div className="mx-auto flex max-w-page items-center gap-2 px-5 py-2 text-xs text-warning-ink sm:px-8">
            <RefreshCw size={13} className="shrink-0 animate-spin" />
            <span>正在拉取最新任务数据…</span>
          </div>
        </div>
      )}
      {syncStatus === "error" && (
        <div className="border-b border-danger-line bg-danger-wash">
          <div className="mx-auto flex max-w-page items-center gap-2 px-5 py-2 text-xs text-danger-ink sm:px-8">
            <AlertCircle size={13} className="shrink-0" />
            <span className="flex-1">同步失败：{syncError}</span>
            <button onClick={() => pull()} className="font-medium underline hover:no-underline">重试</button>
          </div>
        </div>
      )}
      {!ghToken && syncStatus === "ready" && (
        <div className="border-b border-line bg-paper">
          <div className="mx-auto flex max-w-page items-center gap-2 px-5 py-2 text-xs text-muted sm:px-8">
            <CloudOff size={13} className="shrink-0" />
            <span className="flex-1">未配置 PAT，目前为只读浏览 · 数据 {timeAgo(lastSyncedAt)} 拉取</span>
            <Link to="/tasks" className="font-medium text-accent hover:underline">前往设置 →</Link>
          </div>
        </div>
      )}

      {hero === "split" ? <HeroSplit /> : <HeroEditorial />}

      <DirectionsSection />

      {/* ================= 成员（整合原成员页完整内容） ================= */}
      <MembersSection />

      {/* ================= 最近进展：日期轴行 ================= */}
      <section className="border-t border-line bg-paper">
        <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-16">
          <div className="mb-8 flex items-center gap-3 border-b border-ink/80 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-control bg-gradient-to-br from-accent-solid to-accent-solid-deep text-white shadow-brand shadow-hairline ring-1 ring-inset ring-white/15">
              <TrendingUp size={17} />
            </div>
            <h2 className="section-mark font-serif text-2xl font-bold tracking-heading text-ink sm:text-3xl">最近进展</h2>
          </div>

          {feed.length === 0 ? (
            <p className="border-y border-line py-10 text-center text-sm text-faint">暂无进展记录</p>
          ) : (
            <div>
              {feed.map(({ t, u }, index) => {
                const isLast = index === feed.length - 1;
                return (
                  <article
                    key={t.id}
                    className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 gap-y-2 sm:grid-cols-[92px_20px_minmax(0,1fr)] sm:gap-x-5 sm:gap-y-0"
                  >
                    <time dateTime={u!.date} className="col-start-2 row-start-1 font-mono text-xs leading-5 text-faint sm:col-start-1 sm:pt-1 sm:text-right">
                      {u!.date}
                    </time>

                    <div aria-hidden="true" className="relative col-start-1 row-span-2 row-start-1 sm:col-start-2">
                      <span
                        className={`absolute bottom-0 left-1/2 top-2 w-px -translate-x-1/2 bg-line ${isLast ? "hidden" : ""}`}
                      />
                      <span className="absolute left-1/2 top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-accent-solid bg-paper" />
                    </div>

                    <div
                      className={`col-start-2 row-start-2 min-w-0 sm:col-start-3 sm:row-start-1 ${isLast ? "pb-0" : "pb-7"}`}
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <span className="text-sm font-semibold text-ink">
                          {t.assignees.length === 1 ? t.assignees[0] : `${t.assignees.slice(0, 2).join("、")}${t.assignees.length > 2 ? " 等" : ""}`}
                        </span>
                        <StatusBadge status={u!.status} />
                      </div>
                      <p className="mt-2 max-w-prose text-sm leading-relaxed text-body-strong">{t.title}</p>
                      {u!.note && (
                        <p className="mt-1 text-xs leading-relaxed text-faint">（{u!.note}）</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ==========================================================================
   首屏三套方案
   ========================================================================== */

/** A 期刊社论（现状）：奶油纸底 + 右侧淡水印标志 + 居中留白。 */
function HeroEditorial() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-paper via-wash to-wash">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-[0.05]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-solid via-accent/60 to-transparent" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full bg-accent/[0.09] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-warning-wash/70 blur-3xl" />
      <SiteLogo className="pointer-events-none absolute -right-24 top-[18%] h-auto w-72 max-w-none select-none opacity-[0.09] saturate-50 sm:-right-8 sm:top-8 sm:w-[clamp(20rem,48vw,30rem)] sm:opacity-[0.13] lg:right-12 lg:top-0 lg:w-[clamp(28rem,44vw,36rem)] lg:opacity-[0.16] 2xl:right-20" />
      <div className="relative mx-auto max-w-page px-5 py-20 sm:px-8 sm:py-28">
        <div className="rise-in" style={{ animationDelay: "100ms" }}>
          <h1 className="font-serif text-[clamp(1.875rem,6vw,3.5rem)] font-black leading-[1.2] tracking-heading text-ink">
            {groupIdentity.fullName}
          </h1>
          <p className="mt-2.5 font-serif text-xl font-semibold leading-snug text-muted sm:text-2xl" lang="en">
            {groupIdentity.englishName}
          </p>
        </div>
        <div className="rise-in mt-8 flex items-center gap-3" style={{ animationDelay: "160ms" }}>
          <span className="h-px w-16 bg-gradient-to-r from-transparent to-accent/60" />
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent-solid" />
          <span className="h-px w-16 bg-gradient-to-l from-transparent to-accent/60" />
        </div>
        <div className="rise-in mt-8 sm:mt-14" style={{ animationDelay: "190ms" }}>
          <p className="font-serif text-[clamp(1.5rem,2.8vw,2rem)] font-semibold text-ink">{groupIdentity.motto}</p>
          <p className="mt-2 text-[clamp(1.0625rem,1.8vw,1.375rem)] text-muted" lang="en">
            {groupIdentity.englishMotto}
          </p>
        </div>
        <p className="rise-in mt-6 max-w-[34rem] text-[15px] leading-[1.85] text-body-strong sm:text-base" style={{ animationDelay: "220ms" }}>
          {INTRO}
        </p>
        <details className="mt-5 max-w-[34rem] text-sm text-muted">
          <summary className="w-fit cursor-pointer font-medium text-accent-deep hover:underline">名称由来</summary>
          <div className="mt-2 space-y-2 border-l border-accent/30 pl-3 leading-relaxed">
            {NAME_ORIGIN}
          </div>
        </details>
        <div className="rise-in mt-8 flex flex-wrap gap-3" style={{ animationDelay: "300ms" }}>
          {HERO_LINKS}
        </div>
      </div>
    </section>
  );
}

/** C 左右分栏：左侧文字，右侧实打实的标志（不再当水印），首屏信息密度更高。 */
function HeroSplit() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-paper">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-[0.04]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-solid via-accent/60 to-transparent" />
      <div className="relative mx-auto grid max-w-page items-center gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
        <div>
          <div className="rise-in" style={{ animationDelay: "100ms" }}>
            <p className="font-serif text-xs font-semibold uppercase tracking-[0.2em] text-accent" lang="en">
              {groupIdentity.initials} · Est. 2025
            </p>
            <h1 className="mt-3 font-serif text-[clamp(2rem,5vw,3.25rem)] font-black leading-[1.2] tracking-heading text-ink">
              {groupIdentity.fullName}
            </h1>
            <p className="mt-2.5 font-serif text-lg font-semibold leading-snug text-muted sm:text-xl" lang="en">
              {groupIdentity.englishName}
            </p>
          </div>
          <div className="rise-in mt-7 border-l-2 border-accent-solid pl-4" style={{ animationDelay: "190ms" }}>
            <p className="font-serif text-[clamp(1.375rem,2.4vw,1.875rem)] font-semibold text-ink">{groupIdentity.motto}</p>
            <p className="mt-1 text-[clamp(1rem,1.6vw,1.25rem)] text-muted" lang="en">
              {groupIdentity.englishMotto}
            </p>
          </div>
          <p className="rise-in mt-6 max-w-[36rem] text-[15px] leading-[1.85] text-body-strong sm:text-base" style={{ animationDelay: "220ms" }}>
            {INTRO}
          </p>
          <details className="mt-5 max-w-[36rem] text-sm text-muted">
            <summary className="w-fit cursor-pointer font-medium text-accent-deep hover:underline">名称由来</summary>
            <div className="mt-2 space-y-2 border-l border-accent/30 pl-3 leading-relaxed">
              {NAME_ORIGIN}
            </div>
          </details>
          <div className="rise-in mt-8 flex flex-wrap gap-3" style={{ animationDelay: "300ms" }}>
            {HERO_LINKS}
          </div>
        </div>

        <div className="rise-in flex justify-center lg:justify-end" style={{ animationDelay: "240ms" }}>
          <SiteLogo className="h-auto w-56 max-w-full sm:w-72 lg:w-full lg:max-w-[22rem]" />
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   研究方向三套方案
   ========================================================================== */

function DirectionsSection() {
  const variant = useAppearance((s) => s.directions);

  const heading = (
    <div className="mb-12 grid gap-4 border-b border-ink/80 pb-6 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:items-end md:gap-10">
      <h2 className="section-mark font-serif text-3xl font-bold tracking-heading text-ink sm:text-4xl">我们在做什么</h2>
      <p className="text-sm leading-relaxed text-muted md:pb-1">
        从算法到工具，从理论到工程 —— 我们围绕芯片设计自动化的关键难题展开研究。
      </p>
    </div>
  );

  if (variant === "cards") {
    return (
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-page px-5 py-16 sm:px-8 sm:py-20">
          {heading}
          <div className="grid gap-5 md:grid-cols-3">
            {DIRECTIONS.map((d) => {
              const Icon = d.icon;
              return (
                <article key={d.title} className="surface flex flex-col p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-control bg-accent-wash text-accent ring-1 ring-inset ring-accent/15">
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-bold leading-snug tracking-heading text-ink">
                    {d.title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.9] text-body-strong">{d.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "numbered") {
    return (
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-page px-5 py-16 sm:px-8 sm:py-20">
          {heading}
          <ol className="divide-y divide-line border-y border-line">
            {DIRECTIONS.map((d, i) => (
              <li key={d.title} className="grid gap-3 py-7 md:grid-cols-[5rem_minmax(0,1fr)] md:gap-8">
                <span className="font-serif text-4xl font-black leading-none tabular-nums text-accent/35">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="font-serif text-2xl font-bold leading-snug tracking-heading text-ink">
                    {d.title}
                  </h3>
                  <p className="mt-3 max-w-prose text-sm leading-[1.9] text-body-strong">{d.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  // variant === "journal"（现状）
  return (
    <section className="border-b border-line bg-paper">
      <div className="mx-auto max-w-page px-5 py-16 sm:px-8 sm:py-20">
        {heading}
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:gap-x-0 md:gap-y-8">
          <article className="flex h-full flex-col border-t-2 border-ink pt-6 md:col-start-1 md:row-span-2 md:border-r md:border-r-line md:pb-8 md:pr-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-control bg-accent-wash text-accent ring-1 ring-inset ring-accent/15">
              <Cpu size={20} />
            </div>
            <h3 className="mt-6 font-serif text-3xl font-bold leading-snug tracking-heading text-ink sm:text-4xl">
              {DIRECTIONS[0].title}
            </h3>
            <p className="mt-5 max-w-[44ch] text-base leading-[1.95] text-body-strong">
              {DIRECTIONS[0].desc}
            </p>
          </article>

          {DIRECTIONS.slice(1).map((d, i) => {
            const Icon = d.icon;
            return (
              <article
                key={d.title}
                className={`flex flex-col border-t border-line pt-5 md:col-start-2 md:pl-10 ${i === 0 ? "md:row-start-1" : "md:row-start-2"}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-accent-wash text-accent ring-1 ring-inset ring-accent/15">
                    <Icon size={17} />
                  </div>
                  <h3 className="min-w-0 font-serif text-xl font-bold leading-snug text-ink">
                    {d.title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-[1.9] text-body-strong">{d.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
