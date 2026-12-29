import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { sendForgotPasswordEmail } from "../firebase/authService";

function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";

    return () => {
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, []);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!identifier.trim()) {
      setError("Please enter your registered email address or Employee ID.");
      return;
    }

    setSending(true);
    try {
      const result = await sendForgotPasswordEmail(identifier);
      if (!result.ok) {
        setError(result.error || "Unable to send password reset email.");
        return;
      }
      setSuccessMessage(result.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 min-h-dvh w-full flex flex-col overflow-y-auto overscroll-contain bg-[#0A3940] px-4 py-4">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="fixed inset-0 w-full h-full object-cover pointer-events-none"
      >
        <source src="/videos/bg.mp4" type="video/mp4" />
      </video>

      <div className="fixed inset-0 bg-[#07313A]/60 pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-br from-[#159A9A]/25 via-[#0B4248]/20 to-[#062D35]/70 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl mx-auto my-auto py-2">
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
                  Password Recovery
                </p>
              </div>
              <p className="text-xs text-white/70 mt-1">
                Enter your registered email or Employee ID and we&apos;ll send a secure Firebase password reset link.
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
                    className="w-full h-11 pl-10 pr-4 rounded-lg bg-white/[0.10] border border-white/25 text-white text-base sm:text-sm placeholder:text-white/50 outline-none focus:border-[#00F5D4] focus:bg-white/[0.14] transition-all duration-200"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-red-300 text-center">{error}</p>}
              {successMessage && (
                <p className="text-xs text-[#00F5D4] text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{successMessage}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="group w-full h-11 rounded-lg bg-[#159A9A] hover:bg-[#0D8585] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#159A9A]/15 transition-all duration-200 cursor-pointer"
              >
                {sending ? "Sending Reset Link..." : "Send Reset Link"}
                {!sending && (
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition-transform duration-200"
                  />
                )}
              </button>
            </form>

            <p className="text-[11px] text-white/60 text-center mt-3.5 leading-relaxed">
              Reset links are emailed to your registered work email. If your account uses an internal clinic email, contact Dr. Babu (Admin) to reset your password in Staff Management.
            </p>

            <div className="mt-4 pt-4 border-t border-white/15 text-center">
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
