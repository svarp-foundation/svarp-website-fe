import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";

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
  employment_type: "",
  cover_letter: "",
};

export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [resume, setResume] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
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

  const handleInputChange = (e) => {
    setErrorMsg("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleResumeChange = (e) => {
    setErrorMsg("");
    setResume(e.target.files[0] || null);
  };

  const handlePhotoChange = (e) => {
    setErrorMsg("");
    setPhoto(e.target.files[0] || null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.employment_type) {
      setErrorMsg("Please select Employment as a Freelancer or Professional.");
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

    const data = new FormData();
    data.append("job_id", jobId);
    Object.entries(formData).forEach(([key, value]) => {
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
    "block w-full px-4 py-2.5 bg-slate-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent focus:bg-white text-sm transition";
  const labelClass =
    "block text-xs font-bold text-primary mb-1 uppercase tracking-wider";

  return (
    <div className="min-h-dvh bg-muted pt-24 sm:pt-32 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative Brand blobs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#9bcf9b]/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#1f3b45]/5 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto">
        {/* Back Link */}
        <div className="mb-8">
          <Link
            to="/careers"
            className="inline-flex items-center text-sm font-bold text-primary hover:text-accent transition-colors duration-200 group"
          >
            <span className="mr-2 transform group-hover:-translate-x-1 transition-transform">&larr;</span> Back to Open Roles
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
          {/* Main details column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6 sm:space-y-8">
            <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <span className="px-3 py-1 bg-accent/20 text-primary text-[10px] font-bold rounded-full uppercase tracking-wider">
                  {job.job_type}
                </span>
                <span className="text-gray-300 text-xs">|</span>
                <span className="text-gray-500 text-xs font-semibold">
                  Location: {job.location}
                </span>
                {job.salary_range && (
                  <>
                    <span className="text-gray-300 text-xs">|</span>
                    <span className="text-gray-500 text-xs font-semibold">
                      Salary: {job.salary_range}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-6 leading-tight">
                {job.title}
              </h1>

              <div className="prose max-w-none text-gray-700 space-y-4 leading-relaxed">
                <h3 className="text-base font-bold text-primary border-b border-gray-100 pb-2">
                  Role Overview & Description
                </h3>
                <p className="whitespace-pre-line text-sm text-gray-600">
                  {job.description}
                </p>
              </div>
            </div>
          </div>

          {/* Application form column */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-md">
            <div className="mb-6 pb-4 border-b border-gray-100">
              <h3 className="text-xl font-bold text-primary">Apply Now</h3>
              <p className="text-xs text-gray-500 mt-1">
                Please complete your profile, experience details, and upload your CV and professional photograph.
              </p>
            </div>

            {success ? (
              <div className="text-center py-8 space-y-4">
                <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-green-50 text-green-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="text-lg font-bold text-primary">Application Sent!</h4>
                <p className="text-xs text-gray-600 max-w-sm mx-auto">
                  Thank you for your interest in SVARP Global. Our recruitment team will review your qualifications and contact you if there is a match.
                </p>
                <div className="pt-4">
                  <Link
                    to="/careers"
                    className="inline-block px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-primary font-bold text-xs rounded-xl transition"
                  >
                    Browse Other Roles
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {errorMsg}
                  </div>
                )}

                {/* Section 1: Personal & Location Details */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Personal & Location Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Name *</label>
                      <input
                        type="text"
                        name="full_name"
                        required
                        value={formData.full_name}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="John Doe"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Phone No. *</label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="+91 99999 88888"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Email *</label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="john@company.com"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Base Location *</label>
                      <input
                        type="text"
                        name="base_location"
                        required
                        value={formData.base_location}
                        onChange={handleInputChange}
                        className={inputClass}
                        placeholder="e.g. New Delhi, India"
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Employment as a Freelancer / Professional *
                    </label>
                    <div className="grid grid-cols-2 gap-3 mt-1.5">
                      {["Professional", "Freelancer"].map((option) => {
                        const selected = formData.employment_type === option;
                        return (
                          <label
                            key={option}
                            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition ${
                              selected
                                ? "border-primary bg-primary text-white shadow-sm"
                                : "border-gray-200 bg-slate-50 text-primary hover:border-accent"
                            }`}
                          >
                            <input
                              type="radio"
                              name="employment_type"
                              value={option}
                              checked={selected}
                              onChange={handleInputChange}
                              className="sr-only"
                            />
                            <span>{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 2: Skills & Experience */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Skills & Experience
                  </h4>

                  <div>
                    <label className={labelClass}>Key Skills *</label>
                    <input
                      type="text"
                      name="key_skills"
                      required
                      value={formData.key_skills}
                      onChange={handleInputChange}
                      className={inputClass}
                      placeholder="e.g. HSE Auditing, ISO 45001, Project Management"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Key Skills Experience *</label>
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
                      <label className={labelClass}>Total Experience *</label>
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
                </div>

                {/* Section 3: Current / Recent Employment */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Current / Most Recent Employment
                    </h4>
                    <span className="text-[11px] text-gray-400">Optional for freshers</span>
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
                </div>

                {/* Section 4: Uploads & Cover Letter */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Documents & Photograph
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>CV Upload *</label>
                      <div className="relative border-2 border-dashed border-gray-200 rounded-2xl hover:border-accent transition bg-slate-50/50 p-4 text-center cursor-pointer min-h-[124px] flex flex-col justify-center">
                        <input
                          ref={resumeInputRef}
                          type="file"
                          required
                          accept=".pdf,.doc,.docx"
                          onChange={handleResumeChange}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="space-y-1">
                          <svg className="w-7 h-7 mx-auto text-primary/70 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          <p className="text-xs font-bold text-primary line-clamp-1">
                            {resume ? resume.name : "Click or Drag to Upload CV"}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            PDF, DOC, DOCX up to 10MB
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Professional Photograph Upload *</label>
                      <div className="relative border-2 border-dashed border-gray-200 rounded-2xl hover:border-accent transition bg-slate-50/50 p-4 text-center cursor-pointer min-h-[124px] flex flex-col justify-center">
                        <input
                          ref={photoInputRef}
                          type="file"
                          required
                          accept=".jpg,.jpeg,.png,.webp,image/*"
                          onChange={handlePhotoChange}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="space-y-1">
                          {photoPreview ? (
                            <img
                              src={photoPreview}
                              alt="Selected candidate preview"
                              className="w-12 h-12 rounded-full object-cover mx-auto border border-gray-200"
                            />
                          ) : (
                            <svg className="w-7 h-7 mx-auto text-primary/70 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          )}
                          <p className="text-xs font-bold text-primary line-clamp-1">
                            {photo ? photo.name : "Upload Professional Photo"}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            JPG, PNG, WEBP up to 5MB
                          </p>
                        </div>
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
                      placeholder="Tell us why you are a good match for this role..."
                    ></textarea>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex justify-center items-center px-6 py-3.5 bg-primary text-white border border-transparent font-bold rounded-xl hover:bg-accent hover:text-primary transition shadow-md disabled:opacity-50 mt-2 active:scale-[0.98]"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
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
