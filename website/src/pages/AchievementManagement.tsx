import AchievementLedger from "@/components/AchievementLedger";
import PageHeader from "@/components/PageHeader";

export default function AchievementManagement() {
  return (
    <section className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-12">
      <PageHeader title="成果台账管理" description="维护原有记录；此页不列入成果档案导航。" />
      <AchievementLedger />
    </section>
  );
}
