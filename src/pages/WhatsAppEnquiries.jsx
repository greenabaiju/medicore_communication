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
  last10DigitsFs,
  sendWhatsAppApi,
  updateWhatsAppMessageFs,
} from '../firebase/crmActions';

const CLOSED_APT_STATUSES = new Set(['Completed', 'Cancelled', 'No-Show']);

function parseMessageTimestampMs(msg) {
  if (!msg) return 0;
  if (msg.receivedAt) {
    const parsed = Date.parse(msg.receivedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  const datePart = String(msg.date || '').trim();
  const timePart = String(msg.time || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [y, m, d] = datePart.split('-').map(Number);
    const tMatch = timePart.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (tMatch) {
      let hh = Number(tMatch[1]);
      const mm = Number(tMatch[2]);
      const mer = (tMatch[3] || '').toUpperCase();
      if (mer === 'PM' && hh < 12) hh += 12;
      if (mer === 'AM' && hh === 12) hh = 0;
      const dt = new Date(y, m - 1, d, hh, mm, 0);
      if (Number.isFinite(dt.getTime())) return dt.getTime();
    }
    const dt = new Date(y, m - 1, d, 0, 0, 0);
    if (Number.isFinite(dt.getTime())) return dt.getTime();
  }
  return 0;
}

export function WhatsAppEnquiries() {
  const navigate = useNavigate();
  const {
    whatsappMessages,
    allWhatsappMessages,
    appointments,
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
  const [expandedThreadKeys, setExpandedThreadKeys] = useState({});
  const [chatThreadKey, setChatThreadKey] = useState(null);
  const [savingToggle, setSavingToggle] = useState(false);
  const [actionError, setActionError] = useState('');

  // Group incoming messages by unique phone number (1 conversation row per patient/number)
  const conversations = useMemo(() => {
    const patientById = new Map();
    const patientByPhone = new Map();
    (allPatients || []).forEach((p) => {
      if (p?._id) patientById.set(p._id, p);
      const p10 = last10DigitsFs(p?.phoneLast10 || p?.phone);
      if (p10 && !p.isArchived && !patientByPhone.has(p10)) {
        patientByPhone.set(p10, p);
      }
    });

    const aptByNumber = new Map();
    const activeAptByPhone = new Map();
    const sortedApts = [...(appointments || [])].sort((a, b) => {
      const ta = Date.parse(a?.createdAt || '') || 0;
      const tb = Date.parse(b?.createdAt || '') || 0;
      return tb - ta;
    });
    sortedApts.forEach((apt) => {
      if (apt?.appointmentNumber) {
        aptByNumber.set(apt.appointmentNumber, apt);
      }
      if (!CLOSED_APT_STATUSES.has(apt?.status)) {
        const p10 = last10DigitsFs(apt?.patientId?.phone);
        if (p10 && !activeAptByPhone.has(p10)) {
          activeAptByPhone.set(p10, apt);
        }
      }
    });

    const grouped = new Map();
    messages.forEach((msg) => {
      const phoneKey = last10DigitsFs(msg.phoneLast10 || msg.phone);
      const threadKey =
        phoneKey || (msg.patientId ? `pid:${msg.patientId}` : `msg:${msg.id}`);
      if (!grouped.has(threadKey)) {
        grouped.set(threadKey, []);
      }
      grouped.get(threadKey).push(msg);
    });

    const rows = [];
    grouped.forEach((groupMsgs, threadKey) => {
      const sortedMsgs = [...groupMsgs].sort((a, b) => {
        const diff = parseMessageTimestampMs(b) - parseMessageTimestampMs(a);
        if (diff !== 0) return diff;
        return String(b.id || '').localeCompare(String(a.id || ''));
      });

      const latestMsg = sortedMsgs[0];
      const latestTimestampMs = parseMessageTimestampMs(latestMsg);
      const phoneKey = last10DigitsFs(latestMsg.phoneLast10 || latestMsg.phone);

      const matchedPatient =
        sortedMsgs.map((m) => (m.patientId ? patientById.get(m.patientId) : null)).find(Boolean) ||
        (phoneKey ? patientByPhone.get(phoneKey) : null) ||
        null;

      const namedMsg = sortedMsgs.find(
        (m) => m.patientName && !/^\+?[\d\s()-]{7,}$/.test(String(m.patientName).trim())
      );

      // Resolve unified booking status across the entire phone conversation
      let appointmentBooked = false;
      let appointmentNumber = null;

      const linkedBookedMsg = sortedMsgs.find(
        (m) => m.appointmentBooked && m.appointmentNumber
      );
      if (linkedBookedMsg) {
        const linkedApt = aptByNumber.get(linkedBookedMsg.appointmentNumber);
        const isClosedApt = linkedApt && CLOSED_APT_STATUSES.has(linkedApt.status);
        const bookedRefMs = Math.max(
          parseMessageTimestampMs(linkedBookedMsg),
          Date.parse(linkedApt?.updatedAt || linkedApt?.createdAt || '') || 0
        );
        if (!isClosedApt || latestTimestampMs <= bookedRefMs) {
          appointmentBooked = true;
          appointmentNumber = linkedBookedMsg.appointmentNumber;
        }
      }

      if (!appointmentBooked && phoneKey && activeAptByPhone.has(phoneKey)) {
        const activeApt = activeAptByPhone.get(phoneKey);
        appointmentBooked = true;
        appointmentNumber = activeApt.appointmentNumber || null;
      }

      if (!appointmentBooked) {
        const manualBookedMsg = sortedMsgs.find(
          (m) => m.appointmentBooked && !m.appointmentNumber
        );
        if (manualBookedMsg) {
          const manualRefMs = Math.max(
            parseMessageTimestampMs(manualBookedMsg),
            Date.parse(manualBookedMsg.updatedAt || '') || 0
          );
          if (manualBookedMsg.id === latestMsg.id || latestTimestampMs <= manualRefMs) {
            appointmentBooked = true;
            appointmentNumber = null;
          }
        }
      }

      rows.push({
        ...latestMsg,
        threadKey,
        phoneKey,
        patientId: matchedPatient?._id || latestMsg.patientId || null,
        patientCode: matchedPatient?.patientCode || latestMsg.patientCode || '',
        patientName:
          matchedPatient?.name ||
          namedMsg?.patientName ||
          latestMsg.patientName ||
          latestMsg.phone ||
          'WhatsApp Patient',
        phone: matchedPatient?.phone || latestMsg.phone || '',
        appointmentBooked,
        appointmentNumber,
        messageCount: sortedMsgs.length,
        messages: sortedMsgs,
        latestTimestampMs,
      });
    });

    return rows.sort((a, b) => {
      const diff = b.latestTimestampMs - a.latestTimestampMs;
      if (diff !== 0) return diff;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }, [messages, allPatients, appointments]);

  const activeChatMessage = useMemo(() => {
    if (!chatThreadKey) return null;
    return conversations.find((c) => c.threadKey === chatThreadKey) || null;
  }, [conversations, chatThreadKey]);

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

  const toggleExpandMessage = (threadKey) => {
    setExpandedThreadKeys((prev) => ({ ...prev, [threadKey]: !prev[threadKey] }));
  };

  const handleRequestToggleAppointmentBooked = (conv) => {
    if (conv.appointmentBooked && conv.appointmentNumber) {
      return;
    }
    setToggleBookingTarget(conv);
  };

  const handleConfirmToggleAppointmentBooked = async () => {
    if (!toggleBookingTarget || savingToggle) return;
    setSavingToggle(true);
    setActionError('');
    try {
      const conv = toggleBookingTarget;
      const nextValue = !conv.appointmentBooked;

      if (nextValue) {
        const res = await updateWhatsAppMessageFs(conv.id, {
          appointmentBooked: true,
          appointmentNumber: null,
        });
        if (!res?.ok) {
          setActionError(res?.error || 'Could not update booking status.');
          return;
        }
      } else {
        // Revert all manually-booked messages in this phone thread so status cleanly becomes Not Booked
        const manualTargets = (conv.messages || [conv]).filter(
          (m) => m.appointmentBooked && !m.appointmentNumber
        );
        const idsToUpdate = manualTargets.length > 0 ? manualTargets : [conv];
        const results = await Promise.all(
          idsToUpdate.map((m) =>
            updateWhatsAppMessageFs(m.id, {
              appointmentBooked: false,
              appointmentNumber: null,
            })
          )
        );
        const failed = results.find((r) => !r?.ok);
        if (failed) {
          setActionError(failed.error || 'Could not update booking status.');
          return;
        }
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

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return conversations.filter((item) => {
      if (statusFilter === 'Booked' && !item.appointmentBooked) return false;
      if (statusFilter === 'Not Booked' && item.appointmentBooked) return false;
      if (
        dateFilter &&
        item.date !== dateFilter &&
        !(item.messages || []).some((m) => m.date === dateFilter)
      ) {
        return false;
      }
      if (q) {
        const phoneStr = String(item.phone || '');
        const matchesPhone =
          phoneStr.toLowerCase().includes(q) ||
          (qDigits.length >= 4 && phoneStr.replace(/\D/g, '').includes(qDigits));
        const matchesName = String(item.patientName || '').toLowerCase().includes(q);
        const matchesApt = String(item.appointmentNumber || '').toLowerCase().includes(q);
        const matchesMessage = (item.messages || []).some((m) =>
          String(m.message || '').toLowerCase().includes(q)
        );
        if (!matchesPhone && !matchesName && !matchesApt && !matchesMessage) {
          return false;
        }
      }
      return true;
    });
  }, [conversations, statusFilter, dateFilter, searchTerm]);

  const todayYmd = getTodayYmd();

  const summary = useMemo(() => {
    const total = conversations.length;
    const totalMessages = messages.length;
    const todayCount = conversations.filter(
      (c) => c.date === todayYmd || (c.messages || []).some((m) => m.date === todayYmd)
    ).length;
    const booked = conversations.filter((c) => c.appointmentBooked).length;
    const notBooked = conversations.filter((c) => !c.appointmentBooked).length;
    return { total, totalMessages, todayCount, booked, notBooked };
  }, [conversations, messages.length, todayYmd]);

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
          label="Total Chats"
          value={summary.total}
          subtitle={`${summary.totalMessages} incoming message${summary.totalMessages === 1 ? '' : 's'}`}
          icon={MessageSquare}
          accent="teal"
        />
        <StatCard
          label="Active Today"
          value={summary.todayCount}
          subtitle="Patients messaged today"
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
                <th className="py-3 px-3">Latest Message</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {filteredConversations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-[#62777D]">
                    No incoming WhatsApp conversations match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredConversations.map((conv) => (
                  <tr
                    key={conv.threadKey}
                    className="hover:bg-[#F1FAF9] transition-colors"
                  >
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(conv.patientName)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium text-[#17343D] leading-snug">
                              {conv.patientName}
                            </p>
                            {conv.messageCount > 1 && (
                              <span
                                title={`${conv.messageCount} incoming messages from this number`}
                                className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#E8F6F5] border border-[#BCE3E1] text-[10px] font-semibold text-[#075B5B] tabular-nums"
                              >
                                {conv.messageCount} msgs
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#62777D] tabular-nums">
                            {conv.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 max-w-lg">
                      <button
                        type="button"
                        onClick={() => toggleExpandMessage(conv.threadKey)}
                        className="text-left group cursor-pointer w-full"
                        title={
                          expandedThreadKeys[conv.threadKey]
                            ? 'Click to collapse message'
                            : 'Click to view full message'
                        }
                      >
                        <p
                          className={`text-xs text-[#17343D] leading-relaxed ${
                            expandedThreadKeys[conv.threadKey] ? '' : 'line-clamp-2'
                          }`}
                        >
                          {conv.message}
                        </p>
                        {conv.mediaId && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#E8F6F5] border border-[#BCE3E1] text-[10.5px] font-semibold text-[#075B5B]">
                            <Paperclip className="h-3 w-3 text-[#159A9A]" />
                            {conv.mediaType === 'image'
                              ? 'Photo attached'
                              : conv.mediaFilename || 'Attachment'}
                          </span>
                        )}
                        {String(conv.message || '').length > 85 && (
                          <span className="text-[11px] font-medium text-[#159A9A] group-hover:underline">
                            {expandedThreadKeys[conv.threadKey]
                              ? 'Show less'
                              : 'Read full message'}
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <p className="text-[#17343D] text-xs font-medium">
                        {conv.date}
                      </p>
                      <p className="text-[#62777D] text-xs">{conv.time}</p>
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <div className="flex flex-col items-end gap-1">
                          {conv.appointmentBooked && conv.appointmentNumber ? (
                            <span
                              title={`Linked to appointment ${conv.appointmentNumber}. Manage from Appointments.`}
                              className="inline-flex"
                            >
                              <StatusBadge status="Booked" variant="appointment" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRequestToggleAppointmentBooked(conv)}
                              title="Click to update manual booking status"
                              className="cursor-pointer"
                            >
                              <StatusBadge
                                status={conv.appointmentBooked ? 'Booked' : 'Not Booked'}
                                variant="appointment"
                              />
                            </button>
                          )}
                          {conv.appointmentBooked && conv.appointmentNumber && (
                            <span className="text-[11px] font-mono text-[#075B5B]">
                              {conv.appointmentNumber}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setChatThreadKey(conv.threadKey)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-[#075B5B] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Reply className="h-3.5 w-3.5" />
                          Chat
                        </button>
                        {!conv.appointmentBooked && (
                          <button
                            type="button"
                            onClick={() => handleBookFromWhatsApp(conv)}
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
        onClose={() => setChatThreadKey(null)}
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
