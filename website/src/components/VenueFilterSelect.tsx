import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, X } from "lucide-react";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  group?: string;
}

export default function VenueFilterSelect<T extends string>({
  label, placeholder = "不限", value, options, onChange, single = false,
}: {
  label: string;
  placeholder?: string;
  value: readonly T[];
  options: readonly FilterOption<T>[];
  onChange: (value: T[]) => void;
  single?: boolean;
}) {
  const chosen = options.filter((option) => value.includes(option.value));
  const groups = [...new Set(options.map((option) => option.group))];
  return (
    <div className="min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-body-strong">{label}</span>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button type="button" aria-label={label}
            className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-control border border-line bg-paper px-3 py-2 text-left text-sm text-ink outline-none transition-colors hover:border-accent-line hover:bg-accent-wash/30 focus-visible:ring-2 focus-visible:ring-accent-line data-[state=open]:border-accent-line">
            <span className="min-w-0 truncate">{chosen[0]?.label ?? placeholder}</span>
            <span className="flex shrink-0 items-center gap-1.5">
              {chosen.length > 1 && <span className="rounded-full bg-accent-wash px-1.5 py-0.5 text-[11px] font-semibold text-accent-deep">+{chosen.length - 1}</span>}
              <ChevronDown aria-hidden="true" size={15} className="text-muted" />
            </span>
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content aria-label={label} align="start" sideOffset={6} collisionPadding={12}
            className="z-50 flex max-h-[min(400px,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-[min(272px,calc(100vw_-_24px))] max-w-[calc(100vw_-_24px)] flex-col overflow-hidden rounded-2xl border border-accent-line/50 bg-paper shadow-[0_14px_40px_rgba(61,40,25,0.14)] outline-none">
            <div className="shrink-0 border-b border-line bg-wash/75 px-3.5 py-2.5">
              <div className="flex min-h-9 items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-serif text-sm font-semibold text-ink">{label}</span>
                  {!single && <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-xs tabular-nums text-muted" aria-live="polite">已选 {value.length}</span>}
                </div>
                {single ? <Popover.Close aria-label="关闭" className="icon-btn h-9 w-9 focus-visible:ring-2 focus-visible:ring-accent-line"><X size={15} aria-hidden="true" /></Popover.Close> :
                  <button type="button" disabled={!value.length} onClick={() => onChange([])} className="min-h-9 shrink-0 rounded-lg px-2 text-xs font-medium text-accent-deep hover:bg-accent-wash focus-visible:ring-2 focus-visible:ring-accent-line disabled:text-muted disabled:hover:bg-transparent">清除此项</button>}
              </div>
              {!single && chosen.length > 0 && (
                <div className="flex flex-wrap gap-1 pb-0.5 pt-1" aria-label="当前选择">
                  {chosen.slice(0, 3).map((option) => <span key={option.value} className="max-w-full truncate rounded-md border border-accent-line/40 bg-accent-wash px-1.5 py-0.5 text-xs font-medium text-accent-deep">{option.label}</span>)}
                  {chosen.length > 3 && <span className="rounded-md bg-paper px-1.5 py-0.5 text-xs text-muted">+{chosen.length - 3}</span>}
                </div>
              )}
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain p-2">
              {groups.map((group) => (
                <div key={group ?? "default"} className="space-y-1 border-b border-line/65 pb-2 pt-1 first:pt-0 last:border-0 last:pb-0">
                  {group && <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted">{group}</p>}
                  {options.filter((option) => option.group === group).map((option) => {
                    const active = value.includes(option.value);
                    const content = <>
                      <span aria-hidden="true" className={"flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border " + (active ? "border-accent-solid bg-accent-solid text-white" : "border-line-strong bg-paper")}>
                        {active && <Check size={12} strokeWidth={2.5} />}
                      </span>
                      <span className="min-w-0 break-words">{option.label}</span>
                    </>;
                    const cls = "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-1.5 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent-line " +
                      (active ? "border-accent-line/40 bg-accent-wash font-semibold text-accent-deep" : "text-ink hover:bg-wash");
                    return single ? <Popover.Close asChild key={option.value}><button type="button" aria-pressed={active} className={cls} onClick={() => onChange([option.value])}>{content}</button></Popover.Close> :
                      <label key={option.value} className={"relative focus-within:ring-2 focus-within:ring-accent-line " + cls}>
                        <input type="checkbox" className="sr-only" checked={active} onChange={() => onChange(active ? value.filter((v) => v !== option.value) : [...value, option.value])} />
                        {content}
                      </label>;
                  })}
                </div>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
