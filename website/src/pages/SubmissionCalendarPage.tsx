import PageHeader from "@/components/PageHeader";
import SubmissionCalendar from "@/components/SubmissionCalendar";

export default function SubmissionCalendarPage() {
  return <div className="mx-auto max-w-page px-5 pb-12 pt-4 sm:px-8 sm:pt-6">
    <PageHeader title="投稿日历" description="追踪征稿节点、浏览近期截稿与已登记事项" />
    <div className="mt-5 sm:mt-6"><SubmissionCalendar /></div>
  </div>;
}
