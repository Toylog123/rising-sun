// 作者 Toylog | 版本 1.3.0
// 功能概述：站点顶部导航栏（品牌 logo + 栏目导航 + 同步工具区）
// 1.3.0：贴顶整条页眉——横贯视口、下缘细线、滚动吸顶；品牌补上衬线字标；
//        栏目紧贴品牌右侧，当前页用页眉下缘的赤陶细线标记，不再用漂浮小岛。
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Settings, CloudOff, CloudDownload, CloudUpload, Upload, Loader2, RefreshCw } from "lucide-react";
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
      title="清空本地缓存 + 重新拉取"
      className="icon-btn h-8 w-8"
    >
      <RefreshCw size={15} className={spinning ? "animate-spin" : ""} />
    </button>
  );
}

const navLinks = [
  { to: "/", label: "首页" },
  { to: "/tasks", label: "任务" },
  { to: "/meetings", label: "组会" },
  { to: "/achievements", label: "成果" },
  { to: "/degree-requirements", label: "学位要求" },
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
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-sm transition-all hover:-translate-y-0.5 ${
        isError
          ? "bg-danger-ink text-white hover:brightness-110"
          : "bg-accent text-white hover:bg-accent-deep"
      } disabled:opacity-70 disabled:hover:translate-y-0`}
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
        color: "bg-warning-wash0",
        icon: Upload,
        label: `未提交 ${dirtyCount}`,
        title: pullNotice
          ? `${pullNotice}。点击可立即提交。`
          : `${dirtyCount} 项本地改动未同步到 GitHub`,
      };
    }
    if (syncStatus === "pulling") {
      return { color: "bg-warning-wash0 animate-pulse", icon: CloudDownload, label: "拉取", title: "拉取中…" };
    }
    if (syncStatus === "pushing") {
      return { color: "bg-warning-wash0 animate-pulse", icon: CloudUpload, label: "推送", title: "推送中…" };
    }
    if (syncStatus === "error") {
      const errorMsg = countdown ?? syncError ?? "同步失败";
      return { color: "bg-danger-wash0", icon: CloudOff, label: countdown ? "限速" : "失败", title: `同步失败：${errorMsg}` };
    }
    return { color: "bg-success-wash0", icon: CloudDownload, label: timeAgo(lastSyncedAt), title: `已同步 · ${timeAgo(lastSyncedAt)}` };
  })();

  const Icon = config.icon;

  return (
    <button
      onClick={() => pullNow()}
      title={config.title}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11.5px] text-muted transition-colors hover:bg-wash hover:text-ink"
    >
      <span className={`h-[7px] w-[7px] shrink-0 rounded-full ${config.color}`} />
      <Icon size={13} className="text-muted lg:hidden" />
      <span className="hidden whitespace-nowrap lg:inline">{config.label}</span>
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
        className="sticky top-0 z-50 border-b border-line bg-paper/85 backdrop-blur-xl"
        aria-label="主导航"
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center px-4 sm:px-6 lg:px-8">
            {/* 左：品牌。图形 + 衬线字标，补足左上角分量 */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2.5"
            aria-label="Rising Sun 首页"
          >
              <img
                src={import.meta.env.BASE_URL + "logo.svg"}
                alt=""
                className="h-8 w-auto shrink-0 transition-transform duration-300 group-hover:scale-[1.04] sm:h-9"
              />
              <span className="min-w-0">
                <span className="block truncate font-serif text-[11.5px] font-bold uppercase leading-none tracking-[0.15em] text-ink sm:text-[13px] sm:tracking-[0.2em]">
                  Rising Sun
                </span>
                <span className="mt-1 block truncate text-[10px] leading-none tracking-[0.05em] text-faint sm:text-[11px] sm:tracking-[0.06em]">
                  芯片设计自动化课题组
                </span>
              </span>
            </Link>

          {/* 栏目导航：紧贴品牌区右侧，用页眉下缘的赤陶细线标出当前页，
              不做漂浮小岛，滚动时视线沿一条水平带移动 */}
          <div className="ml-3 hidden h-16 items-stretch md:flex lg:ml-8">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex items-center px-3.5 text-[13.5px] transition-colors duration-200 lg:px-4 ${
                      isActive
                        ? "font-semibold text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-t-full after:bg-accent lg:after:inset-x-4"
                        : "text-muted hover:text-accent-deep"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

          {/* 右：工具区，只留图标与一条细线，不与导航争视觉 */}
          <div className="ml-auto flex items-center gap-0.5">
              <div className="hidden items-center border-r border-line pr-2 sm:flex">
                <SyncIndicator />
              </div>
              <div className="hidden items-center sm:flex">
                <PushHistory />
                <ClearCacheButton />
              </div>
              <button
                onClick={() => setTokenOpen(true)}
                title="GitHub 同步设置"
                className="icon-btn h-8 w-8"
              >
                <Settings size={16} />
              </button>
              <button
                aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
                className="icon-btn h-9 w-9 md:hidden"
                onClick={() => setMobileOpen(!mobileOpen)}
              >
                {mobileOpen ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </div>

          {/* 移动端展开面板：与卡片同宽，贴在卡片下方 */}
          {mobileOpen && (
            <div className="animate-rise border-t border-line px-3 pb-3 pt-2.5 md:hidden">
              <div className="space-y-1">
                {navLinks.map((link) => {
                  const isActive = location.pathname === link.to;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? "bg-accent-wash text-accent-deep ring-1 ring-inset ring-accent-line"
                          : "text-muted hover:bg-wash hover:text-ink"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line px-1 pt-3">
                <CommitButton />
                <SyncIndicator />
                <PushHistory />
                <button
                  onClick={() => { setMobileOpen(false); setTokenOpen(true); }}
                  className="chip chip-idle !px-3 !py-1.5 !text-xs"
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
