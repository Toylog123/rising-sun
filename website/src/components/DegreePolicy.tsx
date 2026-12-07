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
      {intro && <p>{intro.trim()}</p>}
      {points.length > 0 && (
        <ul className="space-y-2">
          {points.map((point) => (
            <li key={point[0]} className="flex items-start gap-2">
              <span className="shrink-0 font-semibold text-accent">{point[0]}</span>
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
    <details ref={anchor} className={`group scroll-mt-28 border-b border-line last:border-b-0 ${selected ? "bg-accent-wash/70" : ""}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 hover:bg-wash/40 [&::-webkit-details-marker]:hidden sm:px-5">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{student.name}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {[student.program, student.degree].filter(Boolean).join(" · ") || "学科与学位待补"}
          </span>
        </span>
        <span className={`order-3 w-full text-xs sm:order-none sm:w-auto ${audit?.ready ? "text-success-ink" : "text-muted"}`}>
          {!audit ? "资料待补" : audit.ready ? "成果条件预核达到" : audit.basicReady ? "基本要求已达成 · 公开评阅待补" : "基本要求待补或待核"}
        </span>
        <ChevronDown aria-hidden="true" size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-line bg-paper px-4 py-4 sm:px-5">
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
      <section aria-labelledby="policy-heading" className="overflow-hidden rounded-card border border-line bg-paper">
        <div className="grid gap-5 border-b border-line px-5 py-5 sm:px-6 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-end">
          <h2 id="policy-heading" className="font-serif text-2xl font-semibold text-ink">成果要求</h2>
          <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-3">
            <DegreeProgramSelect program={program} onChange={onProgram} />
            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-body-strong">学位层次</span>
              <select className="field w-full" value={degree} onChange={(event) => onDegree(event.target.value as DegreeLevel)}>
                {DEGREE_OPTIONS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
          <section className="space-y-3 px-5 py-5 sm:px-6">
            <h3 className="font-serif text-lg font-semibold text-ink">基本要求</h3>
            <div className="space-y-2.5 text-sm leading-relaxed text-body-strong"><ClauseText text={requirement?.basic} /></div>
          </section>
          <section className="space-y-3 px-5 py-5 sm:px-6">
            <h3 className="font-serif text-lg font-semibold text-ink">公开评阅</h3>
            <div className="space-y-2.5 text-sm leading-relaxed text-body-strong"><ClauseText text={requirement?.publicReview} /></div>
          </section>
        </div>
        {requirement?.note && <p className="border-t border-line px-5 py-3 text-sm text-muted sm:px-6">{requirement.note}</p>}
        {early && (
          <details className="group border-t border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden sm:px-6">
              博士提前申请 <ChevronDown aria-hidden="true" size={15} className="text-muted group-open:rotate-180" />
            </summary>
            <div className="px-5 pb-4 text-sm text-body-strong sm:px-6"><ClauseText text={early.basic} /></div>
          </details>
        )}
        {source && (
          <details className="group border-t border-line bg-wash/45">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-xs font-semibold text-muted [&::-webkit-details-marker]:hidden sm:px-6">
              <BookOpen aria-hidden="true" size={15} /> 条款出处与适用说明
              <ChevronDown aria-hidden="true" size={15} className="ml-auto group-open:rotate-180" />
            </summary>
            <div className="space-y-2 px-5 pb-4 text-xs leading-relaxed text-muted sm:px-6">
              <p>{source.disclaimer}</p>
              {program.id === "ice" && ICE_NOTES.map((note) => <p key={note}>{note}</p>)}
              <p>条款整理于 {source.updatedAt}</p>
            </div>
          </details>
        )}
      </section>

      <section aria-labelledby="student-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="student-heading" className="font-serif text-xl font-semibold text-ink">学生成果进度</h2>
          <label className="relative w-full sm:w-52">
            <span className="sr-only">按姓名查询学生</span>
            <Search aria-hidden="true" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" className="field w-full pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="按姓名查询" />
          </label>
        </div>
        <div className="overflow-hidden rounded-card border border-line bg-paper">
          {shown.length
            ? shown.map((student) => <StudentRow key={student.name} student={student} selected={student === selectedStudent} />)
            : <p className="px-5 py-8 text-center text-sm text-muted">{query ? "没有匹配的学生。" : "暂无学生记录。"}</p>}
        </div>
      </section>
    </div>
  );
}
