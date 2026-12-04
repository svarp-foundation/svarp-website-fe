import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  User,
  Phone,
  Mail,
  Sparkles,
  Building2,
  FileText,
  Camera,
  CheckCircle2,
  X,
  Upload,
  AlertCircle,
  Plus,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const INITIAL_FORM_DATA = {
  full_name: "",
  phone: "",
  email: "",
  base_location: "",
  key_skills: "",
  key_skills_experience: "",
  total_experience: "",
  company_name: "",
  designation: "",
  years: "",
  cover_letter: "",
};

const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTS = [".pdf", ".doc", ".docx"];
const ALLOWED_PHOTO_EXTS = [".jpg", ".jpeg", ".png", ".webp"];

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(filename = "") {
  const dotIdx = filename.lastIndexOf(".");
  return dotIdx === -1 ? "" : filename.slice(dotIdx).toLowerCase();
}

export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [skillTags, setSkillTags] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [resume, setResume] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [dragTarget, setDragTarget] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);

  const resumeInputRef = useRef(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    const fetchJobDetails = async () => {
      try {
        const response = await axios.get(`${API_URL}/jobs/${jobId}`);
        setJob(response.data);
      } catch (error) {
        console.error("Error fetching job details:", error);
        navigate("/careers");
      } finally {
        setLoading(false);
      }
    };
    fetchJobDetails();
  }, [jobId, navigate]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photo);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  const combinedSkills = useMemo(() => {
    const pending = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = [...skillTags];
    pending.forEach((item) => {
      if (!merged.some((t) => t.toLowerCase() === item.toLowerCase())) {
        merged.push(item);
      }
    });
    return merged.join(", ");
  }, [skillTags, skillInput]);

  const completion = useMemo(() => {
    const checks = [
      Boolean(formData.full_name.trim()),
      Boolean(formData.phone.trim()),
      Boolean(formData.email.trim()),
      Boolean(formData.base_location.trim()),
      Boolean(combinedSkills.trim()),
      Boolean(formData.key_skills_experience.trim()),
      Boolean(formData.total_experience.trim()),
      Boolean(resume),
      Boolean(photo),
    ];
    const done = checks.filter(Boolean).length;
    return {
      done,
      total: checks.length,
      percent: Math.round((done / checks.length) * 100),
    };
  }, [formData, combinedSkills, resume, photo]);

  const handleInputChange = (e) => {
    setErrorMsg("");
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const commitSkillInput = (rawValue) => {
    const parts = rawValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setSkillTags((prev) => {
      const next = [...prev];
      parts.forEach((part) => {
        if (!next.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
          next.push(part);
        }
      });
      return next;
    });
    setSkillInput("");
  };

  const handleSkillKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitSkillInput(skillInput);
    } else if (e.key === "Backspace" && !skillInput && skillTags.length > 0) {
      setSkillTags((prev) => prev.slice(0, -1));
    }
  };

  const removeSkillTag = (indexToRemove) => {
    setSkillTags((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const validateAndSetResume = (file) => {
    if (!file) return;
    setErrorMsg("");
    const ext = getFileExtension(file.name);
    if (!ALLOWED_RESUME_EXTS.includes(ext)) {
      setErrorMsg("Invalid CV format. Please upload a PDF, DOC, or DOCX file.");
      if (resumeInputRef.current) resumeInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setErrorMsg("CV file is too large. Maximum allowed size is 10 MB.");
      if (resumeInputRef.current) resumeInputRef.current.value = "";
      return;
    }
    setResume(file);
  };

  const validateAndSetPhoto = (file) => {
    if (!file) return;
    setErrorMsg("");
    const ext = getFileExtension(file.name);
    if (!ALLOWED_PHOTO_EXTS.includes(ext)) {
      setErrorMsg("Invalid photograph format. Please upload a JPG, PNG, or WEBP image.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrorMsg("Photograph is too large. Maximum allowed size is 5 MB.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      return;
    }
    setPhoto(file);
  };

  const clearResume = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setResume(null);
    if (resumeInputRef.current) resumeInputRef.current.value = "";
  };

  const clearPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleDrop = (target, e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragTarget(null);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    if (target === "resume") validateAndSetResume(file);
    if (target === "photo") validateAndSetPhoto(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!combinedSkills.trim()) {
      setErrorMsg("Please enter at least one key skill.");
      return;
    }
    if (!resume) {
      setErrorMsg("Please upload your CV.");
      return;
    }
    if (!photo) {
      setErrorMsg("Please upload your professional photograph.");
      return;
    }

    setSubmitting(true);

    const payloadFields = {
      ...formData,
      key_skills: combinedSkills,
    };

    const data = new FormData();
    data.append("job_id", jobId);
    Object.entries(payloadFields).forEach(([key, value]) => {
      if (value !== null && value !== undefined && String(value).trim() !== "") {
        data.append(key, String(value).trim());
      }
    });
    data.append("resume", resume);
    data.append("photo", photo);

    try {
      await axios.post(`${API_URL}/jobs/apply`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccess(true);
      setFormData(INITIAL_FORM_DATA);
      setSkillTags([]);
      setSkillInput("");
      setResume(null);
      setPhoto(null);
      if (resumeInputRef.current) resumeInputRef.current.value = "";
      if (photoInputRef.current) photoInputRef.current.value = "";
    } catch (error) {
      console.error("Error applying:", error);
      const detail = error.response?.data?.detail;
      setErrorMsg(
        typeof detail === "string"
          ? detail
          : "Failed to submit application. Please verify all fields and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center pt-24">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-muted flex flex-col items-center justify-center pt-24 text-center px-4">
        <div className="text-5xl font-bold text-gray-300 mb-4">404</div>
        <h2 className="text-2xl font-bold text-primary mb-2">Job Not Found</h2>
        <Link to="/careers" className="text-primary hover:text-accent font-bold">
          &larr; Back to Careers
        </Link>
      </div>
    );
  }

  const inputClass =
    "block w-full px-3.5 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent/60 focus:bg-white text-sm text-primary placeholder:text-slate-400 transition";
  const labelClass =
    "block text-[11px] font-bold text-primary/90 mb-1.5 uppercase tracking-wider";

  return (
    <div className="min-h-dvh bg-muted pt-20 sm:pt-24 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative Brand blobs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#9bcf9b]/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#1f3b45]/5 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            to="/careers"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-primary hover:text-accent bg-white/80 backdrop-blur px-3.5 py-2 rounded-full border border-slate-200/80 shadow-xs transition-all duration-200 group"
          >
            <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Open Roles</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Main details column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
              {/* Role Header Banner */}
              <div className="bg-gradient-to-br from-primary to-slate-800 p-6 sm:p-7 text-white relative overflow-hidden">
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-accent/15 blur-xl pointer-events-none" />
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-accent text-primary text-[11px] font-extrabold rounded-full uppercase tracking-wider">
                    <Briefcase className="w-3 h-3" />
                    {job.job_type}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 text-white/90 text-[11px] font-semibold rounded-full">
                    <MapPin className="w-3 h-3 text-accent" />
                    {job.location}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {job.title}
                </h1>

                {job.salary_range && (
                  <p className="mt-3 text-xs font-semibold text-accent">
                    Compensation: {job.salary_range}
                  </p>
                )}
              </div>

              {/* Overview Body */}
              <div className="p-6 sm:p-7 space-y-4">
                <h3 className="text-sm font-bold text-primary uppercase tracking-wider border-b border-slate-100 pb-2">
                  Role Overview & Description
                </h3>
                <p className="whitespace-pre-line text-sm text-slate-600 leading-relaxed">
                  {job.description}
                </p>

                {/* Application Checklist */}
                <div className="pt-4 mt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs font-bold text-primary mb-2">
                    <span>Application Checklist</span>
                    <span className="text-emerald-700">{completion.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
                      style={{ width: `${completion.percent}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          formData.full_name && formData.phone && formData.email && formData.base_location
                            ? "text-emerald-600"
                            : "text-slate-300"
                        }`}
                      />
                      <span>Contact & Location</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          combinedSkills && formData.key_skills_experience && formData.total_experience
                            ? "text-emerald-600"
                            : "text-slate-300"
                        }`}
                      />
                      <span>Skills & Experience</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          resume ? "text-emerald-600" : "text-slate-300"
                        }`}
                      />
                      <span>CV Uploaded</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          photo ? "text-emerald-600" : "text-slate-300"
                        }`}
                      />
                      <span>Photo Uploaded</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Application form column */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-primary">Apply for This Position</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Fields marked with <span className="text-red-500 font-bold">*</span> are required.
                </p>
              </div>
              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-primary">
                {completion.done} / {completion.total} Required Done
              </span>
            </div>

            {success ? (
              <div className="text-center py-10 space-y-4">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-primary">Application Sent!</h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you for applying for <span className="font-bold text-primary">{job.title}</span> at SVARP Global. Our recruitment team will review your profile and reach out if there is a match.
                </p>
                <div className="pt-4 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/careers"
                    className="inline-flex items-center px-5 py-2.5 bg-primary hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition"
                  >
                    Browse Other Roles
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSuccess(false)}
                    className="inline-flex items-center px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-primary font-bold text-xs rounded-xl transition"
                  >
                    Submit Another Application
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-7">
                {errorMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Step 01: Personal & Location Details */}
                <section className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-extrabold flex items-center justify-center">
                      01
                    </span>
                    <div className="flex items-center gap-1.5">
                      <User className="w-4 h-4 text-primary/70" />
                      <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                        Personal & Location Details
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>
                        Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          name="full_name"
                          required
                          value={formData.full_name}
                          onChange={handleInputChange}
                          className={`${inputClass} pl-10`}
                          placeholder="John Doe"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Phone No. <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          name="phone"
                          required
                          value={formData.phone}
                          onChange={handleInputChange}
                          className={`${inputClass} pl-10`}
                          placeholder="+91 99999 88888"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Email <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          name="email"
                          required
                          value={formData.email}
                          onChange={handleInputChange}
                          className={`${inputClass} pl-10`}
                          placeholder="john@company.com"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Base Location <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          name="base_location"
                          required
                          value={formData.base_location}
                          onChange={handleInputChange}
                          className={`${inputClass} pl-10`}
                          placeholder="e.g. New Delhi, India"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Step 02: Skills & Experience */}
                <section className="space-y-4 pt-5 border-t border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-extrabold flex items-center justify-center">
                      02
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-primary/70" />
                      <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                        Skills & Experience
                      </h3>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-primary/90 uppercase tracking-wider">
                        Key Skills <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400">
                        Press Enter or comma to add tags
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus-within:ring-2 focus-within:ring-accent focus-within:bg-white transition">
                      {skillTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {skillTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-white text-xs font-semibold"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => removeSkillTag(idx)}
                                className="hover:text-accent focus:outline-none"
                                aria-label={`Remove ${tag}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={skillInput}
                          onChange={(e) => {
                            setErrorMsg("");
                            setSkillInput(e.target.value);
                          }}
                          onKeyDown={handleSkillKeyDown}
                          required={skillTags.length === 0}
                          className="w-full bg-transparent text-sm text-primary placeholder:text-slate-400 focus:outline-none px-1 py-0.5"
                          placeholder={
                            skillTags.length === 0
                              ? "e.g. HSE Auditing, ISO 45001, Risk Assessment"
                              : "Add another skill..."
                          }
                        />
                        {skillInput.trim() && (
                          <button
                            type="button"
                            onClick={() => commitSkillInput(skillInput)}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/30 hover:bg-accent text-primary text-[11px] font-bold transition"
                          >
                            <Plus className="w-3 h-3" />
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>
                        Key Skills Experience <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="key_skills_experience"
                        required
                        value={formData.key_skills_experience}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. 3.5 years"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Total Experience <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="total_experience"
                        required
                        value={formData.total_experience}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. 5 years"
                      />
                    </div>
                  </div>
                </section>

                {/* Step 03: Current / Recent Employment */}
                <section className="space-y-4 pt-5 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-extrabold flex items-center justify-center">
                        03
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-primary/70" />
                        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                          Current / Most Recent Employment
                        </h3>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">
                      Optional for freshers
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Company Name</label>
                      <input
                        type="text"
                        name="company_name"
                        value={formData.company_name}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. Acme Corp"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Designation</label>
                      <input
                        type="text"
                        name="designation"
                        value={formData.designation}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. Safety Lead"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Years</label>
                      <input
                        type="text"
                        name="years"
                        value={formData.years}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. 2.5 years"
                      />
                    </div>
                  </div>
                </section>

                {/* Step 04: Uploads & Cover Letter */}
                <section className="space-y-4 pt-5 border-t border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-extrabold flex items-center justify-center">
                      04
                    </span>
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-primary/70" />
                      <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                        Documents & Photograph
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* CV Dropzone */}
                    <div>
                      <label className={labelClass}>
                        CV Upload <span className="text-red-500">*</span>
                      </label>
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragTarget("resume");
                        }}
                        onDragLeave={() => setDragTarget(null)}
                        onDrop={(e) => handleDrop("resume", e)}
                        className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer min-h-[136px] flex flex-col justify-center transition ${
                          dragTarget === "resume"
                            ? "border-primary bg-accent/15"
                            : resume
                              ? "border-emerald-300 bg-emerald-50/40"
                              : "border-slate-200 bg-slate-50/60 hover:border-accent"
                        }`}
                      >
                        <input
                          ref={resumeInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => validateAndSetResume(e.target.files?.[0])}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        {resume ? (
                          <div className="space-y-1.5">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                              <FileText className="w-4 h-4" />
                            </div>
                            <p className="text-xs font-bold text-primary line-clamp-1 px-2">
                              {resume.name}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              {formatBytes(resume.size)}
                            </p>
                            <button
                              type="button"
                              onClick={clearResume}
                              className="relative z-10 inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-800 px-2 py-0.5 rounded bg-white border border-red-200"
                            >
                              <X className="w-3 h-3" />
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <Upload className="w-7 h-7 mx-auto text-primary/70" />
                            <p className="text-xs font-bold text-primary">
                              Click or Drag to Upload CV
                            </p>
                            <p className="text-[11px] text-slate-400">
                              PDF, DOC, DOCX up to 10 MB
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Photo Dropzone */}
                    <div>
                      <label className={labelClass}>
                        Professional Photograph Upload <span className="text-red-500">*</span>
                      </label>
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragTarget("photo");
                        }}
                        onDragLeave={() => setDragTarget(null)}
                        onDrop={(e) => handleDrop("photo", e)}
                        className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer min-h-[136px] flex flex-col justify-center transition ${
                          dragTarget === "photo"
                            ? "border-primary bg-accent/15"
                            : photo
                              ? "border-emerald-300 bg-emerald-50/40"
                              : "border-slate-200 bg-slate-50/60 hover:border-accent"
                        }`}
                      >
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/*"
                          onChange={(e) => validateAndSetPhoto(e.target.files?.[0])}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        {photo ? (
                          <div className="space-y-1.5">
                            {photoPreview && (
                              <img
                                src={photoPreview}
                                alt="Selected candidate preview"
                                className="w-12 h-12 rounded-full object-cover mx-auto border-2 border-emerald-200 shadow-xs"
                              />
                            )}
                            <p className="text-xs font-bold text-primary line-clamp-1 px-2">
                              {photo.name}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              {formatBytes(photo.size)}
                            </p>
                            <button
                              type="button"
                              onClick={clearPhoto}
                              className="relative z-10 inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-800 px-2 py-0.5 rounded bg-white border border-red-200"
                            >
                              <X className="w-3 h-3" />
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <Camera className="w-7 h-7 mx-auto text-primary/70" />
                            <p className="text-xs font-bold text-primary">
                              Upload Professional Photo
                            </p>
                            <p className="text-[11px] text-slate-400">
                              JPG, PNG, WEBP up to 5 MB
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Cover Letter (Optional)</label>
                    <textarea
                      name="cover_letter"
                      rows="3"
                      value={formData.cover_letter}
                      onChange={handleInputChange}
                      className={`${inputClass} resize-none`}
                      placeholder="Briefly share your motivation or key achievements relevant to this role..."
                    ></textarea>
                  </div>
                </section>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex justify-center items-center px-6 py-3.5 bg-primary text-white border border-transparent font-bold rounded-xl hover:bg-accent hover:text-primary transition shadow-md disabled:opacity-50 active:scale-[0.98]"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-current" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Submitting Application...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
