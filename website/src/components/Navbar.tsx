// 作者 Toylog | 版本 1.2.0
// 功能概述：站点顶部导航栏（品牌 logo + 栏目导航 + 同步工具区）
// 1.2.0：改为悬浮玻璃条——导航不再横贯顶边，而是一张浮在内容上方的圆角卡片；
//        补上衬线字标；选中态由实心色块改为赤陶浅底 + 细描边，工具收进统一胶囊。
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
      {/* 悬浮玻璃条：外层只负责吸顶与留白，视觉全部落在卡片上。
          pointer-events-none 让两侧留白不挡住页面点击，卡片自身再恢复。 */}
      <div className="pointer-events-none sticky top-0 z-50 px-3 pb-1 pt-2.5 sm:px-4 sm:pt-3">
        <nav
          className="pointer-events-auto mx-auto max-w-[1400px] rounded-2xl border border-line/90 bg-white/70 shadow-soft backdrop-blur-xl backdrop-saturate-150"
          aria-label="主导航"
        >
          <div className="grid h-[58px] grid-cols-[auto_1fr_auto] items-center gap-3 pl-4 pr-2 sm:h-[62px] sm:pl-[18px] sm:pr-3 md:grid-cols-[1fr_auto_1fr]">
            {/* 左：品牌。图形 + 衬线字标，补足左上角分量 */}
            <Link
              to="/"
              className="group flex min-w-0 items-center gap-2.5 justify-self-start"
              aria-label="Rising Sun 首页"
            >
              <img
                src={import.meta.env.BASE_URL + "logo.svg"}
                alt=""
                className="h-7 w-auto shrink-0 transition-transform duration-300 group-hover:scale-[1.04] sm:h-[30px]"
              />
              <span className="min-w-0">
                <span className="block truncate font-serif text-[11px] font-bold uppercase leading-none tracking-[0.15em] text-ink sm:text-[12.5px] sm:tracking-[0.2em]">
                  Rising Sun
                </span>
                <span className="mt-1 block truncate text-[10px] leading-none tracking-[0.05em] text-faint sm:text-[10.5px] sm:tracking-[0.06em]">
                  芯片设计自动化课题组
                </span>
              </span>
            </Link>

            {/* 中：栏目导航，随卡片居中 */}
            <div className="hidden items-center gap-0.5 justify-self-center md:flex">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-full px-3.5 py-[7px] text-[13.5px] transition-all duration-200 ${
                      isActive
                        ? "bg-accent-wash font-semibold text-accent-deep ring-1 ring-inset ring-accent-line"
                        : "text-muted hover:bg-wash hover:text-ink"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* 右：工具胶囊，压到最低存在感 */}
            <div className="flex items-center gap-1 justify-self-end rounded-full bg-canvas/80 p-[3px]">
              <div className="hidden items-center border-r border-line pr-1.5 sm:flex">
                <SyncIndicator />
              </div>
              <div className="hidden items-center sm:flex">
                <PushHistory />
                <ClearCacheButton />
              </div>
              <button
                onClick={() => setTokenOpen(true)}
                title="GitHub 同步设置"
                className="icon-btn h-[30px] w-[30px]"
              >
                <Settings size={16} />
              </button>
              <button
                aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
                className="icon-btn h-[30px] w-[30px] md:hidden"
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
      </div>
      <TokenSetup open={tokenOpen} onClose={() => setTokenOpen(false)} />
    </>
  );
}
