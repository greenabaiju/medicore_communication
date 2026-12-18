import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { resetDoctorAdminPassword } from "../data/dummyStore";

function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const navigate = useNavigate();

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

  const handleResetPassword = (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    const result = resetDoctorAdminPassword(identifier, newPassword);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccessMessage(
      `Password reset for ${result.account.name} (${result.account.employeeId}). Redirecting to login...`
    );
    setTimeout(() => {
      navigate("/", { replace: true });
    }, 1200);
  };

  return (
    <div className="fixed inset-0 h-dvh w-full flex items-center justify-center overflow-hidden overscroll-none touch-none bg-[#0A3940] px-4 py-2 sm:py-4">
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

      <div className="absolute inset-0 bg-[#07313A]/60 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#159A9A]/25 via-[#0B4248]/20 to-[#062D35]/70 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl mx-auto touch-auto">
        <div className="text-center mb-3 sm:mb-6">
          <div className="inline-flex items-center justify-center gap-3 sm:gap-5 px-2">
            <div className="h-12 w-14 sm:h-20 sm:w-24 rounded-xl sm:rounded-2xl bg-white/[0.09] border border-white/20 backdrop-blur-md p-1.5 sm:p-2 flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.22)] shrink-0">
              <img
                src="/logo.png?v=2"
                alt="Dr. Babu's Chest & Skin logo"
                className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]"
              />
            </div>

            <div className="hidden sm:block h-16 w-px bg-gradient-to-b from-transparent via-[#00F5D4]/60 to-transparent shrink-0" />

            <div className="text-left leading-none">
              <p className="text-base sm:text-[24px] font-bold italic tracking-[-0.01em] text-[#00F5D4] leading-tight drop-shadow-[0_1px_10px_rgba(0,245,212,0.22)]">
                Dr. Babu&apos;s
              </p>
              <h1 className="text-[26px] sm:text-[50px] font-extrabold tracking-[-0.03em] text-white leading-[1.03] drop-shadow-[0_2px_14px_rgba(0,0,0,0.25)]">
                Chest &amp; Skin
              </h1>
              <p className="text-[11.5px] sm:text-[19px] font-medium tracking-[0.045em] text-[#D4F5F2] mt-0.5 sm:mt-1">
                Allergy Specialty Clinic
              </p>
            </div>
          </div>
          <div className="w-24 sm:w-28 h-[2px] bg-gradient-to-r from-transparent via-[#00F5D4] to-transparent mx-auto mt-2.5 sm:mt-3.5" />
        </div>

        <div className="w-full max-w-[390px] mx-auto">
          <div className="rounded-2xl border border-white/25 bg-[#15545A]/65 backdrop-blur-2xl shadow-[0_25px_80px_rgba(0,0,0,0.25)] px-6 py-7 sm:px-8">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full bg-[#00F5D4]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00F5D4]">
                  Admin Password Recovery
                </p>
              </div>
              <p className="text-xs text-white/70 mt-1">
                Enter your registered email or Employee ID and set your new password.
              </p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="resetIdentifier"
                  className="block text-xs font-medium text-white/90 mb-1.5"
                >
                  Registered Email or Employee ID
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
                  />
                  <input
                    id="resetIdentifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    placeholder="babu.doc@medicore.com or DOC001"
                    className="w-full h-11 pl-10 pr-4 rounded-lg bg-white/[0.10] border border-white/25 text-white text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="newPwd"
                  className="block text-xs font-medium text-white/90 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
                  />
                  <input
                    id="newPwd"
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-white/[0.10] border border-white/25 text-white text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPwd"
                  className="block text-xs font-medium text-white/90 mb-1.5"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
                  />
                  <input
                    id="confirmPwd"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter new password"
                    className="w-full h-11 pl-10 pr-4 rounded-lg bg-white/[0.10] border border-white/25 text-white text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-red-300 text-center">{error}</p>}
              {successMessage && (
                <p className="text-xs text-[#00F5D4] text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={14} />
                  {successMessage}
                </p>
              )}

              <button
                type="submit"
                className="group w-full h-11 rounded-lg bg-[#159A9A] hover:bg-[#0D8585] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#159A9A]/15 transition-all duration-200 cursor-pointer"
              >
                Reset Password
                <ArrowRight
                  size={17}
                  className="group-hover:translate-x-1 transition-transform duration-200"
                />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-white/15 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00F5D4] hover:text-white transition-colors"
              >
                <ArrowLeft size={14} />
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-white/55 mt-4">
          © 2026 InspireZest Technologies Pvt Ltd. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
