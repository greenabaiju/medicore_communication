import { useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';
import { subscribeStaffSession } from './authService';
import { CrmContext } from './useCrm';

const DEFAULT_CLINIC_SETTINGS = {
  hospitalName: "Dr. Babu's Chest & Skin",
  subtitle: 'Allergy Specialty Clinic',
  clinicAddress: 'MG Road, Ernakulam, Kochi, Kerala',
  contactPhone: '+91 98470 20301',
  contactEmail: 'babu.doc@medicore.com',
  consultationFee: 500,
  workingHours: '09:00 AM – 05:00 PM',
  slotDurationMinutes: 30,
};

export function CrmProvider({ children }) {
  const [authState, setAuthState] = useState({
    loading: true,
    user: null,
    error: null,
  });

  const [staffAccounts, setStaffAccounts] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [calls, setCalls] = useState([]);
  const [allWhatsappMessages, setAllWhatsappMessages] = useState([]);
  const [clinicSettings, setClinicSettings] = useState(DEFAULT_CLINIC_SETTINGS);
  const [dataReady, setDataReady] = useState(false);
  const [dataError, setDataError] = useState(null);

  useEffect(() => {
    const unsub = subscribeStaffSession((nextState) => {
      setAuthState(nextState);
    });
    return unsub;
  }, []);

  const currentUserUid = authState.user?.uid || null;

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentUserUid) {
      return undefined;
    }

    let loadedFlags = {
      staff: false,
      patients: false,
      appointments: false,
      calls: false,
      wa: false,
      settings: false,
    };

    const markLoaded = (key) => {
      loadedFlags = { ...loadedFlags, [key]: true };
      if (Object.values(loadedFlags).every(Boolean)) {
        setDataReady(true);
      }
    };

    const handleSnapError = (key) => (err) => {
      setDataError(err?.message || `Failed to sync ${key}.`);
      markLoaded(key);
    };

    const unsubStaff = onSnapshot(
      collection(db, 'staff'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, _id: d.id, uid: d.id, ...d.data() }))
          .sort((a, b) =>
            String(a.employeeId || '').localeCompare(String(b.employeeId || ''))
          );
        setStaffAccounts(list);
        markLoaded('staff');
      },
      handleSnapError('staff')
    );

    const unsubPatients = onSnapshot(
      collection(db, 'patients'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ _id: d.id, ...d.data() }))
          .filter((p) => p.isArchived !== true)
          .sort((a, b) =>
            String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
          );
        setPatients(list);
        markLoaded('patients');
      },
      handleSnapError('patients')
    );

    const unsubAppointments = onSnapshot(
      collection(db, 'appointments'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ _id: d.id, ...d.data() }))
          .sort((a, b) =>
            `${b.appointmentDate || ''} ${b.timeSlot || ''}`.localeCompare(
              `${a.appointmentDate || ''} ${a.timeSlot || ''}`
            )
          );
        setAppointments(list);
        markLoaded('appointments');
      },
      handleSnapError('appointments')
    );

    const unsubCalls = onSnapshot(
      collection(db, 'calls'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ _id: d.id, ...d.data() }))
          .sort((a, b) =>
            String(b.callDateTime || '').localeCompare(
              String(a.callDateTime || '')
            )
          );
        setCalls(list);
        markLoaded('calls');
      },
      handleSnapError('calls')
    );

    const unsubWa = onSnapshot(
      collection(db, 'whatsappMessages'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) =>
            String(b.receivedAt || b.date || '').localeCompare(
              String(a.receivedAt || a.date || '')
            )
          );
        setAllWhatsappMessages(list);
        markLoaded('wa');
      },
      handleSnapError('wa')
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'clinic'),
      (snap) => {
        if (snap.exists()) {
          setClinicSettings({ ...DEFAULT_CLINIC_SETTINGS, ...snap.data() });
        }
        markLoaded('settings');
      },
      handleSnapError('settings')
    );

    return () => {
      unsubStaff();
      unsubPatients();
      unsubAppointments();
      unsubCalls();
      unsubWa();
      unsubSettings();
      setDataReady(false);
      setDataError(null);
      setStaffAccounts([]);
      setPatients([]);
      setAppointments([]);
      setCalls([]);
      setAllWhatsappMessages([]);
      setClinicSettings(DEFAULT_CLINIC_SETTINGS);
    };
  }, [currentUserUid]);

  const doctors = useMemo(
    () =>
      staffAccounts.filter((s) => s.role === 'doctor' || s.role === 'admin'),
    [staffAccounts]
  );

  const receptionists = useMemo(
    () => staffAccounts.filter((s) => s.role === 'receptionist'),
    [staffAccounts]
  );

  const whatsappMessages = useMemo(
    () => allWhatsappMessages.filter((m) => m.type !== 'Outgoing'),
    [allWhatsappMessages]
  );

  const value = useMemo(
    () => ({
      isFirebaseConfigured,
      authLoading: authState.loading,
      authError: authState.error,
      dataError: currentUserUid ? dataError : null,
      user: authState.user,
      dataReady: currentUserUid ? dataReady : false,
      staffAccounts: currentUserUid ? staffAccounts : [],
      doctors: currentUserUid ? doctors : [],
      receptionists: currentUserUid ? receptionists : [],
      patients: currentUserUid ? patients : [],
      appointments: currentUserUid ? appointments : [],
      calls: currentUserUid ? calls : [],
      whatsappMessages: currentUserUid ? whatsappMessages : [],
      allWhatsappMessages: currentUserUid ? allWhatsappMessages : [],
      clinicSettings: currentUserUid ? clinicSettings : DEFAULT_CLINIC_SETTINGS,
    }),
    [
      authState.loading,
      authState.error,
      dataError,
      authState.user,
      currentUserUid,
      dataReady,
      staffAccounts,
      doctors,
      receptionists,
      patients,
      appointments,
      calls,
      whatsappMessages,
      allWhatsappMessages,
      clinicSettings,
    ]
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}
