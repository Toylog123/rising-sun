import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  /** 标题下的一句话说明 */
  description?: ReactNode;
  /** 右上角操作区（按钮组） */
  actions?: ReactNode;
  /** 眉标：标题上方的返回链接等小操作 */
  eyebrow?: ReactNode;
  className?: string;
}

/**
 * 全站统一的页头。
 *
 * 改造前 6 个内页各自手写页头：Tasks / Archive / AddTask / Meetings 用「渐变图标块 +
 * 标题」，Achievements 用「墨色粗线压顶」，DegreeRequirements 用「左侧竖条 + 超大字号」，
 * NotFound 又是另一套。同一个站点里出现了 5 种页头语法，正文左边缘也从 4xl 到 7xl
 * 四种宽度不等。
 *
 * 现在统一成一套：标题上方一条墨色粗线，容器一律 max-w-page（1152px）
 * + 相同的水平内边距。图标块和纯文字两种版式已移除。
 */
export default function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className = "",
}: PageHeaderProps) {
  return (
    <header className={`mb-8 border-t-2 border-ink pt-5 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <div className="mb-3">{eyebrow}</div>}
          <div className="min-w-0">
            <h1 className="font-serif text-3xl font-bold leading-tight tracking-heading text-ink sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}
