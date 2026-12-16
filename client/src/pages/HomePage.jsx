import { useEffect, useState } from "react";
import { AlertCircle, Megaphone } from "lucide-react";
import api from "../api/client";
import CategoryStrip from "../components/CategoryStrip";
import EventCard from "../components/EventCard";
import NoticeBanner from "../components/NoticeBanner";
import { useAuth } from "../context/AuthContext";

export default function HomePage({ searchQuery, showNoticesOnly, setShowNoticesOnly }) {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState("All");
  const [events, setEvents] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingNotices, setLoadingNotices] = useState(true);

  useEffect(() => {
    if (showNoticesOnly) {
      setActiveCategory("Notices");
    }
  }, [showNoticesOnly]);

  useEffect(() => {
    let cancelled = false;
    setLoadingEvents(true);
    const params = {};
    if (activeCategory && activeCategory !== "All" && activeCategory !== "Notices") {
      params.category = activeCategory;
    }
    if (searchQuery.trim()) {
      params.q = searchQuery.trim();
    }
    api
      .get("/api/events", { params })
      .then((res) => {
        if (!cancelled) setEvents(res.data);
      })
      .finally(() => {
        if (!cancelled) setLoadingEvents(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategory, searchQuery, user]);

  useEffect(() => {
    let cancelled = false;
    setLoadingNotices(true);
    api
      .get("/api/notices")
      .then((res) => {
        if (!cancelled) setNotices(res.data);
      })
      .finally(() => {
        if (!cancelled) setLoadingNotices(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCategorySelect = (cat) => {
    setActiveCategory(cat);
    setShowNoticesOnly(cat === "Notices");
  };

  const urgentNotice = notices.find((n) => n.priority === "Urgent");

  return (
    <div className="min-h-screen bg-white">
      <CategoryStrip activeCategory={activeCategory} onSelectCategory={handleCategorySelect} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Urgent Notice Highlight Bar */}
        {activeCategory !== "Notices" && urgentNotice && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD0D9] bg-[#FFF0F3] px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#FF385C]" />
              <span className="font-bold text-[#FF385C]">Urgent Notice:</span>
              <span className="font-medium text-[#222222]">{urgentNotice.title}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCategorySelect("Notices")}
              className="text-xs font-bold text-[#FF385C] hover:underline"
            >
              View all notices →
            </button>
          </div>
        )}

        {activeCategory === "Notices" ? (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#222222]">
                  <Megaphone className="h-6 w-6 text-[#FF385C]" />
                  College Notice Board
                </h1>
                <p className="mt-1 text-sm text-[#717171]">
                  Official Urgent, Academic, and General announcements for KIET students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCategorySelect("All")}
                className="rounded-full border border-[#EBEBEB] px-4 py-2 text-xs font-bold text-[#222222] hover:bg-[#F7F7F7]"
              >
                Back to Events
              </button>
            </div>
            <NoticeBanner notices={notices} loading={loadingNotices} />
          </section>
        ) : (
          <section>
            {loadingEvents ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div key={n} className="space-y-3">
                    <div className="aspect-[16/10] animate-pulse rounded-2xl bg-[#F7F7F7]" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#F7F7F7]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F7F7F7]" />
                  </div>
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] p-12 text-center">
                <p className="text-base font-bold text-[#222222]">No matching campus events found</p>
                <p className="mt-1 text-sm text-[#717171]">
                  Try clearing your search or switching to another category.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
