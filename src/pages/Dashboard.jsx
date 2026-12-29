import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  PhoneIncoming,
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
import {
  getGreeting,
  getTodayYmd,
  formatTime12h,
  formatRelativeTime,
} from '../utils/formatters';
import { useCrm } from '../firebase/useCrm';

const CHART_COLORS = ['#075B5B', '#159A9A', '#4BB5B4', '#8CD3D2', '#C9E9E8'];

function LiveClinicClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeLabel = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const fullDateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="bg-white border border-[#DCEDEC] rounded-xl px-4 py-3 self-start sm:self-center shrink-0">
      <p className="flex items-center gap-2 text-lg font-bold text-[#075B5B] tabular-nums">
        <Clock size={16} className="text-[#159A9A]" /> {timeLabel}
      </p>
      <p className="text-xs text-[#62777D] mt-1">{fullDateLabel}</p>
    </div>
  );
}

export function Dashboard() {
  const { user, staffAccounts, calls, whatsappMessages, appointments } = useCrm();

  const [todayTick, setTodayTick] = useState(() => getTodayYmd());

  useEffect(() => {
    const timer = setInterval(() => {
      const next = getTodayYmd();
      setTodayTick((prev) => (prev === next ? prev : next));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const displayName = useMemo(() => {
    const liveAccount = (staffAccounts || []).find(
      (acc) =>
        (user?.id && acc.id === user.id) ||
        (user?.employeeId &&
          String(acc.employeeId || '').toUpperCase() ===
            String(user.employeeId).toUpperCase())
    );
    return liveAccount?.name || user?.name || 'Clinic Staff';
  }, [staffAccounts, user]);

  const todayYmd = todayTick;

  const scopedAppointments = useMemo(
    () => appointments || [],
    [appointments]
  );

  const stats = useMemo(() => {
    const callList = calls || [];
    const waList = (whatsappMessages || []).filter((m) => m.type !== 'Outgoing');
    const aptList = scopedAppointments;

    return {
      totalCalls: callList.length,
      incomingCalls: callList.filter((c) => c.callType !== 'Outgoing').length,
      outgoingCalls: callList.filter((c) => c.callType === 'Outgoing').length,
      bookedCalls: callList.filter((c) => Boolean(c.appointmentGiven)).length,
      totalEnquiries: waList.length,
      unreadEnquiries: waList.filter((m) => !m.appointmentBooked).length,
      totalAppointments: aptList.length,
      confirmedAppointments: aptList.filter((a) => a.status === 'Confirmed').length,
      pendingAppointments: aptList.filter((a) => a.status === 'Pending').length,
      completedAppointments: aptList.filter((a) => a.status === 'Completed').length,
      cancelledAppointments: aptList.filter((a) => a.status === 'Cancelled').length,
      noShowAppointments: aptList.filter((a) => a.status === 'No-Show').length,
      todayAppointmentsCount: aptList.filter(
        (a) =>
          a.appointmentDate === todayYmd &&
          a.status !== 'Cancelled' &&
          a.status !== 'No-Show'
      ).length,
      upcomingAppointmentsCount: aptList.filter(
        (a) => a.appointmentDate >= todayYmd && ['Pending', 'Confirmed'].includes(a.status)
      ).length,
    };
  }, [calls, whatsappMessages, scopedAppointments, todayYmd]);

  const latestBookedAppointment = useMemo(() => {
    if (scopedAppointments.length === 0) return null;
    return [...scopedAppointments].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    })[0];
  }, [scopedAppointments]);

  const upcomingAppointments = useMemo(() => {
    return [...scopedAppointments]
      .filter(
        (a) =>
          a.appointmentDate >= todayYmd &&
          !['Cancelled', 'Completed', 'No-Show'].includes(a.status)
      )
      .sort((a, b) =>
        `${a.appointmentDate} ${a.timeSlot}`.localeCompare(
          `${b.appointmentDate} ${b.timeSlot}`
        )
      )
      .slice(0, 5);
  }, [scopedAppointments, todayYmd]);

  const recentEnquiries = useMemo(
    () => (whatsappMessages || []).slice(0, 4),
    [whatsappMessages]
  );

  const recentActivity = useMemo(() => {
    const items = [];
    (scopedAppointments || []).forEach((a) => {
      items.push({
        id: `apt-${a._id}`,
        type: a.isRescheduled ? 'APPOINTMENT_RESCHEDULED' : 'APPOINTMENT_CONFIRMED',
        title: a.isRescheduled
          ? 'Appointment Rescheduled'
          : `Appointment ${a.status || 'Scheduled'}`,
        message: `${a.patientId?.name || 'Patient'} with ${a.doctorId?.name || 'Dr. Babu'} — ${a.appointmentDate} at ${formatTime12h(a.timeSlot)}.`,
        createdAt: a.updatedAt || a.createdAt || '',
      });
    });
    (calls || []).forEach((c) => {
      items.push({
        id: `call-${c._id}`,
        type: c.callType === 'Outgoing' ? 'NEW_PATIENT' : 'INCOMING_CALL',
        title:
          c.callType === 'Outgoing' ? 'Outgoing Call Logged' : 'Incoming Call Logged',
        message: `${c.callerName || 'Caller'} (${c.callerPhone || '—'})`,
        createdAt: c.callDateTime || c.createdAt || '',
      });
    });
    (whatsappMessages || []).forEach((m) => {
      const createdAt =
        m.receivedAt ||
        (m.date && /^\d{4}-\d{2}-\d{2}$/.test(m.date)
          ? `${m.date}T09:00:00+05:30`
          : '');
      items.push({
        id: `wa-${m.id}`,
        type: 'NEW_WHATSAPP_ENQUIRY',
        title: 'WhatsApp Enquiry',
        message: `${m.patientName || m.phone}: ${String(m.message || '').slice(0, 72)}`,
        createdAt,
      });
    });
    return items
      .sort((a, b) =>
        String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      )
      .slice(0, 5);
  }, [scopedAppointments, calls, whatsappMessages]);

  const busyDaySet = useMemo(() => {
    const set = new Set();
    scopedAppointments.forEach((a) => {
      if (
        a.appointmentDate &&
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show'
      ) {
        set.add(a.appointmentDate);
      }
    });
    return set;
  }, [scopedAppointments]);

  const todayScheduledCount = useMemo(
    () =>
      scopedAppointments.filter(
        (a) =>
          a.appointmentDate === todayYmd &&
          a.status !== 'Cancelled' &&
          a.status !== 'No-Show'
      ).length,
    [scopedAppointments, todayYmd]
  );

  const calendarMeta = useMemo(() => {
    const [year, monthNum, todayDay] = todayYmd.split('-').map(Number);
    const monthIndex = (monthNum || 1) - 1;
    const baseDate = new Date(year, monthIndex, todayDay || 1);
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const monthLabel = baseDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const shortTodayLabel = baseDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const ymd = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        ymd,
        isToday: d === todayDay,
        hasAppointments: busyDaySet.has(ymd),
      });
    }

    return {
      monthLabel,
      shortTodayLabel,
      cells,
    };
  }, [todayYmd, busyDaySet]);

  const chartData = useMemo(
    () => [
      { name: 'Confirmed', value: stats.confirmedAppointments },
      { name: 'Pending', value: stats.pendingAppointments },
      { name: 'Completed', value: stats.completedAppointments },
      { name: 'Cancelled', value: stats.cancelledAppointments },
      ...(stats.noShowAppointments > 0
        ? [{ name: 'No-Show', value: stats.noShowAppointments }]
        : []),
    ],
    [stats]
  );

  const chartTotal = stats.totalAppointments;
  const hasChartValues = chartData.some((item) => item.value > 0);
  const displayChartData = hasChartValues
    ? chartData
    : [{ name: 'No Data', value: 1 }];

  const renderActivityIcon = (type) => {
    if (type === 'INCOMING_CALL') return <PhoneIncoming size={15} />;
    if (type === 'NEW_WHATSAPP_ENQUIRY') return <MessageSquare size={15} />;
    if (type === 'APPOINTMENT_RESCHEDULED') return <RefreshCw size={15} />;
    if (type === 'NEW_PATIENT') return <PhoneOutgoing size={15} />;
    return <CheckCircle2 size={15} />;
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <section className="hospital-card p-6 bg-[#E8F6F5]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white border border-[#DCEDEC] text-[11.5px] font-semibold text-[#075B5B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#159A9A]" />
              {getGreeting()}
            </span>

            <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D] pt-1">
              Welcome Back, {displayName}
            </h1>

            <p className="text-sm text-[#62777D]">
              Manage patient calls, WhatsApp enquiries, and scheduled appointments.
            </p>
          </div>

          <LiveClinicClock />
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Calls"
          value={stats.totalCalls}
          subtitle={`${stats.incomingCalls} incoming • ${stats.outgoingCalls} outgoing`}
          icon={PhoneCall}
          accent="teal"
        />

        <StatCard
          label="WhatsApp Messages"
          value={stats.totalEnquiries}
          subtitle={`${stats.unreadEnquiries} awaiting booking`}
          icon={MessageSquare}
          accent="blue"
        />

        <StatCard
          label="Appointments"
          value={stats.totalAppointments}
          subtitle={`${stats.confirmedAppointments} confirmed • ${stats.pendingAppointments} pending`}
          icon={CalendarCheck2}
          accent="green"
        />

        <StatCard
          label="Completed Visits"
          value={stats.completedAppointments}
          subtitle={`${stats.todayAppointmentsCount} scheduled today`}
          icon={CheckCircle2}
          accent="orange"
        />
      </section>

      {/* Overview Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Appointment Overview */}
        <div className="hospital-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center shrink-0">
                <CalendarCheck2 size={16} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-[#17343D] leading-tight">
                  Appointment Overview
                </h2>
                <p className="text-xs text-[#62777D] mt-0.5">
                  Consultation status breakdown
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

          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={displayChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={hasChartValues ? 2.5 : 0}
                  strokeWidth={0}
                  isAnimationActive={false}
                >
                  {displayChartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={hasChartValues ? CHART_COLORS[idx % CHART_COLORS.length] : '#DCEDEC'}
                    />
                  ))}
                </Pie>
                {hasChartValues && (
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #DCEDEC',
                      fontSize: '12px',
                      color: '#17343D',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <h3 className="text-2xl font-bold text-[#17343D] tabular-nums leading-none">
                {chartTotal}
              </h3>
              <p className="text-[11px] font-medium text-[#62777D] mt-1">
                Total Visits
              </p>
            </div>
          </div>

          <div className="mt-3 divide-y divide-[#DCEDEC]">
            {chartData.map((item, idx) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs py-2.5"
              >
                <span className="flex items-center gap-2 text-[#17343D] font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-[#075B5B] tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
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
                <p className="text-xs text-[#62777D] mt-0.5">
                  {calendarMeta.monthLabel}
                </p>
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

            {calendarMeta.cells.map((cell, index) => {
              if (!cell) return <span key={`empty-${index}`} />;
              const cellStyle = cell.isToday
                ? 'font-semibold bg-[#159A9A] text-white'
                : cell.hasAppointments
                  ? 'font-medium bg-[#DDF3F2] text-[#075B5B]'
                  : 'font-medium text-[#17343D]';
              return (
                <div
                  key={cell.ymd}
                  className={`h-9 flex items-center justify-center rounded-lg text-xs ${cellStyle}`}
                >
                  {cell.day}
                </div>
              );
            })}
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#075B5B]">
                {calendarMeta.shortTodayLabel}
              </p>
              <p className="text-[11.5px] text-[#62777D] mt-0.5">
                {todayScheduledCount} appointment{todayScheduledCount === 1 ? '' : 's'} scheduled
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
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[#62777D] py-6 text-center">
                No recent activity recorded yet.
              </p>
            ) : (
              recentActivity.map((item) => (
                <div key={item._id || item.id} className="flex items-start gap-3">
                  <div className="bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] p-2 rounded-lg shrink-0 mt-0.5">
                    {renderActivityIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#17343D] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11.5px] text-[#62777D] mt-0.5 leading-snug">
                      {item.message}
                    </p>
                    <p className="text-[11px] font-medium text-[#159A9A] mt-1">
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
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
                {latestBookedAppointment
                  ? `Latest booked: ${latestBookedAppointment.patientId?.name || 'Patient'} (${latestBookedAppointment.appointmentDate} ${formatTime12h(latestBookedAppointment.timeSlot)})`
                  : 'Next scheduled consultations'}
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
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DCEDEC]">
              {upcomingAppointments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#62777D]">
                    No upcoming appointments scheduled.
                  </td>
                </tr>
              ) : (
                upcomingAppointments.map((apt) => (
                  <tr
                    key={apt._id}
                    className="hover:bg-[#F1FAF9]/75 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#17343D]">
                        {apt.patientId?.name || 'Patient'}
                      </p>
                      <p className="text-xs text-[#62777D] tabular-nums">
                        {apt.patientId?.phone || apt.appointmentNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <span className="px-2.5 py-1 rounded-lg bg-[#E8F6F5] border border-[#DCEDEC] text-xs font-semibold text-[#075B5B]">
                        {formatTime12h(apt.timeSlot)}
                      </span>
                      <span className="ml-2 text-xs text-[#62777D]">
                        {apt.appointmentDate}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#17343D]">
                        {apt.doctorId?.name || 'Assigned Doctor'}
                      </p>
                      <p className="text-xs text-[#62777D]">
                        {apt.doctorId?.department || apt.doctorId?.specialization || 'Outpatient'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-[#17343D]">
                      {apt.appointmentType || 'General Consultation'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        status={
                          apt.paymentStatus === 'Paid'
                            ? `Paid • ${apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI'}`
                            : 'Unpaid'
                        }
                        variant="payment"
                        size="xs"
                        showDot={false}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge
                        status={apt.status}
                        variant="appointment"
                        size="xs"
                      />
                    </td>
                  </tr>
                ))
              )}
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
                WhatsApp Management
              </h2>
              <p className="text-xs text-[#62777D] mt-0.5">
                Recent incoming patient enquiries
              </p>
            </div>
          </div>

          <Link
            to="/whatsapp"
            className="text-xs font-semibold text-[#159A9A] hover:text-[#075B5B] shrink-0"
          >
            View All <ArrowUpRight size={13} className="inline" />
          </Link>
        </div>

        {recentEnquiries.length === 0 ? (
          <p className="text-xs text-[#62777D] py-6 text-center">
            No WhatsApp enquiries yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentEnquiries.map((msg) => (
              <Link
                key={msg.id}
                to="/whatsapp"
                className="block border border-[#DCEDEC] rounded-xl p-4 bg-[#F1FAF9]/50 hover:bg-[#E8F6F5]/75 hover:border-[#BCE3E1] transition-colors"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#17343D] truncate">
                      {msg.patientName || 'WhatsApp Patient'}
                    </p>
                    <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">
                      {msg.phone}
                    </p>
                  </div>
                  <span className="text-xs text-[#62777D] shrink-0 tabular-nums">
                    {msg.time}
                  </span>
                </div>
                <p className="text-xs text-[#62777D] mt-3 line-clamp-2 leading-relaxed">
                  {msg.message}
                </p>
                <div className="flex gap-2 mt-3 flex-wrap">
                  <StatusBadge
                    status={msg.appointmentBooked ? 'Booked' : 'Not Booked'}
                    variant="appointment"
                    size="xs"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
