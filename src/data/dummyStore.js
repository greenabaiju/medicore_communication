const STORE_KEY = 'medicore_standalone_store_v11';
export const STORE_UPDATE_EVENT = 'medicore-store-updated';
export const HOSPITAL_PREFS_KEY = 'medicore_hospital_prefs_v2';
export const PREFS_UPDATE_EVENT = 'medicore-prefs-updated';

const SYNC_CHANNEL_NAME = 'medicore_crm_sync_v1';
let syncChannel = null;
if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch {
    syncChannel = null;
  }
}

function broadcastSyncMessage(kind) {
  if (!syncChannel) return;
  try {
    syncChannel.postMessage({ kind, ts: Date.now() });
  } catch {
    // Ignore closed channel errors
  }
}

export function notifyHospitalPrefsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PREFS_UPDATE_EVENT));
  }
  broadcastSyncMessage('prefs');
}

export const DEFAULT_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:00',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

function ymdOffset(deltaDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isoMinutesAgo(minsAgo = 0) {
  return new Date(Date.now() - minsAgo * 60000).toISOString();
}

export const DEMO_ACCOUNTS = [
  {
    id: 'adm-001',
    employeeId: 'ADM001',
    name: 'Dr. Babu',
    email: 'admin@medicore.com',
    password: 'Admin@1234',
    role: 'admin',
    phone: '+91 98470 10100',
    department: 'Hospital Administration',
  },
  {
    id: 'rec-001',
    employeeId: 'REC001',
    name: 'Meera Krishnan',
    email: 'meera.rec@medicore.com',
    password: 'Meera@101',
    role: 'receptionist',
    phone: '+91 98470 10210',
    shift: 'Morning',
    department: 'Front Desk',
  },
  {
    id: 'rec-002',
    employeeId: 'REC002',
    name: 'Ananya Menon',
    email: 'ananya.rec@medicore.com',
    password: 'Ananya@202',
    role: 'receptionist',
    phone: '+91 98470 10211',
    shift: 'Evening',
    department: 'Front Desk',
  },
  {
    id: 'rec-003',
    employeeId: 'REC003',
    name: 'Kavya Ramesh',
    email: 'kavya.rec@medicore.com',
    password: 'Kavya@303',
    role: 'receptionist',
    phone: '+91 98470 10212',
    shift: 'Afternoon',
    department: 'Front Desk',
  },
  {
    id: 'doc-001',
    employeeId: 'DOC001',
    name: 'Dr. Babu',
    email: 'babu.doc@medicore.com',
    password: 'Doctor@123',
    role: 'doctor',
    phone: '+91 98470 20301',
    department: 'Chest, Skin & Allergy',
    specialization: 'Chief Consultant Physician',
  },
];

function buildDefaultStaffAccounts(doctors = [], receptionists = []) {
  const docAccounts = (doctors || []).map((doc, idx) => {
    const demo = DEMO_ACCOUNTS.find(
      (a) =>
        a.id === doc._id ||
        String(a.employeeId || '').toUpperCase() ===
          String(doc.employeeId || '').toUpperCase()
    );
    return {
      id: doc._id,
      employeeId: doc.employeeId || `DOC${String(idx + 1).padStart(3, '0')}`,
      name: doc.name,
      email: doc.email,
      password: demo?.password || 'Doctor@123',
      role: 'doctor',
      phone: doc.phone || '',
      department: doc.department || 'General Medicine',
      specialization: doc.specialization || 'Consultant Physician',
      isActive: doc.isActive !== false,
      createdAt: isoMinutesAgo(8640 - idx * 120),
    };
  });

  const recAccounts = (receptionists || []).map((rec, idx) => {
    const demo = DEMO_ACCOUNTS.find(
      (a) =>
        a.id === rec._id ||
        String(a.employeeId || '').toUpperCase() ===
          String(rec.employeeId || '').toUpperCase()
    );
    return {
      id: rec._id,
      employeeId: rec.employeeId || `REC${String(idx + 1).padStart(3, '0')}`,
      name: rec.name,
      email: rec.email,
      password: demo?.password || 'Reception@123',
      role: 'receptionist',
      phone: rec.phone || '',
      shift: rec.shift || 'Morning',
      department: 'Front Desk',
      isActive: rec.isActive !== false,
      createdAt: isoMinutesAgo(7200 - idx * 120),
    };
  });

  return [...docAccounts, ...recAccounts];
}

export function generateNextEmployeeId(staffAccounts = [], role = 'receptionist') {
  const prefix = role === 'admin' ? 'ADM' : role === 'doctor' ? 'DOC' : 'REC';
  let maxNum = 0;
  const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');
  (staffAccounts || []).forEach((acc) => {
    const match = String(acc?.employeeId || '').trim().match(regex);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  });
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

function createInitialStore() {
  const today = ymdOffset(0);
  const tomorrow = ymdOffset(1);
  const dayAfter = ymdOffset(2);
  const yesterday = ymdOffset(-1);
  const twoDaysAgo = ymdOffset(-2);

  const doctors = [
    {
      _id: 'doc-001',
      employeeId: 'DOC001',
      name: 'Dr. Babu',
      department: 'Chest, Skin & Allergy',
      specialization: 'Chief Consultant Physician',
      email: 'babu.doc@medicore.com',
      phone: '+91 98470 20301',
      isActive: true,
    },
  ];

  const receptionists = [
    {
      _id: 'rec-001',
      employeeId: 'REC001',
      name: 'Meera Krishnan',
      email: 'meera.rec@medicore.com',
      phone: '+91 98470 10210',
      shift: 'Morning',
      isActive: true,
    },
    {
      _id: 'rec-002',
      employeeId: 'REC002',
      name: 'Ananya Menon',
      email: 'ananya.rec@medicore.com',
      phone: '+91 98470 10211',
      shift: 'Evening',
      isActive: true,
    },
    {
      _id: 'rec-003',
      employeeId: 'REC003',
      name: 'Kavya Ramesh',
      email: 'kavya.rec@medicore.com',
      phone: '+91 98470 10212',
      shift: 'Afternoon',
      isActive: true,
    },
  ];

  const patients = [
    {
      _id: 'pat-001',
      patientCode: 'PT-10421',
      name: 'Lakshmi Narayanan',
      phone: '+91 98471 23489',
      email: 'lakshmi.narayanan@email.com',
      age: 42,
      gender: 'Female',
      bloodGroup: 'O+',
      address: '42 MG Road, Ernakulam, Kochi',
      source: 'Incoming Call',
      notes: 'Routine chest & allergy follow-up patient.',
      createdAt: isoMinutesAgo(4320),
    },
    {
      _id: 'pat-002',
      patientCode: 'PT-10422',
      name: 'Arjun Deshmukh',
      phone: '+91 98952 38912',
      email: 'arjun.deshmukh@email.com',
      age: 56,
      gender: 'Male',
      bloodGroup: 'A+',
      address: '18 Panampilly Nagar, Kochi',
      source: 'Incoming Call',
      notes: 'Knee evaluation and physiotherapy review.',
      createdAt: isoMinutesAgo(3600),
    },
    {
      _id: 'pat-003',
      patientCode: 'PT-10423',
      name: 'Aisha Patel',
      phone: '+91 97453 47265',
      email: 'aisha.patel@email.com',
      age: 31,
      gender: 'Female',
      bloodGroup: 'B+',
      address: '215 Indiranagar 2nd Stage, Bengaluru',
      source: 'WhatsApp',
      notes: 'Annual health screening booked.',
      createdAt: isoMinutesAgo(2880),
    },
    {
      _id: 'pat-004',
      patientCode: 'PT-10424',
      name: 'Karthik Subramanian',
      phone: '+91 94474 61890',
      email: 'karthik.subramanian@email.com',
      age: 38,
      gender: 'Male',
      bloodGroup: 'AB+',
      address: '74 Anna Nagar West, Chennai',
      source: 'Walk-in',
      notes: 'Follow-up lab report review.',
      createdAt: isoMinutesAgo(2100),
    },
    {
      _id: 'pat-005',
      patientCode: 'PT-10425',
      name: 'Neha Verma',
      phone: '+91 99465 74533',
      email: 'neha.verma@email.com',
      age: 29,
      gender: 'Female',
      bloodGroup: 'O-',
      address: '130 Kakkanad Infopark Rd, Kochi',
      source: 'WhatsApp',
      notes: 'Requested dermatology & general checkup info.',
      createdAt: isoMinutesAgo(1440),
    },
    {
      _id: 'pat-006',
      patientCode: 'PT-10426',
      name: 'Sneha Rajendran',
      phone: '+91 96336 30477',
      email: 'sneha.rajendran@email.com',
      age: 34,
      gender: 'Female',
      bloodGroup: 'B-',
      address: '92 Kowdiar Avenue, Thiruvananthapuram',
      source: 'WhatsApp',
      notes: 'Pediatric consultation & immunization booklet.',
      createdAt: isoMinutesAgo(900),
    },
    {
      _id: 'pat-007',
      patientCode: 'PT-10427',
      name: 'Rohan Kulkarni',
      phone: '+91 98456 51209',
      email: 'rohan.kulkarni@email.com',
      age: 45,
      gender: 'Male',
      bloodGroup: 'A-',
      address: '55 Baner Road, Pune',
      source: 'WhatsApp',
      notes: 'Follow-up ECG review and consultation.',
      createdAt: isoMinutesAgo(720),
    },
    {
      _id: 'pat-008',
      patientCode: 'PT-10428',
      name: 'Divya Menon',
      phone: '+91 97441 82034',
      email: 'divya.menon@email.com',
      age: 36,
      gender: 'Female',
      bloodGroup: 'O+',
      address: '14 Edappally Bypass, Kochi',
      source: 'WhatsApp',
      notes: 'General physician enquiry via WhatsApp.',
      createdAt: isoMinutesAgo(540),
    },
  ];

  const calls = [
    {
      _id: 'call-new-demo',
      patientId: null,
      callerName: 'Suresh Babu',
      callerPhone: '+91 98476 62140',
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(15),
      durationSeconds: 145,
      status: 'Attended',
      appointmentGiven: false,
      notes: 'First-time caller requesting a General Consultation with Dr. Babu.',
      assignedTo: { _id: 'rec-001', name: 'Meera Krishnan' },
      source: 'Manual',
    },
    {
      _id: 'call-001',
      patientId: {
        _id: 'pat-001',
        patientCode: 'PT-10421',
        name: 'Lakshmi Narayanan',
        phone: '+91 98471 23489',
        email: 'lakshmi.narayanan@email.com',
      },
      callerName: 'Lakshmi Narayanan',
      callerPhone: '+91 98471 23489',
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(45),
      durationSeconds: 258,
      status: 'Attended',
      appointmentGiven: true,
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1001`,
      notes: 'Requested routine chest & allergy checkup with Dr. Babu. Confirmed morning slot.',
      assignedTo: { _id: 'rec-001', name: 'Meera Krishnan' },
      source: 'Manual',
    },
    {
      _id: 'call-002',
      patientId: {
        _id: 'pat-002',
        patientCode: 'PT-10422',
        name: 'Arjun Deshmukh',
        phone: '+91 98952 38912',
        email: 'arjun.deshmukh@email.com',
      },
      callerName: 'Arjun Deshmukh',
      callerPhone: '+91 98952 38912',
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(72),
      durationSeconds: 0,
      status: 'Missed',
      appointmentGiven: false,
      notes: 'Missed incoming call regarding orthopedic follow-up. Callback scheduled.',
      assignedTo: { _id: 'rec-001', name: 'Meera Krishnan' },
      source: 'Manual',
    },
    {
      _id: 'call-003',
      patientId: {
        _id: 'pat-004',
        patientCode: 'PT-10424',
        name: 'Karthik Subramanian',
        phone: '+91 94474 61890',
        email: 'karthik.subramanian@email.com',
      },
      callerName: 'Karthik Subramanian',
      callerPhone: '+91 94474 61890',
      callType: 'Outgoing',
      callDateTime: isoMinutesAgo(110),
      durationSeconds: 185,
      status: 'Attended',
      appointmentGiven: true,
      appointmentNumber: `APT-${dayAfter.replace(/-/g, '')}-1005`,
      notes: 'Outgoing follow-up call — confirmed Diagnostic Review slot with Dr. Babu.',
      assignedTo: { _id: 'rec-002', name: 'Ananya Menon' },
      source: 'Manual',
    },
    {
      _id: 'call-004',
      patientId: {
        _id: 'pat-005',
        patientCode: 'PT-10425',
        name: 'Neha Verma',
        phone: '+91 99465 74533',
        email: 'neha.verma@email.com',
      },
      callerName: 'Neha Verma',
      callerPhone: '+91 99465 74533',
      callType: 'Outgoing',
      callDateTime: isoMinutesAgo(1500),
      durationSeconds: 22,
      status: 'Busy',
      appointmentGiven: false,
      notes: 'Line busy during post-visit feedback call.',
      assignedTo: { _id: 'rec-001', name: 'Meera Krishnan' },
      source: 'Manual',
    },
    {
      _id: 'call-005',
      patientId: {
        _id: 'pat-006',
        patientCode: 'PT-10426',
        name: 'Sneha Rajendran',
        phone: '+91 96336 30477',
        email: 'sneha.rajendran@email.com',
      },
      callerName: 'Sneha Rajendran',
      callerPhone: '+91 96336 30477',
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(1620),
      durationSeconds: 0,
      status: 'Missed',
      appointmentGiven: false,
      notes: 'Missed call from pediatric parent — follow up on immunization booklet.',
      assignedTo: { _id: 'rec-002', name: 'Ananya Menon' },
      source: 'Manual',
    },
  ];

  const appointments = [
    {
      _id: 'apt-001',
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1001`,
      patientId: patients[0],
      doctorId: doctors[0],
      appointmentDate: today,
      timeSlot: '10:30',
      appointmentType: 'Chest & Allergy Checkup',
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      source: 'Call',
      notes: 'Routine ECG review.',
      bookedBy: 'Meera Krishnan',
      createdAt: isoMinutesAgo(18),
    },
    {
      _id: 'apt-002',
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1002`,
      patientId: patients[2],
      doctorId: doctors[0],
      appointmentDate: today,
      timeSlot: '11:30',
      appointmentType: 'Annual Health Screening',
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash',
      source: 'Walk-in',
      notes: 'Fasting lipid panel completed.',
      bookedBy: 'Dr. Kavitha Suresh',
      createdAt: isoMinutesAgo(42),
    },
    {
      _id: 'apt-003',
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1003`,
      patientId: patients[5],
      doctorId: doctors[0],
      appointmentDate: today,
      timeSlot: '14:30',
      appointmentType: 'General Consultation',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: '',
      source: 'WhatsApp',
      notes: 'Bring previous prescription.',
      bookedBy: 'Ananya Menon',
      createdAt: isoMinutesAgo(75),
    },
    {
      _id: 'apt-004',
      appointmentNumber: `APT-${tomorrow.replace(/-/g, '')}-1004`,
      patientId: patients[1],
      doctorId: doctors[0],
      appointmentDate: tomorrow,
      timeSlot: '14:00',
      appointmentType: 'Follow-up Visit',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: '',
      source: 'WhatsApp',
      sourceRefId: 'WA-2002',
      notes: 'Follow-up evaluation requested via WhatsApp.',
      bookedBy: 'Meera Krishnan',
      createdAt: isoMinutesAgo(140),
    },
    {
      _id: 'apt-005',
      appointmentNumber: `APT-${dayAfter.replace(/-/g, '')}-1005`,
      patientId: patients[3],
      doctorId: doctors[0],
      appointmentDate: dayAfter,
      timeSlot: '09:30',
      appointmentType: 'Diagnostic Review',
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      source: 'Call',
      sourceRefId: 'call-003',
      notes: 'Blood pressure monitoring review.',
      bookedBy: 'Dr. Kavitha Suresh',
      createdAt: isoMinutesAgo(220),
    },
    {
      _id: 'apt-006',
      appointmentNumber: `APT-${yesterday.replace(/-/g, '')}-1006`,
      patientId: patients[4],
      doctorId: doctors[0],
      appointmentDate: yesterday,
      timeSlot: '10:00',
      appointmentType: 'General Consultation',
      status: 'Completed',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash',
      source: 'WhatsApp',
      notes: 'Prescription issued.',
      bookedBy: 'Ananya Menon',
      createdAt: isoMinutesAgo(1440),
    },
    {
      _id: 'apt-007',
      appointmentNumber: `APT-${twoDaysAgo.replace(/-/g, '')}-1007`,
      patientId: patients[6],
      doctorId: doctors[0],
      appointmentDate: twoDaysAgo,
      timeSlot: '16:00',
      appointmentType: 'Follow-up Visit',
      status: 'Cancelled',
      paymentStatus: 'Unpaid',
      paymentMethod: '',
      source: 'Walk-in',
      notes: 'Patient requested reschedule.',
      bookedBy: 'Meera Krishnan',
      createdAt: isoMinutesAgo(2880),
    },
  ];

  const notifications = [
    {
      _id: 'notif-001',
      type: 'APPOINTMENT_CONFIRMED',
      title: 'Appointment Confirmed',
      message: 'Lakshmi Narayanan with Dr. Babu — Chest & Allergy Checkup at 10:30 AM.',
      isRead: false,
      createdAt: isoMinutesAgo(12),
    },
    {
      _id: 'notif-002',
      type: 'NEW_WHATSAPP_ENQUIRY',
      title: 'New WhatsApp Enquiry',
      message: 'Aisha Patel asked about tomorrow morning availability with Dr. Babu.',
      isRead: false,
      createdAt: isoMinutesAgo(24),
    },
    {
      _id: 'notif-003',
      type: 'INCOMING_CALL',
      title: 'Incoming Call Logged',
      message: 'Arjun Deshmukh (+91 98952 38912) called for consultation booking.',
      isRead: false,
      createdAt: isoMinutesAgo(48),
    },
    {
      _id: 'notif-004',
      type: 'NEW_PATIENT',
      title: 'Patient Record Updated',
      message: 'Sneha Rajendran appointment linked to WhatsApp management.',
      isRead: true,
      createdAt: isoMinutesAgo(95),
    },
    {
      _id: 'notif-005',
      type: 'APPOINTMENT_RESCHEDULED',
      title: 'Consultation Completed',
      message: 'Neha Verma completed General Consultation with Dr. Babu.',
      isRead: true,
      createdAt: isoMinutesAgo(210),
    },
  ];

  const whatsappMessages = [
    {
      id: 'WA-2001',
      patientId: 'pat-003',
      phone: '+91 97453 47265',
      patientName: 'Aisha Patel',
      patientCode: 'PT-10423',
      message:
        'Hi, is Dr. Babu available tomorrow morning for a general consultation?',
      type: 'Incoming',
      date: today,
      time: '09:42 AM',
      status: 'Received',
      appointmentBooked: false,
      appointmentNumber: null,
    },
    {
      id: 'WA-2002',
      patientId: 'pat-002',
      phone: '+91 98952 38912',
      patientName: 'Arjun Deshmukh',
      patientCode: 'PT-10422',
      message:
        'Hello, I would like to schedule a Follow-up Consultation with Dr. Babu at 02:00 PM tomorrow.',
      type: 'Incoming',
      date: today,
      time: '10:05 AM',
      status: 'Received',
      appointmentBooked: true,
      appointmentNumber: `APT-${tomorrow.replace(/-/g, '')}-1004`,
    },
    {
      id: 'WA-2003',
      patientId: 'pat-005',
      phone: '+91 99465 74533',
      patientName: 'Neha Verma',
      patientCode: 'PT-10425',
      message:
        'Could you book a General Consultation with Dr. Babu for my routine checkup?',
      type: 'Incoming',
      date: yesterday,
      time: '09:20 AM',
      status: 'Received',
      appointmentBooked: true,
      appointmentNumber: `APT-${yesterday.replace(/-/g, '')}-1006`,
    },
    {
      id: 'WA-2004',
      patientId: 'pat-006',
      phone: '+91 96336 30477',
      patientName: 'Sneha Rajendran',
      patientCode: 'PT-10426',
      message:
        'Thank you! Please confirm our 2:30 PM visit, we will bring the previous prescription.',
      type: 'Incoming',
      date: yesterday,
      time: '04:18 PM',
      status: 'Received',
      appointmentBooked: true,
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1003`,
    },
    {
      id: 'WA-2005',
      patientId: 'pat-007',
      phone: '+91 98456 51209',
      patientName: 'Rohan Kulkarni',
      patientCode: 'PT-10427',
      message:
        'Hi, I had to cancel my earlier visit. Can I get a new morning slot for my follow-up ECG review?',
      type: 'Incoming',
      date: yesterday,
      time: '02:50 PM',
      status: 'Received',
      appointmentBooked: false,
      appointmentNumber: null,
    },
    {
      id: 'WA-2006',
      patientId: 'pat-008',
      phone: '+91 97441 82034',
      patientName: 'Divya Menon',
      patientCode: 'PT-10428',
      message:
        "Hello clinic desk, are evening OPD slots available with Dr. Babu this week?",
      type: 'Incoming',
      date: twoDaysAgo,
      time: '11:35 AM',
      status: 'Received',
      appointmentBooked: false,
      appointmentNumber: null,
    },
  ];

  const staffAccounts = buildDefaultStaffAccounts(doctors, receptionists);

  return {
    doctors,
    receptionists,
    staffAccounts,
    rec003Seeded: true,
    recPasswordsUnique: true,
    doctorRenamedToBabu: true,
    patients,
    calls,
    whatsappMessages,
    appointments,
    notifications,
  };
}

function normalizeAppointmentsPayment(appointments = []) {
  let changed = false;
  const normalized = appointments.map((apt, idx) => {
    let nextApt = apt;
    if (!nextApt.createdAt) {
      changed = true;
      nextApt = {
        ...nextApt,
        createdAt: isoMinutesAgo((idx + 1) * 30),
      };
    }
    if (!nextApt.bookedBy) {
      changed = true;
      nextApt = {
        ...nextApt,
        bookedBy: idx % 2 === 0 ? 'Meera Krishnan' : 'Dr. Kavitha Suresh',
      };
    }
    if (nextApt.paymentStatus === 'Paid' || nextApt.paymentStatus === 'Unpaid') {
      const normalizedMethod =
        nextApt.paymentStatus === 'Paid'
          ? nextApt.paymentMethod === 'Cash'
            ? 'Cash'
            : 'UPI'
          : '';
      if (nextApt.paymentMethod !== normalizedMethod) {
        changed = true;
        return { ...nextApt, paymentMethod: normalizedMethod };
      }
      return nextApt;
    }
    changed = true;
    const defaultPaid = nextApt.status === 'Completed' || nextApt.status === 'Confirmed';
    const defaultMethod = defaultPaid ? (idx % 2 === 0 ? 'UPI' : 'Cash') : '';
    return {
      ...nextApt,
      paymentStatus: defaultPaid ? 'Paid' : 'Unpaid',
      paymentMethod: defaultMethod,
    };
  });
  return { appointments: normalized, changed };
}

function deduplicateStoreData(store) {
  let changed = false;

  // 1. Deduplicate patients by _id, patientCode, name, or phone (merging missing fields)
  const uniquePatients = [];
  for (const p of store.patients || []) {
    if (!p) {
      changed = true;
      continue;
    }
    const existingIdx = uniquePatients.findIndex(
      (existing) =>
        (p._id && existing._id === p._id) ||
        (p.patientCode &&
          existing.patientCode &&
          String(existing.patientCode).toUpperCase() ===
            String(p.patientCode).toUpperCase()) ||
        namesMatch(existing.name, p.name) ||
        phonesMatch(existing.phone, p.phone)
    );
    if (existingIdx !== -1) {
      changed = true;
      const existing = uniquePatients[existingIdx];
      uniquePatients[existingIdx] = {
        ...existing,
        email: existing.email || p.email || '',
        age:
          existing.age !== null && existing.age !== '' && existing.age !== undefined
            ? existing.age
            : p.age ?? null,
        gender: existing.gender || p.gender || '',
        bloodGroup: existing.bloodGroup || p.bloodGroup || '',
        address: existing.address || p.address || '',
        notes: existing.notes || p.notes || '',
      };
    } else {
      uniquePatients.push({
        ...p,
        patientCode: p.patientCode || generateNextPatientCode(uniquePatients),
      });
    }
  }

  const findCanonicalPatient = (candidate) => {
    if (!candidate) return null;
    const candId = typeof candidate === 'string' ? candidate : candidate._id;
    const candCode = typeof candidate === 'object' ? candidate.patientCode : '';
    const candName = typeof candidate === 'object' ? candidate.name : '';
    const candPhone = typeof candidate === 'object' ? candidate.phone : '';
    return (
      uniquePatients.find(
        (p) =>
          (candId && p._id === candId) ||
          (candCode &&
            p.patientCode &&
            String(p.patientCode).toUpperCase() === String(candCode).toUpperCase()) ||
          (candPhone && phonesMatch(p.phone, candPhone)) ||
          (candName && namesMatch(p.name, candName))
      ) || null
    );
  };

  const ensureRegisteredPatient = ({ _id, patientCode, name, phone, email, age, gender, bloodGroup, address, source, notes, createdAt }) => {
    const found = findCanonicalPatient({ _id, patientCode, name, phone });
    if (found) return found;
    if (!String(name || '').trim() && !String(phone || '').trim()) return null;
    changed = true;
    const registered = {
      _id: _id || `pat-${Date.now()}-${uniquePatients.length + 1}`,
      patientCode: patientCode || generateNextPatientCode(uniquePatients),
      name: String(name || 'Patient').trim(),
      phone: String(phone || '').trim(),
      email: String(email || '').trim(),
      age:
        age !== '' && age !== null && age !== undefined && !Number.isNaN(Number(age))
          ? Number(age)
          : null,
      gender: gender || '',
      bloodGroup: String(bloodGroup || '').trim(),
      address: String(address || '').trim(),
      source: source || 'Walk-in',
      notes: String(notes || '').trim(),
      createdAt: createdAt || new Date().toISOString(),
    };
    uniquePatients.push(registered);
    return registered;
  };

  // 2. Deduplicate appointments AND ensure every appointment's patient is registered in uniquePatients
  const seenAptIds = new Set();
  const seenAptNums = new Set();
  const seenActivePatientDay = new Set();
  const seenActiveDoctorSlot = new Set();
  const uniqueAppointments = [];
  for (const apt of store.appointments || []) {
    if (!apt) {
      changed = true;
      continue;
    }
    const rawPat = typeof apt.patientId === 'object' ? apt.patientId : null;
    const canonicalPat = rawPat?._archived
      ? null
      : rawPat
        ? ensureRegisteredPatient({
            ...rawPat,
            source:
              rawPat.source ||
              (apt.source === 'Call'
                ? 'Incoming Call'
                : apt.source === 'WhatsApp'
                  ? 'WhatsApp'
                  : 'Walk-in'),
          })
        : findCanonicalPatient(apt.patientId);

    const aptId = apt._id;
    const aptNum = apt.appointmentNumber;
    const patKey =
      canonicalPat?._id ||
      apt.patientId?._id ||
      normalizeName(apt.patientId?.name) ||
      normalizePhoneDigits(apt.patientId?.phone);
    const docKey = apt.doctorId?._id || apt.doctorId || '';
    const isActive = apt.status === 'Pending' || apt.status === 'Confirmed';
    const activeKey = isActive ? `${patKey}|${docKey}|${apt.appointmentDate}` : null;
    const slotKey =
      apt.status !== 'Cancelled' && apt.status !== 'No-Show'
        ? `${docKey}|${apt.appointmentDate}|${apt.timeSlot}`
        : null;

    if (
      (aptId && seenAptIds.has(aptId)) ||
      (aptNum && seenAptNums.has(aptNum)) ||
      (activeKey && seenActivePatientDay.has(activeKey)) ||
      (slotKey && seenActiveDoctorSlot.has(slotKey))
    ) {
      changed = true;
      continue;
    }
    if (aptId) seenAptIds.add(aptId);
    if (aptNum) seenAptNums.add(aptNum);
    if (activeKey) seenActivePatientDay.add(activeKey);
    if (slotKey) seenActiveDoctorSlot.add(slotKey);

    if (canonicalPat && rawPat && canonicalPat._id !== rawPat._id) {
      changed = true;
    }
    uniqueAppointments.push(
      canonicalPat ? { ...apt, patientId: canonicalPat } : apt
    );
  }

  // 3. Deduplicate calls AND keep linked/booked call patients synced with uniquePatients
  const seenCallIds = new Set();
  const seenCallSigs = new Set();
  const uniqueCalls = [];
  for (const c of store.calls || []) {
    if (!c) {
      changed = true;
      continue;
    }
    const callMin = c.callDateTime ? String(c.callDateTime).slice(0, 16) : '';
    const callSig = `${normalizeName(c.callerName)}|${normalizePhoneDigits(c.callerPhone)}|${c.callType || ''}|${callMin}|${String(c.notes || '').trim().toLowerCase()}`;
    if ((c._id && seenCallIds.has(c._id)) || seenCallSigs.has(callSig)) {
      changed = true;
      continue;
    }
    if (c._id) seenCallIds.add(c._id);
    seenCallSigs.add(callSig);

    let syncedPatientRef = c.patientId || null;
    if (!c._patientArchived && (c.patientId || c.appointmentGiven)) {
      const canonicalPat = ensureRegisteredPatient({
        _id: c.patientId?._id,
        patientCode: c.patientId?.patientCode,
        name: c.patientId?.name || c.callerName,
        phone: c.patientId?.phone || c.callerPhone,
        email: c.patientId?.email || '',
        source: 'Incoming Call',
      });
      if (canonicalPat) {
        syncedPatientRef = {
          _id: canonicalPat._id,
          patientCode: canonicalPat.patientCode,
          name: canonicalPat.name,
          phone: canonicalPat.phone,
          email: canonicalPat.email || '',
        };
      }
    }
    uniqueCalls.push({ ...c, patientId: syncedPatientRef });
  }

  // 4. Deduplicate WhatsApp messages (Incoming only) AND sync registered patients
  const seenWaIds = new Set();
  const seenWaSigs = new Set();
  const uniqueWa = [];
  for (const m of store.whatsappMessages || []) {
    if (!m || m.type === 'Outgoing') {
      changed = true;
      continue;
    }
    const waSig = `${normalizePhoneDigits(m.phone)}|${m.date || ''}|${m.time || ''}|${String(m.message || '').trim().toLowerCase()}`;
    if ((m.id && seenWaIds.has(m.id)) || seenWaSigs.has(waSig)) {
      changed = true;
      continue;
    }
    if (m.id) seenWaIds.add(m.id);
    seenWaSigs.add(waSig);

    let syncedMsg = m;
    if (!m._patientArchived && (m.patientId || m.appointmentBooked)) {
      const canonicalPat = ensureRegisteredPatient({
        _id: typeof m.patientId === 'string' ? m.patientId : m.patientId?._id,
        patientCode: m.patientCode,
        name: m.patientName,
        phone: m.phone,
        source: 'WhatsApp',
      });
      if (canonicalPat) {
        syncedMsg = {
          ...m,
          patientId: canonicalPat._id,
          patientCode: canonicalPat.patientCode,
          patientName: canonicalPat.name,
          phone: canonicalPat.phone,
        };
      }
    }
    uniqueWa.push(syncedMsg);
  }

  return {
    changed,
    store: {
      ...store,
      patients: uniquePatients,
      appointments: uniqueAppointments,
      calls: uniqueCalls,
      whatsappMessages: uniqueWa,
    },
  };
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.appointments)) {
        const { appointments, changed: normChanged } = normalizeAppointmentsPayment(
          parsed.appointments
        );
        const needsStaffSeed =
          !Array.isArray(parsed.staffAccounts) || parsed.staffAccounts.length === 0;
        let staffAccounts = needsStaffSeed
          ? buildDefaultStaffAccounts(parsed.doctors, parsed.receptionists)
          : parsed.staffAccounts;
        let staffCleaned = false;
        // Merge legacy adm-001 duplicate into doc-001 so ADM001/DOC001 never drift out of sync
        const legacyAdm = staffAccounts.find(
          (a) =>
            a.id === 'adm-001' ||
            (String(a.employeeId || '').toUpperCase() === 'ADM001' &&
              String(a.email || '').toLowerCase() === 'admin@medicore.com')
        );
        const primaryDoc = staffAccounts.find(
          (a) =>
            a.id === 'doc-001' ||
            String(a.employeeId || '').toUpperCase() === 'DOC001'
        );
        if (legacyAdm && primaryDoc) {
          const carryPwd =
            legacyAdm.password &&
            legacyAdm.password !== 'Admin@1234' &&
            primaryDoc.password === 'Doctor@123'
              ? legacyAdm.password
              : primaryDoc.password;
          staffAccounts = staffAccounts
            .filter((a) => a !== legacyAdm)
            .map((a) => (a === primaryDoc ? { ...a, password: carryPwd } : a));
          staffCleaned = true;
        }
        let receptionists = Array.isArray(parsed.receptionists)
          ? parsed.receptionists
          : [];
        let rec003Seeded = Boolean(parsed.rec003Seeded);
        if (!rec003Seeded) {
          const hasRec003 =
            staffAccounts.some(
              (a) =>
                a.id === 'rec-003' ||
                String(a.employeeId || '').toUpperCase() === 'REC003' ||
                String(a.email || '').toLowerCase() === 'kavya.rec@medicore.com'
            ) ||
            receptionists.some(
              (r) =>
                r._id === 'rec-003' ||
                String(r.employeeId || '').toUpperCase() === 'REC003'
            );
          if (!hasRec003) {
            receptionists = [
              ...receptionists,
              {
                _id: 'rec-003',
                employeeId: 'REC003',
                name: 'Kavya Ramesh',
                email: 'kavya.rec@medicore.com',
                phone: '+91 98470 10212',
                shift: 'Afternoon',
                isActive: true,
              },
            ];
            staffAccounts = [
              ...staffAccounts,
              {
                id: 'rec-003',
                employeeId: 'REC003',
                name: 'Kavya Ramesh',
                email: 'kavya.rec@medicore.com',
                password: 'Kavya@303',
                role: 'receptionist',
                phone: '+91 98470 10212',
                shift: 'Afternoon',
                department: 'Front Desk',
                isActive: true,
                createdAt: new Date().toISOString(),
              },
            ];
          }
          rec003Seeded = true;
          staffCleaned = true;
        }
        let recPasswordsUnique = Boolean(parsed.recPasswordsUnique);
        if (!recPasswordsUnique) {
          const uniqueRecPasswords = {
            REC001: 'Meera@101',
            REC002: 'Ananya@202',
            REC003: 'Kavya@303',
          };
          staffAccounts = staffAccounts.map((acc) => {
            const empKey = String(acc.employeeId || '').toUpperCase();
            if (
              acc.role === 'receptionist' &&
              uniqueRecPasswords[empKey] &&
              (!acc.password || acc.password === 'Reception@123')
            ) {
              return { ...acc, password: uniqueRecPasswords[empKey] };
            }
            return acc;
          });
          recPasswordsUnique = true;
          staffCleaned = true;
        }
        let doctors = Array.isArray(parsed.doctors) ? parsed.doctors : [];
        let calls = Array.isArray(parsed.calls) ? parsed.calls : [];
        let whatsappMessages = Array.isArray(parsed.whatsappMessages)
          ? parsed.whatsappMessages
          : [];
        let notifications = Array.isArray(parsed.notifications)
          ? parsed.notifications
          : [];
        let normalizedAppointments = appointments;
        let doctorRenamedToBabu = Boolean(parsed.doctorRenamedToBabu);
        const stillHasPriya =
          doctors.some(
            (d) =>
              /priya\s*nair/i.test(d.name || '') ||
              String(d.email || '').toLowerCase() === 'priya.doc@medicore.com' ||
              d.department === 'General & Cardiology'
          ) ||
          staffAccounts.some(
            (a) =>
              /priya\s*nair/i.test(a.name || '') ||
              String(a.email || '').toLowerCase() === 'priya.doc@medicore.com' ||
              a.department === 'General & Cardiology'
          ) ||
          normalizedAppointments.some(
            (a) =>
              /priya\s*nair/i.test(a.doctorId?.name || '') ||
              String(a.doctorId?.email || '').toLowerCase() === 'priya.doc@medicore.com' ||
              a.doctorId?.department === 'General & Cardiology'
          );
        if (!doctorRenamedToBabu || stillHasPriya) {
          const replaceDoctorName = (val) =>
            typeof val === 'string'
              ? val
                  .replace(/Dr\.?\s*Priya\s*Nair/gi, 'Dr. Babu')
                  .replace(/Hello MediCore desk/gi, 'Hello clinic desk')
              : val;
          const replaceDoctorEmail = (val) =>
            String(val || '').toLowerCase() === 'priya.doc@medicore.com'
              ? 'babu.doc@medicore.com'
              : val;
          const replaceDept = (val) =>
            val === 'General & Cardiology' ? 'Chest, Skin & Allergy' : val;
          doctors = doctors.map((d) =>
            d._id === 'doc-001' ||
            String(d.employeeId || '').toUpperCase() === 'DOC001' ||
            /priya\s*nair/i.test(d.name || '') ||
            String(d.email || '').toLowerCase() === 'priya.doc@medicore.com' ||
            d.department === 'General & Cardiology'
              ? {
                  ...d,
                  name: 'Dr. Babu',
                  email: replaceDoctorEmail(d.email),
                  department: replaceDept(d.department),
                }
              : d
          );
          staffAccounts = staffAccounts.map((acc) =>
            acc.id === 'doc-001' ||
            String(acc.employeeId || '').toUpperCase() === 'DOC001' ||
            /priya\s*nair/i.test(acc.name || '') ||
            String(acc.email || '').toLowerCase() === 'priya.doc@medicore.com' ||
            acc.department === 'General & Cardiology'
              ? {
                  ...acc,
                  name: 'Dr. Babu',
                  email: replaceDoctorEmail(acc.email),
                  department: replaceDept(acc.department),
                }
              : acc
          );
          normalizedAppointments = normalizedAppointments.map((a) => ({
            ...a,
            bookedBy: replaceDoctorName(a.bookedBy),
            appointmentType:
              a.appointmentType === 'Cardiology Checkup'
                ? 'Chest & Allergy Checkup'
                : a.appointmentType,
            doctorId:
              a.doctorId && typeof a.doctorId === 'object'
                ? {
                    ...a.doctorId,
                    name:
                      a.doctorId._id === 'doc-001' ||
                      /priya\s*nair/i.test(a.doctorId.name || '')
                        ? 'Dr. Babu'
                        : a.doctorId.name,
                    email: replaceDoctorEmail(a.doctorId.email),
                    department: replaceDept(a.doctorId.department),
                  }
                : a.doctorId,
          }));
          calls = calls.map((c) => ({
            ...c,
            notes: replaceDoctorName(c.notes),
          }));
          whatsappMessages = whatsappMessages.map((m) => ({
            ...m,
            message: replaceDoctorName(m.message),
          }));
          notifications = notifications.map((n) => ({
            ...n,
            title: replaceDoctorName(n.title),
            message: replaceDoctorName(n.message),
          }));
          doctorRenamedToBabu = true;
          staffCleaned = true;
        }
        const { store: cleanStore, changed: dedupChanged } = deduplicateStoreData({
          ...parsed,
          doctors,
          receptionists,
          staffAccounts,
          calls,
          whatsappMessages,
          notifications,
          rec003Seeded,
          recPasswordsUnique,
          doctorRenamedToBabu,
          appointments: normalizedAppointments,
        });
        if (normChanged || dedupChanged || needsStaffSeed || staffCleaned) {
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify(cleanStore));
          } catch {
            // Ignore storage quota issues
          }
          return cleanStore;
        }
        return cleanStore;
      }
    }
  } catch {
    // Fall back to fresh dummy data
  }
  const fresh = createInitialStore();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota issues
  }
  return fresh;
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY) {
      window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
    } else if (e.key === HOSPITAL_PREFS_KEY) {
      window.dispatchEvent(new CustomEvent(PREFS_UPDATE_EVENT));
    }
  });
  window.addEventListener('focus', () => {
    window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
    window.dispatchEvent(new CustomEvent(PREFS_UPDATE_EVENT));
  });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
        window.dispatchEvent(new CustomEvent(PREFS_UPDATE_EVENT));
      }
    });
  }
}

if (syncChannel) {
  syncChannel.onmessage = (event) => {
    const kind = event?.data?.kind;
    if (typeof window === 'undefined') return;
    if (kind === 'store') {
      window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
    } else if (kind === 'prefs') {
      window.dispatchEvent(new CustomEvent(PREFS_UPDATE_EVENT));
    }
  };
}

export function saveStore(nextStore) {
  const { store: cleanStore } = deduplicateStoreData(nextStore);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(cleanStore));
  } catch {
    // Ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
  broadcastSyncMessage('store');
  return cleanStore;
}

export function mutateStore(updater) {
  const current = loadStore();
  const updated = updater(current);
  return saveStore(updated);
}

export function addNotificationToStore(store, { type, title, message }) {
  const item = {
    _id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: type || 'APPOINTMENT_BOOKED',
    title,
    message,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  return {
    ...store,
    notifications: [item, ...(store.notifications || [])].slice(0, 20),
  };
}

export function isSlotInPast(dateYmd, slotHHMM) {
  if (!dateYmd) return false;
  const todayYmd = ymdOffset(0);
  if (dateYmd < todayYmd) return true;
  if (dateYmd > todayYmd) return false;
  if (!slotHHMM || !/^\d{2}:\d{2}$/.test(slotHHMM)) return false;
  const [hours, minutes] = slotHHMM.split(':').map(Number);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return hours * 60 + minutes <= nowMinutes;
}

export function getAvailableSlotsForDoctorDate(store, doctorId, dateYmd, excludeAppointmentId = null) {
  if (!dateYmd) return [];
  const todayYmd = ymdOffset(0);
  if (dateYmd < todayYmd) return [];

  const activeDoctors = (store.doctors || []).filter((d) => d.isActive !== false);
  if (activeDoctors.length === 0) return [];
  if (doctorId && !activeDoctors.some((d) => d._id === doctorId)) return [];

  const targetDoctors = doctorId
    ? activeDoctors.filter((d) => d._id === doctorId)
    : activeDoctors;

  const activeAppointments = (store.appointments || []).filter(
    (a) =>
      a._id !== excludeAppointmentId &&
      a.status !== 'Cancelled' &&
      a.status !== 'No-Show' &&
      a.appointmentDate === dateYmd
  );

  return DEFAULT_TIME_SLOTS.filter((slot) => {
    if (isSlotInPast(dateYmd, slot)) return false;
    return targetDoctors.some((doc) => {
      const docId = doc._id || doc.uid;
      return !activeAppointments.some(
        (a) =>
          a.timeSlot === slot &&
          (a.doctorUid || a.doctorId?._id || a.doctorId) === docId
      );
    });
  });
}

export function normalizeName(name = '') {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function namesMatch(a = '', b = '') {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  return Boolean(na && nb && na === nb);
}

export function normalizePhoneDigits(phone = '') {
  return String(phone || '').replace(/\D/g, '');
}

export function phonesMatch(a = '', b = '') {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (!da || !db) return false;
  if (da === db) return true;
  if (da.length >= 10 && db.length >= 10) {
    return da.slice(-10) === db.slice(-10);
  }
  return false;
}

export function isValidPhone(phone = '') {
  const trimmed = String(phone || '').trim();
  if (!trimmed) return false;
  if (!/^[\d\s+\-().]+$/.test(trimmed)) return false;
  const digits = normalizePhoneDigits(trimmed);
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidEmail(email = '') {
  const trimmed = String(email || '').trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function getPatientVisitSummary(patient, appointments = []) {
  if (!patient) {
    return {
      totalBookings: 0,
      completedCount: 0,
      upcomingCount: 0,
      overdueCount: 0,
      noShowCount: 0,
      cancelledCount: 0,
      isReturning: false,
      lastCompletedVisit: null,
      nextUpcomingVisit: null,
    };
  }

  const matched = (appointments || []).filter(
    (a) =>
      (a.patientId?._id || a.patientId) === patient._id ||
      (patient.phone && phonesMatch(patient.phone, a.patientId?.phone))
  );

  const completed = matched
    .filter((a) => a.status === 'Completed')
    .sort((a, b) =>
      `${b.appointmentDate || ''} ${b.timeSlot || ''}`.localeCompare(
        `${a.appointmentDate || ''} ${a.timeSlot || ''}`
      )
    );

  const upcoming = matched
    .filter(
      (a) =>
        (a.status === 'Confirmed' || a.status === 'Pending') &&
        !isSlotInPast(a.appointmentDate, a.timeSlot)
    )
    .sort((a, b) =>
      `${a.appointmentDate || ''} ${a.timeSlot || ''}`.localeCompare(
        `${b.appointmentDate || ''} ${b.timeSlot || ''}`
      )
    );

  const overdue = matched.filter(
    (a) =>
      (a.status === 'Confirmed' || a.status === 'Pending') &&
      isSlotInPast(a.appointmentDate, a.timeSlot)
  );

  const noShowCount = matched.filter((a) => a.status === 'No-Show').length;
  const cancelledCount = matched.filter((a) => a.status === 'Cancelled').length;

  return {
    totalBookings: matched.length,
    completedCount: completed.length,
    upcomingCount: upcoming.length,
    overdueCount: overdue.length,
    noShowCount,
    cancelledCount,
    isReturning: completed.length > 0,
    lastCompletedVisit: completed[0] || null,
    nextUpcomingVisit: upcoming[0] || null,
  };
}

export function generateNextPatientCode(patients = []) {
  let maxNum = 10420;
  (patients || []).forEach((p) => {
    const match = String(p?.patientCode || '').match(/^PT-(\d+)$/i);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  });
  return `PT-${maxNum + 1}`;
}

export function ensurePatientInStore(
  store,
  { name, phone, email = '', age = null, bloodGroup = '', source = 'Manual' }
) {
  const patients = store.patients || [];
  const existing = patients.find(
    (p) => phonesMatch(p.phone, phone) || namesMatch(p.name, name)
  );
  if (existing) {
    return { store, patient: existing };
  }
  const parsedAge =
    age !== '' && age !== null && age !== undefined && !Number.isNaN(Number(age))
      ? Number(age)
      : null;
  const normalizedBloodGroup = String(bloodGroup || '').trim();
  const created = {
    _id: `pat-${Date.now()}`,
    patientCode: generateNextPatientCode(patients),
    name: String(name || 'Walk-in Patient').trim(),
    phone: String(phone || '').trim(),
    email: String(email || '').trim(),
    age: parsedAge,
    gender: '',
    bloodGroup: normalizedBloodGroup,
    address: '',
    source,
    notes: `Auto-created from ${source}`,
    createdAt: new Date().toISOString(),
  };
  return {
    store: {
      ...store,
      patients: [created, ...patients],
    },
    patient: created,
  };
}

export function updatePatientAcrossStore(patientId, formFields = {}) {
  const latestStore = loadStore();
  const existing = (latestStore.patients || []).find((p) => p._id === patientId);
  if (!existing) {
    return { ok: false, error: 'Patient record was not found.' };
  }

  const trimmedName = String(formFields.name ?? existing.name ?? '').trim();
  const trimmedPhone = String(formFields.phone ?? existing.phone ?? '').trim();
  const trimmedEmail = String(formFields.email ?? existing.email ?? '').trim();

  if (!trimmedName || !trimmedPhone) {
    return { ok: false, error: 'Full name and mobile number are required.' };
  }
  if (!isValidPhone(trimmedPhone)) {
    return {
      ok: false,
      error: 'Please enter a valid mobile number (7–15 digits).',
    };
  }
  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const normalizedName = trimmedName.replace(/\s+/g, ' ');
  const duplicateName = (latestStore.patients || []).find(
    (p) => p._id !== patientId && namesMatch(p.name, normalizedName)
  );
  if (duplicateName) {
    return {
      ok: false,
      error: `A patient with this name already exists (${duplicateName.name} • ${duplicateName.patientCode}).`,
    };
  }

  const duplicatePhone = (latestStore.patients || []).find(
    (p) =>
      p._id !== patientId &&
      (phonesMatch(p.phone, trimmedPhone) || p.phone === trimmedPhone)
  );
  if (duplicatePhone) {
    return {
      ok: false,
      error: `A patient with this mobile number already exists (${duplicatePhone.name} • ${duplicatePhone.patientCode}).`,
    };
  }

  const parsedAge =
    formFields.age !== undefined
      ? formFields.age !== '' && formFields.age !== null && !Number.isNaN(Number(formFields.age))
        ? Number(formFields.age)
        : null
      : existing.age ?? null;

  const updatedFields = {
    name: normalizedName,
    phone: trimmedPhone,
    email: trimmedEmail,
    age: parsedAge,
    gender: formFields.gender !== undefined ? formFields.gender : existing.gender || '',
    bloodGroup:
      formFields.bloodGroup !== undefined
        ? String(formFields.bloodGroup || '').trim()
        : existing.bloodGroup || '',
    address:
      formFields.address !== undefined
        ? String(formFields.address || '').trim()
        : existing.address || '',
    source:
      formFields.source !== undefined
        ? formFields.source || 'Manual'
        : existing.source || 'Manual',
    notes:
      formFields.notes !== undefined
        ? String(formFields.notes || '').trim()
        : existing.notes || '',
  };

  const updatedPatient = { ...existing, ...updatedFields };

  mutateStore((current) => ({
    ...current,
    patients: (current.patients || []).map((p) =>
      p._id === patientId ? { ...p, ...updatedFields } : p
    ),
    calls: (current.calls || []).map((c) =>
      (c.patientId?._id || c.patientId) === patientId
        ? {
            ...c,
            callerName: updatedFields.name,
            callerPhone: updatedFields.phone,
            patientId: {
              ...(c.patientId || {}),
              _id: patientId,
              patientCode: existing.patientCode,
              name: updatedFields.name,
              phone: updatedFields.phone,
              email: updatedFields.email,
            },
          }
        : c
    ),
    whatsappMessages: (current.whatsappMessages || []).map((m) =>
      m.patientId === patientId
        ? {
            ...m,
            patientName: updatedFields.name,
            phone: updatedFields.phone,
          }
        : m
    ),
    appointments: (current.appointments || []).map((a) =>
      (a.patientId?._id || a.patientId) === patientId
        ? {
            ...a,
            patientId: {
              ...(a.patientId || {}),
              ...updatedFields,
            },
          }
        : a
    ),
  }));

  return { ok: true, patient: updatedPatient };
}

const OWNER_ALIAS_IDS = new Set(['ADM001', 'DOC001']);
const OWNER_ALIAS_EMAILS = new Set(['admin@medicore.com', 'babu.doc@medicore.com']);

function isPrimaryOwnerAlias(identifier = '') {
  const trimmed = String(identifier || '').trim();
  return (
    OWNER_ALIAS_IDS.has(trimmed.toUpperCase()) ||
    OWNER_ALIAS_EMAILS.has(trimmed.toLowerCase())
  );
}

export function resetDoctorAdminPassword(identifier, newPassword) {
  const rawId = String(identifier || '').trim();
  const lowerId = rawId.toLowerCase();
  const upperId = rawId.toUpperCase();

  if (!rawId) {
    return {
      ok: false,
      error: 'Please enter your registered email address or Employee ID.',
    };
  }
  if (!newPassword || newPassword.length < 6) {
    return {
      ok: false,
      error: 'New password must be at least 6 characters.',
    };
  }

  const latestAccounts = loadStore().staffAccounts || [];
  let matched = latestAccounts.find(
    (acc) =>
      (acc.role === 'admin' || acc.role === 'doctor') &&
      (String(acc.email || '').toLowerCase() === lowerId ||
        String(acc.employeeId || '').toUpperCase() === upperId)
  );

  const aliasMatch = isPrimaryOwnerAlias(rawId);
  if (!matched && aliasMatch) {
    matched =
      latestAccounts.find((acc) => acc.role === 'doctor') ||
      latestAccounts.find((acc) => acc.role === 'admin') ||
      null;
  }

  if (!matched) {
    return {
      ok: false,
      error: 'No Doctor / Admin account was found with this email or Employee ID.',
    };
  }

  const updateOwnerAliases =
    aliasMatch ||
    isPrimaryOwnerAlias(matched.employeeId) ||
    isPrimaryOwnerAlias(matched.email);

  mutateStore((current) => ({
    ...current,
    staffAccounts: (current.staffAccounts || []).map((acc) => {
      const sameAccount =
        (matched.id && acc.id === matched.id) ||
        (matched.employeeId &&
          String(acc.employeeId || '').toUpperCase() ===
            String(matched.employeeId || '').toUpperCase()) ||
        (matched.email &&
          String(acc.email || '').toLowerCase() ===
            String(matched.email || '').toLowerCase());
      const alsoOwnerAlias =
        updateOwnerAliases &&
        (acc.role === 'admin' || acc.role === 'doctor') &&
        (isPrimaryOwnerAlias(acc.employeeId) || isPrimaryOwnerAlias(acc.email));

      return sameAccount || alsoOwnerAlias
        ? { ...acc, password: newPassword }
        : acc;
    }),
  }));

  return { ok: true, account: matched };
}

export function authenticateDummyUser(identifier, password) {
  const trimmed = String(identifier || '').trim();
  const lower = trimmed.toLowerCase();
  const upper = trimmed.toUpperCase();
  const pwd = String(password || '');

  const store = loadStore();
  const accounts =
    Array.isArray(store.staffAccounts) && store.staffAccounts.length > 0
      ? store.staffAccounts
      : DEMO_ACCOUNTS;

  let match = accounts.find(
    (acc) =>
      (String(acc.email || '').toLowerCase() === lower ||
        String(acc.employeeId || '').toUpperCase() === upper) &&
      acc.password === pwd
  );

  // Admin and Doctor are the same clinic-owner role:
  // allow ADM001 / admin@medicore.com / DOC001 / babu.doc@medicore.com interchangeably
  if (!match && isPrimaryOwnerAlias(trimmed)) {
    const ownerAccounts = accounts.filter(
      (acc) => acc.role === 'doctor' || acc.role === 'admin'
    );
    match = ownerAccounts.find((acc) => acc.password === pwd) || null;

    if (!match) {
      const primaryOwner =
        ownerAccounts.find((acc) => acc.role === 'doctor') ||
        ownerAccounts[0] ||
        DEMO_ACCOUNTS.find((acc) => acc.role === 'doctor');
      if (
        primaryOwner &&
        (primaryOwner.password === 'Doctor@123' ||
          primaryOwner.password === 'Admin@1234') &&
        (pwd === 'Doctor@123' || pwd === 'Admin@1234')
      ) {
        match = primaryOwner;
      }
    }
  }

  if (!match) return null;

  if (match.isActive === false) {
    return {
      error: 'This account is currently deactivated. Please contact the administrator.',
    };
  }

  if (match.role === 'doctor' || match.role === 'receptionist') {
    const list = match.role === 'doctor' ? store.doctors || [] : store.receptionists || [];
    const staffRecord = list.find(
      (s) =>
        s._id === match.id ||
        String(s.employeeId || '').toUpperCase() ===
          String(match.employeeId || '').toUpperCase() ||
        String(s.email || '').toLowerCase() === String(match.email || '').toLowerCase()
    );
    if (staffRecord && staffRecord.isActive === false) {
      return {
        error: 'This account is currently deactivated. Please contact the administrator.',
      };
    }
  }

  const { password: _pwd, ...safeUser } = match;
  return safeUser;
}
