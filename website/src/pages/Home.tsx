import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FlaskConical, Cpu, Sparkles, ShieldCheck, Layers3, Calendar, ArrowRight,
} from "lucide-react";
import { useTaskStore } from "@/store/tasks";
import { useAppearance } from "@/store/appearance";
import SiteLogo from "@/components/SiteLogo";
import { groupIdentity } from "@/data/groupIdentity";
import MembersSection from "@/components/MembersSection";

const DIRECTIONS = [
  {
    icon: Cpu,
    title: "芯片物理设计",
    desc: "研究布局与布线方法，关注时序、拥塞和面积之间的权衡。",
  },
  {
    icon: FlaskConical,
    title: "工程变更优化（ECO）",
    desc: "研究设计后期的时序修复与局部网表优化，在保持功能一致的前提下控制修改范围。",
  },
  {
    icon: Sparkles,
    title: "AI for EDA",
    desc: "探索机器学习在芯片布局与设计空间搜索中的应用，关注训练数据构建、跨设计迁移及评估方法。",
  },
  {
    icon: ShieldCheck,
    title: "硬件可靠性与验证",
    desc: "关注单粒子翻转等软错误，研究故障注入、故障定位和电路加固方法。",
  },
  {
    icon: Layers3,
    title: "三维集成设计调研",
    desc: "跟踪三维集成电路的布局规划、垂直互连和时序分析方法。",
  },
];

const INTRO = (
  <>
    我们是一个年轻的课题组，成立于 2025 年，由郭阳研究员担任学术带头人，专注于
    <strong className="font-semibold text-ink decoration-accent/40 underline-offset-4 hover:underline">
      芯片设计自动化（EDA）
    </strong>
    方向，研究布局布线、工程变更优化与硬件可靠性，并探索机器学习在芯片设计中的应用。
  </>
);

const NAME_ORIGIN = (
  <p>“曜”取光亮之意，“芯”指集成电路；LumiCore 由 Lumi（光）与 Core（核心）组成。</p>
);

const HERO_LINKS = (
  <>
    <a href="#research-directions" className="btn-primary group rounded-full px-6">
      了解研究方向
      <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
    </a>
    <Link to="/meetings" className="btn-secondary rounded-full px-6">
      <Calendar size={16} />
      组会记录
    </Link>
  </>
);

export default function Home() {
  const hero = useAppearance((s) => s.hero);

  // 共享数据供成员区使用；公开首页不展示组内任务进展。
  useEffect(() => {
    const state = useTaskStore.getState();
    if (state.syncStatus === "idle") void state.pull();
  }, []);

  return (
    <div className="font-sans lumicore-home">
      {hero === "split" ? <HeroSplit /> : <HeroEditorial />}

      <DirectionsSection />

      {/* ================= 成员（整合原成员页完整内容） ================= */}
      <MembersSection />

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
      <SiteLogo className="pointer-events-none absolute right-3 top-[18%] h-auto w-56 max-w-none select-none opacity-[0.09] saturate-50 sm:right-8 sm:top-8 sm:w-[clamp(20rem,48vw,30rem)] sm:opacity-[0.13] lg:right-12 lg:top-0 lg:w-[clamp(28rem,44vw,36rem)] lg:opacity-[0.16] 2xl:right-20" />
      <div className="relative mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16 lg:py-[4.5rem]">
        <div className="lg:pr-64 xl:pr-80">
        <p className="mb-4 font-mono text-xs tracking-[0.17em] text-accent-deep" lang="en">LCRG / ELECTRONIC DESIGN AUTOMATION</p>
        <div className="rise-in" style={{ animationDelay: "100ms" }}>
          <h1 className="font-serif text-[clamp(1.875rem,6vw,3.5rem)] font-black leading-[1.2] tracking-heading text-ink" lang="en">
            {groupIdentity.englishName}
          </h1>
          <p className="mt-2.5 font-serif text-xl font-semibold leading-snug text-muted sm:text-2xl">
            {groupIdentity.fullName}
          </p>
        </div>
        <div className="rise-in mt-8 flex items-center gap-3" style={{ animationDelay: "160ms" }}>
          <span className="h-px w-16 bg-gradient-to-r from-transparent to-accent/60" />
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent-solid" />
          <span className="h-px w-16 bg-gradient-to-l from-transparent to-accent/60" />
        </div>
        <div className="rise-in mt-6 sm:mt-8" style={{ animationDelay: "190ms" }}>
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
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink/80 pt-6 sm:mb-9">
      <div>
        <p className="mb-2 font-mono text-xs tracking-[0.17em] text-accent-deep" lang="en">RESEARCH AREAS</p>
        <h2 className="font-serif text-3xl font-bold tracking-heading text-ink sm:text-4xl">研究方向</h2>
      </div>
      <a href="#members" className="link-action">团队成员 <ArrowRight size={14} /></a>
    </div>
  );

  if (variant === "cards") {
    return (
      <section id="research-directions" className="scroll-mt-24 border-b border-line bg-paper">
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
      <section id="research-directions" className="scroll-mt-24 border-b border-line bg-paper">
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

  return (
    <section id="research-directions" className="scroll-mt-24 border-b border-line bg-paper">
      <div className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
        {heading}
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          {DIRECTIONS.map(({ icon: Icon, title, desc }, i) => (
            <article key={title} className={i === 0 ? "surface p-6 md:row-span-2 sm:p-8" : "rounded-card border border-line bg-wash p-5 sm:p-6"}>
              <div className="mb-3 flex items-center gap-2 font-mono text-xs tracking-widest text-accent-deep">
                {String(i + 1).padStart(2, "0")} <Icon size={16} aria-hidden="true" />
              </div>
              <h3 className={i === 0 ? "font-serif text-2xl font-bold text-ink sm:text-3xl" : "font-serif text-xl font-bold text-ink"}>{title}</h3>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body-strong">{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
