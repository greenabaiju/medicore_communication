import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  ArrowDownLeft,
  CalendarCheck2,
  Clock,
  Search,
  CalendarPlus,
  Reply,
  Paperclip,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { WhatsAppChatDrawer } from '../components/whatsapp/WhatsAppChatDrawer';
import { getInitials, getTodayYmd } from '../utils/formatters';
import { namesMatch, phonesMatch } from '../data/dummyStore';
import { useCrm } from '../firebase/useCrm';
import {
  sendWhatsAppApi,
  updateWhatsAppMessageFs,
} from '../firebase/crmActions';

export function WhatsAppEnquiries() {
  const navigate = useNavigate();
  const {
    whatsappMessages,
    allWhatsappMessages,
    patients: allPatients,
    clinicSettings,
  } = useCrm();
  const messages = useMemo(
    () => (whatsappMessages || []).filter((m) => m.type !== 'Outgoing'),
    [whatsappMessages]
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [toggleBookingTarget, setToggleBookingTarget] = useState(null);
  const [expandedMsgIds, setExpandedMsgIds] = useState({});
  const [chatTargetId, setChatTargetId] = useState(null);
  const [savingToggle, setSavingToggle] = useState(false);
  const [actionError, setActionError] = useState('');

  const activeChatMessage = useMemo(() => {
    if (!chatTargetId) return null;
    return (
      (allWhatsappMessages || []).find((m) => m.id === chatTargetId) || null
    );
  }, [allWhatsappMessages, chatTargetId]);

  // Live sync for Twilio Sandbox / Trial (auto-stops if Meta provider is active)
  useEffect(() => {
    let active = true;
    let timerId = null;

    const runSync = async () => {
      try {
        const res = await sendWhatsAppApi({ action: 'sync-twilio' });
        if (!active) return;
        if (res?.skipped) return;
      } catch {
        // Ignore transient network errors
      }
      if (active) {
        timerId = setTimeout(runSync, 5000);
      }
    };

    runSync();
    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  const toggleExpandMessage = (id) => {
    setExpandedMsgIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRequestToggleAppointmentBooked = (msg) => {
    if (msg.appointmentBooked && msg.appointmentNumber) {
      return;
    }
    setToggleBookingTarget(msg);
  };

  const handleConfirmToggleAppointmentBooked = async () => {
    if (!toggleBookingTarget || savingToggle) return;
    setSavingToggle(true);
    setActionError('');
    try {
      const msg = toggleBookingTarget;
      const nextValue = !msg.appointmentBooked;
      const res = await updateWhatsAppMessageFs(msg.id, {
        appointmentBooked: nextValue,
        appointmentNumber: nextValue ? msg.appointmentNumber || null : null,
      });
      if (!res?.ok) {
        setActionError(res?.error || 'Could not update booking status.');
        return;
      }
      setToggleBookingTarget(null);
    } catch (err) {
      setActionError(err?.message || 'Could not update booking status.');
    } finally {
      setSavingToggle(false);
    }
  };

  const handleBookFromWhatsApp = async (msg) => {
    setActionError('');
    const existingPatient = (allPatients || []).find(
      (p) =>
        (msg.patientId && p._id === msg.patientId) ||
        phonesMatch(p.phone, msg.phone) ||
        namesMatch(p.name, msg.patientName)
    );

    if (existingPatient) {
      if (msg.patientId !== existingPatient._id) {
        try {
          await updateWhatsAppMessageFs(msg.id, {
            patientId: existingPatient._id,
            patientCode: existingPatient.patientCode,
            patientName: existingPatient.name,
            phone: existingPatient.phone,
          });
        } catch {
          // Non-blocking link sync before navigating to booking form
        }
      }
      navigate(
        `/appointments?patientId=${encodeURIComponent(existingPatient._id)}&source=WhatsApp&refId=${encodeURIComponent(msg.id)}`
      );
      return;
    }

    navigate(
      `/appointments?newCallerName=${encodeURIComponent(msg.patientName || '')}&newCallerPhone=${encodeURIComponent(msg.phone || '')}&source=WhatsApp&refId=${encodeURIComponent(msg.id)}`
    );
  };

  const filteredMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return messages.filter((item) => {
      if (statusFilter === 'Booked' && !item.appointmentBooked) return false;
      if (statusFilter === 'Not Booked' && item.appointmentBooked) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (q) {
        const phoneStr = String(item.phone || '');
        const matchesPhone =
          phoneStr.toLowerCase().includes(q) ||
          (qDigits.length >= 4 && phoneStr.replace(/\D/g, '').includes(qDigits));
        const matchesName = String(item.patientName || '').toLowerCase().includes(q);
        const matchesId = String(item.id || '').toLowerCase().includes(q);
        if (!matchesPhone && !matchesName && !matchesId) return false;
      }
      return true;
    });
  }, [messages, statusFilter, dateFilter, searchTerm]);

  const todayYmd = getTodayYmd();

  const summary = useMemo(() => {
    const total = messages.length;
    const todayCount = messages.filter((m) => m.date === todayYmd).length;
    const booked = messages.filter((m) => m.appointmentBooked).length;
    const notBooked = messages.filter((m) => !m.appointmentBooked).length;
    return { total, todayCount, booked, notBooked };
  }, [messages, todayYmd]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            WhatsApp Message Management
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            Track incoming patient WhatsApp messages and convert enquiries into appointments.
          </p>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Incoming"
          value={summary.total}
          subtitle="All patient WhatsApp messages"
          icon={MessageSquare}
          accent="teal"
        />
        <StatCard
          label="Received Today"
          value={summary.todayCount}
          subtitle="New messages logged today"
          icon={ArrowDownLeft}
          accent="blue"
        />
        <StatCard
          label="Booked"
          value={summary.booked}
          subtitle="Appointments scheduled"
          icon={CalendarCheck2}
          accent="green"
        />
        <StatCard
          label="Not Booked"
          value={summary.notBooked}
          subtitle="Awaiting appointment booking"
          icon={Clock}
          accent="orange"
        />
      </div>

      {/* Filters & Full-Width Incoming WhatsApp Message Table */}
      <div className="hospital-card p-5 space-y-4">
        {actionError && (
          <div className="px-4 py-2.5 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs font-medium text-[#A83838]">
            {actionError}
          </div>
        )}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search phone number or patient name..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by date"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by status"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Booked">Booked</option>
              <option value="Not Booked">Not Booked</option>
            </select>
          </div>
        </div>

        {/* Full-Width Message Records Table */}
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-3">Patient</th>
                <th className="py-3 px-3">Incoming Message</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {filteredMessages.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-[#62777D]">
                    No incoming WhatsApp messages match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredMessages.map((msg) => (
                  <tr
                    key={msg.id}
                    className="hover:bg-[#F1FAF9] transition-colors"
                  >
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(msg.patientName)}
                        </div>
                        <div>
                          <p className="font-medium text-[#17343D] leading-snug">
                            {msg.patientName}
                          </p>
                          <p className="text-xs text-[#62777D] tabular-nums">
                            {msg.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 max-w-lg">
                      <button
                        type="button"
                        onClick={() => toggleExpandMessage(msg.id)}
                        className="text-left group cursor-pointer w-full"
                        title={
                          expandedMsgIds[msg.id]
                            ? 'Click to collapse message'
                            : 'Click to view full message'
                        }
                      >
                        <p
                          className={`text-xs text-[#17343D] leading-relaxed ${
                            expandedMsgIds[msg.id] ? '' : 'line-clamp-2'
                          }`}
                        >
                          {msg.message}
                        </p>
                        {msg.mediaId && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#E8F6F5] border border-[#BCE3E1] text-[10.5px] font-semibold text-[#075B5B]">
                            <Paperclip className="h-3 w-3 text-[#159A9A]" />
                            {msg.mediaType === 'image'
                              ? 'Photo attached'
                              : msg.mediaFilename || 'Attachment'}
                          </span>
                        )}
                        {String(msg.message || '').length > 85 && (
                          <span className="text-[11px] font-medium text-[#159A9A] group-hover:underline">
                            {expandedMsgIds[msg.id] ? 'Show less' : 'Read full message'}
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <p className="text-[#17343D] text-xs font-medium">
                        {msg.date}
                      </p>
                      <p className="text-[#62777D] text-xs">{msg.time}</p>
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <div className="flex flex-col items-end gap-1">
                          {msg.appointmentBooked && msg.appointmentNumber ? (
                            <span
                              title={`Linked to appointment ${msg.appointmentNumber}. Manage from Appointments.`}
                              className="inline-flex"
                            >
                              <StatusBadge status="Booked" variant="appointment" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRequestToggleAppointmentBooked(msg)}
                              title="Click to update manual booking status"
                              className="cursor-pointer"
                            >
                              <StatusBadge
                                status={msg.appointmentBooked ? 'Booked' : 'Not Booked'}
                                variant="appointment"
                              />
                            </button>
                          )}
                          {msg.appointmentBooked && msg.appointmentNumber && (
                            <span className="text-[11px] font-mono text-[#075B5B]">
                              {msg.appointmentNumber}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setChatTargetId(msg.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-[#075B5B] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Reply className="h-3.5 w-3.5" />
                          Chat
                        </button>
                        {!msg.appointmentBooked && (
                          <button
                            type="button"
                            onClick={() => handleBookFromWhatsApp(msg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            Book
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2-Way WhatsApp Slide-Over Chat Drawer */}
      <WhatsAppChatDrawer
        open={Boolean(activeChatMessage)}
        activeMessage={activeChatMessage}
        allMessages={allWhatsappMessages}
        clinicSettings={clinicSettings}
        onClose={() => setChatTargetId(null)}
        onBookAppointment={handleBookFromWhatsApp}
      />

      {/* Confirm Manual Appointment Status Change Modal */}
      <Modal
        open={Boolean(toggleBookingTarget)}
        onClose={() => setToggleBookingTarget(null)}
        title={
          toggleBookingTarget?.appointmentBooked
            ? 'Mark Message as Not Booked?'
            : 'Mark Message as Booked Manually?'
        }
        subtitle={
          toggleBookingTarget
            ? `${toggleBookingTarget.patientName} (${toggleBookingTarget.phone})`
            : ''
        }
      >
        {toggleBookingTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#62777D] leading-relaxed">
              {toggleBookingTarget.appointmentBooked
                ? 'This WhatsApp record was manually marked as Booked (no linked Appointment ID). Do you want to revert it to Not Booked?'
                : 'To schedule an actual consultation and auto-link an Appointment ID, click "Book Appointment" below. Or you can mark this message as Booked manually without creating a slot.'}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setToggleBookingTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[#DCEDEC] text-xs font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              {!toggleBookingTarget.appointmentBooked && (
                <button
                  type="button"
                  onClick={() => {
                    const target = toggleBookingTarget;
                    setToggleBookingTarget(null);
                    handleBookFromWhatsApp(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Book Appointment
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirmToggleAppointmentBooked}
                className="px-3.5 py-2 rounded-xl border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold transition-colors cursor-pointer"
              >
                {toggleBookingTarget.appointmentBooked
                  ? 'Yes, Mark Not Booked'
                  : 'Mark Manually'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
