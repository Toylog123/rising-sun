import PageHeader from "@/components/PageHeader";
import AchievementArchive from "@/components/AchievementArchive";
import { archiveEntries } from "@/data/archiveEntries";


export default function Achievements() {
  return (
    <div className="font-sans">
      <section className="mx-auto max-w-page px-5 py-7 sm:px-8 sm:py-9">
        <PageHeader title="成果档案" description="按类型和年份查找论文、专利及竞赛获奖记录，查看可公开的材料。" />
        <AchievementArchive entries={archiveEntries} />
      </section>
    </div>
  );
}
