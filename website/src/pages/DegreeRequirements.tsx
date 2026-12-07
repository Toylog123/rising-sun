import { useState } from "react";
import { ArrowLeft, CalendarDays, GraduationCap, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import DegreePolicy from "@/components/DegreePolicy";
import SubmissionCalendar from "@/components/SubmissionCalendar";
import VenueReference from "@/components/VenueReference";
import { PROGRAMS } from "@/data/venueGrades";
import { useTaskStore, type DegreeLevel } from "@/store/tasks";

const sections = [
  { id: "requirements", label: "学位要求", icon: GraduationCap },
  { id: "calendar", label: "投稿日历", icon: CalendarDays },
  { id: "venues", label: "刊会等级", icon: Search },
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
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-8 sm:pt-11">
      <header>
        <Link to="/#members" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-accent">
          <ArrowLeft size={15} aria-hidden="true" /> 返回成员
        </Link>
        <h1 className="mt-4 font-serif text-[2rem] font-bold leading-tight text-ink sm:text-4xl">学位要求与投稿</h1>
      </header>

      <nav aria-label="学位与投稿导航" className="mb-6 mt-6 grid grid-cols-3 gap-1 border-b border-line sm:mb-8 sm:flex sm:gap-6">
        {sections.map(({ id, label, icon: Icon }) => {
          const next = new URLSearchParams(params);
          if (id === "requirements") next.delete("view");
          else next.set("view", id);
          const selected = active === id;
          return (
            <Link key={id} to={{ search: next.toString() }} aria-current={selected ? "page" : undefined} preventScrollReset
              className={`flex items-center justify-center gap-1.5 border-b-2 px-1 py-3 text-sm font-semibold transition-colors sm:gap-2 sm:px-4 ${selected ? "border-accent text-accent-deep" : "border-transparent text-muted hover:text-ink"}`}>
              <Icon size={16} aria-hidden="true" /> {label}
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
