import { useState, useEffect } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/jobs/applications/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setApplications(response.data);
    } catch (error) {
      console.error("Error fetching applications:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `${API_URL}/jobs/applications/${appId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app)),
      );
      if (selectedApp?.id === appId) {
        setSelectedApp((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-50 text-yellow-600 border-yellow-100";
      case "reviewed":
        return "bg-blue-50 text-blue-600 border-blue-100";
      case "interviewed":
        return "bg-purple-50 text-purple-600 border-purple-100";
      case "hired":
        return "bg-emerald-50 text-emerald-600 border-emerald-100";
      case "rejected":
        return "bg-red-50 text-red-600 border-red-100";
      default:
        return "bg-slate-50 text-slate-600 border-slate-100";
    }
  };

  const getMediaUrl = (path) => {
    if (!path) return null;
    const normalized = path.startsWith("/") ? path.slice(1) : path;
    return `${API_URL}/${normalized}`;
  };

  return (
    <div className="space-y-4 font-sans">
      <div className="pb-2 border-b border-slate-200">
        <h1 className="text-xl font-bold text-primary">Job Applications</h1>
        <p className="text-xs text-slate-500">
          Review details of candidates applying for public job vacancies.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center text-xs text-slate-400 italic py-8 bg-white border border-slate-200 rounded-lg shadow-xs">
          No job applications received
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-md border border-slate-200 p-3 flex flex-col justify-between space-y-2 hover:border-slate-300 transition-colors shadow-xs"
            >
              <div>
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {app.photo_path ? (
                      <img
                        src={getMediaUrl(app.photo_path)}
                        alt={app.full_name}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                        {app.full_name?.[0]?.toUpperCase() || "?"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-primary truncate">
                        {app.full_name}
                      </h3>
                      <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                        {app.email} • {app.phone}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border shrink-0 ${getStatusStyle(
                      app.status,
                    )}`}
                  >
                    {app.status}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {(app.employment_type || app.job?.job_type) && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {app.employment_type || app.job?.job_type}
                    </span>
                  )}
                  {app.base_location && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-600">
                      {app.base_location}
                    </span>
                  )}
                  {app.total_experience && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-600">
                      Exp: {app.total_experience}
                    </span>
                  )}
                </div>

                {app.key_skills && (
                  <p className="mt-1.5 text-[10px] text-slate-600 line-clamp-1">
                    <span className="font-bold text-slate-500">Skills:</span>{" "}
                    {app.key_skills}
                  </p>
                )}

                <div className="mt-2 p-1.5 bg-slate-50 rounded border border-slate-100 flex justify-between items-center text-[10px] text-slate-600 font-bold gap-2">
                  <span className="truncate">
                    Job: {app.job?.title || "Unknown Job"}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="text-primary hover:text-accent font-bold underline"
                    >
                      Details
                    </button>
                    <a
                      href={getMediaUrl(app.resume_path)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-accent font-bold underline"
                    >
                      CV
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-1.5 border-t border-slate-100 flex justify-between items-center gap-2">
                <span className="text-[9px] text-slate-400 font-semibold shrink-0">
                  Applied: {new Date(app.created_at).toLocaleDateString()}
                </span>

                <select
                  value={app.status}
                  onChange={(e) => handleStatusChange(app.id, e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 outline-none text-[9px] font-bold text-primary"
                >
                  <option value="pending">Pending</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="interviewed">Interviewed</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedApp && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-5 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start gap-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                {selectedApp.photo_path ? (
                  <a
                    href={getMediaUrl(selectedApp.photo_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={getMediaUrl(selectedApp.photo_path)}
                      alt={selectedApp.full_name}
                      className="w-14 h-14 rounded-full object-cover border border-slate-200"
                    />
                  </a>
                ) : (
                  <div className="w-14 h-14 rounded-full bg-slate-100 text-primary text-lg font-bold flex items-center justify-center">
                    {selectedApp.full_name?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
                <div>
                  <h2 className="text-base font-bold text-primary">
                    {selectedApp.full_name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedApp.email} • {selectedApp.phone}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Role: {selectedApp.job?.title || "Unknown Job"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold px-2 py-1 rounded border border-slate-200"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Base Location</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.base_location || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Employment Type</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.employment_type || selectedApp.job?.job_type || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 sm:col-span-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Key Skills</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.key_skills || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Key Skills Experience</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.key_skills_experience || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Total Experience</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.total_experience || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Company Name</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.company_name || "—"}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Designation & Years</div>
                <div className="font-semibold text-primary mt-0.5">
                  {selectedApp.designation || "—"}
                  {selectedApp.years ? ` (${selectedApp.years})` : ""}
                </div>
              </div>
            </div>

            {selectedApp.cover_letter && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                  Cover Letter
                </div>
                <p className="text-slate-600 whitespace-pre-line">
                  {selectedApp.cover_letter}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <a
                  href={getMediaUrl(selectedApp.resume_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-bold hover:bg-slate-900"
                >
                  Open CV
                </a>
                {selectedApp.photo_path && (
                  <a
                    href={getMediaUrl(selectedApp.photo_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-slate-200 text-primary rounded-lg text-xs font-bold hover:bg-slate-50"
                  >
                    Open Photograph
                  </a>
                )}
              </div>

              <select
                value={selectedApp.status}
                onChange={(e) => handleStatusChange(selectedApp.id, e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none text-xs font-bold text-primary"
              >
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="interviewed">Interviewed</option>
                <option value="hired">Hired</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
