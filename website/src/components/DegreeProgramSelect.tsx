import { PROGRAMS, type ProgramMeta } from "@/data/venueGrades";

export default function DegreeProgramSelect({ program, onChange }: {
  program: ProgramMeta;
  onChange: (id: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-body-strong">学科</span>
      <select className="field w-full" value={program.id} onChange={(event) => onChange(event.target.value)}>
        {PROGRAMS.map(({ id, name, code }) => (
          <option key={id} value={id}>{name}{id !== "dz" && `（${code}）`}</option>
        ))}
      </select>
    </label>
  );
}
