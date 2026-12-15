import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePopup } from "../../context/PopupContext";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [recentMessages, setRecentMessages] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [pendingEmpanelments, setPendingEmpanelments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dashboard Interactive States
  const [activeChartTab, setActiveChartTab] = useState("revenue"); // "revenue" or "users"
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Membership Assignment Form State
  const [assignForm, setAssignForm] = useState({
    email: "",
    planId: "",
    durationDays: 365,
  });
  const [assigning, setAssigning] = useState(false);
  const [assignMessage, setAssignMessage] = useState(null);

  // Modals
  const [selectedUser, setSelectedUser] = useState(null);
  const [userModalLoading, setUserModalLoading] = useState(false);
  const [activeVerification, setActiveVerification] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const { token } = useAuth();
  const { showPopup } = usePopup();

  const fetchDashboardData = useCallback(
    async (silent = false) => {
      if (!token) return;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [statsRes, usersRes, paymentsRes, plansRes, verifRes, msgRes, empRes] =
          await Promise.all([
            fetch(`${API_URL}/admin/stats`, { headers }),
            fetch(`${API_URL}/admin/users?limit=5`, { headers }),
            fetch(`${API_URL}/admin/payments?limit=5`, { headers }),
            fetch(`${API_URL}/memberships/`),
            fetch(`${API_URL}/admin/verifications`, { headers }),
            fetch(`${API_URL}/admin/contact-messages?limit=5`, { headers }),
            fetch(`${API_URL}/empanelment/admin/applications?status=pending`, { headers }),
          ]);

        if (statsRes.ok) setStats(await statsRes.json());
        if (usersRes.ok) setRecentUsers(await usersRes.json());
        if (paymentsRes.ok) setRecentPayments(await paymentsRes.json());
        if (verifRes.ok) setPendingVerifications(await verifRes.json());
        if (msgRes.ok) setRecentMessages(await msgRes.json());
        if (empRes.ok) setPendingEmpanelments(await empRes.json());

        if (plansRes.ok) {
          const plansData = await plansRes.json();
          setPlans(plansData);
          if (plansData.length > 0) {
            setAssignForm((prev) =>
              prev.planId ? prev : { ...prev, planId: plansData[0].id },
            );
          }
        }
      } catch (error) {
        console.error("Error fetching dashboard data", error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    setHoveredIndex(null);
  }, [activeChartTab]);

  // Export CSV Handler
  const handleExportPayments = async () => {
    setExporting(true);
    try {
      const response = await fetch(`${API_URL}/admin/payments/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payments_report_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        showPopup("Failed to export payments history.", "error");
      }
    } catch (error) {
      console.error("CSV export failed", error);
      showPopup("Failed to export payments history.", "error");
    } finally {
      setExporting(false);
    }
  };

  // Assign Membership Handler
  const handleAssignMembership = async (e) => {
    e.preventDefault();
    setAssigning(true);
    setAssignMessage(null);
    try {
      const userSearchRes = await fetch(
        `${API_URL}/admin/users?search=${encodeURIComponent(assignForm.email)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (!userSearchRes.ok) throw new Error("Could not search for user email");

      const searchResults = await userSearchRes.json();
      const targetUser = searchResults.find(
        (u) => u.email.toLowerCase() === assignForm.email.toLowerCase().trim(),
      );

      if (!targetUser) {
        setAssignMessage({ type: "error", text: "User email not found." });
        return;
      }

      const assignRes = await fetch(`${API_URL}/admin/memberships/assign`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: targetUser.id,
          membership_id: assignForm.planId,
          duration_days: parseInt(assignForm.durationDays, 10),
        }),
      });

      if (assignRes.ok) {
        setAssignMessage({
          type: "success",
          text: "Subscription assigned successfully.",
        });
        setAssignForm((prev) => ({ ...prev, email: "" }));
        fetchDashboardData(true);
      } else {
        const err = await assignRes.json();
        setAssignMessage({
          type: "error",
          text: err.detail || "Assignment failed.",
        });
      }
    } catch (error) {
      console.error("Error assigning membership", error);
      setAssignMessage({ type: "error", text: "Connection error." });
    } finally {
      setAssigning(false);
    }
  };

  // Inspect User Details
  const handleInspectUser = async (userId) => {
    setUserModalLoading(true);
    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setSelectedUser(await response.json());
      } else {
        showPopup("Could not load user details.", "error");
      }
    } catch (error) {
      console.error("Failed to load user details", error);
      showPopup("Failed to load user details.", "error");
    } finally {
      setUserModalLoading(false);
    }
  };

  // Review Verification Submission
  const handleReviewVerification = async (status) => {
    if (!activeVerification) return;
    setReviewing(true);
    try {
      const response = await fetch(
        `${API_URL}/admin/verifications/${activeVerification.id}/review`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            reason:
              status === "rejected"
                ? "Identity document did not meet standards"
                : "",
          }),
        },
      );
      if (response.ok) {
        setActiveVerification(null);
        showPopup(`Verification ${status}.`, "success");
        fetchDashboardData(true);
      } else {
        showPopup("Failed to review verification status.", "error");
      }
    } catch (error) {
      console.error("Error reviewing verification", error);
      showPopup("Error reviewing verification.", "error");
    } finally {
      setReviewing(false);
    }
  };

  // Toggle Status from Modal or Feed
  const handleToggleUserStatus = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const updated = await response.json();
        if (selectedUser && selectedUser.id === userId) {
          setSelectedUser((prev) => ({
            ...prev,
            is_active: updated.is_active,
          }));
        }
        fetchDashboardData(true);
      }
    } catch (error) {
      console.error("Failed to toggle status", error);
    }
  };

  useEffect(() => {
    if (assignForm.planId && plans.length > 0) {
      const selectedPlan = plans.find((p) => p.id === assignForm.planId);
      if (selectedPlan) {
        setAssignForm((prev) => ({
          ...prev,
          durationDays: selectedPlan.duration_days,
        }));
      }
    }
  }, [assignForm.planId, plans]);

  // Analytics Calculations
  const revenueData = stats?.monthly_revenue || [];
  const usersData = stats?.monthly_users || [];
  const hasRevenueData = revenueData.length > 0;
  const hasUsersData = usersData.length > 0;

  const chartWidth = 540;
  const chartHeight = 190;
  const paddingLeft = 52;
  const paddingRight = 24;
  const paddingTop = 22;
  const paddingBottom = 28;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  const maxRevenue = hasRevenueData
    ? Math.max(...revenueData.map((r) => r.revenue))
    : 0;
  const revenuePoints = revenueData.map((r, i) => {
    const x =
      revenueData.length === 1
        ? paddingLeft + plotWidth / 2
        : paddingLeft + (i * plotWidth) / (revenueData.length - 1);
    const y =
      paddingTop +
      plotHeight -
      (maxRevenue > 0 ? (r.revenue / maxRevenue) * plotHeight : 0);
    return { x, y, ...r };
  });

  const linePath =
    revenuePoints.length > 1
      ? `M ${revenuePoints.map((p) => `${p.x} ${p.y}`).join(" L ")}`
      : "";

  const areaPath =
    revenuePoints.length > 1
      ? `${linePath} L ${revenuePoints[revenuePoints.length - 1].x} ${paddingTop + plotHeight} L ${revenuePoints[0].x} ${paddingTop + plotHeight} Z`
      : "";

  const maxUsers = hasUsersData
    ? Math.max(...usersData.map((u) => u.count))
    : 0;
  const barStep = plotWidth / Math.max(1, usersData.length);
  const barWidth = Math.min(28, Math.max(14, barStep * 0.45));
  const barOffset = (barStep - barWidth) / 2;

  const userBars = usersData.map((u, i) => {
    const x = paddingLeft + i * barStep + barOffset;
    const height = maxUsers > 0 ? (u.count / maxUsers) * plotHeight : 0;
    const y = paddingTop + plotHeight - height;
    return { x, y, width: barWidth, height, ...u };
  });

  const activeSeries = activeChartTab === "revenue" ? revenuePoints : userBars;
  const activePoint =
    hoveredIndex !== null && activeSeries[hoveredIndex]
      ? activeSeries[hoveredIndex]
      : activeSeries[activeSeries.length - 1] || null;

  const activeRate =
    stats && stats.total_users > 0
      ? Math.round((stats.active_users / stats.total_users) * 100)
      : 0;

  const statCards = [
    {
      label: "Total Users",
      value: stats?.total_users ?? 0,
      sub: "Registered accounts",
      to: "/admin/users",
      badge: "Directory",
      tone: "bg-sky-50 text-sky-700 border-sky-100",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      label: "Active Members",
      value: stats?.active_users ?? 0,
      sub: `${activeRate}% account activation`,
      to: "/admin/memberships",
      badge: `${activeRate}%`,
      tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      label: "Total Revenue",
      value: `₹${(stats?.total_revenue ?? 0).toLocaleString()}`,
      sub: "Completed transactions",
      to: "/admin/payments",
      badge: "Ledger",
      tone: "bg-indigo-50 text-indigo-700 border-indigo-100",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      label: "Pending Verifications",
      value: stats?.pending_verifications ?? 0,
      sub:
        (stats?.pending_verifications || 0) > 0
          ? "Awaiting document review"
          : "All submissions reviewed",
      to: "/admin/verifications",
      badge: (stats?.pending_verifications || 0) > 0 ? "Action Needed" : "Clear",
      alert: (stats?.pending_verifications || 0) > 0,
      tone:
        (stats?.pending_verifications || 0) > 0
          ? "bg-red-50 text-red-700 border-red-200"
          : "bg-slate-100 text-slate-600 border-slate-200",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
    },
    {
      label: "Pending Empanelments",
      value: pendingEmpanelments.length,
      sub:
        pendingEmpanelments.length > 0
          ? "Awaiting panel approval"
          : "Initiate link or review",
      to: "/admin/empanelment",
      badge: pendingEmpanelments.length > 0 ? "Review" : "Open",
      alert: pendingEmpanelments.length > 0,
      tone:
        pendingEmpanelments.length > 0
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-slate-100 text-slate-600 border-slate-200",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-5 font-sans">
      {/* Structured Header */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-primary">
              Admin Dashboard
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
              Live
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor growth, payments, member verifications, and incoming inquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            disabled={isRefreshing}
            className="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-primary text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <svg
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={handleExportPayments}
            disabled={exporting}
            className="flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg bg-primary hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {/* KPI Overview Section */}
      <section aria-label="Key metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 sm:gap-4">
          {statCards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className={`group bg-white p-4 rounded-xl border transition-all shadow-xs hover:shadow-md flex flex-col justify-between gap-3 ${
                card.alert
                  ? "border-red-300 bg-red-50/20 hover:border-red-400"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`p-2 rounded-lg border ${card.tone}`}>
                  {card.icon}
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${card.tone}`}
                >
                  {card.badge}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {card.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-primary mt-0.5 break-words">
                  {isLoading ? "..." : card.value}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                  <span className="truncate">{card.sub}</span>
                  <span className="text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                    →
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Analytics & Quick Operations */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
        {/* Trends Overview */}
        <div className="xl:col-span-2 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-primary">Trends Overview</h2>
              <p className="text-[11px] text-slate-400">
                {activeChartTab === "revenue"
                  ? "Monthly successful payment volume"
                  : "Monthly newly registered accounts"}
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3">
              {activePoint && (
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    {activePoint.month}
                  </span>
                  <span className="text-xs font-extrabold text-primary">
                    {activeChartTab === "revenue"
                      ? `₹${(activePoint.revenue || 0).toLocaleString()}`
                      : `${activePoint.count} users`}
                  </span>
                </div>
              )}
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveChartTab("revenue")}
                  className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                    activeChartTab === "revenue"
                      ? "bg-white text-primary shadow-xs"
                      : "text-slate-500 hover:text-primary"
                  }`}
                >
                  Revenue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChartTab("users")}
                  className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                    activeChartTab === "users"
                      ? "bg-white text-primary shadow-xs"
                      : "text-slate-500 hover:text-primary"
                  }`}
                >
                  Growth
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : (activeChartTab === "revenue" && !hasRevenueData) ||
            (activeChartTab === "users" && !hasUsersData) ? (
            <div className="h-48 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 italic">
              No recorded stats yet for this metric
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[440px]">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  width="100%"
                  className="overflow-visible"
                >
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1f3b45" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#1f3b45" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Grid Lines */}
                  {[0, 0.5, 1].map((ratio, idx) => {
                    const y = paddingTop + ratio * plotHeight;
                    return (
                      <g key={idx}>
                        <line
                          x1={paddingLeft}
                          y1={y}
                          x2={chartWidth - paddingRight}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={paddingLeft - 8}
                          y={y + 3}
                          textAnchor="end"
                          className="text-[10px] font-medium fill-slate-400 font-sans"
                        >
                          {activeChartTab === "revenue"
                            ? `₹${Math.round(maxRevenue * (1 - ratio)).toLocaleString()}`
                            : Math.round(maxUsers * (1 - ratio))}
                        </text>
                      </g>
                    );
                  })}

                  {/* Revenue Line & Area */}
                  {activeChartTab === "revenue" && (
                    <>
                      {areaPath && <path d={areaPath} fill="url(#revFill)" />}
                      {linePath && (
                        <path
                          d={linePath}
                          fill="none"
                          stroke="#1f3b45"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {revenuePoints.map((pt, idx) => (
                        <g
                          key={pt.month}
                          onMouseEnter={() => setHoveredIndex(idx)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoveredIndex === idx ? 5.5 : 4}
                            fill={hoveredIndex === idx ? "#9bcf9b" : "#ffffff"}
                            stroke="#1f3b45"
                            strokeWidth="2"
                          />
                        </g>
                      ))}
                    </>
                  )}

                  {/* Growth Bars */}
                  {activeChartTab === "users" &&
                    userBars.map((bar, idx) => (
                      <g
                        key={bar.month}
                        onMouseEnter={() => setHoveredIndex(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={bar.x}
                          y={bar.y}
                          width={bar.width}
                          height={Math.max(bar.height, 2)}
                          rx="4"
                          fill={hoveredIndex === idx ? "#9bcf9b" : "#1f3b45"}
                        />
                        <text
                          x={bar.x + bar.width / 2}
                          y={bar.y - 5}
                          textAnchor="middle"
                          className="text-[10px] font-bold fill-slate-600 font-sans"
                        >
                          {bar.count}
                        </text>
                      </g>
                    ))}

                  {/* X Axis Labels */}
                  {activeSeries.map((pt) => (
                    <text
                      key={pt.month}
                      x={
                        activeChartTab === "revenue"
                          ? pt.x
                          : pt.x + (pt.width || 0) / 2
                      }
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className="text-[10px] font-medium fill-slate-500 font-sans"
                    >
                      {pt.month}
                    </text>
                  ))}
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="pb-2 border-b border-slate-100">
              <h2 className="text-sm font-bold text-primary">Quick Actions</h2>
              <p className="text-[11px] text-slate-400">
                Assign memberships & handle pending tasks
              </p>
            </div>

            <form
              onSubmit={handleAssignMembership}
              className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Assign Subscription
              </span>
              <div>
                <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                  User Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="member@example.com"
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-accent text-xs font-semibold"
                  value={assignForm.email}
                  onChange={(e) =>
                    setAssignForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                    Plan
                  </label>
                  <select
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-accent text-xs font-semibold"
                    value={assignForm.planId}
                    onChange={(e) =>
                      setAssignForm((prev) => ({
                        ...prev,
                        planId: e.target.value,
                      }))
                    }
                  >
                    <option value="" disabled>
                      Select Plan
                    </option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-accent text-xs font-semibold"
                    value={assignForm.durationDays}
                    onChange={(e) =>
                      setAssignForm((prev) => ({
                        ...prev,
                        durationDays: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={assigning || plans.length === 0}
                className="w-full bg-primary text-white font-bold py-2 rounded-lg text-xs hover:bg-slate-900 active:scale-[0.99] transition-all text-center disabled:opacity-60"
              >
                {assigning ? "Assigning..." : "Assign Subscription"}
              </button>

              {assignMessage && (
                <div
                  className={`text-[11px] font-bold p-2 rounded-lg border ${
                    assignMessage.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}
                >
                  {assignMessage.text}
                </div>
              )}
            </form>
          </div>

          <div className="space-y-2">
            {pendingVerifications.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveVerification(pendingVerifications[0])}
                className="w-full bg-purple-600 text-white font-bold py-2 rounded-lg text-xs hover:bg-purple-700 transition-all text-center"
              >
                Review Verification Queue ({pendingVerifications.length})
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/admin/contact-messages"
                className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-primary font-bold rounded-lg text-[11px] text-center transition-colors"
              >
                Contact Inbox
              </Link>
              <Link
                to="/admin/applications"
                className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-primary font-bold rounded-lg text-[11px] text-center transition-colors"
              >
                Job Applications
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Activity & Inbox Feeds */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {/* Recent Transactions Feed */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-primary">
              Recent Transactions
            </h2>
            <Link
              to="/admin/payments"
              className="text-[11px] font-bold text-primary hover:text-accent transition-colors"
            >
              View all →
            </Link>
          </div>

          {isLoading ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400 italic">
              Loading...
            </div>
          ) : recentPayments.length === 0 ? (
            <div className="h-40 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 italic">
              No recent payments
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-primary truncate">
                      {payment.user_email || "Guest / Unknown"}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                      #{payment.id.slice(0, 8)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-primary">
                      ₹{payment.amount.toLocaleString()}
                    </p>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded inline-block ${
                        payment.status === "success"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : "bg-red-50 text-red-600 border border-red-100"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Users Widget */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-primary">Recent Users</h2>
            <Link
              to="/admin/users"
              className="text-[11px] font-bold text-primary hover:text-accent transition-colors"
            >
              View all →
            </Link>
          </div>

          {isLoading ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400 italic">
              Loading...
            </div>
          ) : recentUsers.length === 0 ? (
            <div className="h-40 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 italic">
              No users found
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-2.5 border border-slate-100 rounded-lg flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      className="text-xs font-bold text-primary hover:text-accent cursor-pointer transition-colors truncate block text-left w-full"
                      onClick={() => handleInspectUser(u.id)}
                    >
                      {u.full_name || "New Member"}
                    </button>
                    <p className="text-[10px] text-slate-400 truncate">
                      {u.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleUserStatus(u.id)}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border shrink-0 ${
                      u.is_active
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-red-50 text-red-600 border-red-100"
                    }`}
                  >
                    {u.is_active ? "Active" : "Suspended"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Contact Messages Widget */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:col-span-2 xl:col-span-1">
          <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-primary">Contact Messages</h2>
            <Link
              to="/admin/contact-messages"
              className="text-[11px] font-bold text-primary hover:text-accent transition-colors"
            >
              View all →
            </Link>
          </div>

          {isLoading ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400 italic">
              Loading...
            </div>
          ) : recentMessages.length === 0 ? (
            <div className="h-40 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 italic">
              No contact messages yet
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedMessage(msg)}
                  className="w-full text-left p-2.5 border border-slate-100 rounded-lg hover:bg-slate-50/80 hover:border-slate-200 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary truncate">
                      {msg.name}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(msg.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate">
                    {msg.email}
                  </p>
                  <p className="text-[11px] text-slate-600 line-clamp-1">
                    {msg.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Profile Detail Modal */}
      {(selectedUser || userModalLoading) && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-4 sm:p-5 shadow-xl border border-slate-200 relative max-h-[90dvh] overflow-y-auto">
            {userModalLoading && !selectedUser ? (
              <div className="py-10 flex justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            ) : (
              selectedUser && (
                <>
                  <div className="flex justify-between items-start mb-4 border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-primary">
                      Member Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(null)}
                      className="text-slate-400 hover:text-slate-600 font-bold text-xs px-1.5 py-0.5"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <h4 className="font-bold text-primary break-words">
                        {selectedUser.full_name || "New Member"}
                      </h4>
                      <p className="text-slate-500 font-medium break-all">
                        {selectedUser.email}
                      </p>
                      <span className="text-[9px] font-bold text-slate-600 capitalize bg-slate-200 px-1.5 py-0.5 rounded mt-1.5 inline-block">
                        Role: {selectedUser.role}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="bg-slate-50/50 p-2.5 rounded border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">
                          Verification
                        </span>
                        <span
                          className={`font-semibold capitalize mt-0.5 inline-block ${
                            selectedUser.verification_status === "approved"
                              ? "text-emerald-600"
                              : "text-amber-500"
                          }`}
                        >
                          {selectedUser.verification_status || "Unverified"}
                        </span>
                      </div>
                      <div className="bg-slate-50/50 p-2.5 rounded border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">
                          Access
                        </span>
                        <span
                          className={`font-semibold mt-0.5 inline-block ${
                            selectedUser.is_active
                              ? "text-emerald-600"
                              : "text-red-500"
                          }`}
                        >
                          {selectedUser.is_active ? "Active" : "Suspended"}
                        </span>
                      </div>
                      <div className="bg-slate-50/50 p-2.5 rounded border border-slate-100 sm:col-span-2">
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">
                          Phone
                        </span>
                        <span className="font-semibold text-primary mt-0.5 block">
                          {selectedUser.phone_number || "Not provided"}
                        </span>
                      </div>
                      <div className="bg-slate-50/50 p-2.5 rounded border border-slate-100 sm:col-span-2">
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">
                          Address
                        </span>
                        <span className="font-semibold text-primary mt-0.5 block break-words">
                          {selectedUser.address
                            ? `${selectedUser.address}, ${selectedUser.city || ""}, ${selectedUser.state || ""}`
                            : "Not provided"}
                        </span>
                      </div>
                    </div>

                    {selectedUser.membership ? (
                      <div className="bg-emerald-50/30 border border-emerald-100 p-3 rounded-lg text-[11px] space-y-1">
                        <p className="font-bold text-emerald-700">
                          Active Membership Subscription
                        </p>
                        <p className="text-slate-500">
                          Plan ID: {selectedUser.membership.membership_id.slice(0, 8)}
                        </p>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <p>
                            Start:{" "}
                            {new Date(
                              selectedUser.membership.start_date,
                            ).toLocaleDateString()}
                          </p>
                          <p>
                            Expires:{" "}
                            {selectedUser.membership.end_date
                              ? new Date(
                                  selectedUser.membership.end_date,
                                ).toLocaleDateString()
                              : "Never"}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic text-center py-2 bg-slate-50 rounded-lg">
                        No active membership
                      </p>
                    )}

                    <div className="flex flex-col-reverse sm:flex-row gap-2 justify-end pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(selectedUser.id)}
                        className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-bold border ${
                          selectedUser.is_active
                            ? "border-red-200 text-red-600 hover:bg-red-50"
                            : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        {selectedUser.is_active ? "Suspend" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedUser(null)}
                        className="px-4 py-2 sm:py-1.5 bg-slate-900 hover:bg-primary text-white rounded-lg text-xs font-bold"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      {/* Verification Queue Modal */}
      {activeVerification && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-4 sm:p-5 shadow-xl border border-slate-200 relative max-h-[90dvh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4 border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-primary">
                Identity Document Review
              </h3>
              <button
                type="button"
                onClick={() => setActiveVerification(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xs px-1.5 py-0.5"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <p className="break-all">
                  <span className="font-bold text-slate-400">User:</span>{" "}
                  {activeVerification.email}
                </p>
                <p>
                  <span className="font-bold text-slate-400">Name:</span>{" "}
                  {activeVerification.full_name || "Not entered"}
                </p>
                <p>
                  <span className="font-bold text-slate-400">Type:</span>{" "}
                  {activeVerification.government_id_type || "Government ID"}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-400 mb-1">Attachment:</p>
                {activeVerification.government_id_path ? (
                  <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 max-h-56 flex items-center justify-center">
                    <img
                      src={`${API_URL}${activeVerification.government_id_path}`}
                      alt="ID attachment preview"
                      className="object-contain max-h-56 w-full"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                          "https://placehold.co/600x400/f4f7f6/1f3b45?text=ID+Preview";
                      }}
                    />
                  </div>
                ) : (
                  <p className="p-4 border border-dashed text-center text-slate-400 italic">
                    No attachment found
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={reviewing}
                  onClick={() => handleReviewVerification("rejected")}
                  className="px-3 py-2 sm:py-1.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-bold"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={reviewing}
                  onClick={() => handleReviewVerification("approved")}
                  className="px-4 py-2 sm:py-1.5 bg-accent text-primary rounded-lg text-xs font-bold hover:opacity-90"
                >
                  {reviewing ? "Processing..." : "Approve"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Message Preview Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 shadow-xl border border-slate-200 max-h-[90dvh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start gap-3 pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <span className="text-[9px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 uppercase">
                  #{selectedMessage.id}
                </span>
                <h3 className="text-sm font-bold text-primary mt-1">
                  {selectedMessage.name}
                </h3>
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="text-xs text-slate-500 hover:text-accent break-all"
                >
                  {selectedMessage.email}
                </a>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {new Date(selectedMessage.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xs px-1.5 py-0.5 shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {selectedMessage.message}
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2 pt-3 border-t border-slate-100">
              <Link
                to="/admin/contact-messages"
                onClick={() => setSelectedMessage(null)}
                className="px-3 py-2 sm:py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-primary text-center hover:bg-slate-50"
              >
                Open Inbox
              </Link>
              <a
                href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent("Re: Your message to SVARP Global")}`}
                className="px-4 py-2 sm:py-1.5 bg-primary text-white rounded-lg text-xs font-bold text-center hover:bg-slate-900"
              >
                Reply via Email
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
