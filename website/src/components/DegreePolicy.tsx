import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronDown, Search } from "lucide-react";
import DegreeBoard from "@/components/DegreeBoard";
import DegreeProgramSelect from "@/components/DegreeProgramSelect";
import { findRequirement, ICE_NOTES, venueGuides } from "@/data/degreeRequirements";
import type { ProgramMeta } from "@/data/venueGrades";
import { auditCandidate } from "@/lib/degreeAudit";
import { useAchievementStore } from "@/store/achievements";
import { DEGREE_OPTIONS, type DegreeLevel, type Student } from "@/store/tasks";

function ClauseText({ text }: { text?: string }) {
  if (!text) return <p className="text-muted">现有条款未单列。</p>;

  const [intro, ...points] = text.split(/(?=[①②③④⑤⑥⑦⑧⑨])/u);
  return (
    <>
      {intro && <p className="leading-7">{intro.trim()}</p>}
      {points.length > 0 && (
        <ul className="space-y-3">
          {points.map((point) => (
            <li key={point[0]} className="flex items-start gap-2.5 leading-7">
              <span className="mt-0.5 shrink-0 font-semibold text-accent">{point[0]}</span>
              <span>{point.slice(1).trim()}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function StudentRow({ student, selected }: { student: Student; selected: boolean }) {
  const achievements = useAchievementStore((store) => store.achievements);
  const audit = useMemo(() => student.program && student.degree
    ? auditCandidate({ name: student.name, program: student.program, degree: student.degree }, achievements)
    : null, [achievements, student]);
  const anchor = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (selected) anchor.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <details ref={anchor} className={`group scroll-mt-28 border-b border-l-4 last:border-b-0 ${selected ? "border-l-accent bg-accent-wash/70" : "border-l-transparent"}`}>
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-wash/40 [&::-webkit-details-marker]:hidden sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:px-5">
        <span className="min-w-0">
          <span className="block font-semibold text-ink">{student.name}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {[student.program, student.degree].filter(Boolean).join(" · ") || "学科与学位待补"}
          </span>
        </span>
        <span className={`order-3 col-span-2 text-xs leading-5 sm:order-none sm:col-span-1 sm:text-right ${audit?.ready ? "text-success-ink" : "text-muted"}`}>
          {!audit ? "资料待补" : audit.ready ? "成果条件预核达到" : audit.basicReady ? "基本要求已达成 · 公开评阅待补" : "基本要求待补或待核"}
        </span>
        <ChevronDown aria-hidden="true" size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-line bg-paper px-4 py-5 sm:px-5">
        <DegreeBoard student={student} />
      </div>
    </details>
  );
}

export default function DegreePolicy({ program, degree, students, selectedStudent, onProgram, onDegree }: {
  program: ProgramMeta;
  degree: DegreeLevel;
  students: Student[];
  selectedStudent?: Student;
  onProgram: (id: string) => void;
  onDegree: (degree: DegreeLevel) => void;
}) {
  const [query, setQuery] = useState("");
  const requirement = findRequirement(program.id, `${program.id}-${degree}`);
  const early = degree === "博士" ? findRequirement(program.id, `${program.id}-博士（提前）`) : undefined;
  const source = venueGuides.find((guide) => guide.id === program.id);
  const matches = students.filter((student) => student.name.includes(query.trim()));
  const shown = selectedStudent && matches.includes(selectedStudent)
    ? [selectedStudent, ...matches.filter((student) => student !== selectedStudent)]
    : matches;

  return (
    <div className="space-y-8">
      <section aria-labelledby="policy-heading" className="overflow-hidden rounded-card border border-line-strong border-t-4 border-t-accent bg-paper">
        <div className="grid gap-5 border-b border-line bg-paper px-4 py-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,440px)] lg:items-end">
          <div className="space-y-1">
            <h2 id="policy-heading" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">成果要求</h2>
            <p className="text-sm leading-6 text-muted">按培养方案与学位层次查阅对应条款。</p>
          </div>
          <div className="grid gap-3 rounded-control border border-line bg-canvas p-3 sm:grid-cols-[minmax(0,1fr)_112px]">
            <DegreeProgramSelect program={program} onChange={onProgram} />
            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-body-strong">学位层次</span>
              <select className="field w-full" value={degree} onChange={(event) => onDegree(event.target.value as DegreeLevel)}>
                {DEGREE_OPTIONS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="divide-y divide-line">
          <section className="grid gap-3 px-4 py-5 sm:px-7 sm:py-6 md:grid-cols-[168px_minmax(0,1fr)] md:gap-10">
            <div className="md:border-r md:border-line md:pr-6">
              <h3 className="font-serif text-lg font-semibold text-ink">基本要求</h3>
            </div>
            <div className="max-w-3xl space-y-3 text-[15px] leading-7 text-body-strong"><ClauseText text={requirement?.basic} /></div>
          </section>
          {/* 公开评阅：默认收起。基本要求达成后才需要看这一段，默认展开会把页面撑长 */}
          <details className="group bg-accent-wash/30">
            <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center md:grid-cols-[168px_minmax(0,1fr)_auto] gap-3 px-4 py-5 hover:bg-accent-wash/50 [&::-webkit-details-marker]:hidden sm:px-7 sm:py-6 md:gap-10">
              <h3 className="font-serif text-lg font-semibold text-accent-deep md:border-r md:border-accent-line md:pr-6">公开评阅</h3>
              <span className="col-span-2 row-start-2 text-sm text-muted md:col-span-1 md:row-auto">满足基本要求后适用</span>
              <ChevronDown aria-hidden="true" size={16} className="shrink-0 text-accent-deep transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid gap-3 border-t border-accent-line/60 px-4 pb-6 pt-4 sm:px-7 md:grid-cols-[168px_minmax(0,1fr)] md:gap-10">
              <div className="max-w-3xl space-y-3 text-[15px] leading-7 text-body-strong md:col-start-2"><ClauseText text={requirement?.publicReview} /></div>
            </div>
          </details>
        </div>
        {requirement?.note && (
          <p className="border-t border-line bg-wash/30 px-4 py-4 text-sm leading-6 text-muted sm:px-7">
            <span className="block border-l-2 border-accent-line pl-3">{requirement.note}</span>
          </p>
        )}
        {early && (
          <details className="group border-t border-line bg-accent-wash/35">
            <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 [&::-webkit-details-marker]:hidden sm:px-7">
              <span className="font-serif text-base font-semibold text-ink">博士提前申请</span>
              <span className="flex items-center gap-2 text-xs font-medium text-accent-deep">
                查阅条款
                <ChevronDown aria-hidden="true" size={15} className="shrink-0 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <div className="grid gap-3 border-t border-accent-line/60 bg-paper px-4 py-5 sm:px-7 md:grid-cols-[152px_minmax(0,1fr)] md:gap-8">
              <div className="max-w-3xl space-y-3 text-[15px] leading-7 text-body-strong md:col-start-2"><ClauseText text={early.basic} /></div>
            </div>
          </details>
        )}
        {source && (
          <details className="group border-t border-line bg-wash/50">
            <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 [&::-webkit-details-marker]:hidden sm:px-7">
              <span className="flex h-8 w-8 items-center justify-center rounded-control border border-accent-line bg-accent-wash text-accent-deep">
                <BookOpen aria-hidden="true" size={16} />
              </span>
              <span className="text-sm font-semibold text-ink">条款出处与适用说明</span>
              <span className="col-span-2 flex items-center justify-between gap-3 text-xs text-muted sm:col-span-1">
                <span className="rounded-full border border-line bg-paper px-2 py-0.5 tabular-nums">条款整理于 {source.updatedAt}</span>
                <ChevronDown aria-hidden="true" size={15} className="shrink-0 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <div className="grid gap-3 border-t border-line bg-paper px-4 py-5 sm:px-7 md:grid-cols-[152px_minmax(0,1fr)] md:gap-8">
              <div className="max-w-3xl space-y-2.5 text-xs leading-6 text-muted md:col-start-2">
                <p>{source.disclaimer}</p>
                {program.id === "ice" && ICE_NOTES.map((note) => <p key={note}>{note}</p>)}
              </div>
            </div>
          </details>
        )}
      </section>

      <section aria-labelledby="student-heading" className="space-y-4 rounded-card border border-line bg-paper p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="student-heading" className="font-serif text-2xl font-semibold text-ink">学生成果进度</h2>
            <p className="mt-1 text-sm leading-6 text-muted">按姓名查找并展开查看个人核验进度。</p>
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">按姓名查询学生</span>
            <Search aria-hidden="true" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" className="field w-full pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="按姓名查询" />
          </label>
        </div>
        <div className="overflow-hidden rounded-card border border-line bg-paper">
          <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-x-4 border-b border-line bg-canvas px-5 py-2.5 text-xs font-medium text-muted sm:grid">
            <span>学生</span>
            <span>成果核验</span>
            <span className="w-4" aria-hidden="true" />
          </div>
          {shown.length
            ? shown.map((student) => <StudentRow key={student.name} student={student} selected={student === selectedStudent} />)
            : <p className="px-5 py-10 text-center text-sm text-muted">{query ? "没有匹配的学生。" : "暂无学生记录。"}</p>}
        </div>
      </section>
    </div>
  );
}
