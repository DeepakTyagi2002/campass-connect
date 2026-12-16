import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Heart, MapPin, Users } from "lucide-react";
import { resolveMediaUrl } from "../api/client";

export default function EventCard({ event }) {
  const [saved, setSaved] = useState(false);

  return (
    <Link
      to={`/events/${event.id}`}
      className="group block rounded-2xl bg-white transition duration-200"
    >
      {/* Image Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]">
        <img
          src={resolveMediaUrl(event.banner_url)}
          alt={event.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />

        {/* Category Pill */}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#222222] shadow-sm backdrop-blur">
          {event.category}
        </span>

        {/* Heart / Save Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSaved((prev) => !prev);
          }}
          aria-label="Save event"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-black/40"
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-[#FF385C] text-[#FF385C]" : ""}`} />
        </button>

        {/* Bottom Registration Badge */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Users className="h-3 w-3" />
          <span>{event.registration_count} registered</span>
        </div>
      </div>

      {/* Card Body */}
      <div className="mt-3 space-y-1 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-[15px] font-bold text-[#222222] group-hover:text-[#FF385C]">
            {event.title}
          </h3>
          {event.is_registered && (
            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              Registered
            </span>
          )}
        </div>

        <p className="line-clamp-1 text-sm text-[#717171]">
          Organized by {event.organizer}
        </p>

        <div className="flex items-center gap-3 text-xs text-[#717171]">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {event.date_label}
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </span>
        </div>

        <p className="pt-1 text-sm font-semibold text-[#222222]">
          {event.fee} <span className="font-normal text-[#717171]">• Register Now</span>
        </p>
      </div>
    </Link>
  );
}
