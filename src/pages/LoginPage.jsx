import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  UserRound,
} from "lucide-react";
import { getRoleDashboardPath } from "../utils/auth";
import { useCrm } from "../firebase/useCrm";
import { signInWithIdOrEmail } from "../firebase/authService";

const LAST_ID_KEY = 'medicore_remembered_login_id';

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [employeeId, setEmployeeId] = useState(() => {
    try {
      return localStorage.getItem(LAST_ID_KEY) || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(LAST_ID_KEY));
    } catch {
      return true;
    }
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { user, authLoading } = useCrm();

  useEffect(() => {
    if (!authLoading && user) {
      navigate(getRoleDashboardPath(user.role), { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Lock document scroll while on the login screen (prevents mobile rubber-band & address-bar scroll)
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyPosition = body.style.position;
    const prevBodyInset = body.style.inset;
    const prevBodyWidth = body.style.width;
    const prevBodyHeight = body.style.height;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.inset = "0";
    body.style.width = "100%";
    body.style.height = "100%";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.position = prevBodyPosition;
      body.style.inset = prevBodyInset;
      body.style.width = prevBodyWidth;
      body.style.height = prevBodyHeight;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!employeeId.trim() || !password) {
      setError("Please enter your Employee ID or Email and Password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInWithIdOrEmail(employeeId, password);
      if (!result.ok) {
        setError(result.error || "Invalid Employee ID, Email, or Password.");
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(LAST_ID_KEY, employeeId.trim());
        } else {
          localStorage.removeItem(LAST_ID_KEY);
        }
      } catch {
        // Ignore storage issues
      }

      navigate(getRoleDashboardPath(result.user.role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 h-dvh w-full flex items-center justify-center overflow-hidden overscroll-none touch-none bg-[#0A3940] px-4 py-2 sm:py-4">

      {/* Background Video */}
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      >
        <source src="/videos/bg.mp4" type="video/mp4" />
      </video>

      {/* Dark Teal Overlay */}
      <div className="absolute inset-0 bg-[#07313A]/60 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#159A9A]/25 via-[#0B4248]/20 to-[#062D35]/70 pointer-events-none" />

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto touch-auto">

        {/* Brand */}
        <div className="text-center mb-3.5 sm:mb-6">

          <div className="flex items-center justify-center gap-2.5 sm:gap-5 px-1 sm:px-2 max-w-full">

            <div className="h-12 w-14 sm:h-20 sm:w-24 rounded-xl sm:rounded-2xl bg-white/[0.09] border border-white/20 backdrop-blur-md p-1.5 sm:p-2 flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.22)] shrink-0">
              <img
                src="/logo.png?v=2"
                alt="Dr. Babu's Chest & Skin logo"
                className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]"
              />
            </div>

            <div className="hidden sm:block h-16 w-px bg-gradient-to-b from-transparent via-[#00F5D4]/60 to-transparent shrink-0" />

            <div className="text-left leading-none min-w-0">
              <p className="text-base sm:text-[24px] font-bold italic tracking-[-0.01em] text-[#00F5D4] leading-tight drop-shadow-[0_1px_10px_rgba(0,245,212,0.22)]">
                Dr. Babu&apos;s
              </p>
              <h1 className="text-2xl sm:text-[50px] font-extrabold tracking-[-0.03em] text-white leading-[1.03] drop-shadow-[0_2px_14px_rgba(0,0,0,0.25)]">
                Chest &amp; Skin
              </h1>
              <p className="text-[11px] sm:text-[19px] font-medium tracking-[0.04em] sm:tracking-[0.045em] text-[#D4F5F2] mt-0.5 sm:mt-1">
                Allergy Specialty Clinic
              </p>
            </div>

          </div>

          <div className="w-24 sm:w-28 h-[2px] bg-gradient-to-r from-transparent via-[#00F5D4] to-transparent mx-auto mt-2.5 sm:mt-3.5" />

        </div>

        {/* Login Card */}
        <div className="w-full max-w-[370px] mx-auto">

          <div className="rounded-2xl border border-white/25 bg-[#15545A]/65 backdrop-blur-2xl shadow-[0_25px_80px_rgba(0,0,0,0.25)] px-5 py-4 sm:px-7 sm:py-6">

            {/* Login Header */}
            <div className="mb-3 sm:mb-4">

              <div className="flex items-center gap-2 mb-1 sm:mb-1.5">

                <span className="w-2 h-2 rounded-full bg-[#00F5D4]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00F5D4]">
                  Secure Staff Portal
                </p>

              </div>

              <p className="text-xs text-white/65">
                Enter your credentials to continue.
              </p>

            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">

              {/* Employee ID / Email */}
              <div>

                <label
                  htmlFor="employeeId"
                  className="block text-xs font-medium text-white/90 mb-1.5"
                >
                  Employee ID or Email
                </label>

                <div className="relative">

                  <UserRound
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
                  />

                  <input
                    id="employeeId"
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                    placeholder="REC001, DOC001, or Admin email"
                    autoComplete="username"
                    className="w-full h-10 pl-10 pr-4 rounded-lg bg-white/[0.10] border border-white/25 text-white text-base sm:text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />

                </div>

              </div>

              {/* Password */}
              <div>

                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-white/90 mb-1.5"
                >
                  Password
                </label>

                <div className="relative">

                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full h-10 pl-10 pr-11 rounded-lg bg-white/[0.10] border border-white/25 text-white text-base sm:text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/55 hover:text-[#00F5D4] transition-colors cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>

                </div>

              </div>

              {/* Error Message */}
              {error && (
                <p className="text-xs text-red-300 text-center">
                  {error}
                </p>
              )}

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 text-xs text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#00F5D4] cursor-pointer"
                  />
                  Remember me
                </label>

                <Link
                  to="/forgot-password"
                  className="text-[11px] font-medium text-[#00F5D4] hover:text-white transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Sign In */}
              <button
                type="submit"
                disabled={submitting}
                className="group w-full h-10 rounded-lg bg-[#159A9A] hover:bg-[#0D8585] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#159A9A]/15 transition-all duration-200 cursor-pointer"
              >
                {submitting ? "Signing In..." : "Sign In"}

                {!submitting && (
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition-transform duration-200"
                  />
                )}

              </button>

            </form>

          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-white/55 mt-3 sm:mt-4">
          © 2026 InspireZest Technologies Pvt Ltd. All rights reserved.
        </p>

      </div>
    </div>
  );
}

export default LoginPage;
