import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";

import Home from "../pages/Home";
import About from "../pages/About";
import Projects from "../pages/Projects";
import Stories from "../pages/Stories";
import Reports from "../pages/Reports";
import Contact from "../pages/Contact";
import NotFound from "../pages/NotFound";
import Team from "../pages/Team";
import Certifications from "../pages/Certifications";
import Membership from "../pages/Membership";
import Events from "../pages/Events";
import Gallery from "../pages/Gallery";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import Payment from "../pages/Payment";
import Donation from "../pages/Donation";
import Careers from "../pages/Careers";
import JobDetails from "../pages/JobDetails";
import UnderDevelopment from "../pages/UnderDevelopment";
import CourseHome from "../lms/pages/CourseHome";
import CourseOverview from "../lms/pages/CourseOverview";
import CertificateSearch from "../lms/pages/CertificateSearch";
import VerifyCertificate from "../lms/pages/VerifyCertificate";
import CourseCatalog from "../lms/pages/CourseCatalog";
// Admin Pages
import AdminLayout from "../pages/admin/AdminLayout";
import AdminLogin from "../pages/admin/AdminLogin";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminPayments from "../pages/admin/AdminPayments";
import AdminMemberships from "../pages/admin/AdminMemberships";
import AdminVerifications from "../pages/admin/AdminVerifications";
import AdminJobs from "../pages/admin/AdminJobs";
import AdminApplications from "../pages/admin/AdminApplications";
import AdminContactMessages from "../pages/admin/AdminContactMessages";
import AdminEmpanelment from "../pages/admin/AdminEmpanelment";
import EmpanelmentForm from "../pages/EmpanelmentForm";

export default function Router() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/stories" element={<Stories isStandalone={true} />} />
        <Route path="/reports" element={<UnderDevelopment message="Our reports and documents page is under development. Stay tuned!" />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/careers/:jobId" element={<JobDetails />} />
        <Route path="/team" element={<Team isStandalone={true} />} />
        <Route path="/certifications" element={<Certifications />} />
        <Route path="/membership" element={<Membership />} />
        <Route path="/not-found" element={<NotFound />} />
        <Route path="/events" element={<Events />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/donate" element={<Donation />} />
        <Route path="/courses" element={<Navigate to="/global-academy/catalog" replace />} />
        <Route path="/course" element={<Navigate to="/global-academy/catalog" replace />} />
        <Route path="/global-academy" element={<CourseHome />} />
        <Route path="/global-academy/courses/:courseId" element={<CourseOverview />} />
        <Route path="/global-academy/catalog" element={<CourseCatalog />} />
        <Route path="/global-academy/verify" element={<CertificateSearch />} />
        <Route path="/global-academy/verify/:certificateCode" element={<VerifyCertificate />} />
      </Route>

      {/* Public Empanelment Link Route */}
      <Route path="/empanelment/:token" element={<EmpanelmentForm />} />

      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="memberships" element={<AdminMemberships />} />
        <Route path="verifications" element={<AdminVerifications />} />
        <Route path="jobs" element={<AdminJobs />} />
        <Route path="applications" element={<AdminApplications />} />
        <Route path="empanelment" element={<AdminEmpanelment />} />
        <Route path="contact-messages" element={<AdminContactMessages />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
