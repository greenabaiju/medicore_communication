import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Search,
  Eye,
  User,
  Clock,
  FileText,
  Check,
  CalendarPlus,
  Pencil,
  Trash2,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { WorkflowTracker } from '../components/ui/WorkflowTracker';
import { Modal } from '../components/ui/Modal';
import {
  formatDateYmd,
  formatTime12h,
  getInitials,
} from '../utils/formatters';
import {
  loadStore,
  mutateStore,
  isValidPhone,
  namesMatch,
  phonesMatch,
  STORE_UPDATE_EVENT,
} from '../data/dummyStore';

export function CallManagement() {
  const navigate = useNavigate();
  const [allCalls, setAllCalls] = useState(() => loadStore().calls || []);
  const [callTypeTab, setCallTypeTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [appointmentFilter, setAppointmentFilter] = useState('All');
  const [selectedCallId, setSelectedCallId] = useState(
    () => (loadStore().calls || [])[0]?._id || null
  );

  const [syncedSnapshot, setSyncedSnapshot] = useState(() => {
    const first = (loadStore().calls || [])[0];
    return {
      id: first?._id || null,
      callType: first?.callType || 'Incoming',
      appointmentGiven: Boolean(first?.appointmentGiven),
      notes: first?.notes || '',
    };
  });
  const [editCallType, setEditCallType] = useState(
    () => (loadStore().calls || [])[0]?.callType || 'Incoming'
  );
  const [editAppointmentGiven, setEditAppointmentGiven] = useState(
    () => Boolean((loadStore().calls || [])[0]?.appointmentGiven)
  );
  const [editNotes, setEditNotes] = useState(
    () => (loadStore().calls || [])[0]?.notes || ''
  );
  const [feedback, setFeedback] = useState('');
  const [toggleBookingTarget, setToggleBookingTarget] = useState(null);

  // Edit & Delete Call Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editCallForm, setEditCallForm] = useState({
    callerName: '',
    callerPhone: '',
    callType: 'Incoming',
  });
  const [editModalError, setEditModalError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const sync = () => {
      const nextStore = loadStore();
      setAllCalls(nextStore.calls || []);
    };
    window.addEventListener(STORE_UPDATE_EVENT, sync);
    return () => window.removeEventListener(STORE_UPDATE_EVENT, sync);
  }, []);

  const calls = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allCalls.filter((c) => {
      const direction = c.callType === 'Outgoing' ? 'Outgoing' : 'Incoming';
      if (callTypeTab !== 'All' && direction !== callTypeTab) return false;
      if (appointmentFilter === 'Booked' && !c.appointmentGiven) return false;
      if (appointmentFilter === 'Not Booked' && c.appointmentGiven) return false;
      if (dateFilter && formatDateYmd(c.callDateTime) !== dateFilter) return false;
      if (q) {
        const hay = [
          c.callerName,
          c.callerPhone,
          c.patientId?.name,
          c.patientId?.patientCode,
          c.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allCalls, callTypeTab, appointmentFilter, dateFilter, searchTerm]);

  const selectedCall = useMemo(
    () => calls.find((c) => c._id === selectedCallId) || calls[0] || null,
    [calls, selectedCallId]
  );

  if (selectedCall) {
    const nextType = selectedCall.callType || 'Incoming';
    const nextBooked = Boolean(selectedCall.appointmentGiven);
    const nextNotes = selectedCall.notes || '';

    if (selectedCall._id !== syncedSnapshot.id) {
      setSyncedSnapshot({
        id: selectedCall._id,
        callType: nextType,
        appointmentGiven: nextBooked,
        notes: nextNotes,
      });
      setEditCallType(nextType);
      setEditAppointmentGiven(nextBooked);
      setEditNotes(nextNotes);
      setFeedback('');
    } else if (
      nextType !== syncedSnapshot.callType ||
      nextBooked !== syncedSnapshot.appointmentGiven ||
      nextNotes !== syncedSnapshot.notes
    ) {
      // External/cross-tab update: refresh fields that have no unsaved local edits
      if (editCallType === syncedSnapshot.callType) setEditCallType(nextType);
      if (editAppointmentGiven === syncedSnapshot.appointmentGiven) {
        setEditAppointmentGiven(nextBooked);
      }
      if (editNotes === syncedSnapshot.notes) setEditNotes(nextNotes);
      setSyncedSnapshot({
        id: selectedCall._id,
        callType: nextType,
        appointmentGiven: nextBooked,
        notes: nextNotes,
      });
    }
  }

  const selectCallForEdit = useCallback((call) => {
    if (!call) return;
    const nextType = call.callType || 'Incoming';
    const nextBooked = Boolean(call.appointmentGiven);
    const nextNotes = call.notes || '';
    setSelectedCallId(call._id);
    setSyncedSnapshot({
      id: call._id,
      callType: nextType,
      appointmentGiven: nextBooked,
      notes: nextNotes,
    });
    setEditCallType(nextType);
    setEditAppointmentGiven(nextBooked);
    setEditNotes(nextNotes);
    setFeedback('');
  }, []);

  const summary = useMemo(() => {
    const total = allCalls.length;
    const incoming = allCalls.filter((c) => c.callType !== 'Outgoing').length;
    const outgoing = allCalls.filter((c) => c.callType === 'Outgoing').length;
    const booked = allCalls.filter((c) => Boolean(c.appointmentGiven)).length;
    return { total, incoming, outgoing, booked };
  }, [allCalls]);

  const hasUnsavedChanges = Boolean(
    selectedCall &&
      (editCallType !== (selectedCall.callType || 'Incoming') ||
        editAppointmentGiven !== Boolean(selectedCall.appointmentGiven) ||
        editNotes.trim() !== String(selectedCall.notes || '').trim())
  );

  const handleBookFromCall = (call) => {
    const store = loadStore();
    const existingPatient = (store.patients || []).find(
      (p) =>
        (call.patientId?._id && p._id === call.patientId._id) ||
        phonesMatch(p.phone, call.callerPhone) ||
        namesMatch(p.name, call.callerName)
    );

    if (existingPatient) {
      if (call.patientId?._id !== existingPatient._id) {
        mutateStore((current) => ({
          ...current,
          calls: (current.calls || []).map((c) =>
            c._id === call._id
              ? {
                  ...c,
                  patientId: {
                    _id: existingPatient._id,
                    patientCode: existingPatient.patientCode,
                    name: existingPatient.name,
                    phone: existingPatient.phone,
                    email: existingPatient.email || '',
                  },
                }
              : c
          ),
        }));
      }
      navigate(
        `/appointments?patientId=${encodeURIComponent(existingPatient._id)}&source=Call&refId=${encodeURIComponent(call._id)}`
      );
      return;
    }

    navigate(
      `/appointments?newCallerName=${encodeURIComponent(call.callerName || '')}&newCallerPhone=${encodeURIComponent(call.callerPhone || '')}&source=Call&refId=${encodeURIComponent(call._id)}`
    );
  };

  const handleRequestToggleAppointmentBooked = (call) => {
    if (call.appointmentGiven && call.appointmentNumber) {
      return;
    }
    setToggleBookingTarget(call);
  };

  const handleConfirmToggleAppointmentBooked = () => {
    if (!toggleBookingTarget) return;
    const call = toggleBookingTarget;
    const nextValue = !call.appointmentGiven;
    mutateStore((store) => ({
      ...store,
      calls: (store.calls || []).map((c) =>
        c._id === call._id
          ? {
              ...c,
              appointmentGiven: nextValue,
              appointmentNumber: nextValue ? c.appointmentNumber || null : null,
            }
          : c
      ),
    }));
    if (selectedCall?._id === call._id) {
      setEditAppointmentGiven(nextValue);
    }
    setToggleBookingTarget(null);
  };

  const handleSaveCallDetails = () => {
    if (!selectedCall) return;
    mutateStore((store) => ({
      ...store,
      calls: (store.calls || []).map((c) =>
        c._id === selectedCall._id
          ? {
              ...c,
              callType: editCallType,
              appointmentGiven: editAppointmentGiven,
              notes: editNotes.trim(),
            }
          : c
      ),
    }));
    setFeedback('Call details updated successfully.');
  };

  const openEditCallModal = (call) => {
    if (!call) return;
    setEditCallForm({
      callerName: call.callerName || '',
      callerPhone: call.callerPhone || '',
      callType: call.callType || 'Incoming',
    });
    setEditModalError('');
    setEditModalOpen(true);
  };

  const handleUpdateCallInfo = (e) => {
    e.preventDefault();
    if (!selectedCall) return;
    setEditModalError('');
    if (!editCallForm.callerName.trim() || !editCallForm.callerPhone.trim()) {
      setEditModalError('Caller name and phone number are required.');
      return;
    }
    if (!isValidPhone(editCallForm.callerPhone)) {
      setEditModalError('Please enter a valid phone number (7–15 digits).');
      return;
    }

    mutateStore((store) => ({
      ...store,
      calls: (store.calls || []).map((c) =>
        c._id === selectedCall._id
          ? {
              ...c,
              callerName: editCallForm.callerName.trim(),
              callerPhone: editCallForm.callerPhone.trim(),
              callType: editCallForm.callType,
            }
          : c
      ),
    }));
    setEditCallType(editCallForm.callType);
    setEditModalOpen(false);
    setFeedback('Call information updated.');
  };

  const handleConfirmDeleteCall = () => {
    if (!deleteTarget) return;
    const store = loadStore();
    if (deleteTarget.appointmentNumber) {
      const linkedApt = (store.appointments || []).find(
        (a) =>
          a.appointmentNumber === deleteTarget.appointmentNumber &&
          (a.status === 'Pending' || a.status === 'Confirmed')
      );
      if (linkedApt) {
        setDeleteError(
          `Cannot delete this call because it is linked to active appointment ${linkedApt.appointmentNumber}. Cancel that appointment first.`
        );
        return;
      }
    }

    const removedId = deleteTarget._id;
    mutateStore((current) => ({
      ...current,
      calls: (current.calls || []).filter((c) => c._id !== removedId),
    }));
    setDeleteTarget(null);
    setDeleteError('');
    if (selectedCallId === removedId) {
      setSelectedCallId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
          value={summary.total}
          subtitle="Logged across reception desk"
          icon={PhoneCall}
          accent="teal"
        />
        <StatCard
          label="Incoming Calls"
          value={summary.incoming}
          subtitle="Received from patients"
          icon={PhoneIncoming}
          accent="green"
        />
        <StatCard
          label="Outgoing Calls"
          value={summary.outgoing}
          subtitle="Reminders & callbacks"
          icon={PhoneOutgoing}
          accent="blue"
        />
        <StatCard
          label="Appointments Booked"
          value={summary.booked}
          subtitle="Converted from calls"
          icon={CalendarPlus}
          accent="teal"
        />
      </div>

      {/* Filters & Call Log Table */}
      <div className="hospital-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Type Tabs */}
          <div className="inline-flex items-center p-1 bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl self-start">
            {['All', 'Incoming', 'Outgoing'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCallTypeTab(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  callTypeTab === tab
                    ? 'bg-[#159A9A] text-white shadow-xs'
                    : 'text-[#62777D] hover:text-[#075B5B]'
                }`}
              >
                {tab === 'All' ? 'All Calls' : tab}
              </button>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-2xl lg:justify-end">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search patient name or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by date"
            />

            <select
              value={callTypeTab}
              onChange={(e) => setCallTypeTab(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Incoming">Incoming</option>
              <option value="Outgoing">Outgoing</option>
            </select>

            <select
              value={appointmentFilter}
              onChange={(e) => setAppointmentFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              aria-label="Filter by appointment booked"
            >
              <option value="All">All Appointments</option>
              <option value="Booked">Booked</option>
              <option value="Not Booked">Not Booked</option>
            </select>
          </div>
        </div>

        {/* Call Records Table */}
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Call Date &amp; Time</th>
                <th className="py-3 px-4">Appointment Booked</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {calls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#62777D]">
                    No calls match the selected filters.
                  </td>
                </tr>
              ) : (
                calls.map((call) => {
                  const isSelected = selectedCall?._id === call._id;
                  const callerName =
                    call.callerName || call.patientId?.name || 'Unknown Caller';
                  const callDirection =
                    call.callType === 'Outgoing' ? 'Outgoing' : 'Incoming';
                  return (
                    <tr
                      key={call._id}
                      onClick={() => selectCallForEdit(call)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#E8F6F5]/75' : 'hover:bg-[#F1FAF9]'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(callerName)}
                          </div>
                          <p className="font-medium text-[#17343D]">{callerName}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#17343D] whitespace-nowrap tabular-nums">
                        {call.callerPhone}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                            callDirection === 'Outgoing'
                              ? 'bg-[#DDF3F2] text-[#075B5B] border-[#BCE3E1]'
                              : 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                          }`}
                        >
                          {callDirection === 'Outgoing' ? (
                            <PhoneOutgoing className="h-3.5 w-3.5 text-[#159A9A]" />
                          ) : (
                            <PhoneIncoming className="h-3.5 w-3.5 text-[#16865D]" />
                          )}
                          {callDirection}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        <p className="text-[#17343D] text-xs font-medium">
                          {formatDateYmd(call.callDateTime)}
                        </p>
                        <p className="text-[#62777D] text-xs">
                          {formatTime12h(call.callDateTime)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          {call.appointmentGiven && call.appointmentNumber ? (
                            <span
                              title={`Linked to appointment ${call.appointmentNumber}. Manage from Appointments.`}
                              className="inline-flex"
                            >
                              <StatusBadge status="Booked" variant="appointment" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRequestToggleAppointmentBooked(call);
                              }}
                              title="Click to update manual booking status"
                              className="cursor-pointer"
                            >
                              <StatusBadge
                                status={call.appointmentGiven ? 'Booked' : 'Not Booked'}
                                variant="appointment"
                              />
                            </button>
                          )}
                          {call.appointmentGiven && call.appointmentNumber && (
                            <span className="text-[11px] font-mono text-[#075B5B]">
                              {call.appointmentNumber}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!call.appointmentGiven && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBookFromCall(call);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              Book
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectCallForEdit(call);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Call Details Preview Panel */}
      {selectedCall && (
        <section className="hospital-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(selectedCall.callerName || selectedCall.patientId?.name)}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[15px] font-semibold text-[#17343D]">
                    Call Details — {selectedCall.callerName || 'Unknown Caller'}
                  </h2>
                  <span className="text-xs font-semibold text-[#075B5B] bg-[#DDF3F2] px-2.5 py-0.5 rounded-full">
                    {selectedCall.source || 'Manual'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                      selectedCall.callType === 'Outgoing'
                        ? 'bg-[#DDF3F2] text-[#075B5B] border-[#BCE3E1]'
                        : 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                    }`}
                  >
                    {selectedCall.callType === 'Outgoing' ? 'Outgoing' : 'Incoming'}
                  </span>
                </div>
                <p className="text-xs text-[#62777D] mt-0.5 tabular-nums">
                  {selectedCall.callerPhone} • {formatDateYmd(selectedCall.callDateTime)} at{' '}
                  {formatTime12h(selectedCall.callDateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge
                status={selectedCall.appointmentGiven ? 'Booked' : 'Not Booked'}
                variant="appointment"
              />
              <button
                type="button"
                onClick={() => openEditCallModal(selectedCall)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Call
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteTarget(selectedCall);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-xs font-medium text-[#A83838] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          <WorkflowTracker
            channel="call"
            status={selectedCall.callType === 'Outgoing' ? 'Outgoing' : 'Incoming'}
            appointmentGiven={selectedCall.appointmentGiven}
          />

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
                  <p className="font-medium text-[#17343D]">
                    {selectedCall.patientId?.patientCode ? (
                      <span className="font-mono text-[#075B5B]">
                        {selectedCall.patientId.patientCode}
                      </span>
                    ) : (
                      <span className="text-xs text-[#62777D]">
                        Auto-generated on booking
                      </span>
                    )}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#62777D]">Phone</p>
                  <p className="font-medium text-[#17343D] tabular-nums">
                    {selectedCall.callerPhone}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#62777D]">Email</p>
                  <p className="font-medium text-[#17343D] truncate">
                    {selectedCall.patientId?.email || 'Not provided'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#62777D]">Call Source</p>
                  <p className="font-medium text-[#17343D]">
                    {selectedCall.source || 'Manual'}
                  </p>
                </div>
              </div>
            </div>

            {/* Call & Status Update */}
            <div className="rounded-xl border border-[#DCEDEC] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                <Clock className="h-3.5 w-3.5 text-[#159A9A]" />
                Call &amp; Appointment Info
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="min-w-0 sm:col-span-2">
                  <p className="text-xs text-[#62777D]">Assigned To</p>
                  <p className="font-medium text-[#17343D] truncate">
                    {selectedCall.assignedTo?.name || 'Front Desk'}
                  </p>
                </div>
                <div className="min-w-0">
                  <label className="block text-xs text-[#62777D] mb-1">Status</label>
                  <select
                    value={editCallType}
                    onChange={(e) => setEditCallType(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#F1FAF9] border border-[#DCEDEC] rounded-lg text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                  >
                    <option value="Incoming">Incoming</option>
                    <option value="Outgoing">Outgoing</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="block text-xs text-[#62777D] mb-1">Appointment Given</label>
                  <select
                    value={editAppointmentGiven ? 'yes' : 'no'}
                    disabled={Boolean(selectedCall.appointmentGiven && selectedCall.appointmentNumber)}
                    onChange={(e) => setEditAppointmentGiven(e.target.value === 'yes')}
                    title={
                      selectedCall.appointmentGiven && selectedCall.appointmentNumber
                        ? `Linked to ${selectedCall.appointmentNumber}. Cancel from Appointments to unlink.`
                        : undefined
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-[#F1FAF9] border border-[#DCEDEC] rounded-lg text-[#17343D] focus:outline-none focus:border-[#159A9A] disabled:opacity-65 disabled:cursor-not-allowed"
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes (Booked)</option>
                  </select>
                  {selectedCall.appointmentGiven && selectedCall.appointmentNumber && (
                    <p className="text-[10px] text-[#075B5B] mt-1 font-mono">
                      Synced with {selectedCall.appointmentNumber}
                    </p>
                  )}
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
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add reception follow-up notes..."
                className="w-full flex-1 p-3 text-xs leading-relaxed bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  {hasUnsavedChanges ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FDF4E3] border border-[#F2D9AA] text-[10.5px] font-semibold text-[#9A6B16]">
                      Unsaved changes
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#159A9A] font-medium truncate">
                      {feedback}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!hasUnsavedChanges}
                  onClick={handleSaveCallDetails}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Confirm Manual Appointment Status Change Modal */}
      <Modal
        open={Boolean(toggleBookingTarget)}
        onClose={() => setToggleBookingTarget(null)}
        title={
          toggleBookingTarget?.appointmentGiven
            ? 'Mark Call as Not Booked?'
            : 'Mark Call as Booked Manually?'
        }
        subtitle={
          toggleBookingTarget
            ? `${toggleBookingTarget.callerName} (${toggleBookingTarget.callerPhone})`
            : ''
        }
      >
        {toggleBookingTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#62777D] leading-relaxed">
              {toggleBookingTarget.appointmentGiven
                ? 'This call was manually marked as Booked (no linked Appointment ID). Do you want to revert it to Not Booked?'
                : 'To schedule an actual consultation and auto-link an Appointment ID, click "Book Appointment" below. Or you can mark this call as Booked manually without creating a calendar slot.'}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setToggleBookingTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[#DCEDEC] text-xs font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              {!toggleBookingTarget.appointmentGiven && (
                <button
                  type="button"
                  onClick={() => {
                    const target = toggleBookingTarget;
                    setToggleBookingTarget(null);
                    handleBookFromCall(target);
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
                {toggleBookingTarget.appointmentGiven
                  ? 'Yes, Mark Not Booked'
                  : 'Mark Manually'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Call Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Call Record"
        subtitle="Correct caller details or call status."
      >
        <form onSubmit={handleUpdateCallInfo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Caller Name *
              </label>
              <input
                type="text"
                required
                value={editCallForm.callerName}
                onChange={(e) =>
                  setEditCallForm({ ...editCallForm, callerName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={editCallForm.callerPhone}
                onChange={(e) =>
                  setEditCallForm({ ...editCallForm, callerPhone: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Status
              </label>
              <select
                value={editCallForm.callType}
                onChange={(e) =>
                  setEditCallForm({ ...editCallForm, callType: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              >
                <option value="Incoming">Incoming</option>
                <option value="Outgoing">Outgoing</option>
              </select>
            </div>
          </div>

          {editModalError && <p className="text-xs text-[#A83838]">{editModalError}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Save Call Info
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Call Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title="Delete Call Record?"
        subtitle={
          deleteTarget
            ? `${deleteTarget.callerName} (${deleteTarget.callerPhone})`
            : ''
        }
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#62777D] leading-relaxed">
              This will permanently remove this call log entry from Call Management. Use this to clean up accidental or duplicate entries.
            </p>
            {deleteError && (
              <div className="p-3 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs text-[#A83838] font-medium">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCall}
                className="px-4 py-2 rounded-xl bg-[#D95C5C] hover:bg-[#B84545] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Yes, Delete Call
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
