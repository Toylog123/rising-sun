import { useState } from "react";
import { ArrowLeft, CalendarDays, GraduationCap, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import DegreePolicy from "@/components/DegreePolicy";
import PageHeader from "@/components/PageHeader";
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
    <div className="mx-auto max-w-page px-5 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-6">
      <PageHeader
        title="学位要求与投稿"
        description="核对培养方案、追踪征稿节点、按刊会检索等级"
        eyebrow={
          <Link to="/#members" className="link-action !min-h-8">
            <ArrowLeft size={15} aria-hidden="true" /> 返回成员
          </Link>
        }
      />

      <nav aria-label="学位与投稿导航" className="mb-6 mt-5 grid grid-cols-3 gap-1.5 rounded-card border border-line bg-paper p-1.5 sm:mb-7 sm:mt-6 sm:gap-2 sm:p-2">
        {sections.map(({ id, label, description, icon: Icon }) => {
          const next = new URLSearchParams(params);
          if (id === "requirements") next.delete("view");
          else next.set("view", id);
          const selected = active === id;
          return (
            <Link key={id} to={{ search: next.toString() }} aria-current={selected ? "page" : undefined} preventScrollReset
              className={`group flex min-w-0 flex-col rounded-control border px-2.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line sm:px-4 sm:py-3 ${selected ? "border-accent-line bg-accent-wash" : "border-transparent bg-paper hover:bg-wash"}`}>
              <span className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-control border transition-colors sm:h-9 sm:w-9 ${selected ? "border-accent-solid bg-accent-solid text-white" : "border-line bg-canvas text-muted group-hover:border-line-strong group-hover:text-ink"}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className={`whitespace-nowrap text-xs font-semibold sm:text-base ${selected ? "text-accent-deep" : "text-body-strong"}`}>{label}</span>
              </span>
              <span className={`mt-1.5 hidden text-xs leading-5 sm:block sm:pl-12 ${selected ? "text-body-strong" : "text-muted"}`}>{description}</span>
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
