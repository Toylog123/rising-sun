import { lazy, Suspense, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown } from "lucide-react";

const TaskDateCalendar = lazy(() => import("./TaskDateCalendar"));

interface TaskDatePickerProps {
  id?: string;
  label: string;
  value: string;
  onChange: (date: string) => void;
  className?: string;
}

function dateValue(day: Date): string {
  const year = String(day.getFullYear()).padStart(4, "0");
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}

export default function TaskDatePicker({ id, label, value, onChange, className = "" }: TaskDatePickerProps) {
  const [open, setOpen] = useState(false);
  const parsed = new Date(`${value}T12:00:00`);
  const selected = Number.isFinite(parsed.getTime()) ? parsed : undefined;
  const today = new Date();
  const choose = (day: Date) => {
    onChange(dateValue(day));
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          aria-label={value ? `${label} ${value}` : label}
          className={`field inline-flex min-w-0 items-center gap-2 text-left data-[state=open]:border-accent/50 data-[state=open]:ring-2 data-[state=open]:ring-accent/10 ${className}`}
        >
          <CalendarDays size={15} aria-hidden="true" className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate tabular-nums">{value || "选择日期"}</span>
          <ChevronDown size={13} aria-hidden="true" className="shrink-0 text-muted" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onClick={(event) => event.stopPropagation()}
          onEscapeKeyDown={(event) => event.stopPropagation()}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="z-[130] max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-line bg-paper p-3 text-ink shadow-xl"
        >
          <Suspense fallback={<p role="status" className="px-3 py-4 text-sm text-muted">正在打开日历…</p>}>
            <TaskDateCalendar selected={selected} today={today} onSelect={choose} />
          </Suspense>
          <div className="mt-2 flex justify-end border-t border-line pt-2">
            <button
              type="button"
              onClick={() => choose(today)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent-deep hover:bg-accent-wash"
            >
              选今天
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
