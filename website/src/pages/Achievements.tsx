import PageHeader from "@/components/PageHeader";
import AchievementArchive from "@/components/AchievementArchive";
import { archiveEntries } from "@/data/archiveEntries";


export default function Achievements() {
  return (
    <div className="font-sans">
      <section className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
        <PageHeader title="成果档案" description="论文、专利和竞赛获奖，一处查看记录与附件。" />
        <AchievementArchive entries={archiveEntries} />
      </section>
    </div>
  );
}
