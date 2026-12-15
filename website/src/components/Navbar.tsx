// 作者 Toylog | 版本 1.3.0
// 功能概述：站点顶部导航栏（品牌 logo + 栏目导航 + 同步工具区）
// 1.3.0：贴顶整条页眉——横贯视口、下缘细线、滚动吸顶；品牌补上衬线字标；
//        栏目紧贴品牌右侧，当前页用页眉下缘的赤陶细线标记，不再用漂浮小岛。
import SiteLogo from "@/components/SiteLogo";
import { groupIdentity } from "@/data/groupIdentity";
import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ChevronDown, ListTodo, CalendarDays, GraduationCap, Search, CalendarClock, Settings, CloudOff, CloudDownload, CloudUpload, Upload, Loader2, RefreshCw } from "lucide-react";
import { useTaskStore } from "@/store/tasks";
import { timeAgo } from "@/lib/github";
import TokenSetup from "./TokenSetup";
import PushHistory from "./PushHistory";

function ClearCacheButton() {
  const [spinning, setSpinning] = useState(false);
  const handleClick = () => {
    if (spinning) return;
    const ok = confirm("清空本地缓存 + 重新从 GitHub 拉取最新数据？");
    if (!ok) return;
    setSpinning(true);
    try {
      localStorage.clear();
    } catch {
      // ignore
    }
    setTimeout(() => location.reload(), 200);
  };
  return (
    <button
      onClick={handleClick}
      title="清空本地缓存后重新拉取"
      aria-label="清空缓存并重新拉取"
      className="icon-btn h-9 w-9 lg:h-[2.125rem]"
    >
      <RefreshCw size={15} aria-hidden="true" className={spinning ? "animate-spin" : ""} />
    </button>
  );
}

const publicLinks = [
  { to: "/", label: "首页" },
  { to: "/achievements", label: "成果" },
];

const workspaceLinks = [
  { to: "/tasks", label: "任务", note: "科研进度与任务归档", icon: ListTodo },
  { to: "/meetings", label: "组会", note: "纪要与汇报材料", icon: CalendarDays },
  { to: "/degree-requirements", label: "学位要求", note: "核对培养方案", icon: GraduationCap },
  { to: "/submission-calendar", label: "投稿日历", note: "追踪征稿节点", icon: CalendarClock },
  { to: "/venue-rankings", label: "刊会等级", note: "按刊会检索等级", icon: Search },
];

function CommitButton() {
  const dirtyCount = useTaskStore((s) => s.dirtyTaskIds.length + s.dirtyMembers.length + (s.dirtyAdvisor ? 1 : 0));
  const isPushing = useTaskStore((s) => s.isPushing);
  const syncStatus = useTaskStore((s) => s.syncStatus);
  const pushAll = useTaskStore((s) => s.pushAll);

  if (dirtyCount === 0) return null;

  const isError = syncStatus === "error";

  return (
    <button
      onClick={() => pushAll()}
      disabled={isPushing}
      title={isError ? `上次失败，点重试提交 ${dirtyCount} 项` : `提交 ${dirtyCount} 项未同步的改动`}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
        isError
          ? "bg-danger-ink text-white hover:brightness-110"
          : "bg-accent-solid text-white hover:bg-accent-solid-deep"
      } disabled:opacity-70`}
    >
      {isPushing ? (
        <>
          <Loader2 size={13} className="animate-spin" />
          提交中…
        </>
      ) : (
        <>
          <Upload size={13} />
          提交 {dirtyCount} 项
        </>
      )}
    </button>
  );
}

function SyncIndicator() {
  const syncStatus = useTaskStore((s) => s.syncStatus);
  const lastSyncedAt = useTaskStore((s) => s.lastSyncedAt);
  const syncError = useTaskStore((s) => s.syncError);
  const pullNotice = useTaskStore((s) => s.pullNotice);
  const ghToken = useTaskStore((s) => s.ghToken);
  const rateLimitResetAt = useTaskStore((s) => s.rateLimitResetAt);
  const pullNow = useTaskStore((s) => s.pullNow);
  const dirtyCount = useTaskStore((s) => s.dirtyTaskIds.length + s.dirtyMembers.length + (s.dirtyAdvisor ? 1 : 0));
  const [, setTick] = useState(0);
  // 每秒刷新倒计时
  useEffect(() => {
    if (!rateLimitResetAt) return;
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [rateLimitResetAt]);

  const countdown = (() => {
    if (!rateLimitResetAt) return null;
    const left = Math.max(0, Math.ceil((rateLimitResetAt - Date.now()) / 1000));
    if (left === 0) return "现在可重试";
    if (left < 60) return `${left}秒后可重试`;
    return `${Math.ceil(left / 60)}分钟${left % 60}秒后可重试`;
  })();

  const config = (() => {
    if (!ghToken) {
      return { color: "bg-faint", icon: CloudOff, label: "未配置", title: "未配置 PAT（只读），点击设置" };
    }
    if (dirtyCount > 0) {
      return {
        color: "bg-warning-ink",
        icon: Upload,
        label: `未提交 ${dirtyCount}`,
        title: pullNotice
          ? `${pullNotice}。点击可立即提交。`
          : `${dirtyCount} 项本地改动未同步到 GitHub`,
      };
    }
    if (syncStatus === "pulling") {
      return { color: "bg-warning-ink animate-pulse", icon: CloudDownload, label: "拉取", title: "拉取中…" };
    }
    if (syncStatus === "pushing") {
      return { color: "bg-warning-ink animate-pulse", icon: CloudUpload, label: "推送", title: "推送中…" };
    }
    if (syncStatus === "error") {
      const errorMsg = countdown ?? syncError ?? "同步失败";
      return { color: "bg-danger-ink", icon: CloudOff, label: countdown ? "限速" : "失败", title: `同步失败：${errorMsg}` };
    }
    return { color: "bg-success-ink", icon: CloudDownload, label: timeAgo(lastSyncedAt), title: `已同步 · ${timeAgo(lastSyncedAt)}` };
  })();

  const Icon = config.icon;

  return (
    <button
      onClick={() => pullNow()}
      title={`同步状态：${config.title}。点击重新拉取。`}
      aria-label={`同步，${config.title}。重新拉取数据`}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-wash/60 px-2.5 text-xs leading-none text-muted transition-colors hover:border-accent-line hover:bg-accent-wash hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Icon size={14} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="whitespace-nowrap font-semibold text-ink">同步</span>
      <span aria-hidden="true" className={`ml-1 h-1.5 w-1.5 shrink-0 rounded-full ${config.color}`} />
      <span className="whitespace-nowrap tabular-nums">{config.label}</span>
    </button>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tokenOpen, setTokenOpen] = useState(false);
  const location = useLocation();

  return (
    <>
      {/* 贴顶整条页眉：横贯视口、下缘一条细线，滚动时吸顶。
          不做悬浮卡片，避免与内容之间出现割裂的缝隙。 */}
      <nav
        className="sticky top-0 z-50 border-b border-line bg-paper/95 [scrollbar-gutter:stable] backdrop-blur-md"
        aria-label="主导航"
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center px-4 sm:px-6 lg:px-8">
            {/* 左：品牌。图形 + 衬线字标，补足左上角分量 */}
          <Link
            to="/"
            className="group flex min-w-0 shrink-0 items-center gap-2.5"
            aria-label={`${groupIdentity.shortName}首页`}
          >
            <SiteLogo className="h-10 w-auto shrink-0 transition-transform duration-300 group-hover:scale-[1.04]" />
            <span className="min-w-0">
              <span className="block truncate font-serif text-[15px] font-semibold leading-[1.15] tracking-[0.01em] text-ink sm:text-base">
                {groupIdentity.shortName}
              </span>
              <span className="mt-1 block truncate text-[10px] leading-none tracking-[0.18em] text-muted sm:text-[11px]" lang="en">
                {groupIdentity.initials}
              </span>
            </span>
          </Link>

          {/* 栏目导航：紧贴品牌区右侧，用页眉下缘的赤陶细线标出当前页，
              不做漂浮小岛，滚动时视线沿一条水平带移动 */}
          <div className="ml-7 hidden h-full items-center gap-1.5 lg:flex xl:ml-9">
            {publicLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex h-9 items-center rounded-lg px-3.5 text-sm leading-5 tracking-[0.01em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? "bg-accent-wash font-semibold text-accent-deep"
                      : "text-muted hover:bg-wash hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <details
              key={location.pathname}
              className="group/workspace relative"
              onKeyDown={(event) => {
                if (event.key !== "Escape" || !event.currentTarget.open) return;
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }}
            >
              <summary className={`inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg px-3.5 text-sm transition-colors group-open/workspace:bg-wash focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden ${
                workspaceLinks.some((link) => location.pathname === link.to)
                  ? "bg-accent-wash font-semibold text-accent-deep"
                  : "text-muted hover:bg-wash hover:text-ink"
              }`}>
                组内工作台
                <ChevronDown size={14} aria-hidden="true" className="transition-transform group-open/workspace:rotate-180" />
              </summary>
              <div className="absolute left-0 top-full mt-2.5 w-60 rounded-card border border-line bg-paper p-2.5 shadow-lg">
                <div className="mx-2 mb-1 border-b border-line px-1 pb-2 pt-1 text-xs font-semibold tracking-wide text-muted">常用入口</div>
                {workspaceLinks.map((link) => {
                  const active = location.pathname === link.to;
                  const Icon = link.icon;
                  return (
                    <Link key={link.to} to={link.to} aria-current={active ? "page" : undefined}
                      onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
                      className={`flex min-h-12 items-center gap-3 rounded-control px-2.5 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                        active ? "bg-accent-wash font-semibold text-accent-deep" : "text-ink hover:bg-wash"
                      }`}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-accent-wash text-accent-deep"><Icon size={16} aria-hidden="true" /></span>
                      <span><span className="block font-semibold">{link.label}</span><span className="mt-0.5 block text-xs text-muted">{link.note}</span></span>
                    </Link>
                  );
                })}
              </div>
            </details>
          </div>

          {/* 右：工具区，只留图标与一条细线，不与导航争视觉 */}
          <div className="ml-auto flex items-center gap-1 lg:gap-2.5">
            <div className="hidden items-center lg:flex"><SyncIndicator /></div>
            <div className="flex items-center gap-0.5 lg:rounded-lg lg:border lg:border-line lg:bg-paper lg:px-0.5">
              <div className="hidden items-center gap-0.5 lg:flex">
                <PushHistory />
                <ClearCacheButton />
              </div>
              <button
                onClick={() => setTokenOpen(true)}
                title="GitHub 同步设置"
                aria-label="GitHub 同步设置"
                className="icon-btn h-10 w-10 lg:h-[2.125rem] lg:w-9"
              >
                <Settings size={16} aria-hidden="true" />
              </button>
            </div>
            <button
              aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
              aria-expanded={mobileOpen}
              aria-controls={mobileOpen ? "mobile-nav" : undefined}
              className="icon-btn h-10 w-10 lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

          {/* 移动端展开面板：栏目与工具分层，面板自身可滚动 */}
          {mobileOpen && (
            <div id="mobile-nav" className="animate-rise max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-line bg-paper px-4 pb-6 pt-2 sm:px-6 lg:hidden">
              <div className="space-y-1">
                {[...publicLinks, ...workspaceLinks].map((link) => {
                  const isActive = location.pathname === link.to;
                  return (
                    <Fragment key={link.to}>
                      {link.to === workspaceLinks[0].to && (
                        <p className="mt-3 border-t border-line px-4 pt-3 text-xs font-semibold text-muted">组内工作台</p>
                      )}
                      <Link
                        to={link.to}
                        onClick={() => setMobileOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-12 items-center border-l-2 px-4 py-2.5 text-[15px] leading-6 transition-colors ${
                          isActive
                            ? "border-accent bg-accent-wash font-semibold text-accent-deep"
                            : "border-transparent text-ink hover:bg-wash"
                        }`}
                      >
                        {link.label}
                      </Link>
                    </Fragment>
                  );
                })}
              </div>
              <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <CommitButton />
                <SyncIndicator />
                <PushHistory />
                <ClearCacheButton />
                <button
                  onClick={() => { setMobileOpen(false); setTokenOpen(true); }}
                  className="chip chip-idle min-h-10 !px-3.5 !py-2 !text-xs"
                >
                  <Settings size={13} />
                  同步设置
                </button>
              </div>
            </div>
          )}
      </nav>
      <TokenSetup open={tokenOpen} onClose={() => setTokenOpen(false)} />
    </>
  );
}
