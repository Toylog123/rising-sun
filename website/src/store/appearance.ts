import { create } from "zustand";

/**
 * 外观偏好（主题色 / 夜间模式 / 字体 / 各区块的版式方案）。
 *
 * 全部落在 <html> 的 data-* 属性和 class 上，由 index.css 的 CSS 变量接管，
 * 所以切换不需要重新构建，也不需要任何组件重渲染之外的副作用。
 *
 * 每个偏好都写进 localStorage：刷新页面后保持。URL 上带 ?theme=xxx 可以强制
 * 指定（截图脚本和「把某个方案发给别人看」用），URL 优先于本地存储。
 */

export type ThemeId = "terracotta" | "ember" | "classic" | "pine" | "slate" | "plum";
export type FontId = "web" | "system";
export type HeroId = "editorial" | "split";
export type DirectionsId = "journal" | "cards" | "numbered";
export type MeetingCardId = "timeline" | "grid" | "compact";
export type DensityId = "comfortable" | "compact";

export interface Appearance {
  theme: ThemeId;
  font: FontId;
  dark: boolean;
  hero: HeroId;
  directions: DirectionsId;
  meetingCard: MeetingCardId;
  density: DensityId;
}

export const DEFAULTS: Appearance = {
  theme: "terracotta",
  font: "web",
  dark: false,
  hero: "editorial",
  directions: "journal",
  meetingCard: "compact",
  density: "comfortable",
};

/** 供切换面板展示的选项表 */
export const THEME_OPTIONS: { id: ThemeId; label: string; swatch: string; note: string }[] = [
  { id: "terracotta", label: "赤陶（推荐）", swatch: "#a34129", note: "原品牌色压深，正文对比 6.0:1" },
  { id: "classic", label: "经典赤陶", swatch: "#a44c2f", note: "品牌原色相，压深至 AA（5.5:1）" },
  { id: "ember", label: "余烬", swatch: "#9c4a2e", note: "更沉的砖红，对比 5.9:1" },
  { id: "pine", label: "松绿", swatch: "#3f6f52", note: "冷静克制，对比 5.6:1" },
  { id: "slate", label: "石板蓝", swatch: "#3f6a94", note: "偏理工，对比 5.4:1" },
  { id: "plum", label: "梅紫", swatch: "#8a4a6b", note: "辨识度最高，对比 6.2:1" },
];

export const FONT_OPTIONS: { id: FontId; label: string; note: string }[] = [
  { id: "web", label: "Web 字体", note: "Noto SC + Source Serif，跨机器一致" },
  { id: "system", label: "系统字体", note: "中文走本机字体，首屏少 21 个字体请求" },
];

export const HERO_OPTIONS: { id: HeroId; label: string; note: string }[] = [
  { id: "editorial", label: "A 期刊社论（默认）", note: "奶油纸底 + 右侧淡水印标志" },
  { id: "split", label: "B 左右分栏", note: "左文右实色标志，首屏信息密度更高" },
];

export const DIRECTIONS_OPTIONS: { id: DirectionsId; label: string; note: string }[] = [
  { id: "journal", label: "A 期刊内页", note: "现状：主栏 + 侧栏，靠细线分栏" },
  { id: "cards", label: "B 三等分卡片", note: "三个方向等权，扫读最快" },
  { id: "numbered", label: "C 编号列表", note: "大号序号 + 标题，最克制" },
];

export const MEETING_CARD_OPTIONS: { id: MeetingCardId; label: string; note: string }[] = [
  { id: "timeline", label: "A 月份时间轴", note: "按月分组 + 左侧日期轴" },
  { id: "grid", label: "B 双栏网格", note: "宽屏一行两张，缩短页面长度" },
  { id: "compact", label: "C 紧凑列表（默认）", note: "一行一条，点击弹出纪要与图示预览" },
];

export const DENSITY_OPTIONS: { id: DensityId; label: string; note: string }[] = [
  { id: "comfortable", label: "舒适", note: "默认间距" },
  { id: "compact", label: "紧凑", note: "列表页一屏多放约三成内容" },
];

/**
 * 存储键带版本：默认值变了就升版本，让旧浏览器里存下的偏好失效，
 * 否则用户会一直看到旧默认（比如组会页默认版式从时间轴改成紧凑列表）。
 */
const STORAGE_KEY = "rising-sun:appearance:v2";

const isTheme = (v: unknown): v is ThemeId => THEME_OPTIONS.some((o) => o.id === v);
const isFont = (v: unknown): v is FontId => FONT_OPTIONS.some((o) => o.id === v);
const isHero = (v: unknown): v is HeroId => HERO_OPTIONS.some((o) => o.id === v);
const isDirections = (v: unknown): v is DirectionsId => DIRECTIONS_OPTIONS.some((o) => o.id === v);
const isMeetingCard = (v: unknown): v is MeetingCardId => MEETING_CARD_OPTIONS.some((o) => o.id === v);
const isDensity = (v: unknown): v is DensityId => DENSITY_OPTIONS.some((o) => o.id === v);

function readStorage(): Partial<Appearance> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Appearance> = {};
    if (isTheme(p.theme)) out.theme = p.theme;
    if (isFont(p.font)) out.font = p.font;
    if (typeof p.dark === "boolean") out.dark = p.dark;
    if (isHero(p.hero)) out.hero = p.hero;
    if (isDirections(p.directions)) out.directions = p.directions;
    if (isMeetingCard(p.meetingCard)) out.meetingCard = p.meetingCard;
    if (isDensity(p.density)) out.density = p.density;
    return out;
  } catch {
    return {};
  }
}

function readUrl(): Partial<Appearance> {
  try {
    const q = new URLSearchParams(window.location.search);
    const out: Partial<Appearance> = {};
    const theme = q.get("theme");
    if (isTheme(theme)) out.theme = theme;
    const font = q.get("font");
    if (isFont(font)) out.font = font;
    const dark = q.get("dark");
    if (dark === "1" || dark === "true") out.dark = true;
    if (dark === "0" || dark === "false") out.dark = false;
    const hero = q.get("hero");
    if (isHero(hero)) out.hero = hero;
    const directions = q.get("directions");
    if (isDirections(directions)) out.directions = directions;
    const meetingCard = q.get("card");
    if (isMeetingCard(meetingCard)) out.meetingCard = meetingCard;
    const density = q.get("density");
    if (isDensity(density)) out.density = density;
    return out;
  } catch {
    return {};
  }
}

/** 把偏好写到 <html> 上。纯 DOM 操作，不触发 React 重渲染。 */
export function applyAppearance(a: Appearance): void {
  const el = document.documentElement;
  el.dataset.theme = a.theme;
  el.dataset.font = a.font;
  el.dataset.hero = a.hero;
  el.dataset.directions = a.directions;
  el.dataset.card = a.meetingCard;
  el.dataset.density = a.density;
  el.classList.toggle("dark", a.dark);
}

interface AppearanceState extends Appearance {
  set: <K extends keyof Appearance>(key: K, value: Appearance[K]) => void;
  reset: () => void;
  /** 面板是否展开（纯 UI 状态，不持久化） */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
}

function persist(a: Appearance): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
  } catch {
    // 隐私模式等场景下写不进去：不影响本次会话使用
  }
}

const initial: Appearance = { ...DEFAULTS, ...readStorage(), ...readUrl() };

export const useAppearance = create<AppearanceState>((set, get) => ({
  ...initial,
  panelOpen: false,
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  set: (key, value) => {
    const next = { ...get(), [key]: value } as Appearance;
    applyAppearance(next);
    persist(next);
    set({ [key]: value } as Partial<AppearanceState>);
  },
  reset: () => {
    applyAppearance(DEFAULTS);
    persist(DEFAULTS);
    set({ ...DEFAULTS });
  },
}));

/** 首次挂载时把初始偏好落到 <html>（在 main.tsx 里调用一次）。 */
export function initAppearance(): void {
  applyAppearance(useAppearance.getState());
}
