import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  HeartPulse,
  UserRound,
} from "lucide-react";
import {
  getStoredUser,
  saveAuthSession,
  getRoleDashboardPath,
} from "../utils/auth";
import { authenticateDummyUser } from "../data/dummyStore";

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

  const navigate = useNavigate();

  useEffect(() => {
    const existing = getStoredUser();
    if (existing) {
      navigate(getRoleDashboardPath(existing.role), { replace: true });
    }
  }, [navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!employeeId.trim() || !password) {
      setError("Please enter your Employee ID or Email and Password.");
      return;
    }

    const matchedUser = authenticateDummyUser(employeeId, password);
    if (!matchedUser) {
      setError("Invalid Employee ID, Email, or Password");
      return;
    }
    if (matchedUser.error) {
      setError(matchedUser.error);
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

    const saved = saveAuthSession(matchedUser);
    navigate(getRoleDashboardPath(saved.role), { replace: true });
  };

  return (
    <div className="relative min-h-screen min-h-dvh flex items-center justify-center overflow-hidden bg-[#0A3940] px-5 py-8">

      {/* Background Video */}
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/videos/bg.mp4" type="video/mp4" />
      </video>

      {/* Dark Teal Overlay */}
      <div className="absolute inset-0 bg-[#07313A]/60" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#159A9A]/25 via-[#0B4248]/20 to-[#062D35]/70" />

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto">

        {/* Brand */}
        <div className="text-center mb-10 sm:mb-12">

          <div className="flex items-center justify-center gap-3 sm:gap-5">

            <HeartPulse
              size={48}
              strokeWidth={1.8}
              className="text-[#00F5D4] sm:w-16 sm:h-16"
            />

            <h1 className="text-6xl sm:text-8xl md:text-9xl font-bold tracking-[-0.06em] text-white">
              Medi<span className="text-[#00F5D4]">Core</span>
            </h1>

          </div>

          <p className="mt-5 text-[10px] sm:text-xs font-medium uppercase tracking-[0.24em] text-white/80">
            Hospital Communication &amp; Appointment Management
          </p>

          <div className="w-14 h-[2px] bg-[#00F5D4] mx-auto mt-6" />

        </div>

        {/* Login Card */}
        <div className="w-full max-w-[370px] mx-auto">

          <div className="rounded-2xl border border-white/25 bg-[#15545A]/65 backdrop-blur-2xl shadow-[0_25px_80px_rgba(0,0,0,0.25)] px-6 py-7 sm:px-8">

            {/* Login Header */}
            <div className="mb-7">

              <div className="flex items-center gap-2 mb-3">

                <span className="w-2 h-2 rounded-full bg-[#00F5D4]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00F5D4]">
                  Secure Staff Portal
                </p>

              </div>

              <p className="text-xs text-white/65 mt-2">
                Enter your credentials to continue.
              </p>

            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Employee ID / Email */}
              <div>

                <label
                  htmlFor="employeeId"
                  className="block text-xs font-medium text-white/90 mb-2"
                >
                  Employee ID or Email
                </label>

                <div className="relative">

                  <UserRound
                    size={17}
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
                    className="w-full h-11 pl-10 pr-4 rounded-lg bg-white/[0.10] border border-white/25 text-white text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />

                </div>

              </div>

              {/* Password */}
              <div>

                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-white/90 mb-2"
                >
                  Password
                </label>

                <div className="relative">

                  <Lock
                    size={17}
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
                    className="w-full h-11 pl-10 pr-11 rounded-lg bg-white/[0.10] border border-white/25 text-white text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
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
                className="group w-full h-11 rounded-lg bg-[#159A9A] hover:bg-[#0D8585] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#159A9A]/15 transition-all duration-200 cursor-pointer"
              >
                Sign In

                <ArrowRight
                  size={17}
                  className="group-hover:translate-x-1 transition-transform duration-200"
                />

              </button>

            </form>

          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-white/55 mt-8">
          © 2026 InspireZest Technologies Pvt Ltd. All rights reserved.
        </p>

      </div>
    </div>
  );
}

export default LoginPage;
