import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  PhoneCall,
  MessageSquare,
  CalendarCheck2,
  Mail,
  Phone,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  FileText,
  X,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import {
  formatDateYmd,
  formatTime12h,
  getInitials,
} from '../utils/formatters';
import {
  getPatientVisitSummary,
  isSlotInPast,
  phonesMatch,
  isValidPhone,
  isValidEmail,
} from '../data/dummyStore';
import { useCrm } from '../firebase/useCrm';
import {
  archivePatientFs,
  createPatientFs,
  updatePatientAcrossFirestore,
} from '../firebase/crmActions';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const EMPTY_PATIENT = {
  name: '',
  phone: '',
  email: '',
  age: '',
  gender: 'Female',
  bloodGroup: '',
  address: '',
  source: 'Walk-in',
  notes: '',
};

export function Patients() {
  const {
    user,
    patients: allPatients,
    calls: allCalls,
    whatsappMessages: allWhatsappMessages,
    appointments: allAppointments,
  } = useCrm();
  const canEdit =
    user?.role === 'admin' ||
    user?.role === 'doctor' ||
    user?.role === 'receptionist';

  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const [localSearch, setLocalSearch] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setLocalSearch(urlSearch);
  }

  const searchTerm = localSearch;
  const setSearchTerm = (val) => {
    setLocalSearch(val);
    if (urlSearch && val !== urlSearch) {
      setSearchParams({}, { replace: true });
    }
  };

  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const openProfileModal = (patient) => {
    if (!patient) return;
    setSelectedPatientId(patient._id);
    setProfileModalOpen(true);
  };

  // Add / Edit Patient Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_PATIENT);
  const [modalError, setModalError] = useState('');
  const [savingPatient, setSavingPatient] = useState(false);

  // Delete Patient Modal & Banner
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deletingPatient, setDeletingPatient] = useState(false);
  const [actionBanner, setActionBanner] = useState('');

  // Show-all history toggles per section
  const [showAllCalls, setShowAllCalls] = useState(false);
  const [showAllWa, setShowAllWa] = useState(false);
  const [showAllApts, setShowAllApts] = useState(false);
  const [prevPatientIdForHistory, setPrevPatientIdForHistory] = useState(selectedPatientId);
  if (selectedPatientId !== prevPatientIdForHistory) {
    setPrevPatientIdForHistory(selectedPatientId);
    setShowAllCalls(false);
    setShowAllWa(false);
    setShowAllApts(false);
  }

  const patients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const list = allPatients || [];
    if (!q) return list;
    return list.filter((p) => {
      const hay = [p.name, p.patientCode, p.phone, p.email]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) return true;
      if (qDigits.length >= 4 && String(p.phone || '').replace(/\D/g, '').includes(qDigits)) {
        return true;
      }
      return false;
    });
  }, [allPatients, searchTerm]);

  const visitSummaryByPatientId = useMemo(() => {
    const map = {};
    const allApts = allAppointments || [];
    (allPatients || []).forEach((p) => {
      map[p._id] = getPatientVisitSummary(p, allApts);
    });
    return map;
  }, [allPatients, allAppointments]);

  const selectedPatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return (allPatients || []).find((p) => p._id === selectedPatientId) || null;
  }, [allPatients, selectedPatientId]);

  const selectedPatientVisitSummary = selectedPatient
    ? visitSummaryByPatientId[selectedPatient._id] ||
      getPatientVisitSummary(selectedPatient, allAppointments || [])
    : null;

  const callHistory = useMemo(() => {
    if (!selectedPatient) return [];
    return (allCalls || []).filter((c) => {
      if ((c.patientId?._id || c.patientId) === selectedPatient._id) return true;
      return phonesMatch(selectedPatient.phone, c.callerPhone);
    });
  }, [selectedPatient, allCalls]);

  const waHistory = useMemo(() => {
    if (!selectedPatient) return [];
    return (allWhatsappMessages || []).filter((m) => {
      if (m.type === 'Outgoing') return false;
      if (m.patientId === selectedPatient._id) return true;
      return phonesMatch(selectedPatient.phone, m.phone);
    });
  }, [selectedPatient, allWhatsappMessages]);

  const appointmentHistory = useMemo(() => {
    if (!selectedPatient) return [];
    return (allAppointments || [])
      .filter((a) => {
        if ((a.patientId?._id || a.patientId) === selectedPatient._id) return true;
        return phonesMatch(selectedPatient.phone, a.patientId?.phone);
      })
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        return `${b.appointmentDate || ''} ${b.timeSlot || ''}`.localeCompare(
          `${a.appointmentDate || ''} ${a.timeSlot || ''}`
        );
      });
  }, [selectedPatient, allAppointments]);

  const openAddModal = (prefillQuery = '') => {
    setEditingId(null);
    const trimmed = typeof prefillQuery === 'string' ? prefillQuery.trim() : '';
    const looksLikePhone =
      trimmed && /^[\d\s+\-()]+$/.test(trimmed) && trimmed.replace(/\D/g, '').length >= 4;
    setFormState({
      ...EMPTY_PATIENT,
      name: trimmed && !looksLikePhone ? trimmed : '',
      phone: looksLikePhone ? trimmed : '',
    });
    setModalError('');
    setModalOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingId(patient._id);
    setFormState({
      name: patient.name || '',
      phone: patient.phone || '',
      email: patient.email || '',
      age: patient.age ?? '',
      gender: patient.gender || 'Female',
      bloodGroup: patient.bloodGroup || '',
      address: patient.address || '',
      source: patient.source || 'Manual',
      notes: patient.notes || '',
    });
    setModalError('');
    setModalOpen(true);
  };

  const handleConfirmDeletePatient = async () => {
    if (!deleteTarget || deletingPatient) return;
    setDeleteError('');
    setDeletingPatient(true);
    try {
      const removedId = deleteTarget._id;
      const removedName = deleteTarget.name;
      const res = await archivePatientFs(removedId, allAppointments || []);
      if (!res.ok) {
        setDeleteError(res.error || 'Could not remove patient record.');
        return;
      }
      setDeleteTarget(null);
      setDeleteError('');
      if (selectedPatientId === removedId) {
        setSelectedPatientId(null);
      }
      setActionBanner(`Removed patient record for ${removedName}.`);
    } catch (err) {
      setDeleteError(err?.message || 'Could not remove patient record.');
    } finally {
      setDeletingPatient(false);
    }
  };

  const handleSubmitPatient = async (e) => {
    e.preventDefault();
    if (savingPatient) return;
    setModalError('');
    if (!formState.name.trim() || !formState.phone.trim()) {
      setModalError('Full name and mobile number are required.');
      return;
    }

    const normalizedPhone = formState.phone.trim();
    if (!isValidPhone(normalizedPhone)) {
      setModalError('Please enter a valid mobile number (7–15 digits).');
      return;
    }

    if (formState.email.trim() && !isValidEmail(formState.email)) {
      setModalError('Please enter a valid email address.');
      return;
    }

    setSavingPatient(true);
    try {
      if (editingId) {
        const result = await updatePatientAcrossFirestore(
          editingId,
          formState,
          allPatients || []
        );
        if (!result.ok) {
          setModalError(result.error);
          return;
        }
        setActionBanner(
          `Updated patient details for ${result.patient.name} across all records.`
        );
      } else {
        const result = await createPatientFs(formState, allPatients || []);
        if (!result.ok) {
          setModalError(result.error);
          return;
        }
        setSelectedPatientId(result.patient._id);
        setActionBanner(
          `Registered ${result.patient.name} (${result.patient.patientCode}).`
        );
      }
      setModalOpen(false);
    } catch (err) {
      setModalError(err?.message || 'Failed to save patient details.');
    } finally {
      setSavingPatient(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
              Patient Management
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] border border-[#BCE3E1] text-xs font-semibold text-[#075B5B] tabular-nums">
              {(allPatients || []).length} Registered
            </span>
          </div>
          <p className="text-sm text-[#62777D] mt-0.5">
            Directory of all registered hospital patients with call, WhatsApp, and appointment history.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative sm:w-72">
            <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, ID, phone, or email..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
            />
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => openAddModal('')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Patient
            </button>
          )}
        </div>
      </div>

      {actionBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] text-xs font-medium text-[#075B5B] flex items-center justify-between gap-2">
          <span>{actionBanner}</span>
          <button
            type="button"
            onClick={() => setActionBanner('')}
            aria-label="Dismiss message"
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Patient Directory Table */}
      <div className="hospital-card p-5">
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-3">Patient Name</th>
                <th className="py-3 px-3">Phone Number</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Patient ID</th>
                <th className="py-3 px-3">Source</th>
                <th className="py-3 px-3">Registered</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-sm">
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <p className="text-xs text-[#62777D]">
                      {searchTerm.trim()
                        ? `No patient found matching "${searchTerm.trim()}".`
                        : 'No patients found.'}
                    </p>
                    {searchTerm.trim() && canEdit && (
                      <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openAddModal(searchTerm.trim())}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add New Patient
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                patients.map((patient) => {
                  const isSelected = selectedPatient?._id === patient._id;
                  const visitInfo =
                    visitSummaryByPatientId[patient._id] ||
                    getPatientVisitSummary(patient, allAppointments || []);
                  const metaBits = [
                    patient.age !== null && patient.age !== '' && patient.age !== undefined
                      ? `${patient.age} yrs`
                      : null,
                    patient.gender || null,
                    patient.bloodGroup || null,
                  ].filter(Boolean);
                  return (
                    <tr
                      key={patient._id}
                      onClick={() => openProfileModal(patient)}
                      className={`cursor-pointer transition-colors ${
                        isSelected && profileModalOpen
                          ? 'bg-[#E8F6F5]/75'
                          : 'hover:bg-[#F1FAF9]'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(patient.name)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-semibold text-[#17343D]">{patient.name}</p>
                              {visitInfo.isReturning ? (
                                <span
                                  title={`Returning patient — ${visitInfo.completedCount} completed ${visitInfo.completedCount === 1 ? 'visit' : 'visits'}${visitInfo.lastCompletedVisit ? ` (last: ${visitInfo.lastCompletedVisit.appointmentDate})` : ''}`}
                                  className="px-1.5 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[10px] font-semibold text-[#116445]"
                                >
                                  Visited ({visitInfo.completedCount})
                                </span>
                              ) : (
                                <span
                                  title={
                                    visitInfo.upcomingCount > 0
                                      ? `First-time visitor — ${visitInfo.upcomingCount} upcoming booking`
                                      : 'First-time visitor — no completed visits yet'
                                  }
                                  className="px-1.5 py-0.5 rounded-full bg-[#F1FAF9] border border-[#DCEDEC] text-[10px] font-semibold text-[#62777D]"
                                >
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#62777D]">
                              {metaBits.length > 0 ? metaBits.join(' • ') : 'Outpatient'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#17343D] whitespace-nowrap tabular-nums">
                        {patient.phone}
                      </td>
                      <td className="py-3 px-3 text-[#62777D]">
                        {patient.email || '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-medium text-[#075B5B]">
                          {patient.patientCode || 'PT-NEW'}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold">
                          {patient.source || 'Manual'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#17343D] whitespace-nowrap tabular-nums">
                        {formatDateYmd(patient.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPatientId(patient._id);
                                openEditModal(patient);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-xs font-semibold text-[#075B5B] transition-colors cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openProfileModal(patient);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] hover:text-[#075B5B] text-xs font-medium text-[#17343D] transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Profile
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

      {/* Patient Profile & Details Modal */}
      <Modal
        open={Boolean(profileModalOpen && selectedPatient)}
        onClose={() => setProfileModalOpen(false)}
        title={selectedPatient ? `Patient Profile — ${selectedPatient.name}` : 'Patient Profile'}
        subtitle={
          selectedPatient
            ? `${selectedPatient.patientCode || 'PT-NEW'} • Registered on ${formatDateYmd(selectedPatient.createdAt)}`
            : ''
        }
        maxWidth="max-w-4xl"
      >
        {selectedPatient && (
          <div className="space-y-5">
            {/* Header Bar with Avatar, Visit Badge & Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCEDEC]">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-2xl bg-[#075B5B] text-white font-bold text-base flex items-center justify-center shrink-0">
                  {getInitials(selectedPatient.name)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-[#17343D]">
                      {selectedPatient.name}
                    </h3>
                    <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B]">
                      {selectedPatient.patientCode || 'PT-NEW'}
                    </span>
                    {selectedPatientVisitSummary?.isReturning ? (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[#116445]">
                        Returning Patient • {selectedPatientVisitSummary.completedCount}{' '}
                        {selectedPatientVisitSummary.completedCount === 1 ? 'visit' : 'visits'}
                        {selectedPatientVisitSummary.lastCompletedVisit
                          ? ` (Last: ${selectedPatientVisitSummary.lastCompletedVisit.appointmentDate})`
                          : ''}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1FAF9] border border-[#DCEDEC] text-[#62777D]">
                        First-Time Visitor
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#62777D] mt-0.5">
                    {[
                      selectedPatient.age !== null &&
                      selectedPatient.age !== '' &&
                      selectedPatient.age !== undefined
                        ? `${selectedPatient.age} yrs`
                        : null,
                      selectedPatient.gender || null,
                      selectedPatient.bloodGroup
                        ? `Blood Group ${selectedPatient.bloodGroup}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Registered Patient'}
                  </p>
                </div>
              </div>

              {canEdit && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      openEditModal(selectedPatient);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-xs font-semibold text-[#075B5B] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      setDeleteError('');
                      setDeleteTarget(selectedPatient);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-xs font-semibold text-[#A83838] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Structured Patient Details Grid */}
            <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075B5B] mb-3">
                Patient Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Mobile Number</p>
                  <p className="font-semibold text-[#17343D] mt-0.5 tabular-nums flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                    <span className="truncate">{selectedPatient.phone || '—'}</span>
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Email Address</p>
                  <p className="font-semibold text-[#17343D] mt-0.5 flex items-center gap-1.5 min-w-0">
                    <Mail className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                    <span className="truncate">
                      {selectedPatient.email || 'Not provided'}
                    </span>
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Age &amp; Gender</p>
                  <p className="font-semibold text-[#17343D] mt-0.5">
                    {[
                      selectedPatient.age !== null &&
                      selectedPatient.age !== '' &&
                      selectedPatient.age !== undefined
                        ? `${selectedPatient.age} yrs`
                        : null,
                      selectedPatient.gender || null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Not specified'}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Blood Group</p>
                  <p className="font-semibold text-[#075B5B] mt-0.5">
                    {selectedPatient.bloodGroup || 'Not recorded'}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Registration Source</p>
                  <p className="font-semibold text-[#17343D] mt-0.5">
                    {selectedPatient.source || 'Manual'}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5">
                  <p className="text-[10.5px] text-[#62777D]">Registered Date</p>
                  <p className="font-semibold text-[#17343D] mt-0.5 tabular-nums">
                    {formatDateYmd(selectedPatient.createdAt)}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-[#DCEDEC] px-3 py-2.5 sm:col-span-2">
                  <p className="text-[10.5px] text-[#62777D]">Address</p>
                  <p className="font-semibold text-[#17343D] mt-0.5 flex items-center gap-1.5 min-w-0">
                    <MapPin className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                    <span className="truncate">
                      {selectedPatient.address || 'No address recorded'}
                    </span>
                  </p>
                </div>
              </div>

              {selectedPatient.notes && (
                <div className="mt-3 rounded-lg bg-white border border-[#DCEDEC] px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                  <FileText className="h-4 w-4 text-[#159A9A] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold text-[#075B5B]">Clinical Notes</p>
                    <p className="text-[#17343D] mt-0.5 leading-relaxed">
                      {selectedPatient.notes}
                    </p>
                  </div>
                </div>
              )}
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
                  {callHistory.length}
                </span>
              </div>

              {callHistory.length === 0 ? (
                <p className="text-xs text-[#62777D] py-3">No calls recorded for this patient.</p>
              ) : (
                <>
                  {(showAllCalls ? callHistory : callHistory.slice(0, 3)).map((call) => (
                    <div
                      key={call._id}
                      className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#17343D]">
                          {formatDateYmd(call.callDateTime)}
                        </span>
                        <span className="text-[#62777D] tabular-nums">
                          {formatTime12h(call.callDateTime)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            call.callType === 'Outgoing'
                              ? 'bg-[#DDF3F2] text-[#075B5B] border-[#BCE3E1]'
                              : 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                          }`}
                        >
                          {call.callType === 'Outgoing' ? 'Outgoing' : 'Incoming'}
                        </span>
                        <StatusBadge
                          status={call.appointmentGiven ? 'Booked' : 'Not Booked'}
                          variant="appointment"
                          size="xs"
                        />
                      </div>
                      {call.notes && (
                        <p className="text-xs text-[#62777D] leading-relaxed">
                          {call.notes}
                        </p>
                      )}
                    </div>
                  ))}
                  {callHistory.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCalls((prev) => !prev)}
                      className="w-full py-1.5 text-xs font-semibold text-[#075B5B] hover:text-[#159A9A] cursor-pointer"
                    >
                      {showAllCalls ? 'Show less' : `Show all (${callHistory.length})`}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* WhatsApp History */}
            <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#159A9A]" />
                  WhatsApp History
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[10.5px] font-semibold tabular-nums">
                  {waHistory.length}
                </span>
              </div>

              {waHistory.length === 0 ? (
                <p className="text-xs text-[#62777D] py-3">
                  No WhatsApp messages for this patient.
                </p>
              ) : (
                <>
                  {(showAllWa ? waHistory : waHistory.slice(0, 3)).map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white space-y-2"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <StatusBadge
                          status={msg.appointmentBooked ? 'Booked' : 'Not Booked'}
                          variant="appointment"
                          size="xs"
                        />
                      </div>
                      <div className="text-xs p-2 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-[#17343D]">
                        <p className="text-[10px] text-[#62777D] mb-0.5">
                          {msg.date} • {msg.time}
                        </p>
                        <p>{msg.message}</p>
                      </div>
                    </div>
                  ))}
                  {waHistory.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllWa((prev) => !prev)}
                      className="w-full py-1.5 text-xs font-semibold text-[#075B5B] hover:text-[#159A9A] cursor-pointer"
                    >
                      {showAllWa ? 'Show less' : `Show all (${waHistory.length})`}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Appointment History */}
            <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075B5B]">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-[#159A9A]" />
                  Appointment History
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] text-[#075B5B] text-[10.5px] font-semibold tabular-nums">
                  {appointmentHistory.length}
                </span>
              </div>

              {appointmentHistory.length === 0 ? (
                <p className="text-xs text-[#62777D] py-3">
                  No appointments scheduled for this patient.
                </p>
              ) : (
                <>
                  {(showAllApts
                    ? appointmentHistory
                    : appointmentHistory.slice(0, 4)
                  ).map((apt, idx) => {
                    const isOverdue =
                      (apt.status === 'Confirmed' || apt.status === 'Pending') &&
                      isSlotInPast(apt.appointmentDate, apt.timeSlot);
                    return (
                    <div
                      key={apt._id}
                      className="p-3.5 rounded-xl border border-[#DCEDEC] bg-white flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-semibold text-[#17343D]">
                            {apt.appointmentType || 'Consultation'}
                          </p>
                          {idx === 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#DDF3F2] text-[10px] font-semibold text-[#075B5B]">
                              Latest
                            </span>
                          )}
                          {isOverdue && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#FFF1E6] border border-[#F9CEB0] text-[10px] font-semibold text-[#B54708]">
                              Overdue
                            </span>
                          )}
                          {(apt.isRescheduled || (apt.rescheduleHistory?.length || 0) > 0) && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#DDF3F2] border border-[#159A9A]/45 text-[10px] font-semibold text-[#075B5B]">
                              Rescheduled
                              {(apt.rescheduleHistory?.length || 0) > 1
                                ? ` (${apt.rescheduleHistory.length}x)`
                                : ''}
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-[#62777D] mt-0.5">
                          {apt.doctorId?.name || 'Doctor'} • Via{' '}
                          {!apt.source || apt.source === 'Reception' ? 'Walk-in' : apt.source}
                        </p>
                        <p className="text-[11px] font-medium text-[#159A9A] mt-1 tabular-nums">
                          {apt.appointmentDate} • {formatTime12h(apt.timeSlot)}
                        </p>
                        {(apt.rescheduleHistory?.length || 0) > 0 && (
                          <div className="mt-1.5 space-y-1 border-l-2 border-[#BCE3E1] pl-2">
                            {apt.rescheduleHistory.map((rs, rsIdx) => (
                              <p
                                key={rs.id || rsIdx}
                                className="text-[10.5px] text-[#62777D] tabular-nums"
                              >
                                #{rsIdx + 1}: {rs.fromDate} {formatTime12h(rs.fromSlot)} →{' '}
                                <span className="font-semibold text-[#075B5B]">
                                  {rs.toDate} {formatTime12h(rs.toSlot)}
                                </span>
                                {rs.reason ? ` (${rs.reason})` : ''}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <StatusBadge
                          status={apt.status}
                          variant="appointment"
                          size="xs"
                        />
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
                      </div>
                    </div>
                    );
                  })}
                  {appointmentHistory.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllApts((prev) => !prev)}
                      className="w-full py-1.5 text-xs font-semibold text-[#075B5B] hover:text-[#159A9A] cursor-pointer"
                    >
                      {showAllApts
                        ? 'Show less'
                        : `Show all (${appointmentHistory.length})`}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Patient Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Patient Details' : 'Register New Patient'}
        subtitle="Patient records sync in real time across all clinic devices."
      >
        <form onSubmit={handleSubmitPatient} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="e.g. Rajesh Nair"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Mobile Number *
              </label>
              <input
                type="text"
                required
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                placeholder="e.g. +91 98471 23489"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                placeholder="e.g. rajesh.nair@email.com"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Age
              </label>
              <input
                type="number"
                min={0}
                max={150}
                value={formState.age}
                onChange={(e) => setFormState({ ...formState, age: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Gender
              </label>
              <select
                value={formState.gender}
                onChange={(e) => setFormState({ ...formState, gender: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Blood Group
              </label>
              <select
                value={formState.bloodGroup}
                onChange={(e) =>
                  setFormState({ ...formState, bloodGroup: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              >
                <option value="">Not specified</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Registration Source
              </label>
              <select
                value={formState.source}
                onChange={(e) => setFormState({ ...formState, source: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
              >
                <option value="Walk-in">Walk-in</option>
                <option value="Incoming Call">Incoming Call</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Address
              </label>
              <input
                type="text"
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                placeholder="e.g. 42 MG Road, Ernakulam, Kochi"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1">
              Patient Notes
            </label>
            <textarea
              rows={2}
              value={formState.notes}
              onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
              placeholder="Allergies, follow-up instructions, or reception notes..."
              className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] resize-none"
            />
          </div>

          {modalError && <p className="text-xs text-[#A83838]">{modalError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPatient}
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {savingPatient
                ? 'Saving...'
                : editingId
                  ? 'Update Patient'
                  : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Patient Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title="Delete Patient Record?"
        subtitle={
          deleteTarget
            ? `${deleteTarget.name} (${deleteTarget.patientCode || deleteTarget.phone})`
            : ''
        }
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#62777D] leading-relaxed">
              This removes the patient from the directory. Patients with active Pending or Confirmed appointments cannot be deleted until those appointments are cancelled or completed.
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
                disabled={deletingPatient}
                onClick={handleConfirmDeletePatient}
                className="px-4 py-2 rounded-xl bg-[#D95C5C] hover:bg-[#B84545] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {deletingPatient ? 'Deleting...' : 'Yes, Delete Patient'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
