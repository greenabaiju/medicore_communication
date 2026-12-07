import React from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  Plus,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

export function Appointments() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Appointments
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Book, confirm, reschedule, and manage outpatient consultations.
          </p>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          Book Appointment
        </button>
      </div>

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Total Appointments" value="12" icon={CalendarCheck2} accent="teal" />
        <StatCard label="Confirmed" value="5" icon={CheckCircle2} accent="green" />
        <StatCard label="Pending" value="4" icon={Clock} accent="orange" />
        <StatCard label="Cancelled" value="1" icon={XCircle} accent="red" />
        <StatCard label="Rescheduled" value="2" icon={RefreshCw} accent="blue" />
      </div>

      {/* Appointments Table Card */}
      <div className="hospital-card p-5 space-y-4">
        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search patient, phone, doctor, or type..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              defaultValue="All Statuses"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
              aria-label="Filter by status"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Rescheduled">Rescheduled</option>
            </select>

            <select
              defaultValue="All Doctors"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
              aria-label="Filter by doctor"
            >
              <option value="All Doctors">All Doctors</option>
              <option value="Dr. Priya Nair">Dr. Priya Nair</option>
              <option value="Dr. Arjun Mehta">Dr. Arjun Mehta</option>
              <option value="Dr. Rachel Thompson">Dr. Rachel Thompson</option>
              <option value="Dr. Daniel Okafor">Dr. Daniel Okafor</option>
              <option value="Dr. Kavitha Rao">Dr. Kavitha Rao</option>
              <option value="Dr. Michael Chen">Dr. Michael Chen</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Appointment Date</th>
                <th className="py-3 px-4">Appointment Time</th>
                <th className="py-3 px-4">Doctor</th>
                <th className="py-3 px-4">Appointment Type</th>
                <th className="py-3 px-4">Appointment Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {/* Row 1 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Eleanor Vance</p>
                  <p className="text-xs text-[#62777D]">PT-10421</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 234-8910</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-05</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    10:30 AM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Priya Nair</p>
                  <p className="text-xs text-[#62777D]">Cardiology</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Cardiology Checkup</td>
                <td className="py-3.5 px-4"><StatusBadge status="Confirmed" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-[#A83838] text-xs font-medium transition-colors">
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Aisha Patel</p>
                  <p className="text-xs text-[#62777D]">PT-10423</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 472-6531</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-05</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    11:30 AM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Rachel Thompson</p>
                  <p className="text-xs text-[#62777D]">Internal Medicine</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Annual Health Screening</td>
                <td className="py-3.5 px-4"><StatusBadge status="Confirmed" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-[#A83838] text-xs font-medium transition-colors">
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Nadia Al-Mansoor</p>
                  <p className="text-xs text-[#62777D]">PT-10429</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 663-9120</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-06</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    10:00 AM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Rachel Thompson</p>
                  <p className="text-xs text-[#62777D]">Internal Medicine</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">General Consultation</td>
                <td className="py-3.5 px-4"><StatusBadge status="Pending" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#C2E6D6] bg-[#E5F5EE] hover:bg-[#D2EEDF] text-[#116445] text-xs font-medium transition-colors">
                      Confirm
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-[#A83838] text-xs font-medium transition-colors">
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Marcus Sterling</p>
                  <p className="text-xs text-[#62777D]">PT-10422</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 389-1204</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-06</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    02:00 PM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Arjun Mehta</p>
                  <p className="text-xs text-[#62777D]">Orthopedics</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Orthopedic Evaluation</td>
                <td className="py-3.5 px-4"><StatusBadge status="Pending" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#C2E6D6] bg-[#E5F5EE] hover:bg-[#D2EEDF] text-[#116445] text-xs font-medium transition-colors">
                      Confirm
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-[#A83838] text-xs font-medium transition-colors">
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 5 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Robert Gallagher</p>
                  <p className="text-xs text-[#62777D]">PT-10426</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 891-4470</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-07</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    09:30 AM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Priya Nair</p>
                  <p className="text-xs text-[#62777D]">Cardiology</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Diagnostic Review</td>
                <td className="py-3.5 px-4"><StatusBadge status="Rescheduled" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#C2E6D6] bg-[#E5F5EE] hover:bg-[#D2EEDF] text-[#116445] text-xs font-medium transition-colors">
                      Confirm
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-[#A83838] text-xs font-medium transition-colors">
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 6 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Liam Henderson</p>
                  <p className="text-xs text-[#62777D]">PT-10428</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 529-1865</td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">2026-12-05</td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-[#075B5B] text-xs font-semibold">
                    04:00 PM
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Arjun Mehta</p>
                  <p className="text-xs text-[#62777D]">Orthopedics</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Orthopedic Evaluation</td>
                <td className="py-3.5 px-4"><StatusBadge status="Cancelled" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#C2E6D6] bg-[#E5F5EE] hover:bg-[#D2EEDF] text-[#116445] text-xs font-medium transition-colors">
                      Confirm
                    </button>
                    <button type="button" className="px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-[#17343D] text-xs font-medium transition-colors">
                      Reschedule
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* New Appointment Form */}
      <section className="hospital-card p-6 space-y-4">
        <div className="pb-4 border-b border-[#DCEDEC]">
          <h2 className="text-[15px] font-semibold text-[#17343D]">
            New Appointment Form
          </h2>
          <p className="text-xs text-[#62777D] mt-0.5">
            Schedule a patient consultation with an available doctor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Patient
            </label>
            <select
              defaultValue="PT-10421"
              className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            >
              <option value="PT-10421">Eleanor Vance (PT-10421)</option>
              <option value="PT-10422">Marcus Sterling (PT-10422)</option>
              <option value="PT-10423">Aisha Patel (PT-10423)</option>
              <option value="PT-10424">David Morales (PT-10424)</option>
              <option value="PT-10425">Hannah Lindqvist (PT-10425)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Doctor
            </label>
            <select
              defaultValue="Dr. Priya Nair"
              className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            >
              <option value="Dr. Priya Nair">Dr. Priya Nair</option>
              <option value="Dr. Arjun Mehta">Dr. Arjun Mehta</option>
              <option value="Dr. Rachel Thompson">Dr. Rachel Thompson</option>
              <option value="Dr. Daniel Okafor">Dr. Daniel Okafor</option>
              <option value="Dr. Kavitha Rao">Dr. Kavitha Rao</option>
              <option value="Dr. Michael Chen">Dr. Michael Chen</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Appointment Type
            </label>
            <select
              defaultValue="General Consultation"
              className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            >
              <option value="General Consultation">General Consultation</option>
              <option value="Follow-up Visit">Follow-up Visit</option>
              <option value="Cardiology Checkup">Cardiology Checkup</option>
              <option value="Diagnostic Review">Diagnostic Review</option>
              <option value="Pediatric Checkup">Pediatric Checkup</option>
              <option value="Orthopedic Evaluation">Orthopedic Evaluation</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Date
            </label>
            <input
              type="date"
              defaultValue="2026-12-06"
              className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Time Slot
            </label>
            <select
              defaultValue="10:30 AM"
              className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            >
              <option value="09:00 AM">09:00 AM</option>
              <option value="10:00 AM">10:00 AM</option>
              <option value="10:30 AM">10:30 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="02:00 PM">02:00 PM</option>
              <option value="03:30 PM">03:30 PM</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9]"
          >
            Reset
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors"
          >
            Confirm Booking
          </button>
        </div>
      </section>
    </div>
  );
}
