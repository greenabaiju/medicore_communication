import React from 'react';
import { Building2, User, Bell, Clock, Check } from 'lucide-react';

export function SettingsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
          Settings
        </h1>
        <p className="text-sm text-[#62777D] mt-0.5">
          Manage hospital front-desk preferences and receptionist profile details.
        </p>
      </div>

      <div className="space-y-5">
        {/* Hospital Information */}
        <section className="hospital-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCEDEC]">
            <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#17343D]">Hospital Information</h2>
              <p className="text-xs text-[#62777D]">Displayed across patient communications</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Hospital Name
              </label>
              <input
                type="text"
                defaultValue="MediCore General Hospital"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Main Reception Number
              </label>
              <input
                type="text"
                defaultValue="+1 (555) 100-4200"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Front Desk Email
              </label>
              <input
                type="email"
                defaultValue="frontdesk@medicore-hospital.org"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Outpatient Hours
              </label>
              <div className="relative">
                <Clock className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  defaultValue="08:30 AM – 06:30 PM (Mon – Sat)"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Receptionist Profile */}
        <section className="hospital-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCEDEC]">
            <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#17343D]">Receptionist Account</h2>
              <p className="text-xs text-[#62777D]">Role: Receptionist • Front Desk</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                defaultValue="Sarah Jenkins"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                defaultValue="sarah.jenkins@medicore-hospital.org"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="hospital-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCEDEC]">
            <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#17343D]">Front Desk Alerts</h2>
              <p className="text-xs text-[#62777D]">
                Choose which notifications appear in your workspace
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#DCEDEC]">
            <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#17343D]">
                  Missed Call Follow-up Alerts
                </p>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Highlight missed calls that require reception callback
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 rounded accent-[#159A9A]"
              />
            </label>

            <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#17343D]">
                  New WhatsApp Enquiry Notifications
                </p>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Show unread badges when patients message the reception inbox
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 rounded accent-[#159A9A]"
              />
            </label>

            <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#17343D]">
                  Upcoming Appointment Reminders
                </p>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Display reminders 30 minutes before scheduled consultations
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 rounded accent-[#159A9A]"
              />
            </label>

            <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#17343D]">
                  End-of-Day Summary Report
                </p>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Prepare daily appointment and call counts at 6:00 PM
                </p>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-[#159A9A]"
              />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors"
          >
            <Check className="h-4 w-4" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
