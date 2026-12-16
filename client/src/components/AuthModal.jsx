import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Mail, ShieldCheck, X } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

function isKietEmail(email) {
  return /^[^\s@]+@kiet\.edu$/i.test(email.trim());
}

export default function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, completeAuth } = useAuth();
  const [step, setStep] = useState(authModalMode); // "login" | "register" | "otp"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [department, setDepartment] = useState("CSE");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setStep(authModalMode);
    setError("");
    setInfo("");
  }, [authModalMode, authModalOpen]);

  if (!authModalOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!isKietEmail(email)) {
      setError("Only official @kiet.edu email addresses are allowed.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/login", { email: email.trim(), password });
      completeAuth(res.data.access_token, res.data.user);
    } catch (err) {
      const detail = err.response?.data?.detail || "Login failed";
      if (err.response?.status === 403) {
        setInfo("Your account needs 6-digit OTP verification.");
        setStep("otp");
      } else {
        setError(detail);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!isKietEmail(email)) {
      setError("Registration is restricted strictly to @kiet.edu email addresses.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        department,
      });
      setInfo(res.data.message);
      setStep("otp");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-[#EBEBEB] bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-2 text-[#717171] hover:bg-[#F7F7F7] hover:text-[#222222]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 border-b border-[#EBEBEB] pb-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F3] px-3 py-1 text-xs font-bold text-[#FF385C]">
            <ShieldCheck className="h-3.5 w-3.5" />
            @kiet.edu Verified Portal
          </div>
          <h2 className="mt-2.5 text-xl font-extrabold text-[#222222]">
            {step === "login" && "Welcome back to CampusConnect"}
            {step === "register" && "Create your @kiet.edu account"}
            {step === "otp" && "Verify your @kiet.edu email"}
          </h2>
        </div>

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

        {step === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#222222]">
                College Email (@kiet.edu)
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#717171]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@kiet.edu"
                  className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#222222]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>

            <div className="rounded-xl bg-[#F7F7F7] p-3 text-xs text-[#717171]">
              <p className="font-semibold text-[#222222]">Demo Credentials (Seeded):</p>
              <p>Admin: <span className="font-mono">admin</span> / <span className="font-mono">deepak123</span></p>
              <p>Student: <span className="font-mono">hemank@kiet.edu</span> / <span className="font-mono">Student@123</span></p>
            </div>

            <p className="text-center text-sm text-[#717171]">
              New to CampusConnect?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("register");
                }}
                className="font-bold text-[#FF385C] hover:underline"
              >
                Create account
              </button>
            </p>
          </form>
        )}

        {step === "register" && (
          <form onSubmit={handleRegister} className="space-y-3.5">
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
                College Email (strictly @kiet.edu)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@kiet.edu"
                className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                >
                  <option value="student">Student</option>
                  <option value="admin">Admin / Organizer</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#222222]">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="CSE"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                />
              </div>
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
              {submitting ? "Sending OTP..." : "Send 6-Digit OTP"}
            </button>

            <p className="text-center text-sm text-[#717171]">
              Already verified?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("login");
                }}
                className="font-bold text-[#FF385C] hover:underline"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-sm text-[#717171]">
              Enter the 6-digit OTP sent to <span className="font-semibold text-[#222222]">{email}</span>.
              (During local dev without SMTP, check the FastAPI server console for the OTP code.)
            </p>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#222222]">6-Digit OTP</label>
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
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF385C] py-3 text-sm font-bold text-white transition hover:bg-[#E00B41] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Verifying..." : "Verify & Activate Account"}
            </button>

            <div className="flex items-center justify-between text-xs text-[#717171]">
              <button type="button" onClick={handleResendOtp} className="font-semibold text-[#FF385C] hover:underline">
                Resend OTP
              </button>
              <button type="button" onClick={() => setStep("login")} className="hover:underline">
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
