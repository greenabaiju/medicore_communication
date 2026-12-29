import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  Plus,
  Pencil,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  getTodayYmd,
  formatTime12h,
  formatLongDate,
} from '../utils/formatters';
import { getAvailableSlotsForDoctorDate } from '../data/dummyStore';
import { useCrm } from '../firebase/useCrm';

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function getPillColors(status) {
  if (status === 'Confirmed') return 'bg-[#E5F5EE] text-[#116445]';
  if (status === 'Pending') return 'bg-[#FDF4E3] text-[#9A6B16]';
  if (status === 'Cancelled') return 'bg-[#FDECEC] text-[#A83838]';
  if (status === 'No-Show') return 'bg-[#FFF1E6] text-[#B54708]';
  return 'bg-[#DDF3F2] text-[#075B5B]';
}

function toYmd(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendarPage() {
  const navigate = useNavigate();

  const todayYmd = getTodayYmd();
  const { doctors: allDoctors, appointments: allAppointments } = useCrm();
  const store = useMemo(
    () => ({ doctors: allDoctors || [], appointments: allAppointments || [] }),
    [allDoctors, allAppointments]
  );
  const [viewMode, setViewMode] = useState('month');
  const [selectedDate, setSelectedDate] = useState(todayYmd);
  const [cursorYear, setCursorYear] = useState(() => new Date().getFullYear());
  const [cursorMonth, setCursorMonth] = useState(() => new Date().getMonth() + 1);
  const [doctorFilter, setDoctorFilter] = useState('');

  const doctors = useMemo(
    () => (allDoctors || []).filter((d) => d.isActive !== false),
    [allDoctors]
  );
  const activeDoctorId = doctorFilter;

  const scopedAppointments = useMemo(() => {
    const all = allAppointments || [];
    if (!activeDoctorId) return all;
    return all.filter((a) => (a.doctorId?._id || a.doctorId) === activeDoctorId);
  }, [allAppointments, activeDoctorId]);

  const appointmentsByDate = useMemo(() => {
    const map = {};
    scopedAppointments.forEach((a) => {
      if (!map[a.appointmentDate]) map[a.appointmentDate] = [];
      map[a.appointmentDate].push(a);
    });
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || ''));
    });
    return map;
  }, [scopedAppointments]);

  const handleNavigate = (direction) => {
    if (direction === 'today') {
      const now = new Date();
      setCursorYear(now.getFullYear());
      setCursorMonth(now.getMonth() + 1);
      setSelectedDate(getTodayYmd());
      return;
    }

    if (viewMode === 'month') {
      const next = new Date(
        cursorYear,
        cursorMonth - 1 + (direction === 'next' ? 1 : -1),
        1
      );
      setCursorYear(next.getFullYear());
      setCursorMonth(next.getMonth() + 1);
      setSelectedDate(toYmd(next));
    } else if (viewMode === 'week') {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const next = new Date(y, m - 1, d + (direction === 'next' ? 7 : -7));
      setSelectedDate(toYmd(next));
      setCursorYear(next.getFullYear());
      setCursorMonth(next.getMonth() + 1);
    } else {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const next = new Date(y, m - 1, d + (direction === 'next' ? 1 : -1));
      setSelectedDate(toYmd(next));
      setCursorYear(next.getFullYear());
      setCursorMonth(next.getMonth() + 1);
    }
  };

  const monthHeading = useMemo(() => {
    const date = new Date(cursorYear, cursorMonth - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [cursorYear, cursorMonth]);

  const monthCells = useMemo(() => {
    const firstWeekday = new Date(cursorYear, cursorMonth - 1, 1).getDay();
    const daysInMonth = new Date(cursorYear, cursorMonth, 0).getDate();
    const cells = Array.from({ length: firstWeekday }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${cursorYear}-${String(cursorMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        date: dateStr,
        appointments: appointmentsByDate[dateStr] || [],
      });
    }
    return cells;
  }, [cursorYear, cursorMonth, appointmentsByDate]);

  const weekView = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const anchor = new Date(y, m - 1, d);
    const dow = anchor.getDay();
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(y, m - 1, d + diffToMon);
    const days = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const current = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + offset
      );
      const dateStr = toYmd(current);
      const apts = appointmentsByDate[dateStr] || [];
      const freeSlots = getAvailableSlotsForDoctorDate(store, activeDoctorId, dateStr);
      days.push({
        date: dateStr,
        dayOfWeek: WEEKDAY_NAMES[current.getDay()],
        appointments: apts,
        bookedCount: apts.filter(
          (a) => a.status !== 'Cancelled' && a.status !== 'No-Show'
        ).length,
        availableCount: freeSlots.length,
      });
    }
    return {
      weekStart: days[0]?.date || '',
      weekEnd: days[6]?.date || '',
      days,
    };
  }, [selectedDate, appointmentsByDate, store, activeDoctorId]);

  const selectDateAndSyncMonth = (dateStr) => {
    setSelectedDate(dateStr);
    const [y, m] = dateStr.split('-').map(Number);
    if (y && m) {
      setCursorYear(y);
      setCursorMonth(m);
    }
  };

  const selectedAppointments = appointmentsByDate[selectedDate] || [];
  const selectedBookedCount = selectedAppointments.filter(
    (a) => a.status !== 'Cancelled' && a.status !== 'No-Show'
  ).length;
  const availableSlotList = useMemo(
    () =>
      getAvailableSlotsForDoctorDate(store, activeDoctorId, selectedDate).slice(
        0,
        12
      ),
    [store, activeDoctorId, selectedDate]
  );

  return (
    <div className="space-y-6">
      {/* Header & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Calendar
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            View scheduled appointments and available future slots across day, week, and month views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {doctors.length > 1 && (
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter calendar by doctor"
            >
              <option value="">All Doctors</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name}
                </option>
              ))}
            </select>
          )}

          {/* Prev / Today / Next */}
          <div className="inline-flex items-center bg-white border border-[#DCEDEC] rounded-xl p-1">
            <button
              type="button"
              onClick={() => handleNavigate('prev')}
              className="p-1.5 rounded-lg text-[#075B5B] hover:bg-[#E8F6F5] cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('today')}
              className="px-3 py-1 text-xs font-semibold text-[#17343D] hover:text-[#159A9A] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('next')}
              className="p-1.5 rounded-lg text-[#075B5B] hover:bg-[#E8F6F5] cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day / Week / Month Switcher */}
          <div className="inline-flex items-center bg-white border border-[#DCEDEC] rounded-xl p-1">
            {[
              { id: 'day', label: 'Day View' },
              { id: 'week', label: 'Week View' },
              { id: 'month', label: 'Month View' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  viewMode === v.id
                    ? 'bg-[#159A9A] text-white'
                    : 'text-[#62777D] hover:text-[#075B5B]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Calendar Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left/Main Calendar Area */}
        <div className="xl:col-span-8 hospital-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#17343D]">
                {viewMode === 'month'
                  ? monthHeading
                  : viewMode === 'week'
                    ? `${weekView.weekStart} — ${weekView.weekEnd}`
                    : formatLongDate(selectedDate)}
              </h2>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#62777D]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#16865D]" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D99A32]" />
                Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#159A9A]" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D95C5C]" />
                Cancelled
              </span>
            </div>
          </div>

          {/* MONTH VIEW */}
          {viewMode === 'month' && (
            <div className="overflow-x-auto -mx-5 px-5">
              <div className="min-w-[620px]">
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div
                      key={d}
                      className="text-center text-xs font-semibold text-[#62777D] py-1.5"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2 tabular-nums">
                  {monthCells.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`blank-${idx}`}
                          className="h-24 rounded-xl bg-[#F1FAF9]/60 border border-transparent"
                        />
                      );
                    }
                    const dayNum = Number(cell.date.split('-')[2]);
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === todayYmd;
                    const apts = cell.appointments || [];
                    const activeCount = apts.filter(
                      (a) => a.status !== 'Cancelled' && a.status !== 'No-Show'
                    ).length;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => selectDateAndSyncMonth(cell.date)}
                        className={`h-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E8F6F5] border-[#159A9A] ring-1 ring-[#159A9A]'
                            : 'bg-white border-[#DCEDEC] hover:border-[#159A9A]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span
                            className={`h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                              isSelected || isToday
                                ? 'bg-[#159A9A] text-white'
                                : 'text-[#17343D]'
                            }`}
                          >
                            {dayNum}
                          </span>
                          {activeCount > 0 && (
                            <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">
                              {activeCount} slot{activeCount === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 overflow-hidden w-full">
                          {apts.slice(0, 2).map((a) => (
                            <div
                              key={a._id}
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded truncate ${getPillColors(a.status)}`}
                            >
                              {formatTime12h(a.timeSlot)} {a.patientId?.name?.split(' ')[0] || ''}
                            </div>
                          ))}
                          {apts.length > 2 && (
                            <p className="text-[10px] text-[#62777D] px-1">
                              +{apts.length - 2} more
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* WEEK VIEW */}
          {viewMode === 'week' && (
            <div className="overflow-x-auto -mx-5 px-5">
              <div className="grid grid-cols-7 gap-2.5 min-w-[700px]">
                {weekView.days.map((day) => {
                  const isSelected = day.date === selectedDate;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => selectDateAndSyncMonth(day.date)}
                      className={`p-3 rounded-xl border text-left flex flex-col gap-2 min-h-[220px] cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#E8F6F5] border-[#159A9A] ring-1 ring-[#159A9A]'
                          : 'bg-white border-[#DCEDEC] hover:border-[#159A9A]/60'
                      }`}
                    >
                      <div className="border-b border-[#DCEDEC] pb-2">
                        <p className="text-[11px] font-semibold text-[#62777D]">
                          {day.dayOfWeek.slice(0, 3)}
                        </p>
                        <p className="text-sm font-bold text-[#17343D] tabular-nums">
                          {day.date.slice(5)}
                        </p>
                        <p className="text-[10px] text-[#075B5B] font-medium mt-0.5">
                          {day.bookedCount} booked • {day.availableCount} free
                        </p>
                      </div>
                      <div className="space-y-1.5 flex-1">
                        {day.appointments.length === 0 ? (
                          <p className="text-[11px] text-[#62777D]">No bookings</p>
                        ) : (
                          day.appointments.map((a) => (
                            <div
                              key={a._id}
                              className={`text-[10.5px] font-medium px-2 py-1 rounded-lg ${getPillColors(a.status)}`}
                            >
                              <p className="font-semibold">{formatTime12h(a.timeSlot)}</p>
                              <p className="truncate">{a.patientId?.name || 'Patient'}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* DAY VIEW */}
          {viewMode === 'day' && (
            <div className="space-y-3">
              {selectedAppointments.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#62777D]">
                  No appointments scheduled for this date.
                </div>
              ) : (
                selectedAppointments.map((apt) => (
                  <div
                    key={apt._id}
                    className="p-4 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#DDF3F2] text-[#075B5B] text-xs font-bold tabular-nums">
                          {formatTime12h(apt.timeSlot)}
                        </span>
                        <span className="text-xs font-mono text-[#62777D]">
                          {apt.appointmentNumber}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#17343D]">
                        {apt.patientId?.name || 'Patient'} ({apt.patientId?.phone || ''})
                      </p>
                      <p className="text-xs text-[#62777D] flex items-center gap-1.5">
                        <Stethoscope className="h-3.5 w-3.5 text-[#159A9A]" />
                        {apt.doctorId?.name || 'Doctor'} • {apt.appointmentType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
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
                      <StatusBadge status={apt.status} variant="appointment" />
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/appointments?highlightAptId=${encodeURIComponent(apt._id)}`
                          )
                        }
                        title={`Edit ${apt.patientId?.name || 'patient'} appointment`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Side Panel: Selected Date Slots & Details */}
        <div className="xl:col-span-4 hospital-card p-5 flex flex-col">
          <div className="pb-4 border-b border-[#DCEDEC] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#159A9A]">
                Selected Date
              </p>
              <h3 className="text-base font-bold text-[#17343D] mt-0.5">
                {formatLongDate(selectedDate)}
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
              {selectedBookedCount} Booked
            </span>
          </div>

          <div className="py-4 space-y-5 flex-1">
            {/* Booked Appointments */}
            <div>
              <p className="text-xs font-semibold text-[#075B5B] uppercase tracking-wider mb-2.5">
                Scheduled Appointments
              </p>
              <div className="space-y-2.5">
                {selectedAppointments.length === 0 ? (
                  <p className="text-xs text-[#62777D] py-3">
                    No consultations booked on this date.
                  </p>
                ) : (
                  selectedAppointments.map((apt) => (
                    <div
                      key={apt._id}
                      className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#075B5B] tabular-nums">
                          {formatTime12h(apt.timeSlot)}
                        </span>
                        <div className="flex items-center gap-1.5">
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
                          <StatusBadge
                            status={apt.status}
                            variant="appointment"
                            size="xs"
                          />
                        </div>
                      </div>
                      <p className="text-sm font-semibold text-[#17343D]">
                        {apt.patientId?.name || 'Patient'}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <p className="text-xs text-[#62777D] flex items-center gap-1.5 min-w-0 truncate">
                          <Stethoscope className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                          <span className="truncate">
                            {apt.doctorId?.name || 'Doctor'} • {apt.appointmentType}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/appointments?highlightAptId=${encodeURIComponent(apt._id)}`
                            )
                          }
                          title={`Open and edit ${apt.patientId?.name || 'patient'} in Appointments`}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-[11px] font-semibold transition-all cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Available Future Slots */}
            <div>
              <p className="text-xs font-semibold text-[#075B5B] uppercase tracking-wider mb-2.5">
                Available Slots ({availableSlotList.length})
              </p>
              {selectedDate < todayYmd ? (
                <p className="text-xs text-[#62777D]">
                  Past date — no open slots available for booking.
                </p>
              ) : doctors.length === 0 ? (
                <p className="text-xs text-[#9A6B16]">
                  No active doctors available. Activate a doctor in Staff Management to enable slots.
                </p>
              ) : availableSlotList.length === 0 ? (
                <p className="text-xs text-[#62777D]">
                  No open slots remaining for this date.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {availableSlotList.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        const params = new URLSearchParams({
                          date: selectedDate,
                          slot,
                        });
                        if (doctorFilter) params.set('doctorId', doctorFilter);
                        navigate(`/appointments?${params.toString()}`);
                      }}
                      className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums cursor-pointer"
                    >
                      <span>{formatTime12h(slot)}</span>
                      <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
