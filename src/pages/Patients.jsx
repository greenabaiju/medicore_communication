import React from 'react';
import {
  Search,
  Eye,
  PhoneCall,
  MessageSquare,
  CalendarCheck2,
  Mail,
  Phone,
  MapPin,
  Stethoscope,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';

export function Patients() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Patient Management
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Directory of registered hospital patients with call, WhatsApp, and appointment history.
          </p>
        </div>

        <div className="relative sm:w-80">
          <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, ID, phone, or email..."
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
          />
        </div>
      </div>

      {/* Patient Directory Table */}
      <div className="hospital-card p-5">
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Patient ID</th>
                <th className="py-3 px-4">Last Visit</th>
                <th className="py-3 px-4">Total Appointments</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {/* Row 1 (Selected) */}
              <tr className="bg-[#E8F6F5]/75">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      EV
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">Eleanor Vance</p>
                      <p className="text-xs text-[#62777D]">42 yrs • Female • O+</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 234-8910</td>
                <td className="py-3.5 px-4 text-[#62777D]">eleanor.vance@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10421
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-02</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    6 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      MS
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">Marcus Sterling</p>
                      <p className="text-xs text-[#62777D]">56 yrs • Male • A+</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 389-1204</td>
                <td className="py-3.5 px-4 text-[#62777D]">m.sterling@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10422
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-11-28</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    9 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      AP
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">Aisha Patel</p>
                      <p className="text-xs text-[#62777D]">31 yrs • Female • B+</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 472-6531</td>
                <td className="py-3.5 px-4 text-[#62777D]">aisha.patel@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10423
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-04</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    4 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      DM
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">David Morales</p>
                      <p className="text-xs text-[#62777D]">38 yrs • Male • AB+</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 618-9043</td>
                <td className="py-3.5 px-4 text-[#62777D]">david.morales@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10424
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-11-19</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    3 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>

              {/* Row 5 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      HL
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">Hannah Lindqvist</p>
                      <p className="text-xs text-[#62777D]">29 yrs • Female • O-</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 745-3328</td>
                <td className="py-3.5 px-4 text-[#62777D]">hannah.lindqvist@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10425
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-01</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    5 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>

              {/* Row 6 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      RG
                    </div>
                    <div>
                      <p className="font-semibold text-[#17343D]">Robert Gallagher</p>
                      <p className="text-xs text-[#62777D]">64 yrs • Male • A-</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 891-4470</td>
                <td className="py-3.5 px-4 text-[#62777D]">r.gallagher@email.com</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                    PT-10426
                  </span>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-11-25</td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
                    11 visits
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Profile & History Preview Card */}
      <section className="hospital-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#DCEDEC]">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#075B5B] text-white font-bold text-base flex items-center justify-center shrink-0">
              EV
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#17343D]">
                  Patient Profile — Eleanor Vance
                </h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B]">
                  PT-10421
                </span>
              </div>
              <p className="text-xs text-[#62777D] mt-0.5">
                42 yrs • Female • Blood Group O+
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs min-w-0">
            <span className="flex items-center gap-1.5 text-[#17343D] tabular-nums min-w-0">
              <Phone className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
              <span className="truncate">+1 (555) 234-8910</span>
            </span>
            <span className="flex items-center gap-1.5 text-[#17343D] min-w-0">
              <Mail className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
              <span className="truncate">eleanor.vance@email.com</span>
            </span>
            <span className="flex items-center gap-1.5 text-[#17343D] min-w-0">
              <Stethoscope className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
              <span className="truncate">Dr. Priya Nair</span>
            </span>
            <span className="flex items-center gap-1.5 text-[#17343D] min-w-0">
              <MapPin className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
              <span className="truncate">412 Oakridge Ave, Suite 4B</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Call History */}
          <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                <PhoneCall className="h-3.5 w-3.5 text-[#159A9A]" />
                Call History
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[10.5px] font-semibold tabular-nums">
                1
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#17343D]">Incoming • 2026-12-05</span>
                <span className="font-mono text-[#62777D]">04m 18s</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Answered" variant="call" size="xs" />
                <StatusBadge status="Booked" variant="appointment" size="xs" />
              </div>
              <p className="text-xs text-[#62777D] leading-relaxed">
                Requested routine cardiology checkup with Dr. Priya Nair. Confirmed morning slot and shared pre-visit fasting instructions.
              </p>
            </div>
          </div>

          {/* WhatsApp History */}
          <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                <MessageSquare className="h-3.5 w-3.5 text-[#159A9A]" />
                WhatsApp History
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[10.5px] font-semibold tabular-nums">
                1
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white space-y-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <StatusBadge status="Appointment Booked" variant="enquiry" size="xs" />
                <StatusBadge status="Booked" variant="appointment" size="xs" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs p-2 rounded-lg bg-[#DDF3F2] text-[#17343D]">
                  <p className="text-[10px] text-[#62777D] mb-0.5">Receptionist • 09:19 AM</p>
                  <p>Please arrive 15 minutes early with your previous ECG report.</p>
                </div>
                <div className="text-xs p-2 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-[#17343D]">
                  <p className="text-[10px] text-[#62777D] mb-0.5">Eleanor Vance • 09:24 AM</p>
                  <p>Thank you! I have received the confirmation for 10:30 AM.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Appointment History */}
          <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                <CalendarCheck2 className="h-3.5 w-3.5 text-[#159A9A]" />
                Appointment History
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[10.5px] font-semibold tabular-nums">
                2
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#17343D]">Cardiology Checkup</p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5">Dr. Priya Nair</p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1 tabular-nums">
                  2026-12-05 • 10:30 AM
                </p>
              </div>
              <StatusBadge status="Confirmed" variant="appointment" size="xs" />
            </div>

            <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#17343D]">Follow-up Visit</p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5">Dr. Priya Nair</p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1 tabular-nums">
                  2026-12-09 • 01:00 PM
                </p>
              </div>
              <StatusBadge status="Confirmed" variant="appointment" size="xs" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
