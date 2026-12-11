import { useEffect } from "react";
import { Palette, X, RotateCcw, Moon, Sun } from "lucide-react";
import {
  useAppearance,
  THEME_OPTIONS,
  FONT_OPTIONS,
  HERO_OPTIONS,
  DIRECTIONS_OPTIONS,
  MEETING_CARD_OPTIONS,
  DENSITY_OPTIONS,
  type Appearance,
} from "@/store/appearance";

type Key = keyof Appearance;

function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; note?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="border-t border-line pt-3 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-xs font-semibold tracking-[0.08em] text-muted">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.id)}
              title={o.note}
              className={`chip !min-h-8 !px-2.5 !py-1 !text-xs ${
                active ? "chip-active" : "chip-idle"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * 外观切换面板（右下角浮标）。
 *
 * 目的：让「换配色 / 开夜间 / 换版式」这些方案可以被直接看到和比较，
 * 而不是只能靠改代码重新构建。每一项都即时生效并写入 localStorage。
 *
 * 键盘：按 `P` 键（不在输入框里时）开关面板；面板内 Esc 关闭。
 */
export default function AppearancePanel() {
  const open = useAppearance((s) => s.panelOpen);
  const setPanelOpen = useAppearance((s) => s.setPanelOpen);
  const set = useAppearance((s) => s.set);
  const reset = useAppearance((s) => s.reset);
  const state = useAppearance();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable);
      if (typing) return;
      if (e.key === "p" || e.key === "P") {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        setPanelOpen(!useAppearance.getState().panelOpen);
      } else if (e.key === "Escape" && useAppearance.getState().panelOpen) {
        setPanelOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPanelOpen]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        data-appearance-fab
        title="外观方案（快捷键 P）"
        aria-label="打开外观方案面板"
        className="fixed bottom-5 right-5 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-solid text-white shadow-lift transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <Palette size={20} />
      </button>
    );
  }

  const setKey = <K extends Key>(key: K) => (v: Appearance[K]) => set(key, v);

  return (
    <aside
      data-appearance-panel
      aria-label="外观方案"
      className="fixed bottom-4 right-4 z-50 max-h-[calc(100dvh-2rem)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-card border border-line bg-paper p-4 shadow-lift"
    >
      <div className="mb-3 flex items-center gap-2">
        <Palette size={16} className="text-accent" />
        <h2 className="font-serif text-base font-bold text-ink">外观方案</h2>
        <button
          type="button"
          onClick={reset}
          title="恢复默认"
          className="icon-btn ml-auto"
          aria-label="恢复默认外观"
        >
          <RotateCcw size={14} />
        </button>
        <button
          type="button"
          onClick={() => setPanelOpen(false)}
          className="icon-btn"
          aria-label="关闭面板"
        >
          <X size={16} />
        </button>
      </div>

      <div className="space-y-3">
        {/* 配色：带色块 */}
        <fieldset className="border-t border-line pt-3 first:border-t-0 first:pt-0">
          <legend className="mb-2 text-xs font-semibold tracking-[0.08em] text-muted">
            强调色
          </legend>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_OPTIONS.map((o) => {
              const active = o.id === state.theme;
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => set("theme", o.id)}
                  title={o.note}
                  className={`flex items-center gap-2 rounded-control border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? "border-accent-solid bg-accent-wash font-semibold text-accent-deep"
                      : "border-line bg-paper text-muted hover:border-accent/40 hover:text-ink"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-inset ring-black/10"
                    style={{ backgroundColor: o.swatch }}
                  />
                  <span className="truncate">{o.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 夜间模式 */}
        <fieldset className="border-t border-line pt-3">
          <legend className="mb-2 text-xs font-semibold tracking-[0.08em] text-muted">
            明暗
          </legend>
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-pressed={!state.dark}
              onClick={() => set("dark", false)}
              className={`chip flex-1 justify-center !min-h-8 !px-2.5 !py-1 !text-xs ${
                !state.dark ? "chip-active" : "chip-idle"
              }`}
            >
              <Sun size={13} />
              纸面
            </button>
            <button
              type="button"
              aria-pressed={state.dark}
              onClick={() => set("dark", true)}
              className={`chip flex-1 justify-center !min-h-8 !px-2.5 !py-1 !text-xs ${
                state.dark ? "chip-active" : "chip-idle"
              }`}
            >
              <Moon size={13} />
              夜间
            </button>
          </div>
        </fieldset>

        <OptionGroup
          label="字体"
          value={state.font}
          options={FONT_OPTIONS}
          onChange={setKey("font")}
        />
        <OptionGroup
          label="首屏（首页）"
          value={state.hero}
          options={HERO_OPTIONS}
          onChange={setKey("hero")}
        />
        <OptionGroup
          label="研究方向（首页）"
          value={state.directions}
          options={DIRECTIONS_OPTIONS}
          onChange={setKey("directions")}
        />
        <OptionGroup
          label="组会卡片"
          value={state.meetingCard}
          options={MEETING_CARD_OPTIONS}
          onChange={setKey("meetingCard")}
        />
        <OptionGroup
          label="信息密度"
          value={state.density}
          options={DENSITY_OPTIONS}
          onChange={setKey("density")}
        />
      </div>

      <p className="mt-3 border-t border-line pt-2.5 text-[11px] leading-relaxed text-faint">
        当前：{THEME_OPTIONS.find((o) => o.id === state.theme)?.label} ·{" "}
        {state.dark ? "夜间" : "纸面"} · {FONT_OPTIONS.find((o) => o.id === state.font)?.label}
        。按 <kbd className="rounded border border-line px-1 font-mono">P</kbd>{" "}
        开关本面板；选项会记住，也可用链接参数临时指定（如
        <code className="font-mono">?theme=pine&amp;dark=1</code>）。
      </p>
    </aside>
  );
}
