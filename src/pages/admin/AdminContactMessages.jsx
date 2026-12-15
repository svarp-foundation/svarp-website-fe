import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePopup } from "../../context/PopupContext";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export default function AdminContactMessages() {
  const { token } = useAuth();
  const { showPopup } = usePopup();

  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchMessages = useCallback(
    async (query = "") => {
      if (!token) return;
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) {
          params.set("search", query.trim());
        }
        const qs = params.toString() ? `?${params.toString()}` : "";
        const response = await fetch(`${API_URL}/admin/contact-messages${qs}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          throw new Error("Failed to fetch contact messages.");
        }
        const data = await response.json();
        setMessages(data);
      } catch (error) {
        console.error("Error fetching contact messages:", error);
        showPopup(error.message || "Failed to load contact messages.", "error");
      } finally {
        setIsLoading(false);
      }
    },
    [token, showPopup],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMessages(searchTerm);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm, fetchMessages]);

  const handleDelete = async (messageId) => {
    setDeletingId(messageId);
    try {
      const response = await fetch(
        `${API_URL}/admin/contact-messages/${messageId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to delete contact message.");
      }
      setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
      if (selectedMessage?.id === messageId) {
        setSelectedMessage(null);
      }
      setConfirmDeleteId(null);
      showPopup("Contact message deleted.", "success");
    } catch (error) {
      console.error("Error deleting contact message:", error);
      showPopup(error.message || "Failed to delete contact message.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDateTime = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  };

  return (
    <div className="space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-primary">Contact Messages</h1>
          <p className="text-xs text-slate-500">
            Review inquiries and messages submitted through the public contact form.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchMessages(searchTerm)}
          className="bg-primary text-white font-bold px-3.5 py-1.5 rounded-lg hover:bg-slate-900 transition-all text-xs flex items-center justify-center gap-1.5 w-full sm:w-auto shadow-xs"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by sender name, email, or message..."
          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 outline-none focus:border-accent text-xs font-medium w-full sm:max-w-md"
        />
        <span className="text-[11px] font-bold text-slate-500 shrink-0">
          {messages.length} {messages.length === 1 ? "message" : "messages"}
        </span>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8 bg-white border border-slate-200 rounded-lg shadow-xs">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center text-xs text-slate-400 italic py-8 bg-white border border-slate-200 rounded-lg shadow-xs">
          No contact messages found
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white rounded-md border border-slate-200 p-3 flex flex-col justify-between space-y-2.5 hover:border-slate-300 transition-colors shadow-xs"
            >
              <div>
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <span className="text-[8px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 uppercase tracking-wide">
                      #{msg.id}
                    </span>
                    <h3 className="text-xs font-bold text-primary mt-1 truncate">
                      {msg.name}
                    </h3>
                    <a
                      href={`mailto:${msg.email}`}
                      className="text-[10px] text-slate-500 hover:text-accent font-medium truncate block"
                    >
                      {msg.email}
                    </a>
                  </div>
                  <span className="text-[9px] text-slate-400 font-semibold shrink-0">
                    {new Date(msg.created_at).toLocaleDateString()}
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 whitespace-pre-line bg-slate-50 p-2 rounded border border-slate-100">
                  {msg.message}
                </p>
              </div>

              <div className="pt-1.5 border-t border-slate-100 flex justify-between items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMessage(msg)}
                  className="text-primary hover:text-accent text-[11px] font-bold underline"
                >
                  View Message
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent("Re: Your message to SVARP Global")}`}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-primary text-[10px] font-bold transition-colors"
                  >
                    Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(msg.id)}
                    className="px-2 py-0.5 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 text-[10px] font-bold transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedMessage && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-xl w-full p-5 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start gap-4 pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <span className="text-[9px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 uppercase tracking-wide">
                  #{selectedMessage.id}
                </span>
                <h2 className="text-base font-bold text-primary mt-1">
                  {selectedMessage.name}
                </h2>
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="text-xs text-slate-500 hover:text-accent font-medium"
                >
                  {selectedMessage.email}
                </a>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Received: {formatDateTime(selectedMessage.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold px-2 py-1 rounded border border-slate-200 shrink-0"
              >
                Close
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-100 text-xs">
              <div className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                Message
              </div>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                {selectedMessage.message}
              </p>
            </div>

            <div className="flex justify-between items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(selectedMessage.id)}
                className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100"
              >
                Delete Message
              </button>
              <a
                href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent("Re: Your message to SVARP Global")}`}
                className="px-3.5 py-1.5 bg-primary text-white rounded-lg text-xs font-bold hover:bg-slate-900"
              >
                Reply via Email
              </a>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 border border-slate-200 shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-primary">
                Delete Contact Message?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                This action will permanently remove the message from the database.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                disabled={deletingId === confirmDeleteId}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                disabled={deletingId === confirmDeleteId}
                className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 disabled:opacity-60"
              >
                {deletingId === confirmDeleteId ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
