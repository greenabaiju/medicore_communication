import React from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  PhoneMissed,
  MessageSquare,
  CalendarCheck2,
  Clock,
  Calendar,
  Activity,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  PhoneOutgoing,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

const CALL_CHART_DATA = [
  { name: 'Answered', value: 78 },
  { name: 'Outgoing', value: 24 },
  { name: 'Missed', value: 12 },
  { name: 'Follow-up Required', value: 9 },
  { name: 'Busy', value: 5 },
];

export function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <section className="hospital-card p-6 bg-[#E8F6F5]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white border border-[#DCEDEC] text-[11.5px] font-semibold text-[#075B5B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#159A9A]" />
              Good Morning
            </span>

            <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D] pt-1">
              Welcome Back, Sarah Jenkins
            </h1>

            <p className="text-sm text-[#62777D]">
              Manage patient calls, WhatsApp enquiries and appointments.
            </p>
          </div>

          <div className="bg-white border border-[#DCEDEC] rounded-xl px-4 py-3 self-start sm:self-center shrink-0">
            <p className="flex items-center gap-2 text-lg font-bold text-[#075B5B] tabular-nums">
              <Clock size={16} className="text-[#159A9A]" /> 09:30 AM
            </p>
            <p className="text-xs text-[#62777D] mt-1">
              Saturday, December 5, 2026
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Calls"
          value="128"
          subtitle="78 answered • 24 outgoing today"
          icon={PhoneCall}
          accent="teal"
        />

        <StatCard
          label="Missed Calls"
          value="12"
          subtitle="9 require follow-up"
          icon={PhoneMissed}
          accent="red"
        />

        <StatCard
          label="New Enquiries"
          value="34"
          subtitle="WhatsApp messages today"
          icon={MessageSquare}
          accent="blue"
        />

        <StatCard
          label="Appointments"
          value="46"
          subtitle="36 confirmed • 5 pending"
          icon={CalendarCheck2}
          accent="green"
        />
      </section>

      {/* Overview Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Call Overview */}
        <div className="hospital-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
                <PhoneCall size={16} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                  Call Overview
                </h2>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Today&apos;s call distribution
                </p>
              </div>
            </div>
            <Link
              to="/calls"
              className="text-xs font-semibold text-[#159A9A] hover:text-[#075B5B] shrink-0"
            >
              View Calls <ArrowUpRight size={13} className="inline" />
            </Link>
          </div>

          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={CALL_CHART_DATA}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={2.5}
                  strokeWidth={0}
                  isAnimationActive={false}
                >
                  <Cell fill="#075B5B" />
                  <Cell fill="#159A9A" />
                  <Cell fill="#4BB5B4" />
                  <Cell fill="#8CD3D2" />
                  <Cell fill="#C9E9E8" />
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DCEDEC',
                    fontSize: '12px',
                    color: '#17343D',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <h3 className="text-2xl font-bold text-[#17343D] tabular-nums leading-none">
                128
              </h3>
              <p className="text-[11px] font-medium text-[#62777D] mt-1">
                Total Calls
              </p>
            </div>
          </div>

          <div className="mt-3 divide-y divide-[#DCEDEC]">
            <div className="flex items-center justify-between text-xs py-2.5">
              <span className="flex items-center gap-2 text-[#17343D] font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#075B5B] shrink-0" />
                Answered
              </span>
              <span className="font-semibold text-[#075B5B] tabular-nums">78</span>
            </div>

            <div className="flex items-center justify-between text-xs py-2.5">
              <span className="flex items-center gap-2 text-[#17343D] font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#159A9A] shrink-0" />
                Outgoing
              </span>
              <span className="font-semibold text-[#075B5B] tabular-nums">24</span>
            </div>

            <div className="flex items-center justify-between text-xs py-2.5">
              <span className="flex items-center gap-2 text-[#17343D] font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#4BB5B4] shrink-0" />
                Missed
              </span>
              <span className="font-semibold text-[#075B5B] tabular-nums">12</span>
            </div>

            <div className="flex items-center justify-between text-xs py-2.5">
              <span className="flex items-center gap-2 text-[#17343D] font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#8CD3D2] shrink-0" />
                Follow-up Required
              </span>
              <span className="font-semibold text-[#075B5B] tabular-nums">9</span>
            </div>

            <div className="flex items-center justify-between text-xs py-2.5">
              <span className="flex items-center gap-2 text-[#17343D] font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C9E9E8] shrink-0" />
                Busy
              </span>
              <span className="font-semibold text-[#075B5B] tabular-nums">5</span>
            </div>
          </div>
        </div>

        {/* Calendar */}
        <div className="hospital-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
                <Calendar size={16} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                  Calendar
                </h2>
                <p className="text-xs text-[#62777D] mt-0.5">December 2026</p>
              </div>
            </div>
            <Link
              to="/calendar"
              className="text-xs font-semibold text-[#159A9A] hover:text-[#075B5B] shrink-0"
            >
              Full Calendar <ArrowUpRight size={13} className="inline" />
            </Link>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center tabular-nums flex-1 content-start">
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Su</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Mo</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Tu</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">We</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Th</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Fr</span>
            <span className="text-[11px] font-semibold text-[#62777D] py-1">Sa</span>

            <span />
            <span />
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">1</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">2</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">3</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">4</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-semibold bg-[#159A9A] text-white">5</div>

            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium bg-[#DDF3F2] text-[#075B5B]">6</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium bg-[#DDF3F2] text-[#075B5B]">7</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium bg-[#DDF3F2] text-[#075B5B]">8</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium bg-[#DDF3F2] text-[#075B5B]">9</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium bg-[#DDF3F2] text-[#075B5B]">10</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">11</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">12</div>

            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">13</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">14</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">15</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">16</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">17</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">18</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">19</div>

            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">20</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">21</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">22</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">23</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">24</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">25</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">26</div>

            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">27</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">28</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">29</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">30</div>
            <div className="h-9 flex items-center justify-center rounded-lg text-xs font-medium text-[#17343D]">31</div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#075B5B]">
                December 5, 2026
              </p>
              <p className="text-[11.5px] text-[#62777D] mt-0.5">
                4 appointments scheduled
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[11px] font-semibold">
              Today
            </span>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="hospital-card p-6 flex flex-col">
          <div className="flex items-center gap-3 pb-4 mb-4 border-b border-[#DCEDEC]">
            <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
              <Activity size={16} />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                Recent Activity
              </h2>
              <p className="text-xs text-[#62777D] mt-0.5">
                Latest front-desk updates
              </p>
            </div>
          </div>

          <div className="space-y-4 flex-1">
            <div className="flex items-start gap-3">
              <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                <CheckCircle2 size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17343D] leading-snug">
                  Appointment confirmed for Eleanor Vance
                </p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                  Dr. Priya Nair • Cardiology Checkup at 10:30 AM
                </p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                  12 mins ago
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                <MessageSquare size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17343D] leading-snug">
                  New WhatsApp enquiry from Nadia Al-Mansoor
                </p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                  Requested tomorrow morning slot with Dr. Rachel Thompson
                </p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                  24 mins ago
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                <PhoneMissed size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17343D] leading-snug">
                  Missed call from Marcus Sterling
                </p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                  Marked Follow-up Required • Orthopedic Evaluation pending
                </p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                  38 mins ago
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                <PhoneOutgoing size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17343D] leading-snug">
                  Outgoing reminder call to Aisha Patel
                </p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                  Duration 03m 05s • Annual Health Screening confirmed
                </p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                  1 hr ago
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                <RefreshCw size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#17343D] leading-snug">
                  Robert Gallagher rescheduled ECG review
                </p>
                <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                  Moved to Dec 07, 09:30 AM with Dr. Priya Nair
                </p>
                <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                  2 hrs ago
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Appointments */}
      <section className="hospital-card p-6">
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#DCEDEC]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
              <CalendarCheck2 size={16} />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                Upcoming Appointments
              </h2>
              <p className="text-xs text-[#62777D] mt-0.5">
                Next scheduled consultations
              </p>
            </div>
          </div>

          <Link
            to="/appointments"
            className="text-xs font-semibold text-[#159A9A] hover:text-[#075B5B] shrink-0"
          >
            View All <ArrowUpRight size={13} className="inline" />
          </Link>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-sm text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Doctor</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DCEDEC]">
              <tr className="hover:bg-[#F1FAF9]/75 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#17343D]">Eleanor Vance</p>
                  <p className="text-xs text-[#62777D] tabular-nums">+1 (555) 234-8910</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                    10:30 AM
                  </span>
                  <span className="ml-2 text-xs text-[#62777D]">2026-12-05</span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Priya Nair</p>
                  <p className="text-xs text-[#62777D]">Cardiology</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Cardiology Checkup</td>
                <td className="py-3.5 px-4 text-right">
                  <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]/75 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#17343D]">Aisha Patel</p>
                  <p className="text-xs text-[#62777D] tabular-nums">+1 (555) 472-6531</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                    11:30 AM
                  </span>
                  <span className="ml-2 text-xs text-[#62777D]">2026-12-05</span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Rachel Thompson</p>
                  <p className="text-xs text-[#62777D]">Internal Medicine</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Annual Health Screening</td>
                <td className="py-3.5 px-4 text-right">
                  <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]/75 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#17343D]">Sophia Kim</p>
                  <p className="text-xs text-[#62777D] tabular-nums">+1 (555) 304-7782</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                    02:30 PM
                  </span>
                  <span className="ml-2 text-xs text-[#62777D]">2026-12-05</span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Daniel Okafor</p>
                  <p className="text-xs text-[#62777D]">Pediatrics</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Pediatric Checkup</td>
                <td className="py-3.5 px-4 text-right">
                  <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]/75 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#17343D]">Nadia Al-Mansoor</p>
                  <p className="text-xs text-[#62777D] tabular-nums">+1 (555) 663-9120</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                    10:00 AM
                  </span>
                  <span className="ml-2 text-xs text-[#62777D]">2026-12-06</span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Rachel Thompson</p>
                  <p className="text-xs text-[#62777D]">Internal Medicine</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">General Consultation</td>
                <td className="py-3.5 px-4 text-right">
                  <StatusBadge status="Pending" variant="appointment" size="xs" />
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]/75 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#17343D]">Marcus Sterling</p>
                  <p className="text-xs text-[#62777D] tabular-nums">+1 (555) 389-1204</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                    02:00 PM
                  </span>
                  <span className="ml-2 text-xs text-[#62777D]">2026-12-06</span>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-[#17343D]">Dr. Arjun Mehta</p>
                  <p className="text-xs text-[#62777D]">Orthopedics</p>
                </td>
                <td className="py-3.5 px-4 text-[#17343D]">Orthopedic Evaluation</td>
                <td className="py-3.5 px-4 text-right">
                  <StatusBadge status="Pending" variant="appointment" size="xs" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* WhatsApp Enquiries */}
      <section className="hospital-card p-6">
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#DCEDEC]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
              <MessageSquare size={16} />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                WhatsApp Inbox
              </h2>
              <p className="text-xs text-[#62777D] mt-0.5">
                Recent patient enquiries
              </p>
            </div>
          </div>

          <Link
            to="/whatsapp"
            className="text-xs font-semibold text-[#159A9A] hover:text-[#075B5B] shrink-0"
          >
            Open Inbox <ArrowUpRight size={13} className="inline" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#DCEDEC] rounded-xl p-4 bg-[#F1FAF9]/50 hover:bg-[#E8F6F5]/75 hover:border-[#BCE3E1] transition-colors">
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#17343D] truncate">Eleanor Vance</p>
                <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">+1 (555) 234-8910</p>
              </div>
              <span className="text-xs text-[#62777D] shrink-0 tabular-nums">09:24 AM</span>
            </div>
            <p className="text-xs text-[#62777D] mt-3 line-clamp-2 leading-relaxed">
              Thank you! I have received the confirmation for 10:30 AM.
            </p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <StatusBadge status="Appointment Booked" variant="enquiry" size="xs" />
              <StatusBadge status="Booked" variant="appointment" size="xs" />
            </div>
          </div>

          <div className="border border-[#DCEDEC] rounded-xl p-4 bg-[#F1FAF9]/50 hover:bg-[#E8F6F5]/75 hover:border-[#BCE3E1] transition-colors">
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#17343D] truncate">Nadia Al-Mansoor</p>
                <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">+1 (555) 663-9120</p>
              </div>
              <span className="text-xs text-[#62777D] shrink-0 tabular-nums">09:58 AM</span>
            </div>
            <p className="text-xs text-[#62777D] mt-3 line-clamp-2 leading-relaxed">
              Hi, is Dr. Rachel Thompson available tomorrow morning?
            </p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <StatusBadge status="Unread" variant="enquiry" size="xs" />
              <StatusBadge status="Pending" variant="appointment" size="xs" />
            </div>
          </div>

          <div className="border border-[#DCEDEC] rounded-xl p-4 bg-[#F1FAF9]/50 hover:bg-[#E8F6F5]/75 hover:border-[#BCE3E1] transition-colors">
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#17343D] truncate">Hannah Lindqvist</p>
                <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">+1 (555) 745-3328</p>
              </div>
              <span className="text-xs text-[#62777D] shrink-0 tabular-nums">08:47 AM</span>
            </div>
            <p className="text-xs text-[#62777D] mt-3 line-clamp-2 leading-relaxed">
              Could you share the consultation fee for dermatology patch testing?
            </p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <StatusBadge status="Pending Reply" variant="enquiry" size="xs" />
              <StatusBadge status="Not Booked" variant="appointment" size="xs" />
            </div>
          </div>

          <div className="border border-[#DCEDEC] rounded-xl p-4 bg-[#F1FAF9]/50 hover:bg-[#E8F6F5]/75 hover:border-[#BCE3E1] transition-colors">
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#17343D] truncate">Sophia Kim</p>
                <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">+1 (555) 304-7782</p>
              </div>
              <span className="text-xs text-[#62777D] shrink-0 tabular-nums">Yesterday</span>
            </div>
            <p className="text-xs text-[#62777D] mt-3 line-clamp-2 leading-relaxed">
              Great, we will bring the immunization booklet at 2:30 PM.
            </p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <StatusBadge status="Replied" variant="enquiry" size="xs" />
              <StatusBadge status="Booked" variant="appointment" size="xs" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
