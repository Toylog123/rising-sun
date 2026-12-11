import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { pagesUrl, type MeetingImage } from "@/lib/uploads";
import MathText from "./MathText";

interface FigureCarouselProps {
  images: MeetingImage[];
  onOpen: (index: number) => void;
}

/**
 * 单栏轮播：一次完整显示一张图，左右切换 + 圆点跳转，平滑过渡。
 * 用 object-contain 保证当前图片完整可见（不裁切），高宽比随图自适应。
 */
export default function FigureCarousel({ images, onOpen }: FigureCarouselProps) {
  const [index, setIndex] = useState(0);
  const total = images.length;

  // 自动轮播：每 6 秒切下一张，鼠标悬停由容器暂停（见 onMouseEnter/Leave）
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % total), 6000);
    return () => clearInterval(timer);
  }, [paused, total]);

  if (total === 0) return null;

  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);
  const current = images[index];

  return (
    <div
      className="rounded-xl border border-line bg-wash/40 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 图片区：固定高度、contain 完整显示、淡入平滑切换 */}
      <div className="relative h-[240px] sm:h-[300px] bg-paper">
        <button
          onClick={() => onOpen(index)}
          className="block h-full w-full group"
          title="点击查看大图"
        >
          {images.map((img, i) => (
            <img
              key={img.path}
              src={pagesUrl(img.path)}
              alt={img.caption}
              loading={i === 0 ? "eager" : "lazy"}
              className={`absolute inset-0 h-full w-full object-contain p-2 transition-opacity duration-500 ease-in-out ${
                i === index ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            />
          ))}
        </button>

        {total > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white hover:bg-black/70 transition-colors"
              title="上一张"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white hover:bg-black/70 transition-colors"
              title="下一张"
            >
              <ChevronRight size={18} />
            </button>
            <button
              onClick={() => onOpen(index)}
              className="absolute right-2 top-2 rounded-lg bg-black/45 p-1.5 text-white hover:bg-black/70 transition-colors"
              title="放大查看"
            >
              <Expand size={14} />
            </button>
            <span className="absolute left-2 top-2 rounded-md bg-black/45 px-2 py-0.5 text-[11px] text-white">
              {index + 1} / {total}
            </span>
          </>
        )}
      </div>

      {/* 图注 + 圆点 */}
      <div className="flex flex-col items-center gap-2 px-3 py-2.5">
        <p className="text-center text-[12px] leading-snug text-muted line-clamp-2">
          <MathText text={current.caption} />
        </p>
        {total > 1 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {images.map((img, i) => (
              <button
                key={img.path}
                onClick={() => setIndex(i)}
                title={img.caption}
                aria-label={`第 ${i + 1} 张：${img.caption}`}
                className="group flex h-6 w-6 items-center justify-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 rounded-full transition-all ${
                    i === index
                      ? "w-5 bg-accent-solid"
                      : "w-1.5 bg-line-strong group-hover:bg-accent"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
