import {
  BookOpen,
  Code2,
  Compass,
  Megaphone,
  Music,
  Trophy,
  Wrench,
} from "lucide-react";

const CATEGORIES = [
  { id: "All", label: "All", icon: Compass },
  { id: "Hackathons", label: "Hackathons", icon: Code2 },
  { id: "Cultural", label: "Cultural", icon: Music },
  { id: "Workshops", label: "Workshops", icon: Wrench },
  { id: "Sports", label: "Sports", icon: Trophy },
  { id: "Seminars", label: "Seminars", icon: BookOpen },
  { id: "Notices", label: "Notices", icon: Megaphone },
];

export default function CategoryStrip({ activeCategory, onSelectCategory }) {
  return (
    <div className="border-b border-[#EBEBEB] bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 py-3 no-scrollbar sm:gap-9 sm:px-6 lg:px-8">
        {CATEGORIES.map(({ id, label, icon: Icon }) => {
          const isActive = activeCategory === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectCategory(id)}
              className={`group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2 transition ${
                isActive
                  ? "border-[#222222] text-[#222222]"
                  : "border-transparent text-[#717171] hover:border-[#DDDDDD] hover:text-[#222222]"
              }`}
            >
              <Icon
                className={`h-5 w-5 transition ${
                  isActive ? "text-[#FF385C]" : "text-[#717171] group-hover:text-[#222222]"
                }`}
              />
              <span className="text-xs font-semibold whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
