import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";

// 选刊手册的数据量很大（CCF 全量 + 中科院分区 3.8 万条），按需加载，
// 不让它拖慢其它页面的首屏。
const DegreeRequirements = lazy(() => import("@/pages/DegreeRequirements"));
const SubmissionCalendarPage = lazy(() => import("@/pages/SubmissionCalendarPage"));
const VenueRankings = lazy(() => import("@/pages/VenueRankings"));
const Tasks = lazy(() => import("@/pages/Tasks"));
const Archive = lazy(() => import("@/pages/Archive"));
const AddTask = lazy(() => import("@/pages/AddTask"));
const Meetings = lazy(() => import("@/pages/Meetings"));
const Achievements = lazy(() => import("@/pages/Achievements"));
const AchievementManagement = lazy(() => import("@/pages/AchievementManagement"));

function PageLoading() {
  return (
    <div className="py-16 text-center text-sm text-faint">正在加载页面…</div>
  );
}

export default function App() {
  return (
    <Router basename="/rising-sun">
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tasks" element={<Suspense fallback={<PageLoading />}><Tasks /></Suspense>} />
          <Route path="/archive" element={<Suspense fallback={<PageLoading />}><Archive /></Suspense>} />
          <Route path="/new" element={<Suspense fallback={<PageLoading />}><AddTask /></Suspense>} />
          <Route path="/meetings" element={<Suspense fallback={<PageLoading />}><Meetings /></Suspense>} />
          <Route
            path="/degree-requirements"
            element={
              <Suspense fallback={<PageLoading />}>
                <DegreeRequirements />
              </Suspense>
            }
          />
          <Route path="/submission-calendar" element={<Suspense fallback={<PageLoading />}><SubmissionCalendarPage /></Suspense>} />
          <Route path="/venue-rankings" element={<Suspense fallback={<PageLoading />}><VenueRankings /></Suspense>} />
          <Route path="/achievements" element={<Suspense fallback={<PageLoading />}><Achievements /></Suspense>} />
          <Route path="/achievements/manage" element={<Suspense fallback={<PageLoading />}><AchievementManagement /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}