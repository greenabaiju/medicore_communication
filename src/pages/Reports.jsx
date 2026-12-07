import React from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  FileSpreadsheet,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { StatCard } from '../components/ui/StatCard';

const REPORT_CHART_DATA = [
  { label: 'Nov 29', confirmed: 29, pending: 4, cancelled: 3 },
  { label: 'Nov 30', confirmed: 33, pending: 4, cancelled: 2 },
  { label: 'Dec 01', confirmed: 35, pending: 5, cancelled: 3 },
  { label: 'Dec 02', confirmed: 31, pending: 4, cancelled: 4 },
  { label: 'Dec 03', confirmed: 38, pending: 6, cancelled: 2 },
  { label: 'Dec 04', confirmed: 34, pending: 5, cancelled: 3 },
  { label: 'Dec 05', confirmed: 36, pending: 5, cancelled: 2 },
];

export function Reports() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Reports
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Date-wise appointment summaries and status performance overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-[#DCEDEC] rounded-xl px-3 py-2">
            <Calendar className="h-4 w-4 text-[#075B5B]" />
            <select
              defaultValue="7d"
              className="text-sm bg-transparent text-[#17343D] font-medium focus:outline-none"
              aria-label="Select date range"
            >
              <option value="7d">Last 7 Days</option>
              <option value="5d">Last 5 Days</option>
              <option value="3d">Last 3 Days</option>
            </select>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Appointments"
          value="304"
          subtitle="Across selected 7-day range"
          icon={CalendarCheck2}
          accent="teal"
        />
        <StatCard
          label="Confirmed Appointments"
          value="236"
          subtitle="78% confirmation rate"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          label="Cancelled Appointments"
          value="19"
          subtitle="6% cancellation rate"
          icon={XCircle}
          accent="red"
        />
        <StatCard
          label="Pending Appointments"
          value="33"
          subtitle="Awaiting patient confirmation"
          icon={Clock}
          accent="orange"
        />
      </div>

      {/* Date-wise Appointment Bar Chart */}
      <div className="hospital-card p-6">
        <div className="pb-4 mb-5 border-b border-[#DCEDEC]">
          <h2 className="text-[15px] font-semibold text-[#17343D]">
            Date-wise Appointment Statistics
          </h2>
          <p className="text-xs text-[#62777D] mt-0.5">
            Daily comparison of confirmed, pending, and cancelled bookings
          </p>
        </div>

        <div className="h-72 w-full bg-white">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={REPORT_CHART_DATA}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#DCEDEC" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#62777D', fontSize: 12 }}
                axisLine={{ stroke: '#DCEDEC' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#62777D', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #DCEDEC',
                  fontSize: '12px',
                  color: '#17343D',
                  boxShadow: '0 4px 12px rgba(23,52,61,0.08)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
              <Bar
                dataKey="confirmed"
                name="Confirmed"
                fill="#159A9A"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
              <Bar
                dataKey="pending"
                name="Pending"
                fill="#D99A32"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
              <Bar
                dataKey="cancelled"
                name="Cancelled"
                fill="#D95C5C"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Date-wise Breakdown Table */}
      <div className="hospital-card p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#DCEDEC]">
          <h2 className="text-[15px] font-semibold text-[#17343D]">
            Daily Breakdown Table
          </h2>
          <span className="text-xs text-[#62777D]">Showing 7 days</span>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Total Appointments</th>
                <th className="py-3 px-4">Confirmed</th>
                <th className="py-3 px-4">Pending</th>
                <th className="py-3 px-4">Rescheduled</th>
                <th className="py-3 px-4">Cancelled</th>
                <th className="py-3 px-4 text-right">Confirmation Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm tabular-nums">
              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-11-29</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">38</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">29</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">4</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">2</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">3</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">76%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-11-30</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">42</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">33</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">4</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">3</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">2</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">79%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-12-01</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">45</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">35</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">5</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">2</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">3</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">78%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-12-02</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">40</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">31</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">4</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">1</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">4</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">78%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-12-03</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">49</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">38</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">6</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">3</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">2</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">78%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-12-04</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">44</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">34</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">5</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">2</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">3</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">77%</span>
                </td>
              </tr>

              <tr className="hover:bg-[#F1FAF9]">
                <td className="py-3.5 px-4 font-medium text-[#17343D]">2026-12-05</td>
                <td className="py-3.5 px-4 font-semibold text-[#17343D]">46</td>
                <td className="py-3.5 px-4 text-[#16865D] font-medium">36</td>
                <td className="py-3.5 px-4 text-[#9A6B16] font-medium">5</td>
                <td className="py-3.5 px-4 text-[#075B5B] font-medium">3</td>
                <td className="py-3.5 px-4 text-[#D95C5C] font-medium">2</td>
                <td className="py-3.5 px-4 text-right">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">78%</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
