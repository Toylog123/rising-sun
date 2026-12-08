import SiteLogo from "@/components/SiteLogo";
import { groupIdentity } from "@/data/groupIdentity";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-line bg-paper">
      <div className="mx-auto grid max-w-[1400px] gap-7 px-4 py-9 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <SiteLogo className="h-10 w-auto shrink-0" />
          <div className="min-w-0">
            <p className="font-serif text-base font-semibold leading-tight text-ink">{groupIdentity.shortName}</p>
            <p className="mt-1 text-xs leading-5 text-muted" lang="en">{groupIdentity.englishName}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-line pt-5 text-xs leading-5 text-muted lg:items-end lg:border-t-0 lg:pt-0 lg:text-right">
          <p>© {year} {groupIdentity.shortName} · 保留所有权利</p>
          <p>
            网站负责人：佟亚龙 · 联系方式：
            <a
              href="tel:15897537919"
              className="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              15897537919
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
