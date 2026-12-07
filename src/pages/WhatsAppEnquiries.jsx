import React from 'react';
import {
  Search,
  Send,
  Phone,
  Calendar,
  Stethoscope,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { WorkflowTracker } from '../components/ui/WorkflowTracker';

export function WhatsAppEnquiries() {
  return (
    <div className="space-y-5">
      {/* Page Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            WhatsApp Inbox
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Respond to patient WhatsApp messages and track appointment conversions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative sm:w-60">
            <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search patient or message..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
            />
          </div>

          <select
            defaultValue="all"
            className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
            aria-label="Filter by date"
          >
            <option value="all">All Dates</option>
            <option value="2026-12-05">Today (Dec 05)</option>
            <option value="2026-12-04">Yesterday (Dec 04)</option>
            <option value="2026-12-03">Dec 03, 2026</option>
          </select>

          <select
            defaultValue="All Statuses"
            className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
            aria-label="Filter by enquiry status"
          >
            <option value="All Statuses">All Statuses</option>
            <option value="Unread">Unread</option>
            <option value="Replied">Replied</option>
            <option value="Pending Reply">Pending Reply</option>
            <option value="Read">Read</option>
            <option value="Appointment Booked">Appointment Booked</option>
          </select>
        </div>
      </div>

      {/* Two-Column WhatsApp Interface */}
      <div className="hospital-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* Left Panel: Patient Conversation List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DCEDEC] flex flex-col max-h-[360px] lg:max-h-[680px]">
          <div className="px-4 py-3.5 border-b border-[#DCEDEC] flex items-center justify-between bg-[#F1FAF9]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
              Conversations (6)
            </span>
            <span className="text-xs text-[#159A9A] font-semibold">3 Unread</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#DCEDEC]">
            {/* Conversation 1 (Selected) */}
            <div className="p-4 text-left bg-[#E8F6F5] border-l-[3px] border-l-[#159A9A]">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    EV
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Eleanor Vance</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 234-8910</p>
                  </div>
                </div>
                <span className="text-[11px] text-[#62777D] shrink-0">09:24 AM</span>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Thank you! I have received the confirmation for 10:30 AM.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Appointment Booked" variant="enquiry" size="xs" />
                <StatusBadge status="Booked" variant="appointment" size="xs" />
              </div>
            </div>

            {/* Conversation 2 */}
            <div className="p-4 text-left hover:bg-[#F1FAF9] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    NA
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Nadia Al-Mansoor</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 663-9120</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[11px] text-[#62777D]">09:58 AM</span>
                  <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#159A9A] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                    2
                  </span>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Hi, is Dr. Rachel Thompson available tomorrow morning?
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Unread" variant="enquiry" size="xs" />
                <StatusBadge status="Pending" variant="appointment" size="xs" />
              </div>
            </div>

            {/* Conversation 3 */}
            <div className="p-4 text-left hover:bg-[#F1FAF9] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    HL
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Hannah Lindqvist</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 745-3328</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[11px] text-[#62777D]">08:47 AM</span>
                  <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#159A9A] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                    1
                  </span>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Could you share the consultation fee for dermatology patch testing?
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Pending Reply" variant="enquiry" size="xs" />
                <StatusBadge status="Not Booked" variant="appointment" size="xs" />
              </div>
            </div>

            {/* Conversation 4 */}
            <div className="p-4 text-left hover:bg-[#F1FAF9] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    SK
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Sophia Kim</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 304-7782</p>
                  </div>
                </div>
                <span className="text-[11px] text-[#62777D] shrink-0">Yesterday</span>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Great, we will bring the immunization booklet at 2:30 PM.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Replied" variant="enquiry" size="xs" />
                <StatusBadge status="Booked" variant="appointment" size="xs" />
              </div>
            </div>

            {/* Conversation 5 */}
            <div className="p-4 text-left hover:bg-[#F1FAF9] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    MS
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Marcus Sterling</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 389-1204</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[11px] text-[#62777D]">Yesterday</span>
                  <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#159A9A] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                    1
                  </span>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Please let me know if an afternoon slot opens with Dr. Mehta.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Unread" variant="enquiry" size="xs" />
                <StatusBadge status="Pending" variant="appointment" size="xs" />
              </div>
            </div>

            {/* Conversation 6 */}
            <div className="p-4 text-left hover:bg-[#F1FAF9] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                    RG
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17343D] truncate">Robert Gallagher</p>
                    <p className="text-[11px] text-[#62777D] tabular-nums">+1 (555) 891-4470</p>
                  </div>
                </div>
                <span className="text-[11px] text-[#62777D] shrink-0">Dec 03</span>
              </div>
              <p className="mt-2.5 text-xs text-[#62777D] line-clamp-1">
                Received the updated Dec 7 schedule. Thanks!
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Read" variant="enquiry" size="xs" />
                <StatusBadge status="Rescheduled" variant="appointment" size="xs" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Selected Conversation + Appointment Tracking */}
        <div className="lg:col-span-8 flex flex-col max-h-[680px]">
          {/* Conversation Header */}
          <div className="px-5 py-4 border-b border-[#DCEDEC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#075B5B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                EV
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-[#17343D]">Eleanor Vance</h2>
                  <span className="text-xs text-[#62777D]">PT-10421</span>
                </div>
                <p className="text-xs text-[#62777D] flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <Phone className="h-3 w-3 text-[#159A9A]" />
                  <span>+1 (555) 234-8910</span>
                  <span>• eleanor.vance@email.com</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                defaultValue="Appointment Booked"
                className="px-2.5 py-1.5 text-xs font-medium bg-[#F1FAF9] border border-[#DCEDEC] rounded-lg text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                aria-label="Enquiry status"
              >
                <option value="Unread">Enquiry: Unread</option>
                <option value="Replied">Enquiry: Replied</option>
                <option value="Pending Reply">Enquiry: Pending Reply</option>
                <option value="Read">Enquiry: Read</option>
                <option value="Appointment Booked">Enquiry: Appointment Booked</option>
              </select>

              <select
                defaultValue="Booked"
                className="px-2.5 py-1.5 text-xs font-medium bg-[#DDF3F2] border border-[#BCE3E1] rounded-lg text-[#075B5B] focus:outline-none focus:border-[#159A9A]"
                aria-label="Appointment status"
              >
                <option value="Booked">Appt: Booked</option>
                <option value="Pending">Appt: Pending</option>
                <option value="Not Booked">Appt: Not Booked</option>
                <option value="Cancelled">Appt: Cancelled</option>
                <option value="Rescheduled">Appt: Rescheduled</option>
              </select>
            </div>
          </div>

          {/* Appointment Status Workflow + Patient Appointment Details */}
          <div className="px-5 py-3.5 border-b border-[#DCEDEC] bg-[#F1FAF9] space-y-3">
            <WorkflowTracker channel="whatsapp" />

            <div className="rounded-xl bg-white border border-[#DCEDEC] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-semibold text-[#17343D]">
                      Cardiology Checkup
                    </p>
                    <StatusBadge status="Booked" variant="appointment" size="xs" />
                  </div>
                  <p className="text-xs text-[#62777D] flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Stethoscope className="h-3 w-3 text-[#159A9A]" />
                      Dr. Priya Nair
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3 text-[#159A9A]" />
                      2026-12-05 at 10:30 AM
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5F5EE] border border-[#C2E6D6] text-[#116445] text-xs font-medium shrink-0"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirmed
              </button>
            </div>
          </div>

          {/* Chat Messages Thread */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#F1FAF9]/60">
            <div className="flex justify-start">
              <div className="max-w-[78%] rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed bg-white border border-[#DCEDEC] text-[#17343D] shadow-[0_1px_2px_rgba(23,52,61,0.04)]">
                <p>Good morning! Can I confirm my appointment with Dr. Priya Nair today?</p>
                <p className="text-[10px] mt-1 text-right text-[#62777D]">09:10 AM</p>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed bg-[#159A9A] text-white shadow-[0_1px_2px_rgba(23,52,61,0.04)]">
                <p>
                  Good morning Ms. Vance! Yes, your Cardiology Checkup is confirmed for
                  today at 10:30 AM in Wing B, Room 204.
                </p>
                <p className="text-[10px] mt-1 text-right text-white/80">09:18 AM</p>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed bg-[#159A9A] text-white shadow-[0_1px_2px_rgba(23,52,61,0.04)]">
                <p>Please arrive 15 minutes early with your previous ECG report.</p>
                <p className="text-[10px] mt-1 text-right text-white/80">09:19 AM</p>
              </div>
            </div>

            <div className="flex justify-start">
              <div className="max-w-[78%] rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed bg-white border border-[#DCEDEC] text-[#17343D] shadow-[0_1px_2px_rgba(23,52,61,0.04)]">
                <p>Thank you! I have received the confirmation for 10:30 AM.</p>
                <p className="text-[10px] mt-1 text-right text-[#62777D]">09:24 AM</p>
              </div>
            </div>
          </div>

          {/* Message Input & Send Button */}
          <div className="p-4 border-t border-[#DCEDEC] bg-white flex items-center gap-3">
            <input
              type="text"
              placeholder="Reply to Eleanor Vance..."
              className="flex-1 min-w-0 px-4 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
            />
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors shrink-0"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
