import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

function isKietEmail(email) {
  return /^[^\s@]+@kiet\.edu$/i.test(email.trim());
}

export default function AuthLandingPage() {
  const { completeAuth } = useAuth();
  const [tab, setTab] = useState("student-login"); // "student-login" | "student-signup" | "admin-login" | "otp"

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setError("");
    setInfo("");
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!isKietEmail(email)) {
      setError("Students can only sign in with an official @kiet.edu email address.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/login", {
        email: email.trim(),
        password,
        login_type: "student",
      });
      completeAuth(res.data.access_token, res.data.user);
    } catch (err) {
      if (err.response?.status === 403) {
        setInfo("Your @kiet.edu account needs 6-digit OTP verification.");
        setTab("otp");
      } else {
        setError(err.response?.data?.detail || "Invalid @kiet.edu email or password");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSignup = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!isKietEmail(email)) {
      setError("Registration is strictly restricted to @kiet.edu email addresses.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
        role: "student",
        department,
      });
      setInfo(res.data.message);
      setTab("otp");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/login", {
        email: email.trim(),
        password,
        login_type: "admin",
      });
      completeAuth(res.data.access_token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid Admin ID or password");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
      });
      completeAuth(res.data.access_token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.detail || "OTP verification failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setInfo("");
    try {
      const res = await api.post("/api/auth/resend-otp", { email: email.trim() });
      setInfo(res.data.message);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not resend OTP");
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAFAFA] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF385C] text-white shadow-md">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#222222]">
            CampusConnect
          </h1>
          <p className="mt-1 text-sm text-[#717171]">
            KIET Group of Institutions • Events &amp; Notice Board
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-[#EBEBEB] bg-white p-6 shadow-xl sm:p-8">
          {/* Tabs */}
          {tab !== "otp" && (
            <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F7F7F7] p-1">
              <button
                type="button"
                onClick={() => switchTab("student-login")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  tab === "student-login"
                    ? "bg-white text-[#222222] shadow-xs"
                    : "text-[#717171] hover:text-[#222222]"
                }`}
              >
                Student Login
              </button>
              <button
                type="button"
                onClick={() => switchTab("student-signup")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  tab === "student-signup"
                    ? "bg-white text-[#222222] shadow-xs"
                    : "text-[#717171] hover:text-[#222222]"
                }`}
              >
                Sign Up
              </button>
              <button
                type="button"
                onClick={() => switchTab("admin-login")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  tab === "admin-login"
                    ? "bg-white text-[#FF385C] shadow-xs"
                    : "text-[#717171] hover:text-[#222222]"
                }`}
              >
                Admin Login
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              {info}
            </div>
          )}

          {/* Student Login */}
          {tab === "student-login" && (
            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">
                  KIET Student Email (@kiet.edu)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@kiet.edu"
                    className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm focus:border-[#222222] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm focus:border-[#222222] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign In with @kiet.edu"}
              </button>

              <div className="rounded-xl bg-[#F7F7F7] p-3 text-xs text-[#717171]">
                <span className="font-semibold text-[#222222]">Demo Student:</span>{" "}
                <span className="font-mono">hemank@kiet.edu</span> /{" "}
                <span className="font-mono">Student@123</span>
              </div>
            </form>
          )}

          {/* Student Sign Up */}
          {tab === "student-signup" && (
            <form onSubmit={handleStudentSignup} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Deepak"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">
                  KIET Email (strictly @kiet.edu)
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@kiet.edu"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="CSE"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
              >
                {submitting ? "Sending OTP..." : "Create Account & Send OTP"}
              </button>
            </form>
          )}

          {/* Admin Login */}
          {tab === "admin-login" && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl bg-[#FFF0F3] px-3 py-2 text-xs font-semibold text-[#FF385C]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Admin Portal Access
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">
                  Admin ID or @kiet.edu Email
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin or admin@kiet.edu"
                    className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm focus:border-[#222222] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">
                  Admin Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm focus:border-[#222222] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#222222] py-3 text-sm font-bold text-white transition hover:bg-black disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign In as Admin"}
              </button>

              <div className="rounded-xl bg-[#F7F7F7] p-3 text-xs text-[#717171]">
                <span className="font-semibold text-[#222222]">Admin ID:</span>{" "}
                <span className="font-mono">admin</span> (or{" "}
                <span className="font-mono">admin@kiet.edu</span>) •{" "}
                <span className="font-semibold text-[#222222]">Password:</span>{" "}
                <span className="font-mono">deepak123</span>
              </div>
            </form>
          )}

          {/* OTP Verification */}
          {tab === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#222222]">
                Verify your @kiet.edu email
              </h2>
              <p className="text-sm text-[#717171]">
                Enter the 6-digit OTP sent to{" "}
                <span className="font-semibold text-[#222222]">{email}</span>. (In local dev without
                SMTP, check the Express server console.)
              </p>

              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  minLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-center font-mono text-lg tracking-[0.35em] focus:border-[#222222] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? "Verifying..." : "Verify & Enter CampusConnect"}
              </button>

              <div className="flex items-center justify-between text-xs text-[#717171]">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="font-semibold text-[#FF385C] hover:underline"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("student-login")}
                  className="hover:underline"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
