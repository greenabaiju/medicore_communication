import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  Plus,
  RotateCcw,
  CalendarPlus,
  X,
  Banknote,
  Smartphone,
  UserPlus,
  LayoutList,
  Table2,
  History,
  ArrowRight,
  Pencil,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { getStoredUser } from '../utils/auth';
import {
  getTodayYmd,
  formatDateYmd,
  formatTime12h,
  formatRelativeTime,
  getInitials,
} from '../utils/formatters';
import {
  loadStore,
  mutateStore,
  addNotificationToStore,
  ensurePatientInStore,
  updatePatientAcrossStore,
  generateNextPatientCode,
  getPatientVisitSummary,
  getAvailableSlotsForDoctorDate,
  isSlotInPast,
  isValidPhone,
  namesMatch,
  phonesMatch,
  STORE_UPDATE_EVENT,
} from '../data/dummyStore';

const APPOINTMENT_TYPES = [
  'General Consultation',
  'Follow-up Visit',
  'Cardiology Checkup',
  'Annual Health Screening',
  'Diagnostic Review',
  'Pediatric Checkup',
  'Orthopedic Evaluation',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function getTomorrowYmd() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isAppointmentOverdue(apt) {
  if (!apt) return false;
  if (apt.status !== 'Confirmed' && apt.status !== 'Pending') return false;
  return isSlotInPast(apt.appointmentDate, apt.timeSlot);
}

export function Appointments() {
  const user = getStoredUser();
  const canBook = true;
  const formSectionRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const prefillPatientId = searchParams.get('patientId') || '';
  const prefillSource = searchParams.get('source') || '';
  const prefillRefId = searchParams.get('refId') || '';
  const prefillDate = searchParams.get('date') || '';
  const prefillSlot = searchParams.get('slot') || '';
  const prefillWalkinQuery = searchParams.get('walkinQuery') || '';
  const prefillNewCallerName = searchParams.get('newCallerName') || '';
  const prefillNewCallerPhone = searchParams.get('newCallerPhone') || '';
  const highlightAptId = searchParams.get('highlightAptId') || '';
  const hasPrefillNewCaller = Boolean(prefillNewCallerName || prefillNewCallerPhone);

  const [store, setStore] = useState(loadStore);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [paymentFilter, setPaymentFilter] = useState('All Payments');
  const [sourceFilter, setSourceFilter] = useState('All Sources');
  const [sortBy, setSortBy] = useState('latest');
  const [doctorFilter, setDoctorFilter] = useState('All Doctors');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [prevHighlightAptId, setPrevHighlightAptId] = useState(highlightAptId);
  if (highlightAptId && highlightAptId !== prevHighlightAptId) {
    setPrevHighlightAptId(highlightAptId);
    setSearchTerm('');
    setStatusFilter('All Statuses');
    setPaymentFilter('All Payments');
    setSourceFilter('All Sources');
    setDoctorFilter('All Doctors');
  }

  // New Appointment Form state
  const [patientLookup, setPatientLookup] = useState('');
  const [patientMode, setPatientMode] = useState(() =>
    prefillWalkinQuery || hasPrefillNewCaller ? 'walkin' : 'existing'
  ); // 'existing' | 'walkin'
  const [walkinName, setWalkinName] = useState(() => {
    if (prefillNewCallerName) return prefillNewCallerName.trim();
    const q = prefillWalkinQuery.trim();
    if (!q) return '';
    const isPhone = /^[\d\s+\-()]+$/.test(q) && q.replace(/\D/g, '').length >= 4;
    return isPhone ? '' : q;
  });
  const [walkinPhone, setWalkinPhone] = useState(() => {
    if (prefillNewCallerPhone) return prefillNewCallerPhone.trim();
    const q = prefillWalkinQuery.trim();
    if (!q) return '';
    const isPhone = /^[\d\s+\-()]+$/.test(q) && q.replace(/\D/g, '').length >= 4;
    return isPhone ? q : '';
  });
  const [prevPrefillWalkinQuery, setPrevPrefillWalkinQuery] = useState(prefillWalkinQuery);
  if (prefillWalkinQuery && prefillWalkinQuery !== prevPrefillWalkinQuery) {
    setPrevPrefillWalkinQuery(prefillWalkinQuery);
    const q = prefillWalkinQuery.trim();
    const isPhone = /^[\d\s+\-()]+$/.test(q) && q.replace(/\D/g, '').length >= 4;
    setPatientMode('walkin');
    setWalkinName(isPhone ? '' : q);
    setWalkinPhone(isPhone ? q : '');
    setBookingSourceChoice('Walk-in');
  }
  const prefillNewCallerKey = `${prefillNewCallerName}|${prefillNewCallerPhone}|${prefillRefId}`;
  const [prevPrefillNewCallerKey, setPrevPrefillNewCallerKey] = useState(
    prefillNewCallerKey
  );
  if (hasPrefillNewCaller && prefillNewCallerKey !== prevPrefillNewCallerKey) {
    setPrevPrefillNewCallerKey(prefillNewCallerKey);
    setPatientMode('walkin');
    setWalkinName(prefillNewCallerName.trim());
    setWalkinPhone(prefillNewCallerPhone.trim());
    setBookingSourceChoice(
      prefillSource === 'Call' || prefillSource === 'WhatsApp' ? prefillSource : 'Walk-in'
    );
  }
  const [bookingSourceChoice, setBookingSourceChoice] = useState(() =>
    prefillSource === 'Call' || prefillSource === 'WhatsApp' ? prefillSource : 'Walk-in'
  );
  const [selectedPatientId, setSelectedPatientId] = useState(
    () => prefillPatientId || (loadStore().patients || [])[0]?._id || ''
  );
  const [prevPrefillPatientId, setPrevPrefillPatientId] = useState(prefillPatientId);
  if (prefillPatientId && prefillPatientId !== prevPrefillPatientId) {
    setPrevPrefillPatientId(prefillPatientId);
    setSelectedPatientId(prefillPatientId);
    setPatientMode('existing');
    if (prefillSource === 'Call' || prefillSource === 'WhatsApp') {
      setBookingSourceChoice(prefillSource);
    }
  }
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    () => (loadStore().doctors || [])[0]?._id || ''
  );
  const [appointmentType, setAppointmentType] = useState('General Consultation');
  const [bookingDate, setBookingDate] = useState(() =>
    prefillDate && prefillDate >= getTodayYmd() ? prefillDate : getTodayYmd()
  );
  const [selectedSlot, setSelectedSlot] = useState(() => prefillSlot || '');
  const prefillDateSlotKey = `${prefillDate}|${prefillSlot}`;
  const [prevPrefillDateSlotKey, setPrevPrefillDateSlotKey] = useState(prefillDateSlotKey);
  if ((prefillDate || prefillSlot) && prefillDateSlotKey !== prevPrefillDateSlotKey) {
    setPrevPrefillDateSlotKey(prefillDateSlotKey);
    if (prefillDate && prefillDate >= getTodayYmd()) {
      setBookingDate(prefillDate);
    }
    if (prefillSlot) {
      setSelectedSlot(prefillSlot);
    }
  }
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingAge, setBookingAge] = useState(() => {
    const initialStore = loadStore();
    const initialId = prefillPatientId || (initialStore.patients || [])[0]?._id || '';
    const pat = (initialStore.patients || []).find((p) => p._id === initialId);
    return pat?.age !== null && pat?.age !== undefined ? String(pat.age) : '';
  });
  const [bookingBloodGroup, setBookingBloodGroup] = useState(() => {
    const initialStore = loadStore();
    const initialId = prefillPatientId || (initialStore.patients || [])[0]?._id || '';
    const pat = (initialStore.patients || []).find((p) => p._id === initialId);
    return pat?.bloodGroup || '';
  });
  const patientVitalsSyncKey =
    patientMode === 'existing' ? selectedPatientId : '__walkin__';
  const [prevPatientVitalsSyncKey, setPrevPatientVitalsSyncKey] = useState(
    patientVitalsSyncKey
  );
  if (patientVitalsSyncKey !== prevPatientVitalsSyncKey) {
    setPrevPatientVitalsSyncKey(patientVitalsSyncKey);
    if (patientMode === 'existing') {
      const pat = (store.patients || []).find((p) => p._id === selectedPatientId);
      setBookingAge(
        pat?.age !== null && pat?.age !== undefined ? String(pat.age) : ''
      );
      setBookingBloodGroup(pat?.bloodGroup || '');
    } else {
      setBookingAge('');
      setBookingBloodGroup('');
    }
  }
  const [bookingPaymentStatus, setBookingPaymentStatus] = useState('Unpaid');
  const [bookingPaymentMethod, setBookingPaymentMethod] = useState('UPI');

  // Action feedback banner ({ text, tone, undoAction })
  const [actionBanner, setActionBanner] = useState(null);

  // Payment Update Modal state
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [editPaymentStatus, setEditPaymentStatus] = useState('Unpaid');
  const [editPaymentMethod, setEditPaymentMethod] = useState('UPI');

  // Restore Blocked Modal (offers 1-click switch to Rebook when past date or slot taken)
  const [restoreBlockedInfo, setRestoreBlockedInfo] = useState(null);

  // Rebook Modal state
  const [rebookTarget, setRebookTarget] = useState(null);
  const [rebookDoctorId, setRebookDoctorId] = useState('');
  const [rebookType, setRebookType] = useState('General Consultation');
  const [rebookDate, setRebookDate] = useState(() => getTodayYmd());
  const [rebookSlot, setRebookSlot] = useState('');
  const [rebookPaymentStatus, setRebookPaymentStatus] = useState('Unpaid');
  const [rebookPaymentMethod, setRebookPaymentMethod] = useState('UPI');
  const [rebookError, setRebookError] = useState('');

  // Cancel & Complete Confirmation Modals
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [completeTarget, setCompleteTarget] = useState(null);

  // Reschedule Modal & Reschedule History Modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(() => getTodayYmd());
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');
  const [historyTarget, setHistoryTarget] = useState(null);

  // Quick Edit Patient Modal state
  const [editPatientTarget, setEditPatientTarget] = useState(null);
  const [editPatientForm, setEditPatientForm] = useState({
    name: '',
    phone: '',
    email: '',
    age: '',
    gender: 'Female',
    bloodGroup: '',
    address: '',
    notes: '',
  });
  const [editPatientError, setEditPatientError] = useState('');

  useEffect(() => {
    const sync = () => setStore(loadStore());
    window.addEventListener(STORE_UPDATE_EVENT, sync);
    return () => window.removeEventListener(STORE_UPDATE_EVENT, sync);
  }, []);

  const todayYmd = getTodayYmd();
  const patients = useMemo(() => store.patients || [], [store.patients]);
  const doctors = useMemo(
    () => (store.doctors || []).filter((d) => d.isActive !== false),
    [store.doctors]
  );

  const effectiveDoctorId = doctors.some((d) => d._id === selectedDoctorId)
    ? selectedDoctorId
    : doctors[0]?._id || '';

  const scopedAppointments = useMemo(() => {
    const list = store.appointments || [];
    return list.filter((a) => {
      if (
        doctorFilter !== 'All Doctors' &&
        (a.doctorId?._id || a.doctorId) !== doctorFilter
      ) {
        return false;
      }
      return true;
    });
  }, [store.appointments, doctorFilter]);

  const appointments = useMemo(() => {
    return scopedAppointments.filter((a) => {
      if (statusFilter === 'Overdue') {
        if (!isAppointmentOverdue(a)) return false;
      } else if (statusFilter === 'Rescheduled') {
        if (!a.isRescheduled && !(a.rescheduleHistory?.length > 0)) return false;
      } else if (statusFilter !== 'All Statuses' && a.status !== statusFilter) {
        return false;
      }
      const normalizedSource =
        !a.source || a.source === 'Reception' ? 'Walk-in' : a.source;
      if (sourceFilter !== 'All Sources' && normalizedSource !== sourceFilter) return false;
      const pStatus = a.paymentStatus || 'Unpaid';
      const pMethod = pStatus === 'Paid' ? a.paymentMethod || 'UPI' : '';
      if (paymentFilter === 'Paid' && pStatus !== 'Paid') return false;
      if (paymentFilter === 'Unpaid' && pStatus !== 'Unpaid') return false;
      if (paymentFilter === 'UPI' && !(pStatus === 'Paid' && pMethod === 'UPI')) return false;
      if (paymentFilter === 'Cash' && !(pStatus === 'Paid' && pMethod === 'Cash')) return false;
      return true;
    });
  }, [scopedAppointments, statusFilter, sourceFilter, paymentFilter]);

  const availableSlots = useMemo(() => {
    if (!canBook || !effectiveDoctorId || !bookingDate) return [];
    return getAvailableSlotsForDoctorDate(store, effectiveDoctorId, bookingDate);
  }, [canBook, store, effectiveDoctorId, bookingDate]);

  const effectiveSelectedSlot = availableSlots.includes(selectedSlot)
    ? selectedSlot
    : availableSlots[0] || '';

  const rescheduleSlots = useMemo(() => {
    if (!rescheduleTarget || !rescheduleDate) return [];
    const docId = rescheduleTarget.doctorId?._id || rescheduleTarget.doctorId;
    return getAvailableSlotsForDoctorDate(
      store,
      docId,
      rescheduleDate,
      rescheduleTarget._id
    );
  }, [rescheduleTarget, rescheduleDate, store]);

  const effectiveRescheduleSlot = rescheduleSlots.includes(rescheduleSlot)
    ? rescheduleSlot
    : rescheduleSlots[0] || '';

  const effectiveRebookDoctorId = doctors.some((d) => d._id === rebookDoctorId)
    ? rebookDoctorId
    : doctors[0]?._id || '';

  const rebookSlots = useMemo(() => {
    if (!rebookTarget || !effectiveRebookDoctorId || !rebookDate) return [];
    return getAvailableSlotsForDoctorDate(store, effectiveRebookDoctorId, rebookDate);
  }, [rebookTarget, effectiveRebookDoctorId, rebookDate, store]);

  const effectiveRebookSlot = rebookSlots.includes(rebookSlot)
    ? rebookSlot
    : rebookSlots[0] || '';

  const latestAppointment = useMemo(() => {
    if (scopedAppointments.length === 0) return null;
    return [...scopedAppointments].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    })[0];
  }, [scopedAppointments]);

  const filteredAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matched = !q
      ? appointments
      : appointments.filter((a) => {
          const hay = [
            a.appointmentNumber,
            a.patientId?.name,
            a.patientId?.phone,
            a.patientId?.patientCode,
            a.doctorId?.name,
            a.doctorId?.department,
            a.appointmentType,
            a.source === 'Reception' ? 'Walk-in' : a.source,
            a.paymentStatus,
            a.paymentMethod,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });

    return [...matched].sort((a, b) => {
      if (sortBy === 'upcoming') {
        return `${a.appointmentDate || ''} ${a.timeSlot || ''}`.localeCompare(
          `${b.appointmentDate || ''} ${b.timeSlot || ''}`
        );
      }
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return sortBy === 'oldest' ? ta - tb : tb - ta;
    });
  }, [appointments, searchTerm, sortBy]);

  const stats = useMemo(() => {
    const total = scopedAppointments.length;
    const confirmed = scopedAppointments.filter((a) => a.status === 'Confirmed').length;
    const pending = scopedAppointments.filter((a) => a.status === 'Pending').length;
    const cancelled = scopedAppointments.filter((a) => a.status === 'Cancelled').length;
    const completed = scopedAppointments.filter((a) => a.status === 'Completed').length;
    const noShow = scopedAppointments.filter((a) => a.status === 'No-Show').length;
    const overdue = scopedAppointments.filter((a) => isAppointmentOverdue(a)).length;
    const rescheduled = scopedAppointments.filter(
      (a) => a.isRescheduled || (a.rescheduleHistory?.length || 0) > 0
    ).length;
    return { total, confirmed, pending, cancelled, completed, noShow, overdue, rescheduled };
  }, [scopedAppointments]);

  useEffect(() => {
    if (prefillPatientId || prefillDate || prefillWalkinQuery || hasPrefillNewCaller) {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [
    prefillPatientId,
    prefillRefId,
    prefillDate,
    prefillSlot,
    prefillWalkinQuery,
    hasPrefillNewCaller,
  ]);

  useEffect(() => {
    if (!highlightAptId) return;
    const el = document.querySelector(`[data-apt-id="${CSS.escape(highlightAptId)}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightAptId, viewMode, filteredAppointments.length]);

  const prefillPatient = useMemo(
    () => patients.find((p) => p._id === prefillPatientId) || null,
    [patients, prefillPatientId]
  );

  const nextAutoPatientCode = useMemo(
    () => generateNextPatientCode(patients),
    [patients]
  );

  const visitSummaryByPatientId = useMemo(() => {
    const map = {};
    const allApts = store.appointments || [];
    patients.forEach((p) => {
      map[p._id] = getPatientVisitSummary(p, allApts);
    });
    return map;
  }, [patients, store.appointments]);

  const patientLookupMatches = useMemo(() => {
    const q = patientLookup.trim().toLowerCase();
    if (!q) return [];
    const qDigits = q.replace(/\D/g, '');
    return patients
      .filter((p) => {
        const hay = [p.name, p.patientCode, p.phone, p.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (hay.includes(q)) return true;
        if (qDigits.length >= 4 && String(p.phone || '').replace(/\D/g, '').includes(qDigits)) {
          return true;
        }
        return false;
      })
      .slice(0, 5);
  }, [patients, patientLookup]);

  const selectedPatientRecord = useMemo(
    () => patients.find((p) => p._id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const selectedPatientVisitSummary = useMemo(() => {
    if (!selectedPatientRecord) return null;
    return (
      visitSummaryByPatientId[selectedPatientRecord._id] ||
      getPatientVisitSummary(selectedPatientRecord, store.appointments || [])
    );
  }, [selectedPatientRecord, visitSummaryByPatientId, store.appointments]);

  const walkinDuplicateMatch = useMemo(() => {
    if (patientMode !== 'walkin') return null;
    const trimmedName = walkinName.trim();
    const trimmedPhone = walkinPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (trimmedName.length < 3 && phoneDigits.length < 7) return null;
    return (
      patients.find(
        (p) =>
          (trimmedName.length >= 3 && namesMatch(p.name, trimmedName)) ||
          (phoneDigits.length >= 7 && phonesMatch(p.phone, trimmedPhone))
      ) || null
    );
  }, [patientMode, walkinName, walkinPhone, patients]);

  const handleBookAppointment = (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingMessage('');
    if (doctors.length === 0) {
      setBookingError(
        'No active doctors are currently available for booking. Activate a doctor in Staff Management first.'
      );
      return;
    }

    const isNewWalkin = patientMode === 'walkin';
    if (isNewWalkin) {
      if (!walkinName.trim() || !walkinPhone.trim()) {
        setBookingError('Please enter the walk-in patient name and mobile number.');
        return;
      }
      if (!isValidPhone(walkinPhone)) {
        setBookingError('Please enter a valid mobile number (7–15 digits).');
        return;
      }
    } else if (!selectedPatientId) {
      setBookingError('Please select a patient, doctor, date, and available time slot.');
      return;
    }

    if (!effectiveDoctorId || !bookingDate || !effectiveSelectedSlot) {
      setBookingError('Please select a doctor, date, and available time slot.');
      return;
    }

    const trimmedAge = String(bookingAge ?? '').trim();
    let parsedAge = null;
    if (trimmedAge !== '') {
      const numAge = Number(trimmedAge);
      if (!Number.isFinite(numAge) || numAge < 0 || numAge > 150) {
        setBookingError('Please enter a valid age between 0 and 150.');
        return;
      }
      parsedAge = Math.floor(numAge);
    }
    const normalizedBloodGroup = String(bookingBloodGroup || '').trim();

    const currentToday = getTodayYmd();
    if (bookingDate < currentToday || isSlotInPast(bookingDate, effectiveSelectedSlot)) {
      setBookingError(
        'Cannot book an appointment in the past. Please choose a future time slot or date.'
      );
      return;
    }

    const doctor = doctors.find((d) => d._id === effectiveDoctorId);
    if (!doctor) {
      setBookingError('Selected active doctor was not found.');
      return;
    }

    const latestStore = loadStore();
    let resolvedPatient = null;
    if (isNewWalkin) {
      const existingPatient = (latestStore.patients || []).find(
        (p) =>
          namesMatch(p.name, walkinName.trim()) ||
          phonesMatch(p.phone, walkinPhone.trim())
      );
      if (existingPatient) {
        setBookingError(
          `Patient "${existingPatient.name}" (${existingPatient.patientCode || existingPatient.phone}) already exists. Switch to "Existing Patient" to avoid duplicate patient records.`
        );
        return;
      }
      const result = ensurePatientInStore(latestStore, {
        name: walkinName.trim(),
        phone: walkinPhone.trim(),
        age: parsedAge,
        bloodGroup: normalizedBloodGroup,
        source: 'Walk-in',
      });
      resolvedPatient = result.patient;
    } else {
      resolvedPatient = (latestStore.patients || []).find((p) => p._id === selectedPatientId);
      if (!resolvedPatient) {
        setBookingError('Selected patient was not found.');
        return;
      }
    }

    const duplicateForPatient = (latestStore.appointments || []).find(
      (a) =>
        (a.status === 'Pending' || a.status === 'Confirmed') &&
        ((a.patientId?._id || a.patientId) === resolvedPatient._id ||
          namesMatch(a.patientId?.name, resolvedPatient.name) ||
          phonesMatch(a.patientId?.phone, resolvedPatient.phone)) &&
        (a.doctorId?._id || a.doctorId) === effectiveDoctorId &&
        a.appointmentDate === bookingDate
    );
    if (duplicateForPatient) {
      setBookingError(
        `${resolvedPatient.name} already has an active appointment (${duplicateForPatient.appointmentNumber}) on ${bookingDate} at ${formatTime12h(duplicateForPatient.timeSlot)}. Please reschedule the existing appointment or select another date.`
      );
      return;
    }

    const slotConflict = (latestStore.appointments || []).find(
      (a) =>
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show' &&
        (a.doctorId?._id || a.doctorId) === effectiveDoctorId &&
        a.appointmentDate === bookingDate &&
        a.timeSlot === effectiveSelectedSlot
    );
    if (slotConflict) {
      setBookingError(
        `The ${formatTime12h(effectiveSelectedSlot)} slot is already booked. Please choose another available time slot.`
      );
      return;
    }

    const matchesLinkedExisting =
      !isNewWalkin && Boolean(prefillRefId) && resolvedPatient._id === prefillPatientId;
    const matchesLinkedNewCaller =
      isNewWalkin &&
      Boolean(prefillRefId) &&
      (prefillSource === 'Call' || prefillSource === 'WhatsApp');
    const matchesLinkedPatient = matchesLinkedExisting || matchesLinkedNewCaller;
    const bookingSource =
      matchesLinkedPatient && (prefillSource === 'Call' || prefillSource === 'WhatsApp')
        ? prefillSource
        : isNewWalkin
          ? 'Walk-in'
          : bookingSourceChoice || 'Walk-in';

    const aptNum = `APT-${bookingDate.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    let bookedPatient = resolvedPatient;

    mutateStore((current) => {
      let workingStore = current;
      if (isNewWalkin) {
        const ensured = ensurePatientInStore(current, {
          name: walkinName.trim(),
          phone: walkinPhone.trim(),
          age: parsedAge,
          bloodGroup: normalizedBloodGroup,
          source:
            bookingSource === 'Call'
              ? 'Incoming Call'
              : bookingSource === 'WhatsApp'
                ? 'WhatsApp'
                : 'Walk-in',
        });
        workingStore = ensured.store;
        bookedPatient = ensured.patient;
      } else {
        const existingInCurrent =
          (current.patients || []).find((p) => p._id === resolvedPatient._id) ||
          resolvedPatient;
        const ageChanged = (existingInCurrent.age ?? null) !== parsedAge;
        const bgChanged =
          (existingInCurrent.bloodGroup || '') !== normalizedBloodGroup;
        if (ageChanged || bgChanged) {
          const updatedPatient = {
            ...existingInCurrent,
            age: parsedAge,
            bloodGroup: normalizedBloodGroup,
          };
          workingStore = {
            ...current,
            patients: (current.patients || []).map((p) =>
              p._id === updatedPatient._id ? updatedPatient : p
            ),
          };
          bookedPatient = updatedPatient;
        } else {
          bookedPatient = existingInCurrent;
        }
      }

      const newApt = {
        _id: `apt-${Date.now()}`,
        appointmentNumber: aptNum,
        patientId: bookedPatient,
        doctorId: doctor,
        appointmentDate: bookingDate,
        timeSlot: effectiveSelectedSlot,
        appointmentType,
        status: 'Confirmed',
        paymentStatus: bookingPaymentStatus,
        paymentMethod: bookingPaymentStatus === 'Paid' ? bookingPaymentMethod : '',
        source: bookingSource,
        sourceRefId: matchesLinkedPatient ? prefillRefId : null,
        bookedBy: user?.name || 'Front Desk',
        createdAt: new Date().toISOString(),
        notes: matchesLinkedPatient
          ? `Booked from ${bookingSource} (${prefillRefId})`
          : bookingSource === 'Walk-in'
            ? 'Walk-in front desk booking'
            : '',
      };

      let updatedCalls = workingStore.calls || [];
      let updatedWaMessages = workingStore.whatsappMessages || [];

      if (matchesLinkedPatient && bookingSource === 'Call') {
        updatedCalls = updatedCalls.map((c) =>
          c._id === prefillRefId
            ? {
                ...c,
                patientId: {
                  _id: bookedPatient._id,
                  patientCode: bookedPatient.patientCode,
                  name: bookedPatient.name,
                  phone: bookedPatient.phone,
                  email: bookedPatient.email || '',
                },
                status: 'Attended',
                appointmentGiven: true,
                appointmentNumber: aptNum,
              }
            : c
        );
      }

      if (matchesLinkedPatient && bookingSource === 'WhatsApp') {
        updatedWaMessages = updatedWaMessages.map((m) =>
          m.id === prefillRefId
            ? {
                ...m,
                patientId: bookedPatient._id,
                appointmentBooked: true,
                appointmentNumber: aptNum,
              }
            : m
        );
      }

      const next = {
        ...workingStore,
        calls: updatedCalls,
        whatsappMessages: updatedWaMessages,
        appointments: [newApt, ...(workingStore.appointments || [])],
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_BOOKED',
        title: bookingSource === 'Walk-in' ? 'Walk-in Appointment Booked' : 'New Appointment Booked',
        message: `${aptNum}: ${bookedPatient.name} (${bookedPatient.patientCode}) with ${doctor.name} on ${bookingDate} at ${formatTime12h(effectiveSelectedSlot)} (via ${bookingSource}).`,
      });
    });

    setPatientLookup('');
    if (isNewWalkin) {
      setSelectedPatientId(bookedPatient._id);
      setWalkinName('');
      setWalkinPhone('');
      setPatientMode('existing');
    }

    const patIdLabel = bookedPatient.patientCode
      ? ` • Patient ID: ${bookedPatient.patientCode}`
      : '';
    if (matchesLinkedPatient) {
      setBookingMessage(
        `Appointment ${aptNum} booked for ${bookedPatient.name}${patIdLabel} and automatically synced in ${bookingSource} Management!`
      );
      setSearchParams({}, { replace: true });
    } else {
      setBookingMessage(
        `Appointment ${aptNum} booked via ${bookingSource} for ${bookedPatient.name}${patIdLabel}!`
      );
      if (prefillRefId || prefillPatientId || prefillWalkinQuery || hasPrefillNewCaller) {
        setSearchParams({}, { replace: true });
      }
    }
  };

  const handleStatusUpdate = (aptId, nextStatus, { showUndo = false } = {}) => {
    const target = (loadStore().appointments || []).find((a) => a._id === aptId);
    if (!target) return;

    if (nextStatus === 'Completed' && target.appointmentDate > getTodayYmd()) {
      setActionBanner({
        tone: 'warning',
        text: `Cannot mark ${target.appointmentNumber} as Completed because it is scheduled for a future date (${target.appointmentDate}).`,
      });
      return;
    }

    if (nextStatus === 'Completed' && target.paymentStatus !== 'Paid') {
      setActionBanner({
        tone: 'warning',
        text: `Cannot mark ${target.appointmentNumber} as Completed — payment is not paid yet (Unpaid). Please collect Cash or UPI payment first.`,
      });
      return;
    }

    const prevStatus = target.status;
    mutateStore((current) => {
      const next = {
        ...current,
        appointments: (current.appointments || []).map((a) =>
          a._id === aptId ? { ...a, status: nextStatus } : a
        ),
      };
      if (nextStatus === 'Confirmed' || nextStatus === 'Completed') {
        return addNotificationToStore(next, {
          type: 'APPOINTMENT_CONFIRMED',
          title: `Appointment ${nextStatus}`,
          message: `${target.appointmentNumber} (${target.patientId?.name || 'Patient'}) marked as ${nextStatus}.`,
        });
      }
      return next;
    });

    setActionBanner({
      tone: 'success',
      text: `Appointment ${target.appointmentNumber} marked as ${nextStatus}.`,
      undoAction: showUndo
        ? {
            label: 'Undo',
            onUndo: () => handleStatusUpdate(aptId, prevStatus),
          }
        : null,
    });
  };

  const handleConfirmComplete = () => {
    if (!completeTarget) return;
    const id = completeTarget._id;
    setCompleteTarget(null);
    handleStatusUpdate(id, 'Completed', { showUndo: true });
  };

  const handleRestoreAppointment = (apt) => {
    const latestStore = loadStore();
    const target = (latestStore.appointments || []).find((a) => a._id === apt._id) || apt;
    const currentToday = getTodayYmd();

    if (
      target.appointmentDate < currentToday ||
      isSlotInPast(target.appointmentDate, target.timeSlot)
    ) {
      setRestoreBlockedInfo({
        apt: target,
        reason: `This cancelled appointment (${target.appointmentNumber}) was scheduled for ${target.appointmentDate} at ${formatTime12h(target.timeSlot)}, which has already passed and cannot be restored directly. Click "Rebook Now" to pick a new upcoming slot.`,
      });
      return;
    }

    const docId = target.doctorId?._id || target.doctorId;
    const docRecord = (latestStore.doctors || []).find((d) => d._id === docId);
    if (docRecord && docRecord.isActive === false) {
      setRestoreBlockedInfo({
        apt: target,
        reason: `Cannot restore ${target.appointmentNumber} because ${docRecord.name} is currently marked Inactive in Staff Management.`,
      });
      return;
    }

    const slotTaken = (latestStore.appointments || []).find(
      (a) =>
        a._id !== target._id &&
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show' &&
        (a.doctorId?._id || a.doctorId) === docId &&
        a.appointmentDate === target.appointmentDate &&
        a.timeSlot === target.timeSlot
    );
    if (slotTaken) {
      setRestoreBlockedInfo({
        apt: target,
        reason: `The ${formatTime12h(target.timeSlot)} slot on ${target.appointmentDate} has already been taken by ${slotTaken.patientId?.name || 'another patient'}. Click "Rebook Now" to choose another available time slot.`,
      });
      return;
    }

    const patId = target.patientId?._id || target.patientId;
    const patientAlreadyBooked = (latestStore.appointments || []).find(
      (a) =>
        a._id !== target._id &&
        (a.status === 'Pending' || a.status === 'Confirmed') &&
        (a.patientId?._id || a.patientId) === patId &&
        (a.doctorId?._id || a.doctorId) === docId &&
        a.appointmentDate === target.appointmentDate
    );
    if (patientAlreadyBooked) {
      setRestoreBlockedInfo({
        apt: target,
        reason: `${target.patientId?.name || 'This patient'} already has an active appointment (${patientAlreadyBooked.appointmentNumber}) on ${target.appointmentDate} at ${formatTime12h(patientAlreadyBooked.timeSlot)}.`,
      });
      return;
    }

    const restoredStatus = target.previousStatus || 'Confirmed';
    const linkedCallIds = new Set(target.linkedCallIds || []);
    if (target.source === 'Call' && target.sourceRefId) {
      linkedCallIds.add(target.sourceRefId);
    }
    const linkedWaIds = new Set(target.linkedWaIds || []);
    if (target.source === 'WhatsApp' && target.sourceRefId) {
      linkedWaIds.add(target.sourceRefId);
    }

    mutateStore((current) => {
      const updatedCalls = (current.calls || []).map((c) =>
        linkedCallIds.has(c._id)
          ? { ...c, appointmentGiven: true, appointmentNumber: target.appointmentNumber }
          : c
      );
      const updatedWaMessages = (current.whatsappMessages || []).map((m) =>
        linkedWaIds.has(m.id)
          ? { ...m, appointmentBooked: true, appointmentNumber: target.appointmentNumber }
          : m
      );
      const next = {
        ...current,
        calls: updatedCalls,
        whatsappMessages: updatedWaMessages,
        appointments: (current.appointments || []).map((a) =>
          a._id === target._id
            ? {
                ...a,
                status: restoredStatus,
                cancellationReason: '',
                noShowNote: '',
              }
            : a
        ),
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_CONFIRMED',
        title: 'Appointment Restored',
        message: `${target.appointmentNumber} for ${target.patientId?.name || 'Patient'} restored to ${restoredStatus} (${target.appointmentDate} at ${formatTime12h(target.timeSlot)}).`,
      });
    });

    setActionBanner({
      tone: 'success',
      text: `Appointment ${target.appointmentNumber} restored to ${restoredStatus} and slot re-reserved.`,
    });
  };

  const handleConfirmCancel = (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    const target = cancelTarget;
    const reasonText = cancelReason.trim();

    mutateStore((current) => {
      const matchedCallIds = [];
      const updatedCalls = (current.calls || []).map((c) => {
        const isLinked =
          (target.source === 'Call' && target.sourceRefId && c._id === target.sourceRefId) ||
          (target.appointmentNumber && c.appointmentNumber === target.appointmentNumber);
        if (isLinked) {
          matchedCallIds.push(c._id);
          return { ...c, appointmentGiven: false, appointmentNumber: null };
        }
        return c;
      });

      const matchedWaIds = [];
      const updatedWaMessages = (current.whatsappMessages || []).map((m) => {
        const isLinked =
          (target.source === 'WhatsApp' &&
            target.sourceRefId &&
            m.id === target.sourceRefId) ||
          (target.appointmentNumber && m.appointmentNumber === target.appointmentNumber);
        if (isLinked) {
          matchedWaIds.push(m.id);
          return { ...m, appointmentBooked: false, appointmentNumber: null };
        }
        return m;
      });

      const next = {
        ...current,
        calls: updatedCalls,
        whatsappMessages: updatedWaMessages,
        appointments: (current.appointments || []).map((a) =>
          a._id === target._id
            ? {
                ...a,
                previousStatus: a.status,
                status: 'Cancelled',
                cancellationReason: reasonText,
                linkedCallIds: matchedCallIds,
                linkedWaIds: matchedWaIds,
              }
            : a
        ),
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_CANCELLED',
        title: 'Appointment Cancelled',
        message: `${target.appointmentNumber} (${target.patientId?.name || 'Patient'}) on ${target.appointmentDate} at ${formatTime12h(target.timeSlot)} was cancelled${reasonText ? `: ${reasonText}` : '.'}`,
      });
    });

    setCancelTarget(null);
    setCancelReason('');
    setActionBanner({
      tone: 'info',
      text: `Appointment ${target.appointmentNumber} cancelled, time slot freed, and linked Call/WhatsApp status synced.`,
      undoAction: {
        label: 'Undo Cancel',
        onUndo: () => handleRestoreAppointment(target),
      },
    });
  };

  const openPaymentModal = (apt) => {
    const currentStatus = apt.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid';
    const currentMethod = apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI';
    setPaymentTarget(apt);
    setEditPaymentStatus(currentStatus);
    setEditPaymentMethod(currentMethod);
  };

  const handleSavePayment = (e) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const nextStatus = editPaymentStatus === 'Paid' ? 'Paid' : 'Unpaid';
    const nextMethod = nextStatus === 'Paid' ? (editPaymentMethod === 'Cash' ? 'Cash' : 'UPI') : '';
    const aptNum = paymentTarget.appointmentNumber;
    const patName = paymentTarget.patientId?.name || 'Patient';

    mutateStore((current) => {
      const next = {
        ...current,
        appointments: (current.appointments || []).map((a) =>
          a._id === paymentTarget._id
            ? {
                ...a,
                paymentStatus: nextStatus,
                paymentMethod: nextMethod,
              }
            : a
        ),
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_CONFIRMED',
        title: nextStatus === 'Paid' ? 'Payment Collected' : 'Payment Marked Unpaid',
        message:
          nextStatus === 'Paid'
            ? `${aptNum} (${patName}) marked Paid via ${nextMethod}.`
            : `${aptNum} (${patName}) payment status set to Unpaid.`,
      });
    });

    setPaymentTarget(null);
    setActionBanner({
      tone: 'success',
      text:
        nextStatus === 'Paid'
          ? `Payment for ${aptNum} (${patName}) marked as Paid via ${nextMethod}.`
          : `Payment for ${aptNum} (${patName}) updated to Unpaid.`,
    });
  };

  const handleRebookAppointment = (apt) => {
    const latestStore = loadStore();
    const activeDocs = (latestStore.doctors || []).filter((d) => d.isActive !== false);
    const docId = apt.doctorId?._id || apt.doctorId || '';
    const activeDoc = activeDocs.find((d) => d._id === docId) || activeDocs[0];
    const patId = apt.patientId?._id || apt.patientId || '';

    let initialDate = getTomorrowYmd();
    let initialSlots = [];

    if (activeDoc) {
      for (let offset = 0; offset < 14; offset += 1) {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        const candidateYmd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const slots = getAvailableSlotsForDoctorDate(latestStore, activeDoc._id, candidateYmd);
        if (slots.length === 0) continue;

        const hasSameDayBooking = (latestStore.appointments || []).some(
          (a) =>
            a._id !== apt._id &&
            (a.status === 'Pending' || a.status === 'Confirmed') &&
            (a.patientId?._id || a.patientId) === patId &&
            (a.doctorId?._id || a.doctorId) === activeDoc._id &&
            a.appointmentDate === candidateYmd
        );
        if (!hasSameDayBooking) {
          initialDate = candidateYmd;
          initialSlots = slots;
          break;
        }
      }
      if (initialSlots.length === 0) {
        initialSlots = getAvailableSlotsForDoctorDate(latestStore, activeDoc._id, initialDate);
      }
    }

    setRestoreBlockedInfo(null);
    setRebookTarget(apt);
    setRebookDoctorId(activeDoc?._id || '');
    setRebookType(apt.appointmentType || 'General Consultation');
    setRebookDate(initialDate);
    setRebookSlot(initialSlots[0] || '');
    setRebookPaymentStatus(apt.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid');
    setRebookPaymentMethod(apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI');
    setRebookError('');
  };

  const handleConfirmRebookSubmit = (e) => {
    e.preventDefault();
    setRebookError('');
    if (!rebookTarget) return;

    if (doctors.length === 0 || !effectiveRebookDoctorId) {
      setRebookError(
        'No active doctors are currently available. Activate a doctor in Staff Management first.'
      );
      return;
    }
    if (!rebookDate || !effectiveRebookSlot) {
      setRebookError('Please select a date and available time slot.');
      return;
    }

    const currentToday = getTodayYmd();
    if (rebookDate < currentToday || isSlotInPast(rebookDate, effectiveRebookSlot)) {
      setRebookError('Cannot rebook into a past date or time slot. Choose an upcoming slot.');
      return;
    }

    const latestStore = loadStore();
    const patId = rebookTarget.patientId?._id || rebookTarget.patientId;
    const patient =
      (latestStore.patients || []).find((p) => p._id === patId) || rebookTarget.patientId;
    const doctor = doctors.find((d) => d._id === effectiveRebookDoctorId);
    if (!patient || !doctor) {
      setRebookError('Patient or active doctor record was not found.');
      return;
    }

    const duplicateForPatient = (latestStore.appointments || []).find(
      (a) =>
        a._id !== rebookTarget._id &&
        (a.status === 'Pending' || a.status === 'Confirmed') &&
        (a.patientId?._id || a.patientId) === (patient._id || patId) &&
        (a.doctorId?._id || a.doctorId) === doctor._id &&
        a.appointmentDate === rebookDate
    );
    if (duplicateForPatient) {
      setRebookError(
        `${patient.name} already has an active appointment (${duplicateForPatient.appointmentNumber}) on ${rebookDate} at ${formatTime12h(duplicateForPatient.timeSlot)}. Please pick another date.`
      );
      return;
    }

    const slotConflict = (latestStore.appointments || []).find(
      (a) =>
        a._id !== rebookTarget._id &&
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show' &&
        (a.doctorId?._id || a.doctorId) === doctor._id &&
        a.appointmentDate === rebookDate &&
        a.timeSlot === effectiveRebookSlot
    );
    if (slotConflict) {
      setRebookError(
        `The ${formatTime12h(effectiveRebookSlot)} slot is already booked. Please choose another available time slot.`
      );
      return;
    }

    const oldDate = rebookTarget.appointmentDate;
    const oldSlot = rebookTarget.timeSlot;
    const oldAptNum = rebookTarget.appointmentNumber;
    const aptNum = `APT-${rebookDate.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();

    const linkedCallIds = new Set(rebookTarget.linkedCallIds || []);
    if (rebookTarget.source === 'Call' && rebookTarget.sourceRefId) {
      linkedCallIds.add(rebookTarget.sourceRefId);
    }
    const linkedWaIds = new Set(rebookTarget.linkedWaIds || []);
    if (rebookTarget.source === 'WhatsApp' && rebookTarget.sourceRefId) {
      linkedWaIds.add(rebookTarget.sourceRefId);
    }

    mutateStore((current) => {
      const updatedCalls = (current.calls || []).map((c) =>
        linkedCallIds.has(c._id) && !c.appointmentNumber
          ? { ...c, appointmentGiven: true, appointmentNumber: aptNum }
          : c
      );
      const updatedWaMessages = (current.whatsappMessages || []).map((m) =>
        linkedWaIds.has(m.id) && !m.appointmentNumber
          ? { ...m, appointmentBooked: true, appointmentNumber: aptNum }
          : m
      );

      const updatedAppointments = (current.appointments || []).map((a) =>
        a._id === rebookTarget._id
          ? {
              ...a,
              appointmentNumber: aptNum,
              patientId: patient,
              doctorId: doctor,
              appointmentDate: rebookDate,
              timeSlot: effectiveRebookSlot,
              appointmentType: rebookType,
              status: 'Confirmed',
              cancellationReason: '',
              noShowNote: '',
              paymentStatus: rebookPaymentStatus,
              paymentMethod:
                rebookPaymentStatus === 'Paid' ? rebookPaymentMethod : '',
              source:
                !a.source || a.source === 'Reception' ? 'Walk-in' : a.source,
              rebookedFrom: `${oldDate} ${formatTime12h(oldSlot)}`,
              bookedBy: user?.name || a.bookedBy || 'Front Desk',
              createdAt: nowIso,
              notes: `Rebooked from cancelled ${oldAptNum} (${oldDate} ${formatTime12h(oldSlot)})`,
            }
          : a
      );

      const next = {
        ...current,
        calls: updatedCalls,
        whatsappMessages: updatedWaMessages,
        appointments: updatedAppointments,
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_BOOKED',
        title: 'Appointment Rebooked & Confirmed',
        message: `${aptNum}: ${patient.name} rebooked with ${doctor.name} on ${rebookDate} at ${formatTime12h(effectiveRebookSlot)} (was cancelled ${oldDate} ${formatTime12h(oldSlot)}).`,
      });
    });

    if (statusFilter === 'Cancelled' || statusFilter === 'No-Show' || statusFilter === 'Overdue') {
      setStatusFilter('All Statuses');
    }
    setRebookTarget(null);
    setActionBanner({
      tone: 'success',
      text: `Rebooked ${patient.name} — status changed to Confirmed (${aptNum}) for ${rebookDate} at ${formatTime12h(effectiveRebookSlot)}.`,
    });
  };

  const openEditPatientModal = (apt) => {
    const targetId = apt?.patientId?._id || apt?.patientId;
    if (!targetId) return;
    const latestPatient = (loadStore().patients || []).find(
      (p) => p._id === targetId
    );
    if (!latestPatient) return;
    setEditPatientTarget(latestPatient);
    setEditPatientForm({
      name: latestPatient.name || '',
      phone: latestPatient.phone || '',
      email: latestPatient.email || '',
      age:
        latestPatient.age !== null && latestPatient.age !== undefined
          ? String(latestPatient.age)
          : '',
      gender: latestPatient.gender || 'Female',
      bloodGroup: latestPatient.bloodGroup || '',
      address: latestPatient.address || '',
      notes: latestPatient.notes || '',
    });
    setEditPatientError('');
  };

  const handleSaveEditPatient = (e) => {
    e.preventDefault();
    if (!editPatientTarget) return;
    setEditPatientError('');
    const result = updatePatientAcrossStore(editPatientTarget._id, editPatientForm);
    if (!result.ok) {
      setEditPatientError(result.error);
      return;
    }
    setEditPatientTarget(null);
    setActionBanner({
      tone: 'success',
      text: `Updated patient details for ${result.patient.name} (${result.patient.patientCode}) across all records.`,
    });
  };

  const handleRescheduleSubmit = (e) => {
    e.preventDefault();
    setRescheduleError('');
    if (!rescheduleTarget || !rescheduleDate || !effectiveRescheduleSlot) {
      setRescheduleError('Please choose a date and available time slot.');
      return;
    }

    const currentToday = getTodayYmd();
    if (rescheduleDate < currentToday || isSlotInPast(rescheduleDate, effectiveRescheduleSlot)) {
      setRescheduleError(
        'Cannot reschedule to a past date or time slot. Please choose an upcoming slot.'
      );
      return;
    }

    if (
      rescheduleDate === rescheduleTarget.appointmentDate &&
      effectiveRescheduleSlot === rescheduleTarget.timeSlot
    ) {
      setRescheduleError(
        'Please choose a different date or time slot than the current appointment.'
      );
      return;
    }

    const latestStore = loadStore();
    const docId = rescheduleTarget.doctorId?._id || rescheduleTarget.doctorId;
    const docRecord = (latestStore.doctors || []).find((d) => d._id === docId);
    if (docRecord && docRecord.isActive === false) {
      setRescheduleError(
        `Cannot reschedule because ${docRecord.name} is currently marked Inactive.`
      );
      return;
    }

    const patId = rescheduleTarget.patientId?._id || rescheduleTarget.patientId;
    const patientConflict = (latestStore.appointments || []).find(
      (a) =>
        a._id !== rescheduleTarget._id &&
        (a.status === 'Pending' || a.status === 'Confirmed') &&
        (a.patientId?._id || a.patientId) === patId &&
        (a.doctorId?._id || a.doctorId) === docId &&
        a.appointmentDate === rescheduleDate
    );
    if (patientConflict) {
      setRescheduleError(
        `${rescheduleTarget.patientId?.name || 'This patient'} already has another active booking (${patientConflict.appointmentNumber}) on ${rescheduleDate}.`
      );
      return;
    }

    const slotConflict = (latestStore.appointments || []).find(
      (a) =>
        a._id !== rescheduleTarget._id &&
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show' &&
        (a.doctorId?._id || a.doctorId) === docId &&
        a.appointmentDate === rescheduleDate &&
        a.timeSlot === effectiveRescheduleSlot
    );
    if (slotConflict) {
      setRescheduleError(
        `The ${formatTime12h(effectiveRescheduleSlot)} slot on ${rescheduleDate} is already booked. Please choose another available slot.`
      );
      return;
    }

    const oldDate = rescheduleTarget.appointmentDate;
    const oldSlot = rescheduleTarget.timeSlot;
    const aptNum = rescheduleTarget.appointmentNumber;
    const patName = rescheduleTarget.patientId?.name || 'Patient';
    const reasonText = rescheduleReason.trim();
    const historyEntry = {
      id: `rs-${Date.now()}`,
      fromDate: oldDate,
      fromSlot: oldSlot,
      toDate: rescheduleDate,
      toSlot: effectiveRescheduleSlot,
      reason: reasonText,
      rescheduledAt: new Date().toISOString(),
      rescheduledBy: user?.name || 'Front Desk',
    };

    mutateStore((current) => {
      const next = {
        ...current,
        appointments: (current.appointments || []).map((a) =>
          a._id === rescheduleTarget._id
            ? {
                ...a,
                appointmentDate: rescheduleDate,
                timeSlot: effectiveRescheduleSlot,
                isRescheduled: true,
                rescheduleHistory: [...(a.rescheduleHistory || []), historyEntry],
              }
            : a
        ),
      };
      return addNotificationToStore(next, {
        type: 'APPOINTMENT_RESCHEDULED',
        title: 'Appointment Rescheduled',
        message: `${aptNum} (${patName}) moved from ${oldDate} ${formatTime12h(oldSlot)} to ${rescheduleDate} ${formatTime12h(effectiveRescheduleSlot)}${reasonText ? ` — ${reasonText}` : '.'}`,
      });
    });

    setRescheduleTarget(null);
    setRescheduleReason('');
    setActionBanner({
      tone: 'success',
      text: `Appointment ${aptNum} rescheduled from ${oldDate} ${formatTime12h(oldSlot)} to ${rescheduleDate} at ${formatTime12h(effectiveRescheduleSlot)}.`,
    });
  };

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

        {canBook && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPatientMode('walkin');
                setBookingSourceChoice('Walk-in');
                setBookingError('');
                setBookingMessage('');
                if (prefillRefId || prefillPatientId) {
                  setSearchParams({}, { replace: true });
                }
                formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#159A9A] bg-white hover:bg-[#E8F6F5] text-[#075B5B] text-sm font-medium transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Walk-in Booking
            </button>
            <button
              type="button"
              onClick={() =>
                formSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Book Appointment
            </button>
          </div>
        )}
      </div>

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          label="Total"
          value={stats.total}
          icon={CalendarCheck2}
          accent="teal"
        />
        <StatCard
          label="Confirmed"
          value={stats.confirmed}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          label="Pending"
          value={stats.pending}
          subtitle={stats.overdue > 0 ? `${stats.overdue} overdue` : undefined}
          icon={Clock}
          accent="orange"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={RefreshCw}
          accent="blue"
        />
        <StatCard
          label="Cancelled"
          value={stats.cancelled}
          icon={XCircle}
          accent="red"
        />
      </div>

      {actionBanner && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
            actionBanner.tone === 'warning'
              ? 'bg-[#FDF4E3] border-[#F2D9AA] text-[#9A6B16]'
              : actionBanner.tone === 'success'
                ? 'bg-[#E5F5EE] border-[#C2E6D6] text-[#116445]'
                : 'bg-[#E8F6F5] border-[#BCE3E1] text-[#075B5B]'
          }`}
        >
          <span>{actionBanner.text}</span>
          <div className="inline-flex items-center gap-2 shrink-0">
            {actionBanner.undoAction && (
              <button
                type="button"
                onClick={actionBanner.undoAction.onUndo}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-current/25 text-xs font-semibold hover:bg-[#F1FAF9] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {actionBanner.undoAction.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              aria-label="Dismiss message"
              className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Latest Appointment Tracker Card */}
      {latestAppointment && (
        <section className="hospital-card p-4 sm:p-5 bg-[#E8F6F5]/65 border-[#BCE3E1]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#159A9A] text-white text-[11px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  Latest Appointment
                </span>
                <span className="text-xs font-mono font-semibold text-[#075B5B]">
                  {latestAppointment.appointmentNumber}
                </span>
                {latestAppointment.createdAt && (
                  <span className="text-xs text-[#62777D] tabular-nums">
                    • Booked {formatDateYmd(latestAppointment.createdAt)} at{' '}
                    {formatTime12h(latestAppointment.createdAt)} (
                    {formatRelativeTime(latestAppointment.createdAt)})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-bold text-[#17343D]">
                  {latestAppointment.patientId?.name || 'Patient'}
                </span>
                <span className="text-xs text-[#17343D]/80 tabular-nums">
                  {latestAppointment.patientId?.phone || '—'}
                </span>
                <span className="text-xs font-medium text-[#075B5B] tabular-nums">
                  {latestAppointment.appointmentDate} at{' '}
                  {formatTime12h(latestAppointment.timeSlot)}
                </span>
                <span className="text-xs text-[#62777D]">
                  {latestAppointment.doctorId?.name || 'Doctor'} •{' '}
                  {latestAppointment.appointmentType || 'Consultation'} • Via{' '}
                  {!latestAppointment.source || latestAppointment.source === 'Reception'
                    ? 'Walk-in'
                    : latestAppointment.source}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <StatusBadge
                status={latestAppointment.status}
                variant="appointment"
                size="xs"
              />
              <StatusBadge
                status={
                  latestAppointment.paymentStatus === 'Paid'
                    ? `Paid • ${latestAppointment.paymentMethod === 'Cash' ? 'Cash' : 'UPI'}`
                    : 'Unpaid'
                }
                variant="payment"
                size="xs"
                showDot={false}
              />
              {(statusFilter !== 'All Statuses' ||
                paymentFilter !== 'All Payments' ||
                sourceFilter !== 'All Sources' ||
                searchTerm.trim() !== '' ||
                sortBy !== 'latest') && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('All Statuses');
                    setPaymentFilter('All Payments');
                    setSourceFilter('All Sources');
                    setSearchTerm('');
                    setSortBy('latest');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#BCE3E1] hover:border-[#159A9A] text-xs font-medium text-[#075B5B] cursor-pointer transition-colors"
                >
                  {viewMode === 'cards' ? 'Show in List' : 'Show in Table'}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Appointments Table Card */}
      <div className="hospital-card p-5 space-y-4">
        {/* Search & Filters */}
        <div className="space-y-3">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="relative flex-1 xl:max-w-sm">
              <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search patient, phone, ID, or type..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
                aria-label="Filter by status"
              >
                <option value="All Statuses">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">
                  Overdue{stats.overdue > 0 ? ` (${stats.overdue})` : ''}
                </option>
                <option value="Rescheduled">
                  Rescheduled{stats.rescheduled > 0 ? ` (${stats.rescheduled})` : ''}
                </option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
                aria-label="Filter by payment status"
              >
                <option value="All Payments">All Payments</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="UPI">Paid via UPI</option>
                <option value="Cash">Paid via Cash</option>
              </select>

              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
                aria-label="Filter by booking source"
              >
                <option value="All Sources">All Sources</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Call">Call</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
                aria-label="Sort appointments"
              >
                <option value="latest">Sort: Latest Booked</option>
                <option value="upcoming">Sort: Appointment Date</option>
                <option value="oldest">Sort: Oldest Booked</option>
              </select>

              {doctors.length > 1 && (
                <select
                  value={doctorFilter}
                  onChange={(e) => setDoctorFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] transition-colors"
                  aria-label="Filter by doctor"
                >
                  <option value="All Doctors">All Doctors</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Table Summary, Active Filter Reset & View Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#62777D] tabular-nums">
              Showing{' '}
              <span className="font-semibold text-[#17343D]">
                {filteredAppointments.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#17343D]">
                {scopedAppointments.length}
              </span>{' '}
              appointments
              {doctors.length === 1 && doctors[0]?.name && (
                <span className="text-[#075B5B] font-medium">
                  {' '}
                  • {doctors[0].name}
                </span>
              )}
            </p>
            <div className="flex items-center gap-2">
              {(searchTerm.trim() ||
                statusFilter !== 'All Statuses' ||
                paymentFilter !== 'All Payments' ||
                sourceFilter !== 'All Sources' ||
                doctorFilter !== 'All Doctors') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('All Statuses');
                    setPaymentFilter('All Payments');
                    setSourceFilter('All Sources');
                    setDoctorFilter('All Doctors');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F6F5] border border-[#BCE3E1] text-[11px] font-semibold text-[#075B5B] hover:bg-[#DDF3F2] transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Clear Filters
                </button>
              )}

              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#F1FAF9] border border-[#DCEDEC]">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-[#159A9A] text-white shadow-xs'
                      : 'text-[#62777D] hover:text-[#075B5B]'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[#159A9A] text-white shadow-xs'
                      : 'text-[#62777D] hover:text-[#075B5B]'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Table
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Appointment Schedule Cards View (Default) OR Table View */}
        {viewMode === 'cards' ? (
          filteredAppointments.length === 0 ? (
            <div className="py-12 text-center rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/50 text-xs text-[#62777D]">
              No appointments match your filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((apt) => {
                const isLatest = latestAppointment?._id === apt._id;
                const overdue = isAppointmentOverdue(apt);
                const aptPatId = apt.patientId?._id || apt.patientId;
                const patVisit =
                  (aptPatId && visitSummaryByPatientId[aptPatId]) ||
                  getPatientVisitSummary(apt.patientId, store.appointments || []);
                const channelLabel =
                  !apt.source || apt.source === 'Reception'
                    ? 'Walk-in'
                    : apt.source;
                const channelStyle =
                  channelLabel === 'WhatsApp'
                    ? 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                    : channelLabel === 'Call'
                      ? 'bg-[#E8F6F5] text-[#075B5B] border-[#BCE3E1]'
                      : 'bg-[#F1FAF9] text-[#17343D] border-[#DCEDEC]';
                const patientName = apt.patientId?.name || 'Patient';
                const rsHistory = apt.rescheduleHistory || [];
                const isRescheduled = apt.isRescheduled || rsHistory.length > 0;
                const latestReschedule = rsHistory[rsHistory.length - 1] || null;
                const accentStripe = overdue
                  ? 'border-l-[#D97706]'
                  : apt.status === 'Confirmed'
                    ? 'border-l-[#159A9A]'
                    : apt.status === 'Pending'
                      ? 'border-l-[#D49422]'
                      : apt.status === 'Completed'
                        ? 'border-l-[#16865D]'
                        : apt.status === 'No-Show'
                          ? 'border-l-[#B54708]'
                          : 'border-l-[#D14343]';

                const isHighlighted = Boolean(highlightAptId && highlightAptId === apt._id);
                return (
                  <div
                    key={apt._id}
                    data-apt-id={apt._id}
                    className={`rounded-2xl border border-l-4 ${accentStripe} overflow-hidden transition-all ${
                      isHighlighted
                        ? 'border-[#159A9A] ring-2 ring-[#159A9A]/45 bg-[#E8F6F5]/75 shadow-[0_6px_20px_rgba(21,154,154,0.18)]'
                        : isLatest
                          ? 'border-[#DCEDEC] bg-[#E8F6F5]/40 shadow-[0_2px_10px_rgba(21,154,154,0.08)]'
                          : 'border-[#DCEDEC] bg-white hover:border-[#BCE3E1]'
                    }`}
                  >
                    {/* Top Section: Schedule, Patient Info, Status & Payment (Pure Data — Zero Action Clutter) */}
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Left: Appointment Schedule Tile */}
                      <div className="flex lg:flex-col items-center justify-between lg:justify-center gap-1.5 lg:w-[132px] shrink-0 px-3 py-2.5 rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] text-center tabular-nums">
                        <div className="flex items-center gap-1.5 text-[#075B5B]">
                          <Clock className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                          <span className="text-sm font-bold leading-none">
                            {formatTime12h(apt.timeSlot)}
                          </span>
                        </div>
                        <span className="text-[11.5px] font-semibold text-[#17343D]">
                          {apt.appointmentDate}
                        </span>
                        {overdue && (
                          <span
                            title="Appointment time has passed and patient has not been marked Completed"
                            className="px-2 py-0.5 rounded-full bg-[#FFF1E6] border border-[#F9CEB0] text-[#B54708] text-[10px] font-semibold"
                          >
                            Overdue
                          </span>
                        )}
                      </div>

                      {/* Center: Patient & Consultation Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2.5">
                          <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {getInitials(patientName)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-[14.5px] font-bold text-[#17343D] leading-snug">
                                {patientName}
                              </h3>
                              {apt.patientId?._id && !apt.patientId?._archived && (
                                <button
                                  type="button"
                                  onClick={() => openEditPatientModal(apt)}
                                  title="Edit patient name or details"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-[10.5px] font-semibold text-[#075B5B] transition-colors cursor-pointer"
                                >
                                  <Pencil className="h-2.5 w-2.5" />
                                  Edit
                                </button>
                              )}
                              {isLatest && (
                                <span className="px-2 py-0.5 rounded-full bg-[#159A9A] text-[10px] font-semibold text-white">
                                  Latest
                                </span>
                              )}
                              {isHighlighted && (
                                <button
                                  type="button"
                                  onClick={() => setSearchParams({}, { replace: true })}
                                  title="Clear calendar highlight"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#075B5B] text-[10px] font-semibold text-white cursor-pointer"
                                >
                                  From Calendar
                                  <X className="h-2.5 w-2.5" />
                                </button>
                              )}
                              <span className="px-2 py-0.5 rounded-md bg-[#F1FAF9] border border-[#DCEDEC] text-[11px] font-mono font-semibold text-[#075B5B]">
                                {apt.patientId?.patientCode || apt.appointmentNumber}
                              </span>
                              {patVisit.isReturning ? (
                                <span
                                  title={`Returning patient — ${patVisit.completedCount} completed ${patVisit.completedCount === 1 ? 'visit' : 'visits'}${patVisit.lastCompletedVisit ? ` (last: ${patVisit.lastCompletedVisit.appointmentDate})` : ''}`}
                                  className="px-2 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[10.5px] font-semibold text-[#116445]"
                                >
                                  Returning
                                </span>
                              ) : (
                                <span
                                  title="First-time visitor — no completed visits yet"
                                  className="px-2 py-0.5 rounded-full bg-[#F1FAF9] border border-[#DCEDEC] text-[10.5px] font-medium text-[#62777D]"
                                >
                                  First Visit
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs text-[#62777D] mt-1.5">
                              <span className="tabular-nums font-medium text-[#17343D]/85">
                                {apt.patientId?.phone || '—'}
                              </span>
                              <span className="text-[#BCE3E1]">•</span>
                              <span className="font-semibold text-[#17343D]">
                                {apt.appointmentType || 'General Consultation'}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${channelStyle}`}
                              >
                                Via {channelLabel}
                              </span>
                              {doctors.length > 1 && apt.doctorId?.name && (
                                <>
                                  <span className="text-[#BCE3E1]">•</span>
                                  <span className="text-[#075B5B] font-medium">
                                    {apt.doctorId.name}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Status, Payment & Booked Timestamp */}
                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <StatusBadge
                            status={apt.status}
                            variant="appointment"
                            size="xs"
                          />
                          {isRescheduled && (
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(apt)}
                              title="Click to view full reschedule history"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-[11px] font-semibold shadow-xs transition-all cursor-pointer"
                            >
                              <History className="h-3 w-3" />
                              Rescheduled{rsHistory.length > 1 ? ` (${rsHistory.length}x)` : ''}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openPaymentModal(apt)}
                            title="Click to update payment status (Paid / Unpaid, UPI / Cash)"
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11.5px] font-semibold shadow-xs transition-all cursor-pointer ${
                              apt.paymentStatus === 'Paid'
                                ? 'bg-[#D1F2E3] border-[#16865D]/40 text-[#0F5132] hover:bg-[#B8EAD3]'
                                : 'bg-[#FEF0C7] border-[#EAB308]/70 text-[#92400E] hover:bg-[#FDE293]'
                            }`}
                          >
                            {apt.paymentStatus === 'Paid' ? (
                              <>
                                {apt.paymentMethod === 'Cash' ? (
                                  <Banknote className="h-3.5 w-3.5" />
                                ) : (
                                  <Smartphone className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  Paid • {apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI'}
                                </span>
                              </>
                            ) : (
                              <span>Unpaid • Collect</span>
                            )}
                          </button>
                        </div>

                        {apt.createdAt && (
                          <p className="text-[11px] text-[#62777D] tabular-nums">
                            Booked:{' '}
                            <span className="font-medium text-[#17343D]">
                              {formatDateYmd(apt.createdAt)}
                            </span>{' '}
                            {formatTime12h(apt.createdAt)}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Dedicated Action Bar: Primary Visit Action (Left) vs Secondary Manage Actions (Right) */}
                    <div className="px-4 py-2.5 bg-[#F1FAF9]/75 border-t border-[#DCEDEC] flex flex-wrap items-center justify-between gap-2.5">
                      {/* Left Group: Primary Visit Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {apt.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(apt._id, 'Confirmed')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(21,154,154,0.28)] hover:shadow-[0_4px_10px_rgba(7,91,91,0.32)] transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm Appointment
                          </button>
                        )}
                        {apt.status === 'Confirmed' && (
                          <button
                            type="button"
                            disabled={apt.appointmentDate > todayYmd}
                            title={
                              apt.appointmentDate > todayYmd
                                ? 'Cannot complete a future-dated appointment'
                                : 'Mark consultation as completed'
                            }
                            onClick={() => setCompleteTarget(apt)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#16865D] hover:bg-[#116445] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(22,134,93,0.28)] hover:shadow-[0_4px_10px_rgba(17,100,69,0.32)] transition-all cursor-pointer disabled:bg-[#E5F5EE] disabled:text-[#116445] disabled:border disabled:border-[#C2E6D6] disabled:opacity-60 disabled:shadow-none disabled:cursor-not-allowed"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Completed
                          </button>
                        )}
                        {apt.status === 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(apt._id, 'Confirmed')}
                            title="Revert completed visit back to Confirmed"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reopen Visit
                          </button>
                        )}
                        {isRescheduled && (
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(apt)}
                            title={
                              latestReschedule
                                ? `Moved from ${latestReschedule.fromDate} ${formatTime12h(latestReschedule.fromSlot)} — click for full history`
                                : 'View reschedule history'
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E8F6F5] border border-[#159A9A]/55 text-[#075B5B] text-xs font-semibold shadow-xs transition-all cursor-pointer"
                          >
                            <History className="h-3.5 w-3.5 text-[#159A9A]" />
                            Reschedule History ({rsHistory.length || 1})
                          </button>
                        )}
                        {(apt.status === 'Cancelled' || apt.status === 'No-Show') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRebookAppointment(apt)}
                              title="Book a fresh appointment for this patient on a new date or slot"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(21,154,154,0.28)] hover:shadow-[0_4px_10px_rgba(7,91,91,0.32)] transition-all cursor-pointer"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              Rebook New Slot
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRestoreAppointment(apt)}
                              title="Restore this appointment if updated by mistake"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#16865D] hover:bg-[#116445] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(22,134,93,0.25)] hover:shadow-[0_4px_10px_rgba(17,100,69,0.3)] transition-all cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restore
                            </button>
                          </>
                        )}
                      </div>

                      {/* Right Group: Secondary Manage Actions OR Status Notes */}
                      <div className="flex flex-wrap items-center gap-2 ml-auto">
                        {apt.rebookedFrom && apt.status !== 'Cancelled' && (
                          <span className="text-[11px] text-[#075B5B] font-medium mr-1">
                            Rebooked (was {apt.rebookedFrom})
                          </span>
                        )}
                        {apt.status === 'Cancelled' && apt.cancellationReason && (
                          <span className="text-[11px] text-[#A83838] font-medium">
                            Reason: {apt.cancellationReason}
                          </span>
                        )}
                        {apt.status === 'No-Show' && apt.noShowNote && (
                          <span className="text-[11px] text-[#B54708] font-medium">
                            Note: {apt.noShowNote}
                          </span>
                        )}
                        {canBook &&
                          apt.status !== 'Completed' &&
                          apt.status !== 'Cancelled' &&
                          apt.status !== 'No-Show' && (
                            <button
                              type="button"
                              onClick={() => {
                                const currentToday = getTodayYmd();
                                const initialDate =
                                  apt.appointmentDate &&
                                  apt.appointmentDate >= currentToday
                                    ? apt.appointmentDate
                                    : currentToday;
                                setRescheduleTarget(apt);
                                setRescheduleDate(initialDate);
                                setRescheduleSlot('');
                                setRescheduleReason('');
                                setRescheduleError('');
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                            >
                              Reschedule
                            </button>
                          )}
                        {apt.status !== 'Cancelled' &&
                          apt.status !== 'Completed' &&
                          apt.status !== 'No-Show' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelTarget(apt);
                                setCancelReason('');
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#D14343] hover:bg-[#A83838] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(209,67,67,0.25)] hover:shadow-[0_4px_10px_rgba(168,56,56,0.3)] transition-all cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (() => {
          const showDoctorColumn = doctors.length > 1;
          const colCount = showDoctorColumn ? 8 : 7;
          return (
            <div className="overflow-x-auto rounded-xl border border-[#DCEDEC]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCEDEC] bg-[#E8F6F5]/85 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#075B5B]">
                    <th className="py-3.5 px-3.5">Patient</th>
                    <th className="py-3.5 px-3.5">Booked On</th>
                    <th className="py-3.5 px-3.5">Appointment Date &amp; Time</th>
                    {showDoctorColumn && <th className="py-3.5 px-3.5">Doctor</th>}
                    <th className="py-3.5 px-3.5">Type &amp; Source</th>
                    <th className="py-3.5 px-3.5">Status</th>
                    <th className="py-3.5 px-3.5">Payment</th>
                    <th className="py-3.5 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCEDEC] text-[13px] bg-white">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={colCount}
                        className="py-12 text-center text-xs text-[#62777D]"
                      >
                        No appointments match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map((apt) => {
                      const isLatest = latestAppointment?._id === apt._id;
                      const overdue = isAppointmentOverdue(apt);
                      const aptPatId = apt.patientId?._id || apt.patientId;
                      const patVisit =
                        (aptPatId && visitSummaryByPatientId[aptPatId]) ||
                        getPatientVisitSummary(apt.patientId, store.appointments || []);
                      const channelLabel =
                        !apt.source || apt.source === 'Reception'
                          ? 'Walk-in'
                          : apt.source;
                      const channelStyle =
                        channelLabel === 'WhatsApp'
                          ? 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                          : channelLabel === 'Call'
                            ? 'bg-[#E8F6F5] text-[#075B5B] border-[#BCE3E1]'
                            : 'bg-[#F1FAF9] text-[#17343D] border-[#DCEDEC]';
                      const patientName = apt.patientId?.name || 'Patient';
                      const isHighlighted = Boolean(
                        highlightAptId && highlightAptId === apt._id
                      );
                      return (
                        <tr
                          key={apt._id}
                          data-apt-id={apt._id}
                          className={`transition-colors ${
                            isHighlighted
                              ? 'bg-[#DDF3F2]/85 ring-2 ring-inset ring-[#159A9A]'
                              : isLatest
                                ? 'bg-[#E8F6F5]/45 hover:bg-[#E8F6F5]/80 border-l-[3px] border-l-[#159A9A]'
                                : 'hover:bg-[#F1FAF9]/85'
                          }`}
                        >
                          <td className="py-3.5 px-3.5 align-top min-w-[195px]">
                            <div className="flex items-start gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {getInitials(patientName)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="font-semibold text-[#17343D] leading-snug">
                                    {patientName}
                                  </p>
                                  {apt.patientId?._id && !apt.patientId?._archived && (
                                    <button
                                      type="button"
                                      onClick={() => openEditPatientModal(apt)}
                                      title="Edit patient name or details"
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-[#BCE3E1] bg-[#E8F6F5] hover:bg-[#159A9A] hover:border-[#159A9A] hover:text-white text-[10px] font-semibold text-[#075B5B] transition-colors cursor-pointer"
                                    >
                                      <Pencil className="h-2.5 w-2.5" />
                                      Edit
                                    </button>
                                  )}
                                  {isLatest && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#159A9A] text-[10px] font-semibold text-white tracking-wide">
                                      Latest
                                    </span>
                                  )}
                                  {isHighlighted && (
                                    <button
                                      type="button"
                                      onClick={() => setSearchParams({}, { replace: true })}
                                      title="Clear calendar highlight"
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#075B5B] text-[10px] font-semibold text-white cursor-pointer"
                                    >
                                      From Calendar
                                      <X className="h-2.5 w-2.5" />
                                    </button>
                                  )}
                                </div>
                                <p className="text-xs text-[#62777D] tabular-nums mt-0.5">
                                  {apt.patientId?.phone || '—'}
                                </p>
                                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                  <span className="px-1.5 py-0.5 rounded-md bg-[#F1FAF9] border border-[#DCEDEC] text-[10.5px] text-[#075B5B] font-mono font-medium">
                                    {apt.patientId?.patientCode || apt.appointmentNumber}
                                  </span>
                                  {patVisit.isReturning ? (
                                    <span
                                      title={`Returning patient — ${patVisit.completedCount} completed ${patVisit.completedCount === 1 ? 'visit' : 'visits'}${patVisit.lastCompletedVisit ? ` (last: ${patVisit.lastCompletedVisit.appointmentDate})` : ''}`}
                                      className="px-1.5 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[10px] font-semibold text-[#116445]"
                                    >
                                      Returning
                                    </span>
                                  ) : (
                                    <span
                                      title="First-time visitor — no completed visits yet"
                                      className="px-1.5 py-0.5 rounded-full bg-[#F1FAF9] border border-[#DCEDEC] text-[10px] font-medium text-[#62777D]"
                                    >
                                      First Visit
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5 align-top whitespace-nowrap tabular-nums">
                            {apt.createdAt ? (
                              <div className="space-y-0.5">
                                <p className="text-xs font-medium text-[#62777D]">
                                  {formatDateYmd(apt.createdAt)}
                                </p>
                                <p className="text-[11px] text-[#62777D]/90 font-medium">
                                  {formatTime12h(apt.createdAt)}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-[#62777D]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-3.5 align-top whitespace-nowrap tabular-nums">
                            <p className="text-[13px] font-semibold text-[#17343D]">
                              {apt.appointmentDate}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8F6F5] border border-[#BCE3E1] text-[#075B5B] text-[11px] font-semibold">
                                <Clock className="h-3 w-3 text-[#159A9A]" />
                                {formatTime12h(apt.timeSlot)}
                              </span>
                              {overdue && (
                                <span
                                  title="Appointment time has passed and patient has not been marked Completed"
                                  className="inline-block px-1.5 py-0.5 rounded-md bg-[#FFF1E6] border border-[#F9CEB0] text-[#B54708] text-[10px] font-semibold"
                                >
                                  Overdue
                                </span>
                              )}
                            </div>
                          </td>
                          {showDoctorColumn && (
                            <td className="py-3.5 px-3.5 align-top">
                              <p className="font-medium text-[#17343D] leading-snug">
                                {apt.doctorId?.name || 'Doctor'}
                              </p>
                              <p className="text-[11px] text-[#62777D] mt-0.5">
                                {apt.doctorId?.department ||
                                  apt.doctorId?.specialization ||
                                  ''}
                              </p>
                            </td>
                          )}
                          <td className="py-3.5 px-3.5 align-top text-[#17343D]">
                            <p className="font-semibold text-[#17343D] leading-snug">
                              {apt.appointmentType || 'General Consultation'}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${channelStyle}`}
                              >
                                Via {channelLabel}
                              </span>
                              {apt.sourceRefId &&
                                String(apt.sourceRefId).startsWith('WA-') && (
                                  <span className="text-[10.5px] font-mono text-[#62777D]">
                                    {apt.sourceRefId}
                                  </span>
                                )}
                            </div>
                            {apt.rebookedFrom && apt.status !== 'Cancelled' && (
                              <p className="text-[10.5px] text-[#62777D] mt-1">
                                Rebooked (was {apt.rebookedFrom})
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-3.5 align-top whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1.5">
                              <StatusBadge
                                status={apt.status}
                                variant="appointment"
                                size="xs"
                              />
                              {(apt.isRescheduled || (apt.rescheduleHistory?.length || 0) > 0) && (
                                <button
                                  type="button"
                                  onClick={() => setHistoryTarget(apt)}
                                  title="Click to view full reschedule history"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-[10.5px] font-semibold transition-all cursor-pointer"
                                >
                                  <History className="h-3 w-3" />
                                  Rescheduled
                                  {(apt.rescheduleHistory?.length || 0) > 1
                                    ? ` (${apt.rescheduleHistory.length}x)`
                                    : ''}
                                </button>
                              )}
                            </div>
                            {apt.status === 'Cancelled' && apt.cancellationReason && (
                              <p
                                className="text-[11px] text-[#62777D] mt-1 max-w-[140px] truncate"
                                title={apt.cancellationReason}
                              >
                                {apt.cancellationReason}
                              </p>
                            )}
                            {apt.status === 'No-Show' && apt.noShowNote && (
                              <p
                                className="text-[11px] text-[#B54708] mt-1 max-w-[140px] truncate"
                                title={apt.noShowNote}
                              >
                                {apt.noShowNote}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-3.5 align-top whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openPaymentModal(apt)}
                              title="Click to update payment status (Paid / Unpaid, UPI / Cash)"
                              className="flex flex-col items-start gap-1 text-left group cursor-pointer"
                            >
                              <StatusBadge
                                status={
                                  apt.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid'
                                }
                                variant="payment"
                                size="xs"
                              />
                              {apt.paymentStatus === 'Paid' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075B5B] pl-0.5">
                                  {apt.paymentMethod === 'Cash' ? (
                                    <Banknote className="h-3 w-3 text-[#159A9A]" />
                                  ) : (
                                    <Smartphone className="h-3 w-3 text-[#159A9A]" />
                                  )}
                                  {apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI'}
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-[#159A9A] group-hover:text-[#075B5B] group-hover:underline pl-0.5 transition-colors">
                                  Collect / Update
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-3.5 align-top text-right">
                            <div className="grid grid-cols-2 gap-1.5 w-[198px] ml-auto">
                              {apt.status === 'Pending' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStatusUpdate(apt._id, 'Confirmed')
                                  }
                                  className="col-span-2 w-full inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                                >
                                  Confirm
                                </button>
                              )}
                              {apt.status === 'Confirmed' && (
                                <button
                                  type="button"
                                  disabled={apt.appointmentDate > todayYmd}
                                  title={
                                    apt.appointmentDate > todayYmd
                                      ? 'Cannot complete a future-dated appointment'
                                      : 'Mark consultation as completed'
                                  }
                                  onClick={() => setCompleteTarget(apt)}
                                  className="col-span-2 w-full inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-[#16865D] hover:bg-[#116445] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:bg-[#E5F5EE] disabled:text-[#116445] disabled:border disabled:border-[#C2E6D6] disabled:opacity-60 disabled:shadow-none disabled:cursor-not-allowed"
                                >
                                  Complete
                                </button>
                              )}
                              {apt.status === 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStatusUpdate(apt._id, 'Confirmed')
                                  }
                                  title="Revert completed visit back to Confirmed"
                                  className="col-span-2 w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Reopen
                                </button>
                              )}
                              {canBook &&
                                apt.status !== 'Completed' &&
                                apt.status !== 'Cancelled' &&
                                apt.status !== 'No-Show' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentToday = getTodayYmd();
                                      const initialDate =
                                        apt.appointmentDate &&
                                        apt.appointmentDate >= currentToday
                                          ? apt.appointmentDate
                                          : currentToday;
                                      setRescheduleTarget(apt);
                                      setRescheduleDate(initialDate);
                                      setRescheduleSlot('');
                                      setRescheduleReason('');
                                      setRescheduleError('');
                                    }}
                                    className="w-full inline-flex items-center justify-center px-2 py-1.5 rounded-lg bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-[#075B5B] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Reschedule
                                  </button>
                                )}
                              {apt.status !== 'Cancelled' &&
                                apt.status !== 'Completed' &&
                                apt.status !== 'No-Show' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCancelTarget(apt);
                                      setCancelReason('');
                                    }}
                                    className="w-full inline-flex items-center justify-center px-2 py-1.5 rounded-lg bg-[#D14343] hover:bg-[#A83838] text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                )}
                              {(apt.status === 'Cancelled' ||
                                apt.status === 'No-Show') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreAppointment(apt)}
                                    title="Restore this appointment if updated by mistake"
                                    className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#C2E6D6] bg-[#E5F5EE] hover:bg-[#D2EEDF] text-[#116445] text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    <RotateCcw className="h-3 w-3 shrink-0" />
                                    Restore
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRebookAppointment(apt)}
                                    title="Book a fresh appointment for this patient on a new date or slot"
                                    className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    <CalendarPlus className="h-3 w-3 shrink-0" />
                                    Rebook
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* New Appointment Form */}
      {canBook && (
        <section ref={formSectionRef} className="hospital-card p-6 space-y-4">
          <div className="pb-4 border-b border-[#DCEDEC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#17343D]">
                New Appointment Form
              </h2>
              <p className="text-xs text-[#62777D] mt-0.5">
                Book for Walk-in patients (existing or new), incoming Calls, or WhatsApp enquiries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {prefillPatient &&
                prefillSource &&
                patientMode === 'existing' &&
                selectedPatientId === prefillPatientId && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] text-xs font-semibold text-[#075B5B]">
                    Linked to {prefillPatient.name} ({prefillPatient.patientCode}) • From {prefillSource}
                  </span>
                )}
              {hasPrefillNewCaller &&
                prefillSource &&
                patientMode === 'walkin' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] text-xs font-semibold text-[#075B5B]">
                    New Patient from {prefillSource} • Auto ID: {nextAutoPatientCode}
                  </span>
                )}
              <div className="inline-flex items-center p-1 bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl">
                <button
                  type="button"
                  onClick={() => setPatientMode('existing')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    patientMode === 'existing'
                      ? 'bg-[#159A9A] text-white shadow-xs'
                      : 'text-[#62777D] hover:text-[#075B5B]'
                  }`}
                >
                  Existing Patient
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPatientMode('walkin');
                    setBookingSourceChoice('Walk-in');
                    if (prefillRefId && !hasPrefillNewCaller) {
                      setSearchParams({}, { replace: true });
                    }
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    patientMode === 'walkin'
                      ? 'bg-[#159A9A] text-white shadow-xs'
                      : 'text-[#62777D] hover:text-[#075B5B]'
                  }`}
                >
                  New Walk-in Patient
                </button>
              </div>
            </div>
          </div>

          <form onSubmit={handleBookAppointment} className="space-y-4">
            {/* Quick Patient Search & Visit History Check */}
            <div className="p-3.5 rounded-xl bg-[#F1FAF9]/80 border border-[#DCEDEC] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#075B5B]">
                  Search Patient First (Check if Already Visited)
                </label>
                <span className="text-[11px] text-[#62777D]">
                  Search by name, mobile number, or Patient ID before booking
                </span>
              </div>
              <div className="relative">
                <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={patientLookup}
                  onChange={(e) => setPatientLookup(e.target.value)}
                  placeholder="Type patient name, mobile number (e.g. 98470 12345), or PT-ID..."
                  className="w-full pl-9 pr-9 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2]"
                />
                {patientLookup && (
                  <button
                    type="button"
                    onClick={() => setPatientLookup('')}
                    aria-label="Clear patient search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#62777D] hover:text-[#17343D] hover:bg-[#F1FAF9] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {patientLookup.trim() && (
                <div className="rounded-xl border border-[#DCEDEC] bg-white overflow-hidden">
                  {patientLookupMatches.length > 0 ? (
                    <div className="divide-y divide-[#DCEDEC]">
                      {patientLookupMatches.map((p) => {
                        const info =
                          visitSummaryByPatientId[p._id] ||
                          getPatientVisitSummary(p, store.appointments || []);
                        const isCurrentlySelected =
                          patientMode === 'existing' && selectedPatientId === p._id;
                        return (
                          <div
                            key={p._id}
                            className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F1FAF9]/70 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-[#17343D]">
                                  {p.name}
                                </span>
                                <span className="text-[11px] font-mono text-[#62777D]">
                                  ({p.patientCode || 'PT'})
                                </span>
                                {info.isReturning ? (
                                  <span className="px-2 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[10px] font-semibold text-[#116445]">
                                    Returning • {info.completedCount}{' '}
                                    {info.completedCount === 1 ? 'visit' : 'visits'}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-[#F1FAF9] border border-[#DCEDEC] text-[10px] font-semibold text-[#62777D]">
                                    First-Time Visitor
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#62777D] mt-0.5">
                                {[
                                  p.phone,
                                  p.age !== null && p.age !== '' && p.age !== undefined
                                    ? `${p.age} yrs`
                                    : null,
                                  p.bloodGroup ? `Blood: ${p.bloodGroup}` : null,
                                  info.lastCompletedVisit
                                    ? `Last visit: ${info.lastCompletedVisit.appointmentDate}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPatientMode('existing');
                                setSelectedPatientId(p._id);
                                setPatientLookup('');
                                setBookingError('');
                              }}
                              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                isCurrentlySelected
                                  ? 'bg-[#E5F5EE] border border-[#C2E6D6] text-[#116445]'
                                  : 'bg-[#159A9A] hover:bg-[#075B5B] text-white'
                              }`}
                            >
                              {isCurrentlySelected ? 'Selected' : 'Select & Book'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <p className="text-xs font-semibold text-[#17343D]">
                          No existing patient found for &ldquo;{patientLookup.trim()}&rdquo;
                        </p>
                        <p className="text-[11px] text-[#62777D] mt-0.5">
                          This looks like a new patient. Register and book them as a Walk-in right away.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const q = patientLookup.trim();
                          const isPhone =
                            /^[\d\s+\-()]+$/.test(q) && q.replace(/\D/g, '').length >= 4;
                          setPatientMode('walkin');
                          setBookingSourceChoice('Walk-in');
                          setWalkinName(isPhone ? '' : q);
                          setWalkinPhone(isPhone ? q : '');
                          setPatientLookup('');
                          setBookingError('');
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Register &amp; Book as Walk-in
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Selected Existing Patient Visit History Strip */}
              {patientMode === 'existing' &&
                selectedPatientRecord &&
                selectedPatientVisitSummary && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DCEDEC] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F1FAF9] border border-[#DCEDEC] font-mono text-[11px] font-semibold text-[#075B5B]">
                        ID: {selectedPatientRecord.patientCode || 'PT-NEW'}
                      </span>
                      {selectedPatientVisitSummary.isReturning ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5F5EE] border border-[#C2E6D6] text-[#116445] font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Returning Patient • {selectedPatientVisitSummary.completedCount}{' '}
                          {selectedPatientVisitSummary.completedCount === 1
                            ? 'completed visit'
                            : 'completed visits'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8F6F5] border border-[#BCE3E1] text-[#075B5B] font-semibold">
                          First-Time Visit • No completed visits yet
                        </span>
                      )}
                      {selectedPatientVisitSummary.lastCompletedVisit && (
                        <span className="text-[#62777D]">
                          Last visited:{' '}
                          <strong className="text-[#17343D]">
                            {selectedPatientVisitSummary.lastCompletedVisit.appointmentDate}
                          </strong>{' '}
                          ({selectedPatientVisitSummary.lastCompletedVisit.appointmentType})
                        </span>
                      )}
                      {selectedPatientVisitSummary.nextUpcomingVisit && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FDF4E3] border border-[#F2D9AA] text-[#9A6B16] text-[11px] font-medium">
                          Upcoming:{' '}
                          {selectedPatientVisitSummary.nextUpcomingVisit.appointmentDate}{' '}
                          {formatTime12h(
                            selectedPatientVisitSummary.nextUpcomingVisit.timeSlot
                          )}
                        </span>
                      )}
                      {selectedPatientVisitSummary.noShowCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF1E6] border border-[#F9CEB0] text-[#B54708] text-[11px] font-medium">
                          {selectedPatientVisitSummary.noShowCount} past No-Show
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#62777D] tabular-nums shrink-0">
                      {selectedPatientRecord.phone}
                    </span>
                  </div>
                )}
            </div>

            {patientMode === 'walkin' && (
              <div className="space-y-3 p-4 rounded-xl bg-[#F1FAF9]/75 border border-[#DCEDEC]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                      {hasPrefillNewCaller && prefillSource
                        ? `${prefillSource} Patient Name *`
                        : 'Walk-in Patient Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={walkinName}
                      onChange={(e) => setWalkinName(e.target.value)}
                      placeholder="e.g. Rajesh Nair"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={walkinPhone}
                      onChange={(e) => setWalkinPhone(e.target.value)}
                      placeholder="e.g. +91 98471 55443"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                      Patient ID (Auto-Generated)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={nextAutoPatientCode}
                      className="w-full px-3 py-2.5 text-sm font-mono font-semibold bg-[#E8F6F5] border border-[#BCE3E1] rounded-xl text-[#075B5B]"
                    />
                  </div>
                </div>
                {walkinDuplicateMatch && (() => {
                  const dupInfo =
                    visitSummaryByPatientId[walkinDuplicateMatch._id] ||
                    getPatientVisitSummary(walkinDuplicateMatch, store.appointments || []);
                  return (
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#FDF4E3] border border-[#F2D9AA] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs text-[#9A6B16]">
                        <strong>Already Registered:</strong> {walkinDuplicateMatch.name} (
                        {walkinDuplicateMatch.patientCode} • {walkinDuplicateMatch.phone}) —{' '}
                        {dupInfo.isReturning
                          ? `Returning Patient (${dupInfo.completedCount} ${dupInfo.completedCount === 1 ? 'visit' : 'visits'})`
                          : 'First-Time Visitor'}
                        .
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setPatientMode('existing');
                          setSelectedPatientId(walkinDuplicateMatch._id);
                          setWalkinName('');
                          setWalkinPhone('');
                          setBookingError('');
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        Use Existing Patient
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {patientMode === 'existing' ? (
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                    Patient
                  </label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                  >
                    {patients.length === 0 ? (
                      <option value="">No patients available</option>
                    ) : (
                      patients.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.patientCode || p.phone})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                    Booking Source
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={
                      hasPrefillNewCaller &&
                      (prefillSource === 'Call' || prefillSource === 'WhatsApp')
                        ? prefillSource
                        : 'Walk-in'
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#E8F6F5] border border-[#BCE3E1] rounded-xl text-[#075B5B] font-semibold"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Doctor
                </label>
                <select
                  value={effectiveDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  disabled={doctors.length === 0}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] disabled:opacity-60"
                >
                  {doctors.length === 0 ? (
                    <option value="">No active doctors available</option>
                  ) : (
                    doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.department})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Appointment Type
                </label>
                <select
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                >
                  {APPOINTMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  min={getTodayYmd()}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Available Time Slot
                </label>
                <select
                  value={effectiveSelectedSlot}
                  onChange={(e) => setSelectedSlot(e.target.value)}
                  disabled={availableSlots.length === 0}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] disabled:opacity-60"
                >
                  {availableSlots.length === 0 ? (
                    <option value="">No slots on this date</option>
                  ) : (
                    availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {formatTime12h(slot)}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${
                patientMode === 'existing' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
              }`}
            >
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Age
                </label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={bookingAge}
                  onChange={(e) => setBookingAge(e.target.value)}
                  placeholder="e.g. 34"
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Blood Group
                </label>
                <select
                  value={bookingBloodGroup}
                  onChange={(e) => setBookingBloodGroup(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                >
                  <option value="">Select Blood Group</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              {patientMode === 'existing' && (
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                    Booking Source
                  </label>
                  <select
                    value={bookingSourceChoice}
                    onChange={(e) => setBookingSourceChoice(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                  >
                    <option value="Walk-in">Walk-in</option>
                    <option value="Call">Call</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Payment Status
                </label>
                <select
                  value={bookingPaymentStatus}
                  onChange={(e) => setBookingPaymentStatus(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                  Payment Method
                </label>
                <select
                  value={bookingPaymentStatus === 'Paid' ? bookingPaymentMethod : ''}
                  onChange={(e) => setBookingPaymentMethod(e.target.value)}
                  disabled={bookingPaymentStatus !== 'Paid'}
                  className="w-full px-3 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] disabled:opacity-60"
                >
                  {bookingPaymentStatus !== 'Paid' ? (
                    <option value="">Pay at clinic (Unpaid)</option>
                  ) : (
                    <>
                      <option value="UPI">UPI Payment</option>
                      <option value="Cash">Cash</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {doctors.length === 0 && (
              <p className="text-xs text-[#9A6B16] bg-[#FDF4E3] border border-[#F2D9AA] px-3 py-2 rounded-xl font-medium">
                All doctors are currently marked Inactive in Staff Management. Activate a doctor to resume booking.
              </p>
            )}
            {bookingError && (
              <div className="px-3.5 py-2 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs text-[#A83838] font-medium flex items-center justify-between gap-2">
                <span>{bookingError}</span>
                <button
                  type="button"
                  onClick={() => setBookingError('')}
                  aria-label="Dismiss error"
                  className="p-0.5 rounded hover:bg-black/5 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {bookingMessage && (
              <div className="px-3.5 py-2 rounded-xl bg-[#E5F5EE] border border-[#C2E6D6] text-xs text-[#116445] font-medium flex items-center justify-between gap-2">
                <span>{bookingMessage}</span>
                <button
                  type="button"
                  onClick={() => setBookingMessage('')}
                  aria-label="Dismiss message"
                  className="p-0.5 rounded hover:bg-black/5 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setBookingDate(getTodayYmd());
                  setSelectedSlot('');
                  setAppointmentType('General Consultation');
                  setPatientLookup('');
                  setPatientMode('existing');
                  setWalkinName('');
                  setWalkinPhone('');
                  const resetPat = patients.find((p) => p._id === selectedPatientId);
                  setBookingAge(
                    resetPat?.age !== null && resetPat?.age !== undefined
                      ? String(resetPat.age)
                      : ''
                  );
                  setBookingBloodGroup(resetPat?.bloodGroup || '');
                  setBookingSourceChoice('Walk-in');
                  setBookingPaymentStatus('Unpaid');
                  setBookingPaymentMethod('UPI');
                  setBookingError('');
                  setBookingMessage('');
                  if (
                    prefillRefId ||
                    prefillPatientId ||
                    prefillDate ||
                    prefillSlot ||
                    prefillWalkinQuery ||
                    hasPrefillNewCaller
                  ) {
                    setSearchParams({}, { replace: true });
                  }
                }}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={!effectiveSelectedSlot || doctors.length === 0}
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Update Payment Status Modal */}
      <Modal
        open={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        title="Update Payment Status"
        subtitle={
          paymentTarget
            ? `${paymentTarget.patientId?.name || 'Patient'} • ${paymentTarget.appointmentNumber}`
            : ''
        }
      >
        {paymentTarget && (
          <form onSubmit={handleSavePayment} className="space-y-4">
            <div className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#17343D] text-sm">
                {paymentTarget.patientId?.name || 'Patient'}
              </p>
              <p className="text-[#62777D]">
                {paymentTarget.appointmentType || 'Consultation'} • {paymentTarget.appointmentDate}{' '}
                at {formatTime12h(paymentTarget.timeSlot)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-2">
                Payment Status
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {['Paid', 'Unpaid'].map((statusOpt) => {
                  const active = editPaymentStatus === statusOpt;
                  return (
                    <button
                      key={statusOpt}
                      type="button"
                      onClick={() => setEditPaymentStatus(statusOpt)}
                      className={`px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? statusOpt === 'Paid'
                            ? 'bg-[#E5F5EE] border-[#16865D] text-[#116445]'
                            : 'bg-[#FDF4E3] border-[#D99A32] text-[#9A6B16]'
                          : 'bg-white border-[#DCEDEC] text-[#62777D] hover:bg-[#F1FAF9]'
                      }`}
                    >
                      {statusOpt}
                    </button>
                  );
                })}
              </div>
            </div>

            {editPaymentStatus === 'Paid' && (
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditPaymentMethod('UPI')}
                    className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                      editPaymentMethod === 'UPI'
                        ? 'bg-[#E8F6F5] border-[#159A9A] text-[#075B5B]'
                        : 'bg-white border-[#DCEDEC] text-[#62777D] hover:bg-[#F1FAF9]'
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    UPI Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPaymentMethod('Cash')}
                    className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                      editPaymentMethod === 'Cash'
                        ? 'bg-[#E8F6F5] border-[#159A9A] text-[#075B5B]'
                        : 'bg-white border-[#DCEDEC] text-[#62777D] hover:bg-[#F1FAF9]'
                    }`}
                  >
                    <Banknote className="h-4 w-4" />
                    Cash
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Restore Blocked -> Offer Rebook Modal */}
      <Modal
        open={Boolean(restoreBlockedInfo)}
        onClose={() => setRestoreBlockedInfo(null)}
        title="Cannot Restore Original Slot"
        subtitle="You can rebook this patient on a fresh date and available time slot instead."
      >
        {restoreBlockedInfo && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#FDF4E3] border border-[#F2D9AA] text-xs text-[#9A6B16] font-medium leading-relaxed">
              {restoreBlockedInfo.reason}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRestoreBlockedInfo(null)}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleRebookAppointment(restoreBlockedInfo.apt)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <CalendarPlus className="h-4 w-4" />
                Rebook Now
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Rebook Cancelled Appointment Modal */}
      <Modal
        open={Boolean(rebookTarget)}
        onClose={() => setRebookTarget(null)}
        title="Rebook Appointment"
        subtitle={
          rebookTarget
            ? `Choose a new date & time slot to rebook and confirm ${rebookTarget.patientId?.name || 'Patient'}'s appointment`
            : ''
        }
      >
        {rebookTarget && (
          <form onSubmit={handleConfirmRebookSubmit} className="space-y-4">
            <div className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#17343D] text-sm">
                {rebookTarget.patientId?.name || 'Patient'}{' '}
                <span className="font-mono text-xs text-[#075B5B]">
                  ({rebookTarget.patientId?.patientCode || rebookTarget.patientId?.phone || ''})
                </span>
              </p>
              <p className="text-[#62777D]">
                Previous cancelled slot: {rebookTarget.appointmentDate} at{' '}
                {formatTime12h(rebookTarget.timeSlot)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Doctor
                </label>
                <select
                  value={effectiveRebookDoctorId}
                  onChange={(e) => setRebookDoctorId(e.target.value)}
                  disabled={doctors.length === 0}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] disabled:opacity-60"
                >
                  {doctors.length === 0 ? (
                    <option value="">No active doctors available</option>
                  ) : (
                    doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.department})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Appointment Type
                </label>
                <select
                  value={rebookType}
                  onChange={(e) => setRebookType(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                >
                  {!APPOINTMENT_TYPES.includes(rebookType) && (
                    <option value={rebookType}>{rebookType}</option>
                  )}
                  {APPOINTMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  New Date
                </label>
                <input
                  type="date"
                  required
                  min={getTodayYmd()}
                  value={rebookDate}
                  onChange={(e) => {
                    setRebookDate(e.target.value);
                    setRebookSlot('');
                    setRebookError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Available Time Slot
                </label>
                <select
                  value={effectiveRebookSlot}
                  onChange={(e) => {
                    setRebookSlot(e.target.value);
                    setRebookError('');
                  }}
                  disabled={rebookSlots.length === 0}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] disabled:opacity-60"
                >
                  {rebookSlots.length === 0 ? (
                    <option value="">No available slots on this date</option>
                  ) : (
                    rebookSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {formatTime12h(slot)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Payment Status
                </label>
                <select
                  value={rebookPaymentStatus}
                  onChange={(e) => setRebookPaymentStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Payment Method
                </label>
                <select
                  value={rebookPaymentStatus === 'Paid' ? rebookPaymentMethod : ''}
                  onChange={(e) => setRebookPaymentMethod(e.target.value)}
                  disabled={rebookPaymentStatus !== 'Paid'}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] disabled:opacity-60"
                >
                  {rebookPaymentStatus !== 'Paid' ? (
                    <option value="">Pay at clinic (Unpaid)</option>
                  ) : (
                    <>
                      <option value="UPI">UPI Payment</option>
                      <option value="Cash">Cash</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {rebookError && (
              <p className="text-xs text-[#A83838] font-medium">{rebookError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRebookTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!effectiveRebookSlot || doctors.length === 0}
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Confirm Rebooking
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          setCancelTarget(null);
          setCancelReason('');
        }}
        title="Cancel Appointment?"
        subtitle="Please confirm before cancelling this consultation."
      >
        {cancelTarget && (
          <form onSubmit={handleConfirmCancel} className="space-y-4">
            <div className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-3.5 text-xs space-y-1.5">
              <p className="font-semibold text-[#17343D] text-sm">
                {cancelTarget.patientId?.name || 'Patient'}{' '}
                <span className="font-mono text-xs text-[#075B5B]">
                  ({cancelTarget.appointmentNumber})
                </span>
              </p>
              <p className="text-[#62777D]">
                Doctor: <span className="text-[#17343D] font-medium">{cancelTarget.doctorId?.name || 'Doctor'}</span>
              </p>
              <p className="text-[#62777D]">
                Scheduled:{' '}
                <span className="text-[#17343D] font-medium">
                  {cancelTarget.appointmentDate} at {formatTime12h(cancelTarget.timeSlot)}
                </span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Cancellation Reason (optional)
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Patient requested cancellation / Rescheduling later"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>

            <p className="text-[11px] text-[#62777D]">
              This will free the time slot and update any linked Call or WhatsApp record to Not Booked. You can still Undo or Restore if cancelled by mistake.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelReason('');
                }}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Keep Appointment
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#D95C5C] hover:bg-[#B84545] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Yes, Cancel Appointment
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Complete Confirmation Modal */}
      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title={
          completeTarget?.paymentStatus === 'Paid'
            ? 'Mark Appointment as Completed?'
            : 'Payment Not Paid — Cannot Complete'
        }
        subtitle={
          completeTarget?.paymentStatus === 'Paid'
            ? 'Confirm that the patient consultation has finished.'
            : 'Payment must be collected (Cash or UPI) before completing this visit.'
        }
      >
        {completeTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-3.5 text-xs space-y-1.5">
              <p className="font-semibold text-[#17343D] text-sm">
                {completeTarget.patientId?.name || 'Patient'}{' '}
                <span className="font-mono text-xs text-[#075B5B]">
                  ({completeTarget.appointmentNumber})
                </span>
              </p>
              <p className="text-[#62777D]">
                Scheduled:{' '}
                <span className="text-[#17343D] font-medium">
                  {completeTarget.appointmentDate} at {formatTime12h(completeTarget.timeSlot)}
                </span>
              </p>
              <p className="text-[#62777D]">
                Payment:{' '}
                <span
                  className={
                    completeTarget.paymentStatus === 'Paid'
                      ? 'text-[#116445] font-semibold'
                      : 'text-[#A83838] font-semibold'
                  }
                >
                  {completeTarget.paymentStatus === 'Paid'
                    ? `Paid (${completeTarget.paymentMethod === 'Cash' ? 'Cash' : 'UPI'})`
                    : 'Unpaid'}
                </span>
              </p>
            </div>

            {completeTarget.paymentStatus !== 'Paid' ? (
              <>
                <div className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs text-[#A83838] font-medium leading-relaxed">
                  Payment is not paid yet (Unpaid). This appointment cannot be marked as Completed until Cash or UPI payment is recorded.
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCompleteTarget(null)}
                    className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = completeTarget;
                      setCompleteTarget(null);
                      openPaymentModal(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Banknote className="h-4 w-4" />
                    Collect Payment Now
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] text-[#62777D]">
                  If marked completed by mistake, you can click Undo or Reopen on the row to restore it to Confirmed.
                </p>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCompleteTarget(null)}
                    className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmComplete}
                    className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    Yes, Mark Completed
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Appointment Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => {
          setRescheduleTarget(null);
          setRescheduleReason('');
        }}
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.patientId?.name || 'Patient'} with ${rescheduleTarget.doctorId?.name || 'Doctor'}`
            : ''
        }
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          {rescheduleTarget && (
            <div className="rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] p-3 text-xs flex items-center justify-between gap-2">
              <span className="text-[#62777D]">Current Slot</span>
              <span className="font-semibold text-[#075B5B] tabular-nums">
                {rescheduleTarget.appointmentDate} at{' '}
                {formatTime12h(rescheduleTarget.timeSlot)}
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1">
              New Date
            </label>
            <input
              type="date"
              required
              min={getTodayYmd()}
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1">
              Available Time Slot
            </label>
            <select
              value={effectiveRescheduleSlot}
              onChange={(e) => setRescheduleSlot(e.target.value)}
              disabled={rescheduleSlots.length === 0}
              className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            >
              {rescheduleSlots.length === 0 ? (
                <option value="">No available slots on this date</option>
              ) : (
                rescheduleSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {formatTime12h(slot)}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1">
              Reschedule Reason (optional)
            </label>
            <input
              type="text"
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="e.g. Patient requested afternoon slot / Doctor timing change"
              className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            />
          </div>

          {rescheduleError && (
            <p className="text-xs text-[#A83838]">{rescheduleError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setRescheduleTarget(null);
                setRescheduleReason('');
              }}
              className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!effectiveRescheduleSlot}
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Save New Slot
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Reschedule History"
        subtitle={
          historyTarget
            ? `${historyTarget.patientId?.name || 'Patient'} • ${historyTarget.appointmentNumber}`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {historyTarget && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075B5B]">
                  Current Scheduled Slot
                </p>
                <p className="text-sm font-bold text-[#17343D] mt-0.5 tabular-nums">
                  {historyTarget.appointmentDate} at{' '}
                  {formatTime12h(historyTarget.timeSlot)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  status={historyTarget.status}
                  variant="appointment"
                  size="xs"
                />
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#BCE3E1] text-[11px] font-semibold text-[#075B5B]">
                  {(historyTarget.rescheduleHistory || []).length}{' '}
                  {(historyTarget.rescheduleHistory || []).length === 1
                    ? 'reschedule'
                    : 'reschedules'}
                </span>
              </div>
            </div>

            {(historyTarget.rescheduleHistory || []).length === 0 ? (
              <p className="text-xs text-[#62777D] py-4 text-center">
                No detailed reschedule timestamps recorded for this appointment.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {[...(historyTarget.rescheduleHistory || [])]
                  .reverse()
                  .map((entry, idx, arr) => {
                    const stepNum = arr.length - idx;
                    return (
                      <div
                        key={entry.id || idx}
                        className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/65 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded-full bg-[#DDF3F2] border border-[#BCE3E1] font-semibold text-[#075B5B]">
                            Reschedule #{stepNum}
                          </span>
                          <span className="text-[#62777D] tabular-nums">
                            {formatDateYmd(entry.rescheduledAt)} at{' '}
                            {formatTime12h(entry.rescheduledAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-xs tabular-nums">
                          <span className="px-2 py-1 rounded-lg bg-white border border-[#DCEDEC] text-[#62777D] line-through">
                            {entry.fromDate} • {formatTime12h(entry.fromSlot)}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#159A9A] shrink-0" />
                          <span className="px-2 py-1 rounded-lg bg-[#E5F5EE] border border-[#C2E6D6] font-semibold text-[#116445]">
                            {entry.toDate} • {formatTime12h(entry.toSlot)}
                          </span>
                        </div>

                        {entry.reason && (
                          <p className="text-xs text-[#17343D] bg-white border border-[#DCEDEC] rounded-lg px-2.5 py-1.5">
                            <span className="font-semibold text-[#075B5B]">Reason:</span>{' '}
                            {entry.reason}
                          </p>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Patient Details Modal */}
      <Modal
        open={Boolean(editPatientTarget)}
        onClose={() => {
          setEditPatientTarget(null);
          setEditPatientError('');
        }}
        title="Edit Patient Details"
        subtitle={
          editPatientTarget
            ? `${editPatientTarget.name} • ${editPatientTarget.patientCode || 'Registered Patient'} — Changes update across Appointments, Patients, Calls & WhatsApp.`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {editPatientTarget && (
          <form onSubmit={handleSaveEditPatient} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editPatientForm.name}
                  onChange={(e) =>
                    setEditPatientForm({ ...editPatientForm, name: e.target.value })
                  }
                  placeholder="Patient full name"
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
                  value={editPatientForm.phone}
                  onChange={(e) =>
                    setEditPatientForm({ ...editPatientForm, phone: e.target.value })
                  }
                  placeholder="+91 98470 00000"
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editPatientForm.email}
                  onChange={(e) =>
                    setEditPatientForm({ ...editPatientForm, email: e.target.value })
                  }
                  placeholder="patient@email.com"
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={editPatientForm.age}
                    onChange={(e) =>
                      setEditPatientForm({ ...editPatientForm, age: e.target.value })
                    }
                    placeholder="Age"
                    className="w-full px-2.5 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1">
                    Gender
                  </label>
                  <select
                    value={editPatientForm.gender}
                    onChange={(e) =>
                      setEditPatientForm({ ...editPatientForm, gender: e.target.value })
                    }
                    className="w-full px-2 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1">
                    Blood
                  </label>
                  <select
                    value={editPatientForm.bloodGroup}
                    onChange={(e) =>
                      setEditPatientForm({
                        ...editPatientForm,
                        bloodGroup: e.target.value,
                      })
                    }
                    className="w-full px-2 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                  >
                    <option value="">—</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={editPatientForm.address}
                  onChange={(e) =>
                    setEditPatientForm({ ...editPatientForm, address: e.target.value })
                  }
                  placeholder="Street, City, State"
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Clinical Notes
                </label>
                <textarea
                  rows={2}
                  value={editPatientForm.notes}
                  onChange={(e) =>
                    setEditPatientForm({ ...editPatientForm, notes: e.target.value })
                  }
                  placeholder="Allergies, preferences, or reception remarks..."
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] resize-none"
                />
              </div>
            </div>

            {editPatientError && (
              <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl font-medium">
                {editPatientError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEditPatientTarget(null);
                  setEditPatientError('');
                }}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Save Patient Details
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
