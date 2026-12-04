import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FloatingSocials from "../components/FloatingSocials";

export default function MainLayout() {
  return (
    <div className="min-h-dvh flex flex-col overflow-x-hidden">
      <Navbar />
      <FloatingSocials />
      <main className="flex-1 w-full">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
