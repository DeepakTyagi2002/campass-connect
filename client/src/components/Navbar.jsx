import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ searchQuery, onSearchChange, onOpenNotices }) {
  const { user, openAuthModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EBEBEB] bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF385C] text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="hidden sm:block">
            <span className="block text-lg font-extrabold tracking-tight text-[#FF385C]">
              CampusConnect
            </span>
            <span className="-mt-1 block text-[11px] font-medium text-[#717171]">
              KIET Event Management
            </span>
          </div>
        </Link>

        {/* Pill Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex max-w-xl flex-1 items-center rounded-full border border-[#EBEBEB] bg-white py-1.5 pl-4 pr-2 shadow-sm transition hover:shadow-md"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search hackathons, workshops, clubs, or venues..."
            className="w-full bg-transparent text-sm text-[#222222] placeholder-[#717171] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search events"
            className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF385C] text-white transition hover:bg-[#E00B41]"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Right Actions */}
        <div className="relative flex shrink-0 items-center gap-2 sm:gap-3">
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-[#222222] transition hover:bg-[#F7F7F7] md:flex"
            >
              <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
              Admin Panel
            </Link>
          )}

          <button
            type="button"
            onClick={onOpenNotices}
            title="College Notice Board"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-transparent text-[#222222] transition hover:border-[#EBEBEB] hover:bg-[#F7F7F7]"
          >
            <Bell className="h-4 w-4" />
          </button>

          {/* User Pill */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-full border border-[#EBEBEB] bg-white py-1.5 pl-3 pr-2 shadow-sm transition hover:shadow-md"
          >
            <Menu className="h-4 w-4 text-[#222222]" />
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#222222] text-xs font-bold text-white">
              {user ? user.name.charAt(0).toUpperCase() : <UserIcon className="h-4 w-4" />}
            </div>
            <ChevronDown className="hidden h-3.5 w-3.5 text-[#717171] sm:block" />
          </button>

          {menuOpen && (
            <div
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute right-0 top-14 w-64 rounded-2xl border border-[#EBEBEB] bg-white py-2 shadow-xl"
            >
              {user ? (
                <>
                  <div className="border-b border-[#EBEBEB] px-4 py-3">
                    <p className="text-sm font-bold text-[#222222]">{user.name}</p>
                    <p className="truncate text-xs text-[#717171]">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full bg-[#FFF0F3] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#FF385C]">
                      {user.role} • {user.department}
                    </span>
                  </div>
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#222222] hover:bg-[#F7F7F7]"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenNotices();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    <Bell className="h-4 w-4 text-[#717171]" />
                    Notice Board
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      navigate("/");
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-[#FF385C] hover:bg-[#FFF0F3]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openAuthModal("login");
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    Sign In (@kiet.edu)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openAuthModal("register");
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm font-medium text-[#717171] hover:bg-[#F7F7F7]"
                  >
                    Create Account
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
