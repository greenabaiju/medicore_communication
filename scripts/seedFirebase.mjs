/**
 * One-time Firebase Seed Script for Dr. Babu's Chest & Skin — Allergy Specialty Clinic
 *
 * Usage:
 *   1. Download Service Account JSON from Firebase Console
 *      (Project Settings -> Service accounts -> Generate new private key)
 *   2. Save it as `serviceAccountKey.json` in Hospital_FE (gitignored) OR set
 *      FIREBASE_SERVICE_ACCOUNT_JSON in `.env.local`
 *   3. Run: node scripts/seedFirebase.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadDotEnvLocal() {
  const envPath = path.join(ROOT_DIR, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function resolveServiceAccount() {
  const keyFile = path.join(ROOT_DIR, 'serviceAccountKey.json');
  if (fs.existsSync(keyFile)) {
    return JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  }

  // Also auto-detect the default Firebase download filename (*-firebase-adminsdk-*.json)
  const matchingAdminKey = fs
    .readdirSync(ROOT_DIR)
    .find((name) => /-firebase-adminsdk-.*\.json$/i.test(name));
  if (matchingAdminKey) {
    return JSON.parse(
      fs.readFileSync(path.join(ROOT_DIR, matchingAdminKey), 'utf8')
    );
  }

  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (parsed.private_key) {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return parsed;
  }
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }
  throw new Error(
    'Missing Firebase Admin credentials. Drop the downloaded *-firebase-adminsdk-*.json file (or serviceAccountKey.json) into Hospital_FE, or set FIREBASE_SERVICE_ACCOUNT_JSON in .env.local.'
  );
}

const INITIAL_STAFF = [
  {
    employeeId: 'DOC001',
    aliases: ['ADM001', 'ADMIN@MEDICORE.COM'],
    name: 'Dr. Babu',
    email: 'babu.doc@medicore.com',
    password: process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123',
    role: 'doctor',
    phone: '+91 98470 20301',
    department: 'Chest, Skin & Allergy',
    specialization: 'Chief Consultant Physician',
    shift: '',
  },
  {
    employeeId: 'REC001',
    aliases: [],
    name: 'Meera Krishnan',
    email: 'meera.rec@medicore.com',
    password: process.env.SEED_REC1_PASSWORD || 'Meera@101',
    role: 'receptionist',
    phone: '+91 98470 10210',
    department: 'Front Desk',
    specialization: '',
    shift: 'Morning',
  },
  {
    employeeId: 'REC002',
    aliases: [],
    name: 'Ananya Menon',
    email: 'ananya.rec@medicore.com',
    password: process.env.SEED_REC2_PASSWORD || 'Ananya@202',
    role: 'receptionist',
    phone: '+91 98470 10211',
    department: 'Front Desk',
    specialization: '',
    shift: 'Evening',
  },
  {
    employeeId: 'REC003',
    aliases: [],
    name: 'Kavya Ramesh',
    email: 'kavya.rec@medicore.com',
    password: process.env.SEED_REC3_PASSWORD || 'Kavya@303',
    role: 'receptionist',
    phone: '+91 98470 10212',
    department: 'Front Desk',
    specialization: '',
    shift: 'Afternoon',
  },
];

async function upsertStaffMember(auth, db, member) {
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(member.email);
    await auth.updateUser(userRecord.uid, {
      displayName: member.name,
      disabled: false,
    });
    console.log(`  [exists] Auth user ${member.employeeId} (${member.email})`);
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      userRecord = await auth.createUser({
        email: member.email,
        password: member.password,
        displayName: member.name,
        emailVerified: true,
        disabled: false,
      });
      console.log(`  [created] Auth user ${member.employeeId} (${member.email})`);
    } else {
      throw err;
    }
  }

  const nowIso = new Date().toISOString();
  const staffRef = db.collection('staff').doc(userRecord.uid);
  const existingStaff = await staffRef.get();

  await staffRef.set(
    {
      uid: userRecord.uid,
      _id: userRecord.uid,
      employeeId: member.employeeId,
      name: member.name,
      email: member.email,
      role: member.role,
      phone: member.phone,
      department: member.department,
      specialization: member.specialization,
      shift: member.shift,
      isActive: true,
      createdAt: existingStaff.exists
        ? existingStaff.data().createdAt || nowIso
        : nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await db.collection('loginDirectory').doc(member.employeeId).set({
    email: member.email,
    uid: userRecord.uid,
    role: member.role,
    employeeId: member.employeeId,
    updatedAt: nowIso,
  });

  for (const alias of member.aliases || []) {
    await db.collection('loginDirectory').doc(alias).set({
      email: member.email,
      uid: userRecord.uid,
      role: member.role,
      employeeId: alias,
      aliasFor: member.employeeId,
      updatedAt: nowIso,
    });
  }

  return {
    uid: userRecord.uid,
    _id: userRecord.uid,
    ...member,
  };
}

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

function buildSlotLockId(doctorUid, dateYmd, timeSlot) {
  const cleanDoc = String(doctorUid || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanDate = String(dateYmd || '').replace(/[^0-9-]/g, '');
  const cleanSlot = String(timeSlot || '').replace(/[^0-9]/g, '');
  return `${cleanDoc}_${cleanDate}_${cleanSlot}`;
}

async function seedSampleClinicData(db, doctorProfile, rec1Profile) {
  const existingPatients = await db.collection('patients').limit(1).get();
  if (!existingPatients.empty) {
    console.log('  [skipped] Sample clinic data already exists in Firestore.');
    return;
  }

  const today = ymdOffset(0);
  const tomorrow = ymdOffset(1);
  const yesterday = ymdOffset(-1);
  const nowIso = new Date().toISOString();

  const samplePatients = [
    {
      _id: 'pat-001',
      patientCode: 'PT-10421',
      name: 'Lakshmi Narayanan',
      phone: '+91 98471 23489',
      phoneLast10: '9847123489',
      email: 'lakshmi.narayanan@email.com',
      age: 42,
      gender: 'Female',
      bloodGroup: 'O+',
      address: '42 MG Road, Ernakulam, Kochi',
      source: 'Incoming Call',
      notes: 'Routine chest & allergy follow-up patient.',
      isArchived: false,
      createdAt: isoMinutesAgo(4320),
      updatedAt: nowIso,
    },
    {
      _id: 'pat-002',
      patientCode: 'PT-10422',
      name: 'Arjun Deshmukh',
      phone: '+91 98952 38912',
      phoneLast10: '9895238912',
      email: 'arjun.deshmukh@email.com',
      age: 56,
      gender: 'Male',
      bloodGroup: 'A+',
      address: '18 Panampilly Nagar, Kochi',
      source: 'Incoming Call',
      notes: 'Seasonal asthma & skin patch test follow-up.',
      isArchived: false,
      createdAt: isoMinutesAgo(3600),
      updatedAt: nowIso,
    },
    {
      _id: 'pat-003',
      patientCode: 'PT-10423',
      name: 'Aisha Patel',
      phone: '+91 97453 47265',
      phoneLast10: '9745347265',
      email: 'aisha.patel@email.com',
      age: 31,
      gender: 'Female',
      bloodGroup: 'B+',
      address: '215 Kadavanthra, Kochi',
      source: 'WhatsApp',
      notes: 'Skin allergy consultation requested via WhatsApp.',
      isArchived: false,
      createdAt: isoMinutesAgo(2880),
      updatedAt: nowIso,
    },
    {
      _id: 'pat-004',
      patientCode: 'PT-10424',
      name: 'Karthik Subramanian',
      phone: '+91 94474 61890',
      phoneLast10: '9447461890',
      email: 'karthik.subramanian@email.com',
      age: 38,
      gender: 'Male',
      bloodGroup: 'AB+',
      address: '74 Edappally, Kochi',
      source: 'Walk-in',
      notes: 'Spirometry and allergy lab report review.',
      isArchived: false,
      createdAt: isoMinutesAgo(2100),
      updatedAt: nowIso,
    },
  ];

  const batch = db.batch();
  for (const p of samplePatients) {
    batch.set(db.collection('patients').doc(p._id), p);
  }

  const doctorSnapshot = {
    _id: doctorProfile.uid,
    uid: doctorProfile.uid,
    employeeId: doctorProfile.employeeId,
    name: doctorProfile.name,
    department: doctorProfile.department,
    specialization: doctorProfile.specialization,
    email: doctorProfile.email,
    phone: doctorProfile.phone,
  };

  const sampleAppointments = [
    {
      _id: 'apt-001',
      appointmentNumber: `APT-${today.replace(/-/g, '')}-1001`,
      patientUid: samplePatients[0]._id,
      doctorUid: doctorProfile.uid,
      patientId: samplePatients[0],
      doctorId: doctorSnapshot,
      appointmentDate: today,
      timeSlot: '10:30',
      appointmentType: 'Chest & Allergy Checkup',
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      source: 'Call',
      sourceRefId: 'call-001',
      notes: 'Routine chest & allergy follow-up.',
      bookedBy: rec1Profile.name,
      rescheduleHistory: [],
      isRescheduled: false,
      createdAt: isoMinutesAgo(40),
      updatedAt: nowIso,
    },
    {
      _id: 'apt-002',
      appointmentNumber: `APT-${tomorrow.replace(/-/g, '')}-1002`,
      patientUid: samplePatients[1]._id,
      doctorUid: doctorProfile.uid,
      patientId: samplePatients[1],
      doctorId: doctorSnapshot,
      appointmentDate: tomorrow,
      timeSlot: '11:00',
      appointmentType: 'Follow-up Visit',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: '',
      source: 'WhatsApp',
      sourceRefId: 'WA-2002',
      notes: 'Follow-up evaluation requested via WhatsApp.',
      bookedBy: rec1Profile.name,
      rescheduleHistory: [],
      isRescheduled: false,
      createdAt: isoMinutesAgo(95),
      updatedAt: nowIso,
    },
    {
      _id: 'apt-003',
      appointmentNumber: `APT-${yesterday.replace(/-/g, '')}-1003`,
      patientUid: samplePatients[3]._id,
      doctorUid: doctorProfile.uid,
      patientId: samplePatients[3],
      doctorId: doctorSnapshot,
      appointmentDate: yesterday,
      timeSlot: '10:00',
      appointmentType: 'General Consultation',
      status: 'Completed',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash',
      source: 'Walk-in',
      sourceRefId: null,
      notes: 'Prescription issued.',
      bookedBy: rec1Profile.name,
      rescheduleHistory: [],
      isRescheduled: false,
      createdAt: isoMinutesAgo(1440),
      updatedAt: nowIso,
    },
  ];

  for (const apt of sampleAppointments) {
    const lockId = buildSlotLockId(
      apt.doctorUid,
      apt.appointmentDate,
      apt.timeSlot
    );
    batch.set(db.collection('appointments').doc(apt._id), {
      ...apt,
      slotLockId: lockId,
    });
    if (apt.status !== 'Cancelled') {
      batch.set(db.collection('slotLocks').doc(lockId), {
        appointmentId: apt._id,
        appointmentNumber: apt.appointmentNumber,
        doctorUid: apt.doctorUid,
        appointmentDate: apt.appointmentDate,
        timeSlot: apt.timeSlot,
        createdAt: nowIso,
      });
    }
  }

  const sampleCalls = [
    {
      _id: 'call-001',
      patientUid: samplePatients[0]._id,
      patientId: {
        _id: samplePatients[0]._id,
        patientCode: samplePatients[0].patientCode,
        name: samplePatients[0].name,
        phone: samplePatients[0].phone,
        email: samplePatients[0].email,
      },
      callerName: samplePatients[0].name,
      callerPhone: samplePatients[0].phone,
      phoneLast10: samplePatients[0].phoneLast10,
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(45),
      appointmentGiven: true,
      appointmentNumber: sampleAppointments[0].appointmentNumber,
      notes: 'Confirmed 10:30 AM chest & allergy checkup with Dr. Babu.',
      assignedTo: { _id: rec1Profile.uid, name: rec1Profile.name },
      source: 'Manual',
      createdAt: isoMinutesAgo(45),
      updatedAt: nowIso,
    },
    {
      _id: 'call-002',
      patientUid: null,
      patientId: null,
      callerName: 'Suresh Babu',
      callerPhone: '+91 98476 62140',
      phoneLast10: '9847662140',
      callType: 'Incoming',
      callDateTime: isoMinutesAgo(15),
      appointmentGiven: false,
      appointmentNumber: null,
      notes: 'New caller enquiring about allergy patch testing with Dr. Babu.',
      assignedTo: { _id: rec1Profile.uid, name: rec1Profile.name },
      source: 'Manual',
      createdAt: isoMinutesAgo(15),
      updatedAt: nowIso,
    },
  ];

  for (const c of sampleCalls) {
    batch.set(db.collection('calls').doc(c._id), c);
  }

  const sampleWhatsApp = [
    {
      id: 'WA-2001',
      patientId: samplePatients[2]._id,
      patientCode: samplePatients[2].patientCode,
      patientName: samplePatients[2].name,
      phone: samplePatients[2].phone,
      phoneLast10: samplePatients[2].phoneLast10,
      message: 'Hi, is Dr. Babu available tomorrow morning for a skin allergy consultation?',
      type: 'Incoming',
      date: today,
      time: '09:42 AM',
      receivedAt: isoMinutesAgo(35),
      status: 'Received',
      appointmentBooked: false,
      appointmentNumber: null,
      source: 'Seed',
    },
    {
      id: 'WA-2002',
      patientId: samplePatients[1]._id,
      patientCode: samplePatients[1].patientCode,
      patientName: samplePatients[1].name,
      phone: samplePatients[1].phone,
      phoneLast10: samplePatients[1].phoneLast10,
      message: 'Hello, please confirm my 11:00 AM follow-up visit tomorrow with Dr. Babu.',
      type: 'Incoming',
      date: today,
      time: '10:05 AM',
      receivedAt: isoMinutesAgo(90),
      status: 'Received',
      appointmentBooked: true,
      appointmentNumber: sampleAppointments[1].appointmentNumber,
      source: 'Seed',
    },
  ];

  for (const m of sampleWhatsApp) {
    batch.set(db.collection('whatsappMessages').doc(m.id), m);
  }

  batch.set(
    db.collection('counters').doc('sequences'),
    {
      lastPatientNum: 10424,
      lastAppointmentSeq: 1003,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await batch.commit();
  console.log(
    '  [created] Sample clinic data: 4 patients, 3 appointments (+ slotLocks), 2 calls, 2 WhatsApp messages.'
  );
}

async function main() {
  loadDotEnvLocal();
  const serviceAccount = resolveServiceAccount();
  const includeSampleData = process.argv.includes('--with-sample-data');

  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
  }

  const auth = getAuth();
  const db = getFirestore();

  console.log("Seeding Dr. Babu's Chest & Skin — Allergy Specialty Clinic...");
  const seededProfiles = {};
  for (const member of INITIAL_STAFF) {
    seededProfiles[member.employeeId] = await upsertStaffMember(auth, db, member);
  }

  const settingsRef = db.collection('settings').doc('clinic');
  const settingsSnap = await settingsRef.get();
  if (!settingsSnap.exists) {
    await settingsRef.set({
      hospitalName: "Dr. Babu's Chest & Skin",
      subtitle: 'Allergy Specialty Clinic',
      clinicAddress: 'MG Road, Ernakulam, Kochi, Kerala',
      contactPhone: '+91 98470 20301',
      contactEmail: 'babu.doc@medicore.com',
      consultationFee: 500,
      workingHours: '09:00 AM – 05:00 PM',
      slotDurationMinutes: 30,
      updatedAt: new Date().toISOString(),
    });
    console.log('  [created] settings/clinic');
  } else {
    console.log('  [exists] settings/clinic (preserved)');
  }

  const counterRef = db.collection('counters').doc('sequences');
  const counterSnap = await counterRef.get();
  if (!counterSnap.exists) {
    await counterRef.set({
      lastPatientNum: 10420,
      lastAppointmentSeq: 1000,
      updatedAt: new Date().toISOString(),
    });
    console.log('  [created] counters/sequences');
  } else {
    console.log('  [exists] counters/sequences (preserved)');
  }

  if (includeSampleData) {
    await seedSampleClinicData(
      db,
      seededProfiles.DOC001,
      seededProfiles.REC001
    );
  }

  console.log(
    '\nSeed complete! You can now sign in with DOC001 / ADM001 / REC001 / REC002 / REC003.'
  );
}

main().catch((err) => {
  console.error('Seed failed:', err?.message || err);
  process.exit(1);
});
