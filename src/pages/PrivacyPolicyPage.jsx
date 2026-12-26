import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Phone, Mail, Clock } from 'lucide-react';

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F1FAF9] text-[#17343D] py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#075B5B] p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/logo.png?v=2"
                alt="Dr. Babu's Chest & Skin logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#159A9A]">
                Dr. Babu&apos;s Chest &amp; Skin — Allergy Specialty Clinic
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
                Privacy Policy &amp; WhatsApp Communication Notice
              </h1>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] text-xs font-semibold text-[#075B5B] transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Staff Portal
          </Link>
        </div>

        <div className="hospital-card p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[#35535B]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#075B5B] bg-[#E8F6F5] border border-[#BCE3E1] rounded-xl px-3.5 py-2.5">
            <ShieldCheck className="h-4 w-4 text-[#159A9A] shrink-0" />
            <span>Effective Date: December 2026 • Applicable to Clinic Website, Appointment Desk &amp; Official WhatsApp Business Channel</span>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#17343D]">1. Information We Collect</h2>
            <p>
              When you contact <strong>Dr. Babu&apos;s Chest &amp; Skin — Allergy Specialty Clinic</strong> by phone, walk-in registration, or our official WhatsApp Business number, we collect only the details necessary to schedule and coordinate your outpatient care: your name, mobile number, email address (optional), appointment preferences, and any messages or clinical documents/photos you voluntarily share with our reception desk.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#17343D]">2. How We Use WhatsApp &amp; Contact Information</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Responding to patient enquiries about doctor availability, clinic timings, and consultation booking.</li>
              <li>Sending appointment booking confirmations, rescheduling updates, and clinic visit instructions.</li>
              <li>Maintaining your outpatient visit history inside our secure clinic management portal.</li>
            </ul>
            <p>
              We do <strong>not</strong> sell, rent, or share patient contact details or WhatsApp conversations with third-party marketers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#17343D]">3. Data Security &amp; Access Control</h2>
            <p>
              Patient communication records are stored securely in Google Cloud Firestore with strict role-based authentication. Only authorized clinic staff (Dr. Babu and active reception staff) can view or reply to patient enquiries. WhatsApp message delivery is powered by the official Meta WhatsApp Business Cloud API over encrypted HTTPS connections.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#17343D]">4. Data Deletion &amp; Opt-Out Requests</h2>
            <p>
              You may opt out of WhatsApp appointment updates or request deletion of your communication records at any time by replying <strong>STOP</strong> on WhatsApp or contacting our clinic reception desk directly.
            </p>
          </section>

          <section className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-4 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-[#075B5B]">Clinic Contact Details</h3>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#159A9A]" />
              <span>Reception Desk: +91 98470 20301</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#159A9A]" />
              <span>Email: babu.doc@medicore.com</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#159A9A]" />
              <span>Hours: 09:00 AM – 05:00 PM (Mon – Sat)</span>
            </p>
          </section>
        </div>

        <p className="text-center text-xs text-[#62777D]">
          © 2026 Dr. Babu&apos;s Chest &amp; Skin — Allergy Specialty Clinic. All rights reserved.
        </p>
      </div>
    </div>
  );
}
