import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import VenueReference from "@/components/VenueReference";
import { PROGRAMS } from "@/data/venueGrades";
import { useTaskStore } from "@/store/tasks";

export default function VenueRankings() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const members = useTaskStore((store) => store.members);
  const member = members.find((item) => item.name === params.get("student"));
  const program = PROGRAMS.find((item) => item.id === params.get("program"))
    ?? PROGRAMS.find((item) => item.program === member?.program) ?? PROGRAMS[0];
  const onProgram = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("program", id);
    setParams(next, { preventScrollReset: true });
  };
  return <div className="mx-auto max-w-page px-5 pb-12 pt-4 sm:px-8 sm:pt-6">
    <PageHeader title="刊会等级" description="查学科认定档位、外部目录等级与对应依据" />
    <div className="mt-5 sm:mt-6"><VenueReference program={program} onProgram={onProgram} query={query} onQuery={setQuery} /></div>
  </div>;
}
