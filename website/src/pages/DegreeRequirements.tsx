import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import DegreePolicy from "@/components/DegreePolicy";
import PageHeader from "@/components/PageHeader";
import { PROGRAMS } from "@/data/venueGrades";
import { useTaskStore, type DegreeLevel } from "@/store/tasks";

export default function DegreeRequirements() {
  const [params, setParams] = useSearchParams();
  const members = useTaskStore((store) => store.members);
  const students = members.filter((member) => member.role !== "teacher");
  const selectedStudent = students.find((student) => student.name === params.get("student"));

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

  const view = params.get("view");
  if (view === "calendar" || view === "venues") {
    const next = new URLSearchParams(params);
    next.delete("view");
    return <Navigate replace to={{ pathname: view === "calendar" ? "/submission-calendar" : "/venue-rankings", search: next.toString() }} />;
  }

  return (
    <div className="mx-auto max-w-page px-5 pb-10 pt-4 sm:px-8 sm:pb-14 sm:pt-6">
      <PageHeader title="学位要求" description="核对培养方案与成果认定要求"
        eyebrow={<Link to="/#members" className="link-action !min-h-8"><ArrowLeft size={15} aria-hidden="true" /> 返回成员</Link>} />
      <div className="mt-5 sm:mt-6">
        <DegreePolicy program={program} degree={degree} students={students} selectedStudent={selectedStudent}
          onProgram={(id) => changeParam("program", id)} onDegree={(value: DegreeLevel) => changeParam("degree", value)} />
      </div>
    </div>
  );
}
