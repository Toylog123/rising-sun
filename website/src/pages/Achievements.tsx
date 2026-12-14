import { lazy, Suspense, useState } from "react";
import PageHeader from "@/components/PageHeader";
import AchievementArchive from "@/components/AchievementArchive";
import { archiveEntries } from "@/data/archiveEntries";

// The maintenance ledger needs venue catalogs; fetch them only if it is opened.
const AchievementLedger = lazy(() => import("@/components/AchievementLedger"));

export default function Achievements() {
  const [ledgerRequested, setLedgerRequested] = useState(false);
  return (
    <div className="font-sans">
      <section className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
        <PageHeader title="成果档案" description="论文、专利和竞赛获奖，一处查看记录与附件。" />
        <AchievementArchive entries={archiveEntries} />
        <details onToggle={(event) => { if (event.currentTarget.open) setLedgerRequested(true); }}
          className="mt-8 rounded-2xl border border-line bg-paper p-4 sm:p-5">
          <summary className="cursor-pointer rounded-sm font-serif text-lg font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">成果台账管理</summary>
          {ledgerRequested && (
            <Suspense fallback={<p role="status" className="pt-3 text-sm text-muted">正在加载台账…</p>}>
              <AchievementLedger />
            </Suspense>
          )}
        </details>
      </section>
    </div>
  );
}
