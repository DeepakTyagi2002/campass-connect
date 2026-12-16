import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import api, { resolveMediaUrl } from "../api/client";
import DiscussionThread from "../components/DiscussionThread";
import { useAuth } from "../context/AuthContext";

export default function EventDetailPage() {
  const { id } = useParams();
  const { user, openAuthModal } = useAuth();
  const [event, setEvent] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regBusy, setRegBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [attendees, setAttendees] = useState([]);
  const [showAttendees, setShowAttendees] = useState(false);

  const fetchEvent = useCallback(async () => {
    const res = await api.get(`/api/events/${id}`);
    setEvent(res.data);
  }, [id]);

  const fetchComments = useCallback(async () => {
    const res = await api.get(`/api/events/${id}/comments`);
    setComments(res.data);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchEvent(), fetchComments()])
      .catch(() => setErrorMsg("Could not load this event."))
      .finally(() => setLoading(false));
  }, [fetchEvent, fetchComments, user]);

  useEffect(() => {
    if (user?.role === "admin") {
      api.get(`/api/admin/events/${id}/attendees`).then((res) => setAttendees(res.data));
    }
  }, [id, user]);

  const handleDownloadEventExcel = async () => {
    const res = await api.get(`/api/admin/events/${id}/export`, { responseType: "blob" });
    const blobUrl = window.URL.createObjectURL(
      new Blob([res.data], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = blobUrl;
    const slug = (event?.title || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.setAttribute("download", `${slug}-attendees.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  const handleRegisterToggle = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setRegBusy(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      if (event.is_registered) {
        const res = await api.delete(`/api/events/${id}/register`);
        setStatusMsg(res.data.message);
      } else {
        const res = await api.post(`/api/events/${id}/register`);
        setStatusMsg(res.data.message);
      }
      await fetchEvent();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Action failed");
    } finally {
      setRegBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-[#F7F7F7]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-[#222222]">{errorMsg || "Event not found"}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-bold text-[#FF385C] hover:underline">
          ← Back to all events
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#717171] hover:text-[#222222]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      {/* Title Header */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-[#FFF0F3] px-3 py-1 text-xs font-bold text-[#FF385C]">
            {event.category}
          </span>
          <span className="text-xs font-medium text-[#717171]">
            {event.registration_count} / {event.capacity} registered
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#222222] sm:text-3xl">
          {event.title}
        </h1>
        <p className="mt-1 text-sm text-[#717171]">
          {event.venue} • {event.date_label}
        </p>
      </div>

      {/* Hero Banner */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]">
        <img
          src={resolveMediaUrl(event.banner_url)}
          alt={event.title}
          className="max-h-[440px] w-full object-cover"
        />
      </div>

      {/* Airbnb Two-Column Listing Layout */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Left: Details + Discussion */}
        <div className="lg:col-span-2">
          {/* Organizer Card */}
          <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-6">
            <div>
              <h2 className="text-lg font-bold text-[#222222]">
                Hosted by {event.organizer}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#717171]">
                <Mail className="h-3.5 w-3.5" />
                {event.organizer_email}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#222222] text-base font-extrabold text-white">
              {event.organizer.charAt(0).toUpperCase()}
            </div>
          </div>

          {/* Highlights */}
          <div className="grid gap-4 border-b border-[#EBEBEB] py-6 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-sm font-bold text-[#222222]">{event.date_label}</p>
                <p className="text-xs text-[#717171]">Event Date</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-sm font-bold text-[#222222]">{event.time_label}</p>
                <p className="text-xs text-[#717171]">Schedule</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-sm font-bold text-[#222222]">{event.venue}</p>
                <p className="text-xs text-[#717171]">Campus Venue</p>
              </div>
            </div>
          </div>

          {/* Full Description */}
          <div className="py-6">
            <h2 className="text-lg font-bold text-[#222222]">About this event</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#484848]">
              {event.description}
            </p>
          </div>

          {/* Interactive Q&A / Discussion Thread */}
          <DiscussionThread eventId={event.id} comments={comments} onRefresh={fetchComments} />
        </div>

        {/* Right: Sticky Registration Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-28 rounded-2xl border border-[#EBEBEB] bg-white p-6 shadow-lg">
            <div className="flex items-baseline justify-between border-b border-[#EBEBEB] pb-4">
              <div>
                <span className="text-2xl font-extrabold text-[#222222]">{event.fee}</span>
                <span className="ml-1 text-sm text-[#717171]">per student</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#717171]">
                <Users className="h-3.5 w-3.5" />
                {event.registration_count}/{event.capacity}
              </span>
            </div>

            <div className="my-4 space-y-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-[#717171]">DATE</span>
                <span className="font-bold text-[#222222]">{event.date_label}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#717171]">TIME</span>
                <span className="font-bold text-[#222222]">{event.time_label}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#717171]">VENUE</span>
                <span className="font-bold text-[#222222]">{event.venue}</span>
              </div>
            </div>

            {statusMsg && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}
            {errorMsg && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={regBusy}
              onClick={handleRegisterToggle}
              className={`w-full rounded-xl py-3.5 text-sm font-bold text-white transition disabled:opacity-60 ${
                event.is_registered
                  ? "bg-[#222222] hover:bg-black"
                  : "bg-[#FF385C] hover:bg-[#E00B41]"
              }`}
            >
              {regBusy
                ? "Processing..."
                : event.is_registered
                ? "Registered ✓ (Cancel Registration)"
                : "Register for Event"}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[#717171]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#FF385C]" />
              Confirmation email sent to your @kiet.edu inbox
            </p>

            {user?.role === "admin" && (
              <div className="mt-5 border-t border-[#EBEBEB] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#222222]">
                    Registered Students: {event.registration_count}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAttendees((prev) => !prev)}
                    className="font-semibold text-[#FF385C] hover:underline"
                  >
                    {showAttendees ? "Hide List" : "View List"}
                  </button>
                </div>

                {showAttendees && (
                  <div className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] p-2.5 text-xs">
                    {attendees.length === 0 ? (
                      <p className="text-center text-[#717171]">No registrations yet.</p>
                    ) : (
                      <ul className="divide-y divide-[#EBEBEB]">
                        {attendees.map((a) => (
                          <li key={a.id} className="py-1.5">
                            <p className="font-semibold text-[#222222]">{a.name}</p>
                            <p className="text-[11px] text-[#717171]">{a.email}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleDownloadEventExcel}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#222222] bg-white py-2.5 text-xs font-bold text-[#222222] transition hover:bg-[#F7F7F7]"
                >
                  <Download className="h-4 w-4 text-[#FF385C]" />
                  Download Excel (Name &amp; ID)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
