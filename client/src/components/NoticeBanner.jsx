import { AlertTriangle, BookOpen, Megaphone } from "lucide-react";

const PRIORITY_STYLES = {
  Urgent: {
    badge: "bg-[#FFF0F3] text-[#FF385C] border-[#FFD0D9]",
    border: "border-l-4 border-l-[#FF385C]",
    icon: AlertTriangle,
  },
  Academic: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    border: "border-l-4 border-l-indigo-500",
    icon: BookOpen,
  },
  General: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    border: "border-l-4 border-l-slate-400",
    icon: Megaphone,
  },
};

export default function NoticeBanner({ notices, loading }) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]" />
        ))}
      </div>
    );
  }

  if (!notices.length) {
    return (
      <div className="rounded-2xl border border-[#EBEBEB] bg-white p-8 text-center">
        <p className="text-sm font-medium text-[#717171]">No active notices posted right now.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {notices.map((notice) => {
        const style = PRIORITY_STYLES[notice.priority] || PRIORITY_STYLES.General;
        const Icon = style.icon;
        return (
          <article
            key={notice.id}
            className={`rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm transition hover:shadow-md ${style.border}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${style.badge}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {notice.priority}
              </span>
              <span className="text-xs text-[#717171]">
                {new Date(notice.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-[#222222]">{notice.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#717171]">{notice.content}</p>
            <p className="mt-3 text-xs font-medium text-[#717171]">
              Posted by {notice.author_name}
            </p>
          </article>
        );
      })}
    </div>
  );
}
