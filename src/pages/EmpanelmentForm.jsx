import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const DOC_SLOTS = [
  { key: "cv", pathKey: "doc_cv_path", label: "Updated CV / Professional Profile" },
  { key: "education", pathKey: "doc_education_path", label: "Educational qualification certificates" },
  { key: "certifications", pathKey: "doc_certifications_path", label: "Relevant professional certifications / licences" },
  { key: "portfolio", pathKey: "doc_portfolio_path", label: "Portfolio, sample material or list of programmes delivered" },
  { key: "pan", pathKey: "doc_pan_path", label: "PAN card (for payment / tax documentation, where applicable)" },
  { key: "bank_cheque", pathKey: "doc_bank_cheque_path", label: "Bank details and cancelled cheque" },
];

const EMPTY_ROW = { organisation: "", topic: "", year: "", reference: "" };

export default function EmpanelmentForm() {
  const { token } = useParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [meta, setMeta] = useState(null);
  const [requiredDocs, setRequiredDocs] = useState({
    cv: true,
    education: true,
    certifications: true,
    portfolio: true,
    pan: true,
    bank_cheque: true,
  });

  // Email OTP state
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpFeedback, setOtpFeedback] = useState({ type: "", text: "" });

  // Uploads & submit state
  const [uploadingKey, setUploadingKey] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const [form, setForm] = useState({
    full_name: "",
    designation: "",
    organisation: "",
    phone_number: "",
    email: "",
    city_state: "",
    current_practice: "",
    expertise_areas: ["", "", "", "", ""],
    highest_qualification: "",
    certifications_licences: "",
    total_experience_years: "",
    training_experience_years: "",
    industries_served: "",
    languages_known: "",
    expertise_summary: "",
    preferred_engagement: "",
    preferred_audience: "",
    preferred_locations: "",
    availability: "",
    languages_of_instruction: "",
    typical_session_duration: "",
    expected_fee: "",
    previous_assignments: [{ ...EMPTY_ROW }, { ...EMPTY_ROW }, { ...EMPTY_ROW }],
    doc_cv_path: "",
    doc_education_path: "",
    doc_certifications_path: "",
    doc_portfolio_path: "",
    doc_pan_path: "",
    doc_bank_cheque_path: "",
    bank_account_holder: "",
    bank_account_number: "",
    bank_ifsc_code: "",
    bank_name_branch: "",
    declaration_accepted: false,
    declaration_applicant_name: "",
    declaration_signature: "",
    declaration_date: new Date().toISOString().slice(0, 10),
    declaration_place: "",
  });

  useEffect(() => {
    const fetchInvite = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch(`${API_URL}/empanelment/public/${token}`);
        const data = await res.json();
        if (!res.ok) {
          setLoadError(data.detail || "Invalid or expired empanelment link.");
          return;
        }
        setMeta(data);
        if (data.required_documents) {
          setRequiredDocs(data.required_documents);
        }
        if (data.email_verified && data.email) {
          setVerifiedEmail(data.email.trim().toLowerCase());
        }

        const loadedExpertise = Array.isArray(data.expertise_areas) ? data.expertise_areas : [];
        const paddedExpertise = [0, 1, 2, 3, 4].map((i) => loadedExpertise[i] || "");

        const loadedAssignments = Array.isArray(data.previous_assignments) && data.previous_assignments.length > 0
          ? data.previous_assignments
          : [{ ...EMPTY_ROW }, { ...EMPTY_ROW }, { ...EMPTY_ROW }];

        setForm((prev) => ({
          ...prev,
          full_name: data.full_name || "",
          designation: data.designation || "",
          organisation: data.organisation || "",
          phone_number: data.phone_number || "",
          email: data.email || "",
          city_state: data.city_state || "",
          current_practice: data.current_practice || "",
          expertise_areas: paddedExpertise,
          highest_qualification: data.highest_qualification || "",
          certifications_licences: data.certifications_licences || "",
          total_experience_years: data.total_experience_years || "",
          training_experience_years: data.training_experience_years || "",
          industries_served: data.industries_served || "",
          languages_known: data.languages_known || "",
          expertise_summary: data.expertise_summary || "",
          preferred_engagement: data.preferred_engagement || "",
          preferred_audience: data.preferred_audience || "",
          preferred_locations: data.preferred_locations || "",
          availability: data.availability || "",
          languages_of_instruction: data.languages_of_instruction || "",
          typical_session_duration: data.typical_session_duration || "",
          expected_fee: data.expected_fee || "",
          previous_assignments: loadedAssignments,
          doc_cv_path: data.doc_cv_path || "",
          doc_education_path: data.doc_education_path || "",
          doc_certifications_path: data.doc_certifications_path || "",
          doc_portfolio_path: data.doc_portfolio_path || "",
          doc_pan_path: data.doc_pan_path || "",
          doc_bank_cheque_path: data.doc_bank_cheque_path || "",
          bank_account_holder: data.bank_account_holder || "",
          bank_account_number: data.bank_account_number || "",
          bank_ifsc_code: data.bank_ifsc_code || "",
          bank_name_branch: data.bank_name_branch || "",
          declaration_accepted: Boolean(data.declaration_accepted),
          declaration_applicant_name: data.declaration_applicant_name || data.full_name || "",
          declaration_signature: data.declaration_signature || "",
          declaration_date: data.declaration_date || new Date().toISOString().slice(0, 10),
          declaration_place: data.declaration_place || "",
        }));
      } catch {
        setLoadError("Unable to load empanelment form. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchInvite();
  }, [token]);

  const currentEmailClean = form.email.trim().toLowerCase();
  const isEmailVerified = Boolean(verifiedEmail && currentEmailClean === verifiedEmail);

  const handleSendOtp = async () => {
    if (!currentEmailClean || !currentEmailClean.includes("@")) {
      setOtpFeedback({ type: "error", text: "Please enter a valid email address first." });
      return;
    }
    setOtpBusy(true);
    setOtpFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_URL}/empanelment/public/${token}/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentEmailClean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpFeedback({ type: "error", text: data.detail || "Failed to send verification OTP." });
        return;
      }
      setOtpSent(true);
      setOtpFeedback({ type: "success", text: `6-digit verification code sent to ${currentEmailClean}` });
    } catch {
      setOtpFeedback({ type: "error", text: "Network error sending OTP." });
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) {
      setOtpFeedback({ type: "error", text: "Please enter the 6-digit OTP code." });
      return;
    }
    setOtpBusy(true);
    setOtpFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`${API_URL}/empanelment/public/${token}/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentEmailClean, otp_code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpFeedback({ type: "error", text: data.detail || "Invalid or expired OTP code." });
        return;
      }
      setVerifiedEmail(currentEmailClean);
      setOtpSent(false);
      setOtpCode("");
      setOtpFeedback({ type: "success", text: "Email verified successfully!" });
    } catch {
      setOtpFeedback({ type: "error", text: "Network error verifying OTP." });
    } finally {
      setOtpBusy(false);
    }
  };

  const handleFileUpload = async (docKey, pathKey, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Uploaded file must not exceed 5MB.");
      return;
    }
    setUploadingKey(docKey);
    setSubmitError("");
    try {
      const fd = new FormData();
      fd.append("doc_type", docKey);
      fd.append("file", file);
      const res = await fetch(`${API_URL}/empanelment/public/${token}/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.detail || "Failed to upload document.");
        return;
      }
      setForm((prev) => ({ ...prev, [pathKey]: data.file_path }));
    } catch {
      setSubmitError("Network error while uploading document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!isEmailVerified) {
      setSubmitError("Please verify your email address via OTP before submitting.");
      return;
    }

    const expertiseClean = form.expertise_areas.map((x) => x.trim()).filter(Boolean);
    if (expertiseClean.length === 0) {
      setSubmitError("Please provide at least one area of expertise.");
      return;
    }

    const missingDocs = DOC_SLOTS.filter((slot) => requiredDocs[slot.key] && !form[slot.pathKey]);
    if (missingDocs.length > 0) {
      setSubmitError(`Please upload required document(s): ${missingDocs.map((d) => d.label).join(", ")}`);
      return;
    }

    if (!form.declaration_accepted) {
      setSubmitError("Please accept the Declaration & Consent to proceed.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        email: currentEmailClean,
        expertise_areas: expertiseClean,
      };
      const res = await fetch(`${API_URL}/empanelment/public/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.detail || "Submission failed. Please check all fields.");
        return;
      }
      setSubmittedRecord(data);
    } catch {
      setSubmitError("Network error while submitting form.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-semibold text-slate-600">Loading empanelment form...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Empanelment Link Unavailable</h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <Link to="/" className="inline-block text-xs font-bold text-primary hover:underline pt-2">
            Return to SVARP Global
          </Link>
        </div>
      </div>
    );
  }

  if (submittedRecord || (meta && !["invited", "info_required"].includes(meta.status))) {
    const active = submittedRecord || meta;
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto text-xl font-bold">
            ✓
          </div>
          <h1 className="text-xl font-bold text-slate-900">Empanelment Application Submitted</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Reference No: <strong className="font-mono text-slate-900">{active.reference_no}</strong>
            <br />
            Status: <strong className="uppercase text-amber-700">{active.status}</strong>
          </p>
          <p className="text-xs text-slate-500">
            A copy of your filled empanelment form has been sent to <strong>{active.email}</strong>.
            Your application is now pending final review by SVARP Foundation.
          </p>
          <Link to="/" className="inline-block bg-primary text-white text-xs font-bold px-5 py-2.5 rounded-lg">
            Visit SVARP Global
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 font-sans text-slate-800">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#0f2933] text-white rounded-2xl p-6 sm:p-8 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-emerald-300">
                SVARP Foundation • Leading With Values
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                Professionals Empanelment Form
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                For professionals interested in being considered for empanelment with SVARP Foundation.
              </p>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono self-start">
              Ref: {meta?.reference_no}
            </div>
          </div>
        </div>

        {meta?.status === "info_required" && meta?.office_remarks && (
          <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl p-4 text-xs">
            <strong>Further Information Requested by SVARP Foundation:</strong> {meta.office_remarks}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Applicant Details + OTP */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              1. Applicant Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Professional Title / Designation *</label>
                <input
                  type="text"
                  required
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Organisation (if applicable)</label>
                <input
                  type="text"
                  value={form.organisation}
                  onChange={(e) => setForm({ ...form, organisation: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                <input
                  type="text"
                  required
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>

              {/* Editable Email with OTP Verification */}
              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label className="font-semibold text-slate-700">
                    Email Address * (OTP verification required)
                  </label>
                  {isEmailVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full self-start">
                      ✓ Email Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full self-start">
                      Verification Pending
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setOtpSent(false);
                      setOtpFeedback({ type: "", text: "" });
                    }}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  {!isEmailVerified && (
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={handleSendOtp}
                      className="bg-primary text-white font-bold px-4 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-50 shrink-0"
                    >
                      {otpBusy ? "Sending..." : otpSent ? "Resend OTP" : "Send Verification OTP"}
                    </button>
                  )}
                </div>

                {!isEmailVerified && otpSent && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      maxLength={6}
                      inputMode="numeric"
                      placeholder="Enter 6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-center font-bold tracking-[0.25em]"
                    />
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={handleVerifyOtp}
                      className="bg-emerald-600 text-white font-bold px-5 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50 shrink-0"
                    >
                      {otpBusy ? "Verifying..." : "Verify OTP"}
                    </button>
                  </div>
                )}

                {otpFeedback.text && (
                  <p className={`text-[11px] font-medium ${otpFeedback.type === "error" ? "text-red-600" : "text-emerald-700"}`}>
                    {otpFeedback.text}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">City / State *</label>
                <input
                  type="text"
                  required
                  value={form.city_state}
                  onChange={(e) => setForm({ ...form, city_state: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Current Employment / Practice *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Independent Consultant, Corporate Lead, Visiting Faculty"
                  value={form.current_practice}
                  onChange={(e) => setForm({ ...form, current_practice: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Areas of Expertise */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              2. Areas of Expertise
            </h2>
            <p className="text-xs text-slate-500">List up to 5 areas of expertise (at least 1 required).</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {form.expertise_areas.map((val, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-bold text-slate-400 w-4">{idx + 1}.</span>
                  <input
                    type="text"
                    required={idx === 0}
                    placeholder={`Area of expertise ${idx + 1}`}
                    value={val}
                    onChange={(e) => {
                      const updated = [...form.expertise_areas];
                      updated[idx] = e.target.value;
                      setForm({ ...form, expertise_areas: updated });
                    }}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Qualifications & Professional Experience */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              3. Qualifications &amp; Professional Experience
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Highest Educational Qualification *</label>
                <input
                  type="text"
                  required
                  value={form.highest_qualification}
                  onChange={(e) => setForm({ ...form, highest_qualification: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Relevant Certifications / Licences</label>
                <input
                  type="text"
                  value={form.certifications_licences}
                  onChange={(e) => setForm({ ...form, certifications_licences: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Total Professional Experience (Years) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 12"
                  value={form.total_experience_years}
                  onChange={(e) => setForm({ ...form, total_experience_years: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Training / Teaching / Consulting / Advisory / Auditing Experience (Years) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 8"
                  value={form.training_experience_years}
                  onChange={(e) => setForm({ ...form, training_experience_years: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Industries / Sectors Served *</label>
                <input
                  type="text"
                  required
                  value={form.industries_served}
                  onChange={(e) => setForm({ ...form, industries_served: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Languages Known *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. English, Hindi"
                  value={form.languages_known}
                  onChange={(e) => setForm({ ...form, languages_known: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">
                  Briefly describe your subject expertise and relevant experience *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.expertise_summary}
                  onChange={(e) => setForm({ ...form, expertise_summary: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
            </div>
          </section>

          {/* Section 4: Delivery Profile */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              4. Delivery Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Preferred Engagement *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Workshops, Audits, Advisory, Training"
                  value={form.preferred_engagement}
                  onChange={(e) => setForm({ ...form, preferred_engagement: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Preferred Audience *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Corporate Teams, Engineers, Students"
                  value={form.preferred_audience}
                  onChange={(e) => setForm({ ...form, preferred_audience: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Preferred Location(s) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pan India / Online / Delhi NCR"
                  value={form.preferred_locations}
                  onChange={(e) => setForm({ ...form, preferred_locations: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Availability *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekdays / Weekends / Project-based"
                  value={form.availability}
                  onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Languages of Instruction *</label>
                <input
                  type="text"
                  required
                  value={form.languages_of_instruction}
                  onChange={(e) => setForm({ ...form, languages_of_instruction: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Typical Session Duration *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2 hours / Full Day"
                  value={form.typical_session_duration}
                  onChange={(e) => setForm({ ...form, typical_session_duration: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Expected Professional Fee (₹) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ₹ 15,000 per day"
                  value={form.expected_fee}
                  onChange={(e) => setForm({ ...form, expected_fee: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
            </div>
          </section>

          {/* Section 5: Previous Assignments / References */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-base font-bold text-primary">5. Previous Assignments / References</h2>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    previous_assignments: [...form.previous_assignments, { ...EMPTY_ROW }],
                  })
                }
                className="text-xs font-bold text-primary hover:underline"
              >
                + Add Row
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-left">
                    <th className="p-2 border border-slate-200">Organisation / Client</th>
                    <th className="p-2 border border-slate-200">Topic / Programme</th>
                    <th className="p-2 border border-slate-200 w-24">Year</th>
                    <th className="p-2 border border-slate-200">Contact / Reference (if available)</th>
                    <th className="p-2 border border-slate-200 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {form.previous_assignments.map((row, idx) => (
                    <tr key={idx}>
                      {["organisation", "topic", "year", "reference"].map((field) => (
                        <td key={field} className="p-1 border border-slate-200">
                          <input
                            type="text"
                            value={row[field]}
                            onChange={(e) => {
                              const next = [...form.previous_assignments];
                              next[idx] = { ...next[idx], [field]: e.target.value };
                              setForm({ ...form, previous_assignments: next });
                            }}
                            className="w-full px-2 py-1.5 rounded focus:outline-none focus:bg-slate-50"
                          />
                        </td>
                      ))}
                      <td className="p-1 border border-slate-200 text-center">
                        {form.previous_assignments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = form.previous_assignments.filter((_, i) => i !== idx);
                              setForm({ ...form, previous_assignments: next });
                            }}
                            className="text-red-500 font-bold hover:text-red-700"
                          >
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 6: Documents Checklist */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              6. Documents Checklist
            </h2>
            <p className="text-xs text-slate-500">
              Accepted formats: PDF, DOC, DOCX, PNG, JPG, JPEG (max 5MB per file).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {DOC_SLOTS.map((slot) => {
                const isRequired = Boolean(requiredDocs[slot.key]);
                const uploadedPath = form[slot.pathKey];
                return (
                  <div
                    key={slot.key}
                    className="border border-slate-200 rounded-xl p-3 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-700">
                        {slot.label} {isRequired ? <span className="text-red-500">*</span> : <span className="text-slate-400">(Optional)</span>}
                      </span>
                      {uploadedPath && (
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded shrink-0">
                          Uploaded ✓
                        </span>
                      )}
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      disabled={uploadingKey === slot.key}
                      onChange={(e) => handleFileUpload(slot.key, slot.pathKey, e.target.files?.[0])}
                      className="block w-full text-[11px] text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    {uploadingKey === slot.key && (
                      <p className="text-[11px] text-primary font-medium">Uploading...</p>
                    )}
                    {uploadedPath && (
                      <p className="text-[10px] text-slate-500 truncate">
                        File: {uploadedPath.split("/").pop()}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 7: Bank Details */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              7. Bank Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Holder Name *</label>
                <input
                  type="text"
                  required
                  value={form.bank_account_holder}
                  onChange={(e) => setForm({ ...form, bank_account_holder: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Account Number *</label>
                <input
                  type="text"
                  required
                  value={form.bank_account_number}
                  onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">IFSC Code *</label>
                <input
                  type="text"
                  required
                  value={form.bank_ifsc_code}
                  onChange={(e) => setForm({ ...form, bank_ifsc_code: e.target.value.toUpperCase() })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 uppercase"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Bank Name &amp; Branch *</label>
                <input
                  type="text"
                  required
                  value={form.bank_name_branch}
                  onChange={(e) => setForm({ ...form, bank_name_branch: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
            </div>
          </section>

          {/* Section 8: Declaration & Consent */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-primary border-b border-slate-100 pb-2">
              8. Declaration &amp; Consent
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              I declare that the information and documents submitted with this application are true, complete and accurate to the best of my knowledge. I authorise SVARP Foundation to verify the professional details and credentials provided, where necessary. I understand that submission of this form does not guarantee empanelment, allocation of assignments or a minimum volume of work. Any engagement, scope of work, fees, timelines and applicable terms will be confirmed separately in writing by SVARP Foundation.
            </p>
            <label className="flex items-start gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.declaration_accepted}
                onChange={(e) => setForm({ ...form, declaration_accepted: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-primary"
              />
              <span>I have read and agree to the Declaration &amp; Consent statement above. *</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Applicant Name *</label>
                <input
                  type="text"
                  required
                  value={form.declaration_applicant_name}
                  onChange={(e) => setForm({ ...form, declaration_applicant_name: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Signature (Type Full Name) *</label>
                <input
                  type="text"
                  required
                  value={form.declaration_signature}
                  onChange={(e) => setForm({ ...form, declaration_signature: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 italic"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={form.declaration_date}
                  onChange={(e) => setForm({ ...form, declaration_date: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Place *</label>
                <input
                  type="text"
                  required
                  value={form.declaration_place}
                  onChange={(e) => setForm({ ...form, declaration_place: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5"
                />
              </div>
            </div>
          </section>

          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold">
              {submitError}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploadingKey !== null}
              className="w-full sm:w-auto bg-primary text-white text-sm font-bold px-8 py-3.5 rounded-xl hover:bg-primary/90 transition shadow-md disabled:opacity-50"
            >
              {submitting ? "Submitting Empanelment Form..." : "Submit Empanelment Form"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
