import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  Download,
  Edit3,
  ImagePlus,
  Mail,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import api, { resolveMediaUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = ["Hackathons", "Cultural", "Workshops", "Sports", "Seminars"];
const PRIORITIES = ["Urgent", "Academic", "General"];

const EMPTY_EVENT = {
  title: "",
  description: "",
  category: "Hackathons",
  organizer: "",
  organizer_email: "",
  venue: "",
  date_label: "",
  event_date: "",
  time_label: "",
  fee: "Free",
  capacity: 200,
};

export default function AdminPage() {
  const { user, openAuthModal } = useAuth();
  const [tab, setTab] = useState("events"); // "events" | "notices" | "comments"
  const [metrics, setMetrics] = useState(null);
  const [events, setEvents] = useState([]);
  const [notices, setNotices] = useState([]);
  const [comments, setComments] = useState([]);

  // Event form state
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [bannerFile, setBannerFile] = useState(null);
  const [eventBusy, setEventBusy] = useState(false);

  // Notice form state
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    content: "",
    priority: "General",
    is_active: true,
  });
  const [noticeBusy, setNoticeBusy] = useState(false);

  // Attendees & Broadcast modal
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [broadcastSubject, setBroadcastSubject] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastStatus, setBroadcastStatus] = useState("");

  const [feedback, setFeedback] = useState("");

  const loadAll = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    const [mRes, eRes, nRes, cRes] = await Promise.all([
      api.get("/api/admin/metrics"),
      api.get("/api/events"),
      api.get("/api/notices", { params: { include_inactive: true } }),
      api.get("/api/admin/comments"),
    ]);
    setMetrics(mRes.data);
    setEvents(eRes.data);
    setNotices(nRes.data);
    setComments(cRes.data);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#FF385C]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-[#222222]">Admin Access Required</h1>
        <p className="mt-2 text-sm text-[#717171]">
          This route is restricted to verified @kiet.edu administrators.
        </p>
        {!user && (
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="mt-6 rounded-xl bg-[#FF385C] px-6 py-3 text-sm font-bold text-white hover:bg-[#E00B41]"
          >
            Sign In as Admin
          </button>
        )}
      </div>
    );
  }

  const handleEventSubmit = async (e) => {
    e.preventDefault();
    setEventBusy(true);
    setFeedback("");
    try {
      const fd = new FormData();
      Object.entries(eventForm).forEach(([k, v]) => fd.append(k, String(v)));
      if (bannerFile) fd.append("banner", bannerFile);

      if (editingEventId) {
        await api.put(`/api/events/${editingEventId}`, fd);
        setFeedback("Event updated successfully.");
      } else {
        await api.post("/api/events", fd);
        setFeedback("Event created & banner saved to local uploads/ folder.");
      }
      setEditingEventId(null);
      setEventForm(EMPTY_EVENT);
      setBannerFile(null);
      await loadAll();
    } finally {
      setEventBusy(false);
    }
  };

  const handleEditEvent = (ev) => {
    setEditingEventId(ev.id);
    setEventForm({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      organizer: ev.organizer,
      organizer_email: ev.organizer_email,
      venue: ev.venue,
      date_label: ev.date_label,
      event_date: ev.event_date,
      time_label: ev.time_label,
      fee: ev.fee,
      capacity: ev.capacity,
    });
    setBannerFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteEvent = async (eventId) => {
    await api.delete(`/api/events/${eventId}`);
    setFeedback("Event deleted.");
    await loadAll();
  };

  const openAttendeesModal = async (ev) => {
    setSelectedEvent(ev);
    setBroadcastStatus("");
    setBroadcastSubject("");
    setBroadcastMessage("");
    const res = await api.get(`/api/admin/events/${ev.id}/attendees`);
    setAttendees(res.data);
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setBroadcastStatus("");
    try {
      const res = await api.post(`/api/admin/events/${selectedEvent.id}/broadcast`, {
        subject: broadcastSubject,
        message: broadcastMessage,
      });
      setBroadcastStatus(res.data.message);
      setBroadcastSubject("");
      setBroadcastMessage("");
    } catch (err) {
      setBroadcastStatus(err.response?.data?.detail || "Failed to send broadcast");
    }
  };

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    setNoticeBusy(true);
    try {
      await api.post("/api/notices", noticeForm);
      setNoticeForm({ title: "", content: "", priority: "General", is_active: true });
      setFeedback("Notice published.");
      await loadAll();
    } finally {
      setNoticeBusy(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    await api.delete(`/api/notices/${id}`);
    await loadAll();
  };

  const handleDeleteComment = async (id) => {
    await api.delete(`/api/comments/${id}`);
    await loadAll();
  };

  const handleDownloadExcel = async (url, fallbackFilename) => {
    const res = await api.get(url, { responseType: "blob" });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", fallbackFilename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#222222]">Admin Control Panel</h1>
          <p className="text-sm text-[#717171]">
            Manage KIET events, local /uploads banners, notices, attendees, and discussions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleDownloadExcel("/api/admin/registrations/export", "all-registrations.csv")}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EBEBEB] bg-white px-4 py-2 text-xs font-bold text-[#222222] shadow-xs transition hover:bg-[#F7F7F7]"
          >
            <Download className="h-4 w-4 text-[#FF385C]" />
            Download All Registrations (Excel)
          </button>
          {feedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              {feedback}
            </div>
          )}
        </div>
      </div>

      {/* Metrics Cards */}
      {metrics && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Total Events", value: metrics.total_events, icon: Calendar },
            { label: "Registrations", value: metrics.total_registrations, icon: Users },
            { label: "Comments", value: metrics.total_comments, icon: MessageSquare },
            { label: "Active Notices", value: metrics.active_notices, icon: Bell },
            { label: "Verified @kiet.edu", value: metrics.verified_users, icon: Mail },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-2xl border border-[#EBEBEB] bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between text-[#717171]">
                <span className="text-xs font-semibold">{label}</span>
                <Icon className="h-4 w-4 text-[#FF385C]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#222222]">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-8 flex gap-2 border-b border-[#EBEBEB]">
        {[
          { id: "events", label: "Events & Attendees" },
          { id: "notices", label: "Notice Board" },
          { id: "comments", label: "Comment Moderation" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-bold transition ${
              tab === t.id
                ? "border-[#FF385C] text-[#FF385C]"
                : "border-transparent text-[#717171] hover:text-[#222222]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Events */}
      {tab === "events" && (
        <div className="mt-6 grid gap-8 lg:grid-cols-5">
          {/* Create / Edit Form */}
          <form
            onSubmit={handleEventSubmit}
            className="space-y-3.5 rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm lg:col-span-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#222222]">
                <Plus className="h-4 w-4 text-[#FF385C]" />
                {editingEventId ? "Edit Event Listing" : "Create Event Listing"}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEventId(null);
                    setEventForm(EMPTY_EVENT);
                  }}
                  className="text-xs font-semibold text-[#717171] hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Event Title"
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={eventForm.category}
                onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Fee (e.g. Free or ₹100)"
                value={eventForm.fee}
                onChange={(e) => setEventForm({ ...eventForm, fee: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Organizer Club / Dept"
                value={eventForm.organizer}
                onChange={(e) => setEventForm({ ...eventForm, organizer: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
              />
              <input
                type="email"
                placeholder="Organizer @kiet.edu"
                value={eventForm.organizer_email}
                onChange={(e) => setEventForm({ ...eventForm, organizer_email: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Venue (e.g. Auditorium Block A)"
              value={eventForm.venue}
              onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />

            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                placeholder="Date Label (Oct 24)"
                value={eventForm.date_label}
                onChange={(e) => setEventForm({ ...eventForm, date_label: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm"
              />
              <input
                type="date"
                required
                value={eventForm.event_date}
                onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                className="rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Capacity"
                value={eventForm.capacity}
                onChange={(e) => setEventForm({ ...eventForm, capacity: Number(e.target.value) })}
                className="rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Time (e.g. 10:00 AM – 4:00 PM)"
              value={eventForm.time_label}
              onChange={(e) => setEventForm({ ...eventForm, time_label: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />

            <textarea
              rows={3}
              required
              placeholder="Event Description..."
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />

            {/* Local /uploads Image Upload */}
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-3 text-xs text-[#717171] hover:border-[#FF385C]">
              <ImagePlus className="h-5 w-5 text-[#FF385C]" />
              <span className="truncate">
                {bannerFile
                  ? `Selected: ${bannerFile.name}`
                  : "Upload Event Banner (saved locally to /uploads)"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
              />
            </label>

            <button
              type="submit"
              disabled={eventBusy}
              className="w-full rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
            >
              {eventBusy
                ? "Saving..."
                : editingEventId
                ? "Update Event Listing"
                : "Create Event Listing"}
            </button>
          </form>

          {/* Existing Events List */}
          <div className="space-y-4 lg:col-span-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => openAttendeesModal(ev)}
                className="flex cursor-pointer flex-col gap-4 rounded-2xl border border-[#EBEBEB] bg-white p-4 transition hover:border-[#DDDDDD] hover:shadow-sm sm:flex-row sm:items-center"
              >
                <img
                  src={resolveMediaUrl(ev.banner_url)}
                  alt={ev.title}
                  className="h-24 w-full rounded-xl object-cover sm:w-36"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#FFF0F3] px-2.5 py-0.5 text-[11px] font-bold text-[#FF385C]">
                      {ev.category}
                    </span>
                    <span className="text-xs text-[#717171]">
                      {ev.registration_count}/{ev.capacity} registered
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-[#222222]">{ev.title}</h3>
                  <p className="text-xs text-[#717171]">
                    {ev.date_label} • {ev.venue}
                  </p>
                </div>
                <div
                  className="flex flex-wrap gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openAttendeesModal(ev)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEBEB] px-3 py-1.5 text-xs font-bold text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Attendees ({ev.registration_count})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadExcel(
                        `/api/admin/events/${ev.id}/export`,
                        `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendees.csv`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEBEB] px-3 py-1.5 text-xs font-bold text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#FF385C]" />
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditEvent(ev)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEBEB] px-3 py-1.5 text-xs font-bold text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Notice Board */}
      {tab === "notices" && (
        <div className="mt-6 grid gap-8 lg:grid-cols-5">
          <form
            onSubmit={handleCreateNotice}
            className="space-y-4 rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm lg:col-span-2"
          >
            <h2 className="text-base font-extrabold text-[#222222]">Post New Notice</h2>
            <input
              type="text"
              required
              placeholder="Notice Title"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />
            <select
              value={noticeForm.priority}
              onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 py-2 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>
            <textarea
              rows={4}
              required
              placeholder="Notice details..."
              value={noticeForm.content}
              onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
              className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={noticeBusy}
              className="w-full rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white hover:bg-[#E00B41]"
            >
              {noticeBusy ? "Publishing..." : "Publish Notice"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-[#EBEBEB] bg-white p-4"
              >
                <div>
                  <span className="rounded-full bg-[#FFF0F3] px-2.5 py-0.5 text-xs font-bold text-[#FF385C]">
                    {n.priority}
                  </span>
                  <h3 className="mt-1.5 font-bold text-[#222222]">{n.title}</h3>
                  <p className="mt-1 text-sm text-[#717171]">{n.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNotice(n.id)}
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Comment Moderation */}
      {tab === "comments" && (
        <div className="mt-6 space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-[#EBEBEB] bg-white p-4"
            >
              <div>
                <p className="text-xs font-bold text-[#FF385C]">{c.event_title}</p>
                <p className="mt-0.5 text-sm font-bold text-[#222222]">
                  {c.author_name}{" "}
                  <span className="font-normal text-[#717171]">({c.author_email})</span>
                </p>
                <p className="mt-1 text-sm text-[#484848]">{c.content}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteComment(c.id)}
                className="rounded-lg p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Attendees & Bulk Email Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-[#717171] hover:bg-[#F7F7F7]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
              <h2 className="text-lg font-extrabold text-[#222222]">
                {selectedEvent.title} — Registered @kiet.edu Attendees ({attendees.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleDownloadExcel(
                    `/api/admin/events/${selectedEvent.id}/export`,
                    `${selectedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendees.csv`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#222222] px-3.5 py-2 text-xs font-bold text-white hover:bg-black"
              >
                <Download className="h-3.5 w-3.5" />
                Download Excel
              </button>
            </div>

            <div className="mt-4 max-h-48 overflow-y-auto rounded-xl border border-[#EBEBEB]">
              {attendees.length === 0 ? (
                <p className="p-4 text-center text-sm text-[#717171]">No registrations yet.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F7F7] text-[#717171]">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">KIET ID / Email</th>
                      <th className="px-3 py-2">User ID</th>
                      <th className="px-3 py-2">Dept</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEBEB]">
                    {attendees.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3 py-2 font-semibold text-[#222222]">{a.name}</td>
                        <td className="px-3 py-2 text-[#717171]">{a.email}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#717171]">{a.user_id}</td>
                        <td className="px-3 py-2 text-[#717171]">{a.department}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <form onSubmit={handleBroadcast} className="mt-6 space-y-3 border-t border-[#EBEBEB] pt-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#222222]">
                <Mail className="h-4 w-4 text-[#FF385C]" />
                Send Bulk Email Update to Registered Attendees
              </h3>
              {broadcastStatus && (
                <div className="rounded-xl bg-[#FFF0F3] px-3.5 py-2 text-xs font-semibold text-[#FF385C]">
                  {broadcastStatus}
                </div>
              )}
              <input
                type="text"
                required
                placeholder="Email Subject"
                value={broadcastSubject}
                onChange={(e) => setBroadcastSubject(e.target.value)}
                className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="Write announcement for all registered participants..."
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E00B41]"
              >
                <Send className="h-4 w-4" />
                Send Bulk Email
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
