import { Outlet } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Confirm from "@/components/Confirm";
import Toast from "@/components/Toast";
import ScrollToTop from "@/components/ScrollToTop";
import AppearancePanel from "@/components/AppearancePanel";

export default function Layout() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      {/* 键盘用户 Tab 第一下就能跳过导航直接进正文 */}
      <a href="#main" className="skip-link">
        跳到正文
      </a>
      <ScrollToTop />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <Confirm />
      <Toast />
      <AppearancePanel />
    </div>
  );
}
