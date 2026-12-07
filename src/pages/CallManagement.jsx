import React from 'react';
import {
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Search,
  Eye,
  User,
  Clock,
  Calendar,
  FileText,
  Stethoscope,
  Check,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { WorkflowTracker } from '../components/ui/WorkflowTracker';

export function CallManagement() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Call Management
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Track incoming &amp; outgoing patient calls, follow-ups, and appointment conversion status.
          </p>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Calls"
          value="128"
          subtitle="Logged across reception desk"
          icon={PhoneCall}
          accent="teal"
        />
        <StatCard
          label="Answered Calls"
          value="78"
          subtitle="Completed patient enquiries"
          icon={PhoneIncoming}
          accent="green"
        />
        <StatCard
          label="Missed Calls"
          value="12"
          subtitle="Needs callback follow-up"
          icon={PhoneMissed}
          accent="red"
        />
        <StatCard
          label="Outgoing Calls"
          value="24"
          subtitle="Reminders & callbacks"
          icon={PhoneOutgoing}
          accent="blue"
        />
      </div>

      {/* Filters & Call Log Table */}
      <div className="hospital-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Type Tabs */}
          <div className="inline-flex items-center p-1 bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl self-start">
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#159A9A] text-white shadow-xs"
            >
              All Calls
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#62777D] hover:text-[#075B5B]"
            >
              Incoming
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#62777D] hover:text-[#075B5B]"
            >
              Outgoing
            </button>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-2xl lg:justify-end">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search patient name or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
              />
            </div>

            <select
              defaultValue="all"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by date"
            >
              <option value="all">All Dates</option>
              <option value="2026-12-05">Today (Dec 05, 2026)</option>
              <option value="2026-12-04">Yesterday (Dec 04, 2026)</option>
              <option value="2026-12-03">Dec 03, 2026</option>
            </select>

            <select
              defaultValue="All Statuses"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by call status"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Answered">Answered</option>
              <option value="Missed">Missed</option>
              <option value="Outgoing">Outgoing</option>
              <option value="Busy">Busy</option>
              <option value="Follow-up Required">Follow-up Required</option>
            </select>
          </div>
        </div>

        {/* Call Records Table */}
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Call Type</th>
                <th className="py-3 px-4">Call Date &amp; Time</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Call Status</th>
                <th className="py-3 px-4">Appointment Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {/* Row 1 (Selected) */}
              <tr className="bg-[#E8F6F5]/75">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      EV
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Eleanor Vance</p>
                      <p className="text-xs text-[#62777D]">PT-10421</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 234-8910</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                    Incoming
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-05</p>
                  <p className="text-[#62777D] text-xs">09:15 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">04m 18s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Answered" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Booked" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      MS
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Marcus Sterling</p>
                      <p className="text-xs text-[#62777D]">PT-10422</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 389-1204</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                    Incoming
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-05</p>
                  <p className="text-[#62777D] text-xs">09:42 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">00m 00s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Missed" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Pending" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      AP
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Aisha Patel</p>
                      <p className="text-xs text-[#62777D]">PT-10423</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 472-6531</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneOutgoing className="h-3.5 w-3.5 text-[#159A9A]" />
                    Outgoing
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-05</p>
                  <p className="text-[#62777D] text-xs">10:05 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">03m 05s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Outgoing" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Booked" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      DM
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">David Morales</p>
                      <p className="text-xs text-[#62777D]">PT-10424</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 618-9043</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                    Incoming
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-05</p>
                  <p className="text-[#62777D] text-xs">10:28 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">05m 40s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Follow-up Required" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Pending" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 5 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      HL
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Hannah Lindqvist</p>
                      <p className="text-xs text-[#62777D]">PT-10425</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 745-3328</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneOutgoing className="h-3.5 w-3.5 text-[#159A9A]" />
                    Outgoing
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-05</p>
                  <p className="text-[#62777D] text-xs">11:02 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">00m 22s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Busy" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Not Booked" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 6 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      RG
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Robert Gallagher</p>
                      <p className="text-xs text-[#62777D]">PT-10426</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 891-4470</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                    Incoming
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-04</p>
                  <p className="text-[#62777D] text-xs">03:18 PM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">06m 12s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Answered" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Rescheduled" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>

              {/* Row 7 */}
              <tr className="hover:bg-[#F1FAF9] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                      LH
                    </div>
                    <div>
                      <p className="font-medium text-[#17343D]">Liam Henderson</p>
                      <p className="text-xs text-[#62777D]">PT-10428</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">+1 (555) 529-1865</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17343D]">
                    <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                    Incoming
                  </span>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <p className="text-[#17343D] text-xs font-medium">2026-12-04</p>
                  <p className="text-[#62777D] text-xs">11:10 AM</p>
                </td>
                <td className="py-3.5 px-4 text-[#62777D] font-mono text-xs whitespace-nowrap">03m 31s</td>
                <td className="py-3.5 px-4"><StatusBadge status="Answered" variant="call" /></td>
                <td className="py-3.5 px-4"><StatusBadge status="Cancelled" variant="appointment" /></td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button type="button" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors">
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Call Details Preview Panel */}
      <section className="hospital-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DCEDEC]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-bold flex items-center justify-center shrink-0">
              EV
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[15px] font-semibold text-[#17343D]">
                  Call Details — Eleanor Vance
                </h2>
                <span className="text-xs font-semibold text-[#075B5B] bg-[#DDF3F2] px-2.5 py-0.5 rounded-full">
                  CALL-301
                </span>
                <StatusBadge status="Answered" variant="call" size="xs" />
              </div>
              <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">
                +1 (555) 234-8910 • 2026-12-05 at 09:15 AM
              </p>
            </div>
          </div>

          <StatusBadge status="Booked" variant="appointment" />
        </div>

        <WorkflowTracker channel="call" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Patient Details */}
          <div className="rounded-xl border border-[#DCEDEC] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
              <User className="h-3.5 w-3.5 text-[#159A9A]" />
              Patient Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Patient ID</p>
                <p className="font-medium text-[#17343D]">PT-10421</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Phone</p>
                <p className="font-medium text-[#17343D] tabular-nums">+1 (555) 234-8910</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Email</p>
                <p className="font-medium text-[#17343D] truncate">eleanor.vance@email.com</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Age / Gender</p>
                <p className="font-medium text-[#17343D]">42 yrs • Female</p>
              </div>
            </div>
          </div>

          {/* Call & Appointment Info */}
          <div className="rounded-xl border border-[#DCEDEC] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
              <Clock className="h-3.5 w-3.5 text-[#159A9A]" />
              Call &amp; Appointment Info
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Duration</p>
                <p className="font-medium text-[#17343D] tabular-nums">04m 18s</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Handled By</p>
                <p className="font-medium text-[#17343D]">Sarah Jenkins</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Doctor</p>
                <p className="font-medium text-[#17343D] flex items-center gap-1 mt-0.5 truncate">
                  <Stethoscope className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                  <span className="truncate">Dr. Priya Nair</span>
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#62777D]">Booked Slot</p>
                <p className="font-medium text-[#17343D] flex items-center gap-1 mt-0.5 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                  10:30 AM
                </p>
              </div>
            </div>
          </div>

          {/* Enquiry Notes */}
          <div className="rounded-xl border border-[#DCEDEC] p-4 space-y-3 flex flex-col">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
              <FileText className="h-3.5 w-3.5 text-[#159A9A]" />
              Enquiry Notes
            </div>
            <textarea
              rows={3}
              defaultValue="Requested routine cardiology checkup with Dr. Priya Nair. Confirmed morning slot and shared pre-visit fasting instructions."
              className="w-full flex-1 p-3 text-xs leading-relaxed bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] resize-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors"
              >
                <Check className="h-3.5 w-3.5" />
                Save Notes
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
