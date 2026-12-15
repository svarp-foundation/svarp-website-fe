import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePopup } from "../../context/PopupContext";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const DOC_CHECKLIST_ITEMS = [
  { key: "cv", pathKey: "doc_cv_path", label: "Updated CV / Professional Profile" },
  { key: "education", pathKey: "doc_education_path", label: "Educational Qualification Certificates" },
  { key: "certifications", pathKey: "doc_certifications_path", label: "Relevant Professional Certifications / Licences" },
  { key: "portfolio", pathKey: "doc_portfolio_path", label: "Portfolio / Sample Material / Programmes Delivered" },
  { key: "pan", pathKey: "doc_pan_path", label: "PAN Card" },
  { key: "bank_cheque", pathKey: "doc_bank_cheque_path", label: "Bank Details & Cancelled Cheque" },
];

const DEFAULT_REQUIRED_DOCS = {
  cv: true,
  education: true,
  certifications: true,
  portfolio: true,
  pan: true,
  bank_cheque: true,
};

const STATUS_TABS = [
  { id: "pending", label: "Pending Review" },
  { id: "invited", label: "Invited (Link Sent)" },
  { id: "info_required", label: "Info Required" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

const STATUS_BADGE_MAP = {
  invited: "bg-slate-100 text-slate-700 border-slate-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  info_required: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function AdminEmpanelment() {
  const { token, user } = useAuth();
  const { showPopup } = usePopup();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");

  // Initiate Link Modal
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [initiating, setInitiating] = useState(false);
  const [createdInvite, setCreatedInvite] = useState(null);
  const [initForm, setInitForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    designation: "",
    organisation: "",
    city_state: "",
    required_documents: { ...DEFAULT_REQUIRED_DOCS },
  });

  // Review Modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [savingReview, setSavingReview] = useState(false);
  const [docLoadingKey, setDocLoadingKey] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    credentials_verified: "Pending",
    review_interview_status: "Required",
    empanelment_decision: "Approved",
    approved_training_category: "",
    validity_from: "",
    validity_to: "",
    reviewer_name: "",
    office_remarks: "",
  });

  const fetchApplications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (searchTerm.trim()) params.set("search", searchTerm.trim());

      const res = await fetch(`${API_URL}/empanelment/admin/applications?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setApplications(await res.json());
      }
    } catch (err) {
      console.error("Failed to fetch empanelment applications:", err);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, searchTerm]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleCopyLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showPopup("Registration link copied to clipboard!", "success");
    } catch {
      showPopup("Could not copy automatically. Please copy the link manually.", "error");
    }
  };

  const resetInitiateModal = () => {
    setInitForm({
      full_name: "",
      email: "",
      phone_number: "",
      designation: "",
      organisation: "",
      city_state: "",
      required_documents: { ...DEFAULT_REQUIRED_DOCS },
    });
    setCreatedInvite(null);
    setShowInitiateModal(false);
  };

  const handleInitiateSubmit = async (e) => {
    e.preventDefault();
    setInitiating(true);
    try {
      const res = await fetch(`${API_URL}/empanelment/admin/initiate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(initForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showPopup(data.detail || "Failed to initiate empanelment link", "error");
        return;
      }
      setCreatedInvite(data);
      fetchApplications();
    } catch {
      showPopup("Network error while generating registration link", "error");
    } finally {
      setInitiating(false);
    }
  };

  const openReviewModal = (app) => {
    setSelectedApp(app);
    setReviewForm({
      credentials_verified: app.credentials_verified || "Pending",
      review_interview_status: app.review_interview_status || "Required",
      empanelment_decision: app.empanelment_decision || "Approved",
      approved_training_category: app.approved_training_category || "",
      validity_from: app.validity_from || "",
      validity_to: app.validity_to || "",
      reviewer_name: app.reviewer_name || user?.full_name || user?.email || "",
      office_remarks: app.office_remarks || "",
    });
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    setSavingReview(true);
    try {
      const res = await fetch(`${API_URL}/empanelment/admin/applications/${selectedApp.id}/review`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reviewForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showPopup(data.detail || "Failed to save review", "error");
        return;
      }
      showPopup(`Application ${data.reference_no} updated (${data.empanelment_decision})`, "success");
      setSelectedApp(null);
      fetchApplications();
    } catch {
      showPopup("Network error while saving review", "error");
    } finally {
      setSavingReview(false);
    }
  };

  const handleViewDocument = async (appId, docKey) => {
    setDocLoadingKey(docKey);
    try {
      const res = await fetch(`${API_URL}/empanelment/admin/applications/${appId}/documents/${docKey}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        showPopup("Could not load document", "error");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      showPopup("Error fetching document", "error");
    } finally {
      setDocLoadingKey(null);
    }
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-primary">Professionals Empanelment</h1>
          <p className="text-xs text-slate-500">
            Initiate registration links, review submitted forms &amp; documents, and issue final approvals.
          </p>
        </div>
        <button
          onClick={() => {
            setCreatedInvite(null);
            setShowInitiateModal(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 bg-primary text-white text-xs font-bold px-3.5 py-2 rounded-md hover:bg-primary/90 transition shadow-xs"
        >
          <span>+ Initiate Registration Link</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition ${
                statusFilter === tab.id
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search name, email, or reference no..."
          className="w-full lg:w-72 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="text-center text-xs text-slate-400 italic py-10 bg-white border border-slate-200 rounded-lg">
          Loading empanelment applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center text-xs text-slate-400 italic py-10 bg-white border border-slate-200 rounded-lg">
          No applications found for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-md border border-slate-200 p-3.5 flex flex-col justify-between space-y-3 shadow-xs hover:border-slate-300 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {app.reference_no}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                      STATUS_BADGE_MAP[app.status] || "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {app.status.replace("_", " ")}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-primary truncate">{app.full_name}</h3>
                {app.designation && (
                  <p className="text-xs text-slate-600 truncate">
                    {app.designation}
                    {app.organisation ? ` • ${app.organisation}` : ""}
                  </p>
                )}

                <div className="text-xs text-slate-500 space-y-0.5 pt-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="truncate">{app.email}</span>
                    {app.email_verified && (
                      <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">
                        OTP Verified
                      </span>
                    )}
                  </div>
                  <div>{app.phone_number}</div>
                  {app.submitted_at ? (
                    <div className="text-[11px] text-slate-400">
                      Submitted: {new Date(app.submitted_at).toLocaleDateString()}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      Initiated: {app.created_at ? new Date(app.created_at).toLocaleDateString() : "—"}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                {(app.status === "invited" || app.status === "info_required") && (
                  <button
                    type="button"
                    onClick={() => handleCopyLink(app.registration_url)}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Copy Registration Link
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openReviewModal(app)}
                  className="ml-auto bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-bold px-3 py-1 rounded transition"
                >
                  {app.status === "invited" ? "View Details" : "Review / Approve"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Initiate Registration Link Modal */}
      {showInitiateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-base font-bold text-primary">
                {createdInvite ? "Empanelment Link Ready" : "Initiate Empanelment Link"}
              </h2>
              <button
                onClick={resetInitiateModal}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {createdInvite ? (
              <div className="space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800">
                  Link generated for <strong>{createdInvite.full_name}</strong> ({createdInvite.reference_no}).
                  Share this link so they can verify their email via OTP and complete the full empanelment form.
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase">
                    Registration Link
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={createdInvite.registration_url}
                      className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-2 font-mono text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(createdInvite.registration_url)}
                      className="bg-primary text-white text-xs font-bold px-3.5 py-2 rounded-md hover:bg-primary/90"
                    >
                      Copy
                    </button>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={resetInitiateModal}
                    className="bg-slate-100 text-slate-700 text-xs font-bold px-4 py-2 rounded-md hover:bg-slate-200"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInitiateSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={initForm.full_name}
                      onChange={(e) => setInitForm({ ...initForm, full_name: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="Dr. Ananya Sharma"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={initForm.email}
                      onChange={(e) => setInitForm({ ...initForm, email: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="ananya@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={initForm.phone_number}
                      onChange={(e) => setInitForm({ ...initForm, phone_number: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="+91 9876543210"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Title / Designation
                    </label>
                    <input
                      type="text"
                      value={initForm.designation}
                      onChange={(e) => setInitForm({ ...initForm, designation: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="Lead EHS Auditor"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Organisation
                    </label>
                    <input
                      type="text"
                      value={initForm.organisation}
                      onChange={(e) => setInitForm({ ...initForm, organisation: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="Optional"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      City / State
                    </label>
                    <input
                      type="text"
                      value={initForm.city_state}
                      onChange={(e) => setInitForm({ ...initForm, city_state: e.target.value })}
                      className="w-full text-xs border border-slate-200 rounded-md px-3 py-2"
                      placeholder="Delhi / NCR"
                    />
                  </div>
                </div>

                {/* Required Documents Checklist Config */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                    Compulsory Documents (uncheck to make optional)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-50 p-2.5 rounded-md border border-slate-200">
                    {DOC_CHECKLIST_ITEMS.map((doc) => (
                      <label key={doc.key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(initForm.required_documents[doc.key])}
                          onChange={(e) =>
                            setInitForm({
                              ...initForm,
                              required_documents: {
                                ...initForm.required_documents,
                                [doc.key]: e.target.checked,
                              },
                            })
                          }
                          className="rounded border-slate-300 text-primary"
                        />
                        <span className="truncate">{doc.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={resetInitiateModal}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={initiating}
                    className="px-4 py-2 text-xs font-bold text-white bg-primary rounded-md hover:bg-primary/90 disabled:opacity-50"
                  >
                    {initiating ? "Generating..." : "Generate Link"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Full Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-primary">{selectedApp.full_name}</h2>
                  <span className="text-[11px] font-mono bg-white border border-slate-200 px-2 py-0.5 rounded">
                    {selectedApp.reference_no}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {selectedApp.email} • {selectedApp.phone_number}
                </p>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-slate-700 font-bold text-base"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {selectedApp.status === "invited" ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                  <p className="font-semibold text-slate-700">
                    Waiting for applicant to complete the empanelment form.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={selectedApp.registration_url}
                      className="flex-1 bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(selectedApp.registration_url)}
                      className="bg-primary text-white font-bold px-3 py-1.5 rounded"
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Section 1 */}
                  <section className="space-y-2">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      1. Applicant Details
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-md">
                      <div><span className="text-slate-400 block">Designation</span>{selectedApp.designation || "—"}</div>
                      <div><span className="text-slate-400 block">Organisation</span>{selectedApp.organisation || "—"}</div>
                      <div><span className="text-slate-400 block">City / State</span>{selectedApp.city_state || "—"}</div>
                      <div><span className="text-slate-400 block">Current Practice</span>{selectedApp.current_practice || "—"}</div>
                      <div>
                        <span className="text-slate-400 block">Email Verification</span>
                        {selectedApp.email_verified ? "Verified via OTP ✓" : "Not Verified"}
                      </div>
                    </div>
                  </section>

                  {/* Section 2 */}
                  <section className="space-y-1.5">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      2. Areas of Expertise
                    </h3>
                    <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                      {(selectedApp.expertise_areas || []).map((area, idx) => (
                        <li key={idx}>{area}</li>
                      ))}
                    </ul>
                  </section>

                  {/* Section 3 */}
                  <section className="space-y-2">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      3. Qualifications &amp; Professional Experience
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-md">
                      <div><span className="text-slate-400 block">Highest Qualification</span>{selectedApp.highest_qualification || "—"}</div>
                      <div><span className="text-slate-400 block">Certifications / Licences</span>{selectedApp.certifications_licences || "—"}</div>
                      <div><span className="text-slate-400 block">Total Experience (Yrs)</span>{selectedApp.total_experience_years || "—"}</div>
                      <div><span className="text-slate-400 block">Training/Advisory Experience (Yrs)</span>{selectedApp.training_experience_years || "—"}</div>
                      <div><span className="text-slate-400 block">Industries / Sectors</span>{selectedApp.industries_served || "—"}</div>
                      <div><span className="text-slate-400 block">Languages Known</span>{selectedApp.languages_known || "—"}</div>
                      <div className="sm:col-span-2">
                        <span className="text-slate-400 block">Subject Expertise Summary</span>
                        <p className="whitespace-pre-wrap text-slate-700 mt-0.5">{selectedApp.expertise_summary || "—"}</p>
                      </div>
                    </div>
                  </section>

                  {/* Section 4 */}
                  <section className="space-y-2">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      4. Delivery Profile
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-md">
                      <div><span className="text-slate-400 block">Preferred Engagement</span>{selectedApp.preferred_engagement || "—"}</div>
                      <div><span className="text-slate-400 block">Preferred Audience</span>{selectedApp.preferred_audience || "—"}</div>
                      <div><span className="text-slate-400 block">Preferred Locations</span>{selectedApp.preferred_locations || "—"}</div>
                      <div><span className="text-slate-400 block">Availability</span>{selectedApp.availability || "—"}</div>
                      <div><span className="text-slate-400 block">Instruction Languages</span>{selectedApp.languages_of_instruction || "—"}</div>
                      <div><span className="text-slate-400 block">Typical Session Duration</span>{selectedApp.typical_session_duration || "—"}</div>
                      <div><span className="text-slate-400 block">Expected Fee (₹)</span>{selectedApp.expected_fee || "—"}</div>
                    </div>
                  </section>

                  {/* Section 5 */}
                  <section className="space-y-2">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      5. Previous Assignments / References
                    </h3>
                    {(selectedApp.previous_assignments || []).length === 0 ? (
                      <p className="text-slate-400 italic">No previous assignments listed.</p>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-md">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-slate-50 text-slate-500">
                            <tr>
                              <th className="p-2 border-b">Organisation / Client</th>
                              <th className="p-2 border-b">Topic / Programme</th>
                              <th className="p-2 border-b">Year</th>
                              <th className="p-2 border-b">Contact / Reference</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedApp.previous_assignments.map((row, idx) => (
                              <tr key={idx} className="border-b last:border-b-0">
                                <td className="p-2">{row.organisation || "—"}</td>
                                <td className="p-2">{row.topic || "—"}</td>
                                <td className="p-2">{row.year || "—"}</td>
                                <td className="p-2">{row.reference || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  {/* Section 6 */}
                  <section className="space-y-2">
                    <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                      6. Uploaded Documents
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DOC_CHECKLIST_ITEMS.map((doc) => {
                        const uploaded = Boolean(selectedApp[doc.pathKey]);
                        return (
                          <div
                            key={doc.key}
                            className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-md px-3 py-2"
                          >
                            <span className="truncate font-medium text-slate-700">{doc.label}</span>
                            {uploaded ? (
                              <button
                                type="button"
                                disabled={docLoadingKey === doc.key}
                                onClick={() => handleViewDocument(selectedApp.id, doc.key)}
                                className="text-primary font-bold hover:underline shrink-0"
                              >
                                {docLoadingKey === doc.key ? "Opening..." : "View File"}
                              </button>
                            ) : (
                              <span className="text-slate-400 italic shrink-0">Not uploaded</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Section 7 & 8 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <section className="space-y-1.5">
                      <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                        7. Bank Details
                      </h3>
                      <div className="bg-slate-50 p-3 rounded-md space-y-1">
                        <div><span className="text-slate-400">Account Holder:</span> {selectedApp.bank_account_holder || "—"}</div>
                        <div><span className="text-slate-400">Account Number:</span> {selectedApp.bank_account_number || "—"}</div>
                        <div><span className="text-slate-400">IFSC Code:</span> {selectedApp.bank_ifsc_code || "—"}</div>
                        <div><span className="text-slate-400">Bank &amp; Branch:</span> {selectedApp.bank_name_branch || "—"}</div>
                      </div>
                    </section>
                    <section className="space-y-1.5">
                      <h3 className="font-bold text-primary uppercase tracking-wide border-b border-slate-100 pb-1">
                        8. Declaration &amp; Consent
                      </h3>
                      <div className="bg-slate-50 p-3 rounded-md space-y-1">
                        <div><span className="text-slate-400">Consent Accepted:</span> {selectedApp.declaration_accepted ? "Yes ✓" : "No"}</div>
                        <div><span className="text-slate-400">Name:</span> {selectedApp.declaration_applicant_name || "—"}</div>
                        <div><span className="text-slate-400">Signature:</span> {selectedApp.declaration_signature || "—"}</div>
                        <div><span className="text-slate-400">Date / Place:</span> {selectedApp.declaration_date || "—"} / {selectedApp.declaration_place || "—"}</div>
                      </div>
                    </section>
                  </div>

                  {/* Section 9: Office Use Only */}
                  <form onSubmit={handleSaveReview} className="space-y-3 border-t-2 border-slate-200 pt-4">
                    <h3 className="font-bold text-primary uppercase tracking-wide">
                      9. For SVARP Foundation Office Use Only (Final Approval)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Credentials Verified</label>
                        <select
                          value={reviewForm.credentials_verified}
                          onChange={(e) => setReviewForm({ ...reviewForm, credentials_verified: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5 bg-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Review / Interview</label>
                        <select
                          value={reviewForm.review_interview_status}
                          onChange={(e) => setReviewForm({ ...reviewForm, review_interview_status: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5 bg-white"
                        >
                          <option value="Required">Required</option>
                          <option value="Not Required">Not Required</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Empanelment Decision</label>
                        <select
                          value={reviewForm.empanelment_decision}
                          onChange={(e) => setReviewForm({ ...reviewForm, empanelment_decision: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5 bg-white font-bold"
                        >
                          <option value="Approved">Approved</option>
                          <option value="Further Information Required">Further Information Required</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Approved Training Category</label>
                        <input
                          type="text"
                          value={reviewForm.approved_training_category}
                          onChange={(e) => setReviewForm({ ...reviewForm, approved_training_category: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                          placeholder="e.g. EHS & Safety Auditing"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Validity From</label>
                        <input
                          type="date"
                          value={reviewForm.validity_from}
                          onChange={(e) => setReviewForm({ ...reviewForm, validity_from: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Validity To</label>
                        <input
                          type="date"
                          value={reviewForm.validity_to}
                          onChange={(e) => setReviewForm({ ...reviewForm, validity_to: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Reviewer / Authorised Signatory</label>
                        <input
                          type="text"
                          value={reviewForm.reviewer_name}
                          onChange={(e) => setReviewForm({ ...reviewForm, reviewer_name: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-600 mb-1">Remarks</label>
                        <input
                          type="text"
                          value={reviewForm.office_remarks}
                          onChange={(e) => setReviewForm({ ...reviewForm, office_remarks: e.target.value })}
                          className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                          placeholder="Review notes or additional info requested..."
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(null)}
                        className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-md hover:bg-slate-200"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={savingReview}
                        className="px-4 py-2 bg-primary text-white font-bold rounded-md hover:bg-primary/90 disabled:opacity-50"
                      >
                        {savingReview ? "Saving..." : "Save Final Decision"}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
