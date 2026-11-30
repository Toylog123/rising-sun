import { useCallback, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { pagesUrl, type MeetingImage } from "@/lib/uploads";
import MathText from "./MathText";

interface ImageLightboxProps {
  images: MeetingImage[];
  /** 当前显示的索引；null 表示关闭 */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  title?: string;
}

/** 组会关键图示的灯箱预览：左右切换 / 键盘方向键 / Esc 关闭 */
export default function ImageLightbox({
  images,
  index,
  onIndexChange,
  title,
}: ImageLightboxProps) {
  const open = index !== null;
  const current = open ? images[index] : undefined;

  const go = useCallback(
    (delta: number) => {
      if (index === null || images.length === 0) return;
      onIndexChange((index + delta + images.length) % images.length);
    },
    [index, images.length, onIndexChange]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndexChange(null);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, onIndexChange]);

  if (!open || !current) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={() => onIndexChange(null)}
      role="presentation"
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部：标题 / 计数 / 关闭 */}
        <div className="flex items-center justify-between gap-3 px-1 pb-2 text-white">
          <div className="min-w-0">
            {title && <p className="truncate text-sm font-medium">{title}</p>}
            <p className="text-xs text-white/60">
              {index + 1} / {images.length}
            </p>
          </div>
          <button
            onClick={() => onIndexChange(null)}
            className="shrink-0 rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            title="关闭（Esc）"
          >
            <X size={20} />
          </button>
        </div>

        {/* 图片区 */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center">
          <img
            key={current.path}
            src={pagesUrl(current.path)}
            alt={current.caption}
            className="max-h-[78vh] max-w-full rounded-xl bg-white object-contain shadow-2xl"
          />
          {images.length > 1 && (
            <>
              <button
                onClick={() => go(-1)}
                className="absolute left-0 sm:-left-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition-colors"
                title="上一张（←）"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={() => go(1)}
                className="absolute right-0 sm:-right-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition-colors"
                title="下一张（→）"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
        </div>

        {/* 图注 */}
        <p className="px-1 pt-3 text-sm leading-relaxed text-white/90">
          <MathText text={current.caption} />
        </p>
      </div>
    </div>
  );
}

/** 图片加载失败时的占位（供缩略图复用） */
export function ImageFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-wash text-faint">
      <ImageOff size={20} />
      <span className="text-[11px]">图片暂不可用</span>
    </div>
  );
}
