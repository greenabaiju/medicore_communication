import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  HeartPulse,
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
    <div className="relative min-h-screen min-h-dvh flex items-center justify-center overflow-hidden bg-[#0A3940] px-5 py-8">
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

      <div className="absolute inset-0 bg-[#07313A]/60" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#159A9A]/25 via-[#0B4248]/20 to-[#062D35]/70" />

      <div className="relative z-10 w-full max-w-5xl mx-auto">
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
                    placeholder="priya.doc@medicore.com or DOC001"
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

        <p className="text-center text-[11px] text-white/55 mt-8">
          © 2026 MediCore Hospital. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
