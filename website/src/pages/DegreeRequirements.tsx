import { useState } from "react";
import { ArrowLeft, CalendarDays, GraduationCap, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import DegreePolicy from "@/components/DegreePolicy";
import SubmissionCalendar from "@/components/SubmissionCalendar";
import VenueReference from "@/components/VenueReference";
import { PROGRAMS } from "@/data/venueGrades";
import { useTaskStore, type DegreeLevel } from "@/store/tasks";

const sections = [
  { id: "requirements", label: "学位要求", description: "核对培养方案", icon: GraduationCap },
  { id: "calendar", label: "投稿日历", description: "追踪征稿节点", icon: CalendarDays },
  { id: "venues", label: "刊会等级", description: "按刊会检索等级", icon: Search },
] as const;

export default function DegreeRequirements() {
  const [params, setParams] = useSearchParams();
  const [venueQuery, setVenueQuery] = useState(() => params.get("q") ?? "");
  const members = useTaskStore((store) => store.members);
  const students = members.filter((member) => member.role !== "teacher");
  const selectedStudent = students.find((student) => student.name === params.get("student"));
  const active = sections.find(({ id }) => id === params.get("view"))?.id ?? "requirements";
  const program = PROGRAMS.find(({ id }) => id === params.get("program"))
    ?? PROGRAMS.find((entry) => entry.program === selectedStudent?.program)
    ?? PROGRAMS[0];
  const degreeParam = params.get("degree");
  const degree = degreeParam === "硕士" || degreeParam === "博士" ? degreeParam : selectedStudent?.degree ?? "硕士";

  const changeParam = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { preventScrollReset: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-6">
    <header className="border-b border-line-strong bg-paper px-4 py-4 sm:px-6 sm:py-5">
        <Link to="/#members" className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-line bg-canvas px-2.5 py-1 text-sm text-muted transition-colors hover:border-line-strong hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line">
          <ArrowLeft size={15} aria-hidden="true" /> 返回成员
        </Link>
        <h1 className="mt-3 border-l-2 border-accent pl-3 font-serif text-[2.125rem] font-bold leading-[1.12] tracking-tight text-ink sm:mt-4 sm:pl-5 sm:text-5xl lg:text-[3.5rem]">学位要求与投稿</h1>
      </header>

      <nav aria-label="学位与投稿导航" className="mb-6 mt-5 grid grid-cols-3 gap-2 rounded-card border border-line bg-canvas p-2 sm:mb-7 sm:mt-6 sm:gap-3 sm:p-3">
        {sections.map(({ id, label, description, icon: Icon }) => {
          const next = new URLSearchParams(params);
          if (id === "requirements") next.delete("view");
          else next.set("view", id);
          const selected = active === id;
          return (
            <Link key={id} to={{ search: next.toString() }} aria-current={selected ? "page" : undefined} preventScrollReset
              className={`group flex min-w-0 flex-col rounded-control border p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line sm:p-4 ${selected ? "border-accent bg-accent-wash" : "border-line bg-paper hover:border-line-strong"}`}>
              <span className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-control border transition-colors sm:h-9 sm:w-9 ${selected ? "border-accent bg-accent text-paper" : "border-line bg-canvas text-muted group-hover:border-line-strong group-hover:text-ink"}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className={`whitespace-nowrap text-xs font-semibold sm:text-base ${selected ? "text-accent-deep" : "text-body-strong"}`}>{label}</span>
              </span>
              <span className={`mt-3 hidden text-sm leading-6 sm:block ${selected ? "text-body-strong" : "text-muted"}`}>{description}</span>
            </Link>
          );
        })}
      </nav>

      {active === "requirements" && (
        <DegreePolicy program={program} degree={degree} students={students} selectedStudent={selectedStudent}
          onProgram={(id) => changeParam("program", id)} onDegree={(value: DegreeLevel) => changeParam("degree", value)} />
      )}
      {active === "calendar" && <SubmissionCalendar />}
      {active === "venues" && (
        <VenueReference program={program} onProgram={(id) => changeParam("program", id)}
          query={venueQuery} onQuery={setVenueQuery} />
      )}
    </div>
  );
}
