import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './config';

export function normalizeNameFs(name = '') {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizePhoneDigitsFs(phone = '') {
  return String(phone || '').replace(/\D/g, '');
}

export function last10DigitsFs(phone = '') {
  const digits = normalizePhoneDigitsFs(phone);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function buildSlotLockId(doctorUid, dateYmd, timeSlot) {
  const cleanDoc = String(doctorUid || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanDate = String(dateYmd || '').replace(/[^0-9-]/g, '');
  const cleanSlot = String(timeSlot || '').replace(/[^0-9]/g, '');
  return `${cleanDoc}_${cleanDate}_${cleanSlot}`;
}

export function isSlotInPastFs(dateYmd, slotHHMM) {
  if (!dateYmd) return false;
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value || '00';
  const todayYmd = `${get('year')}-${get('month')}-${get('day')}`;
  if (dateYmd < todayYmd) return true;
  if (dateYmd > todayYmd) return false;
  if (!slotHHMM || !/^\d{2}:\d{2}$/.test(slotHHMM)) return false;
  const [hours, minutes] = slotHHMM.split(':').map(Number);
  const nowHours = Number(get('hour')) % 24;
  const nowMinutes = Number(get('minute'));
  return hours * 60 + minutes <= nowHours * 60 + nowMinutes;
}

function isValidPhoneFs(phone = '') {
  const trimmed = String(phone || '').trim();
  if (!trimmed || !/^[+\d\s()-]+$/.test(trimmed)) return false;
  const digits = normalizePhoneDigitsFs(trimmed);
  return digits.length >= 7 && digits.length <= 15;
}

function isValidEmailFs(email = '') {
  const trimmed = String(email || '').trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

async function commitChunkedUpdates(ops = []) {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      batch.update(op.ref, op.data);
    }
    await batch.commit();
  }
}

function buildAppointmentNumber(dateYmd, seqNum) {
  const compactDate = String(dateYmd || '').replace(/-/g, '') || '00000000';
  return `APT-${compactDate}-${seqNum}`;
}

// ============================================================================
// PATIENTS
// ============================================================================

export async function createPatientFs(fields = {}, existingPatients = []) {
  const name = String(fields.name || '').trim().replace(/\s+/g, ' ');
  const phone = String(fields.phone || '').trim();
  const email = String(fields.email || '').trim();
  const phoneLast10 = last10DigitsFs(phone);

  if (!name || !isValidPhoneFs(phone)) {
    return { ok: false, error: 'Valid full name and mobile number (7–15 digits) are required.' };
  }
  if (!isValidEmailFs(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const dupName = existingPatients.find(
    (p) => !p.isArchived && normalizeNameFs(p.name) === normalizeNameFs(name)
  );
  if (dupName) {
    return {
      ok: false,
      error: `A patient with this name already exists (${dupName.name} • ${dupName.patientCode}).`,
    };
  }

  const dupPhone = existingPatients.find(
    (p) => !p.isArchived && last10DigitsFs(p.phone) === phoneLast10
  );
  if (dupPhone) {
    return {
      ok: false,
      error: `A patient with this mobile number already exists (${dupPhone.name} • ${dupPhone.patientCode}).`,
    };
  }

  const counterRef = doc(db, 'counters', 'sequences');
  const patientRef = doc(collection(db, 'patients'));
  const nowIso = new Date().toISOString();

  try {
    const created = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const prevNum = counterSnap.exists()
        ? Number(counterSnap.data().lastPatientNum || 10420)
        : 10420;
      const nextNum = prevNum + 1;
      const patientCode = `PT-${nextNum}`;

      const record = {
        _id: patientRef.id,
        patientCode,
        name,
        phone,
        phoneLast10,
        email,
        age:
          fields.age !== '' &&
          fields.age !== null &&
          fields.age !== undefined &&
          !Number.isNaN(Number(fields.age))
            ? Number(fields.age)
            : null,
        gender: String(fields.gender || '').trim(),
        bloodGroup: String(fields.bloodGroup || '').trim(),
        address: String(fields.address || '').trim(),
        source: String(fields.source || 'Manual').trim(),
        notes: String(fields.notes || '').trim(),
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      tx.set(
        counterRef,
        { lastPatientNum: nextNum, updatedAt: nowIso },
        { merge: true }
      );
      tx.set(patientRef, record);
      return record;
    });

    return { ok: true, patient: created };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to create patient record.' };
  }
}

export async function updatePatientAcrossFirestore(
  patientId,
  formFields = {},
  existingPatients = []
) {
  const existing = existingPatients.find((p) => p._id === patientId);
  if (!existing) {
    return { ok: false, error: 'Patient record was not found.' };
  }

  const name = String(formFields.name ?? existing.name ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const phone = String(formFields.phone ?? existing.phone ?? '').trim();
  const email = String(formFields.email ?? existing.email ?? '').trim();
  const phoneLast10 = last10DigitsFs(phone);

  if (!name || !isValidPhoneFs(phone)) {
    return { ok: false, error: 'Full name and a valid mobile number (7–15 digits) are required.' };
  }
  if (!isValidEmailFs(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const dupName = existingPatients.find(
    (p) =>
      p._id !== patientId &&
      !p.isArchived &&
      normalizeNameFs(p.name) === normalizeNameFs(name)
  );
  if (dupName) {
    return {
      ok: false,
      error: `A patient with this name already exists (${dupName.name} • ${dupName.patientCode}).`,
    };
  }

  const dupPhone = existingPatients.find(
    (p) =>
      p._id !== patientId &&
      !p.isArchived &&
      last10DigitsFs(p.phone) === phoneLast10
  );
  if (dupPhone) {
    return {
      ok: false,
      error: `A patient with this mobile number already exists (${dupPhone.name} • ${dupPhone.patientCode}).`,
    };
  }

  const updatedFields = {
    name,
    phone,
    phoneLast10,
    email,
    age:
      formFields.age !== undefined
        ? formFields.age !== '' &&
          formFields.age !== null &&
          !Number.isNaN(Number(formFields.age))
          ? Number(formFields.age)
          : null
        : existing.age ?? null,
    gender:
      formFields.gender !== undefined
        ? String(formFields.gender || '').trim()
        : existing.gender || '',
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
        ? String(formFields.source || 'Manual').trim()
        : existing.source || 'Manual',
    notes:
      formFields.notes !== undefined
        ? String(formFields.notes || '').trim()
        : existing.notes || '',
    updatedAt: new Date().toISOString(),
  };

  const patientSnapshot = {
    _id: patientId,
    patientCode: existing.patientCode || '',
    name: updatedFields.name,
    phone: updatedFields.phone,
    email: updatedFields.email,
    age: updatedFields.age,
    gender: updatedFields.gender,
    bloodGroup: updatedFields.bloodGroup,
    address: updatedFields.address,
  };

  try {
    const [aptSnap, callSnap, waSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'appointments'), where('patientUid', '==', patientId))
      ),
      getDocs(query(collection(db, 'calls'), where('patientUid', '==', patientId))),
      getDocs(
        query(
          collection(db, 'whatsappMessages'),
          where('patientId', '==', patientId)
        )
      ),
    ]);

    const ops = [{ ref: doc(db, 'patients', patientId), data: updatedFields }];

    aptSnap.docs.forEach((d) => {
      ops.push({
        ref: d.ref,
        data: {
          patientId: { ...(d.data().patientId || {}), ...patientSnapshot },
        },
      });
    });

    callSnap.docs.forEach((d) => {
      ops.push({
        ref: d.ref,
        data: {
          callerName: updatedFields.name,
          callerPhone: updatedFields.phone,
          phoneLast10,
          patientId: {
            _id: patientId,
            patientCode: existing.patientCode || '',
            name: updatedFields.name,
            phone: updatedFields.phone,
            email: updatedFields.email,
          },
        },
      });
    });

    waSnap.docs.forEach((d) => {
      ops.push({
        ref: d.ref,
        data: {
          patientName: updatedFields.name,
          phone: updatedFields.phone,
          phoneLast10,
        },
      });
    });

    await commitChunkedUpdates(ops);
    return { ok: true, patient: { ...existing, ...updatedFields } };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to update patient details.' };
  }
}

export async function archivePatientFs(patientId, appointments = []) {
  const activeUpcoming = appointments.filter(
    (a) =>
      (a.patientUid === patientId || a.patientId?._id === patientId) &&
      (a.status === 'Pending' || a.status === 'Confirmed')
  );
  if (activeUpcoming.length > 0) {
    return {
      ok: false,
      error: `Cannot delete patient with ${activeUpcoming.length} active appointment(s). Cancel or complete them first.`,
    };
  }

  try {
    const nowIso = new Date().toISOString();
    const [callSnap, waSnap] = await Promise.all([
      getDocs(query(collection(db, 'calls'), where('patientUid', '==', patientId))),
      getDocs(
        query(
          collection(db, 'whatsappMessages'),
          where('patientId', '==', patientId)
        )
      ),
    ]);

    const ops = [
      {
        ref: doc(db, 'patients', patientId),
        data: {
          isArchived: true,
          archivedAt: nowIso,
          updatedAt: nowIso,
        },
      },
    ];

    callSnap.docs.forEach((d) => {
      ops.push({ ref: d.ref, data: { _patientArchived: true } });
    });
    waSnap.docs.forEach((d) => {
      ops.push({ ref: d.ref, data: { _patientArchived: true } });
    });

    await commitChunkedUpdates(ops);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to delete patient.' };
  }
}

// ============================================================================
// APPOINTMENTS (Atomic Slot Locks & Transactions)
// ============================================================================

export async function bookAppointmentFs({
  patient = null,
  newPatientFields = null,
  doctor,
  appointmentDate,
  timeSlot,
  appointmentType = 'General Consultation',
  status = 'Pending',
  paymentStatus = 'Unpaid',
  paymentMethod = '',
  source = 'Walk-in',
  sourceRefId = null,
  notes = '',
  bookedBy = '',
}) {
  if (!doctor?._id && !doctor?.uid) {
    return { ok: false, error: 'Please select an active doctor.' };
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(String(appointmentDate || '')) ||
    !/^\d{2}:\d{2}$/.test(String(timeSlot || ''))
  ) {
    return { ok: false, error: 'Valid appointment date and time slot are required.' };
  }
  if (isSlotInPastFs(appointmentDate, timeSlot)) {
    return { ok: false, error: 'Cannot book a date or time slot in the past.' };
  }
  if (!patient && newPatientFields) {
    const newName = String(newPatientFields.name || '').trim();
    const newPhone = String(newPatientFields.phone || '').trim();
    const newEmail = String(newPatientFields.email || '').trim();
    if (!newName || !isValidPhoneFs(newPhone)) {
      return {
        ok: false,
        error: 'Valid patient full name and mobile number (7–15 digits) are required.',
      };
    }
    if (!isValidEmailFs(newEmail)) {
      return { ok: false, error: 'Please enter a valid patient email address.' };
    }
  }

  const doctorUid = doctor.uid || doctor._id;
  const lockId = buildSlotLockId(doctorUid, appointmentDate, timeSlot);
  const lockRef = doc(db, 'slotLocks', lockId);
  const counterRef = doc(db, 'counters', 'sequences');
  const aptRef = doc(collection(db, 'appointments'));
  const nowIso = new Date().toISOString();

  try {
    const result = await runTransaction(db, async (tx) => {
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists()) {
        throw new Error(
          `Slot ${timeSlot} on ${appointmentDate} is already booked. Please pick another slot.`
        );
      }

      const counterSnap = await tx.get(counterRef);
      const prevAptSeq = counterSnap.exists()
        ? Number(counterSnap.data().lastAppointmentSeq || 1000)
        : 1000;
      const nextAptSeq = prevAptSeq + 1;
      const appointmentNumber = buildAppointmentNumber(
        appointmentDate,
        nextAptSeq
      );

      let resolvedPatient = patient;
      let nextPatientNum = counterSnap.exists()
        ? Number(counterSnap.data().lastPatientNum || 10420)
        : 10420;

      if (!resolvedPatient && newPatientFields) {
        nextPatientNum += 1;
        const newPatRef = doc(collection(db, 'patients'));
        const phoneStr = String(newPatientFields.phone || '').trim();
        resolvedPatient = {
          _id: newPatRef.id,
          patientCode: `PT-${nextPatientNum}`,
          name: String(newPatientFields.name || 'Patient').trim(),
          phone: phoneStr,
          phoneLast10: last10DigitsFs(phoneStr),
          email: String(newPatientFields.email || '').trim(),
          age:
            newPatientFields.age !== '' &&
            newPatientFields.age !== null &&
            newPatientFields.age !== undefined &&
            !Number.isNaN(Number(newPatientFields.age))
              ? Number(newPatientFields.age)
              : null,
          gender: String(newPatientFields.gender || '').trim(),
          bloodGroup: String(newPatientFields.bloodGroup || '').trim(),
          address: String(newPatientFields.address || '').trim(),
          source:
            source === 'Call'
              ? 'Incoming Call'
              : source === 'WhatsApp'
                ? 'WhatsApp'
                : 'Walk-in',
          notes: `Auto-created from ${source}`,
          isArchived: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        tx.set(newPatRef, resolvedPatient);
      }

      if (!resolvedPatient) {
        throw new Error('Patient details are required to book an appointment.');
      }

      const doctorSnapshot = {
        _id: doctorUid,
        uid: doctorUid,
        employeeId: doctor.employeeId || '',
        name: doctor.name,
        department: doctor.department || 'Chest, Skin & Allergy',
        specialization: doctor.specialization || '',
        email: doctor.email || '',
        phone: doctor.phone || '',
      };

      const patientSnapshot = {
        _id: resolvedPatient._id,
        patientCode: resolvedPatient.patientCode || '',
        name: resolvedPatient.name,
        phone: resolvedPatient.phone,
        email: resolvedPatient.email || '',
        age: resolvedPatient.age ?? null,
        gender: resolvedPatient.gender || '',
        bloodGroup: resolvedPatient.bloodGroup || '',
      };

      const normalizedPaymentStatus =
        paymentStatus === 'Paid' ? 'Paid' : 'Unpaid';
      const normalizedPaymentMethod =
        normalizedPaymentStatus === 'Paid'
          ? paymentMethod === 'Cash'
            ? 'Cash'
            : 'UPI'
          : '';

      const appointmentDoc = {
        _id: aptRef.id,
        appointmentNumber,
        patientUid: resolvedPatient._id,
        doctorUid,
        patientId: patientSnapshot,
        doctorId: doctorSnapshot,
        appointmentDate,
        timeSlot,
        appointmentType,
        status:
          status === 'Completed' && normalizedPaymentStatus !== 'Paid'
            ? 'Confirmed'
            : status,
        paymentStatus: normalizedPaymentStatus,
        paymentMethod: normalizedPaymentMethod,
        source,
        sourceRefId: sourceRefId || null,
        notes: String(notes || '').trim(),
        bookedBy: String(bookedBy || '').trim(),
        rescheduleHistory: [],
        isRescheduled: false,
        slotLockId: lockId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      tx.set(
        counterRef,
        {
          lastAppointmentSeq: nextAptSeq,
          lastPatientNum: nextPatientNum,
          updatedAt: nowIso,
        },
        { merge: true }
      );
      tx.set(lockRef, {
        appointmentId: aptRef.id,
        appointmentNumber,
        doctorUid,
        appointmentDate,
        timeSlot,
        createdAt: nowIso,
      });
      tx.set(aptRef, appointmentDoc);

      if (source === 'Call' && sourceRefId) {
        tx.update(doc(db, 'calls', sourceRefId), {
          patientUid: resolvedPatient._id,
          patientId: {
            _id: resolvedPatient._id,
            patientCode: resolvedPatient.patientCode || '',
            name: resolvedPatient.name,
            phone: resolvedPatient.phone,
            email: resolvedPatient.email || '',
          },
          appointmentGiven: true,
          appointmentNumber,
          updatedAt: nowIso,
        });
      }

      if (source === 'WhatsApp' && sourceRefId) {
        tx.update(doc(db, 'whatsappMessages', sourceRefId), {
          patientId: resolvedPatient._id,
          patientCode: resolvedPatient.patientCode || '',
          patientName: resolvedPatient.name,
          appointmentBooked: true,
          appointmentNumber,
          updatedAt: nowIso,
        });
      }

      return { appointment: appointmentDoc, patient: resolvedPatient };
    });

    return { ok: true, ...result };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to book appointment.' };
  }
}

export async function updateAppointmentStatusFs(appointmentId, nextStatus) {
  const aptRef = doc(db, 'appointments', appointmentId);
  const nowIso = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const data = snap.data();

      if (nextStatus === 'Completed' && data.paymentStatus !== 'Paid') {
        throw new Error(
          'Payment must be marked Paid (UPI or Cash) before marking this appointment Completed.'
        );
      }

      const doctorUid = data.doctorUid || data.doctorId?._id;
      const lockId =
        data.slotLockId ||
        buildSlotLockId(doctorUid, data.appointmentDate, data.timeSlot);
      const lockRef = lockId ? doc(db, 'slotLocks', lockId) : null;
      const lockSnap = lockRef ? await tx.get(lockRef) : null;

      const releasesSlot = nextStatus === 'Cancelled' || nextStatus === 'No-Show';
      const wasInactive = data.status === 'Cancelled' || data.status === 'No-Show';

      if (releasesSlot) {
        if (lockRef && lockSnap?.exists() && lockSnap.data()?.appointmentId === appointmentId) {
          tx.delete(lockRef);
        }
      } else if (wasInactive && lockRef) {
        if (lockSnap?.exists() && lockSnap.data()?.appointmentId !== appointmentId) {
          throw new Error(
            `Slot ${data.timeSlot} on ${data.appointmentDate} is now occupied by another appointment.`
          );
        }
        tx.set(lockRef, {
          appointmentId,
          appointmentNumber: data.appointmentNumber || '',
          doctorUid,
          appointmentDate: data.appointmentDate,
          timeSlot: data.timeSlot,
          createdAt: nowIso,
        });
      }

      tx.update(aptRef, { status: nextStatus, updatedAt: nowIso });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to update appointment status.',
    };
  }
}

export async function updateAppointmentPaymentFs(
  appointmentId,
  { paymentStatus, paymentMethod = '' }
) {
  const normalizedStatus = paymentStatus === 'Paid' ? 'Paid' : 'Unpaid';
  const normalizedMethod =
    normalizedStatus === 'Paid'
      ? paymentMethod === 'Cash'
        ? 'Cash'
        : 'UPI'
      : '';

  const aptRef = doc(db, 'appointments', appointmentId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const current = snap.data();
      if (current.status === 'Completed' && normalizedStatus !== 'Paid') {
        throw new Error(
          'Completed appointments cannot be marked Unpaid. Reopen the appointment status first.'
        );
      }
      tx.update(aptRef, {
        paymentStatus: normalizedStatus,
        paymentMethod: normalizedMethod,
        updatedAt: new Date().toISOString(),
      });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to update payment status.',
    };
  }
}

export async function rescheduleAppointmentFs(
  appointmentId,
  { newDate, newTimeSlot, doctor = null, reason = '', rescheduledBy = '' }
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(String(newDate || '')) ||
    !/^\d{2}:\d{2}$/.test(String(newTimeSlot || ''))
  ) {
    return { ok: false, error: 'Valid new date and time slot are required.' };
  }
  if (isSlotInPastFs(newDate, newTimeSlot)) {
    return {
      ok: false,
      error: 'Cannot reschedule to a past date or time slot.',
    };
  }

  const aptRef = doc(db, 'appointments', appointmentId);
  const nowIso = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const current = snap.data();
      const targetDoctorUid =
        doctor?.uid ||
        doctor?._id ||
        current.doctorUid ||
        current.doctorId?._id;

      const oldLockId =
        current.slotLockId ||
        buildSlotLockId(
          current.doctorUid || current.doctorId?._id,
          current.appointmentDate,
          current.timeSlot
        );
      const newLockId = buildSlotLockId(targetDoctorUid, newDate, newTimeSlot);
      const wasInactive =
        current.status === 'Cancelled' || current.status === 'No-Show';

      const newLockRef = doc(db, 'slotLocks', newLockId);
      const oldLockRef = oldLockId ? doc(db, 'slotLocks', oldLockId) : null;

      // Read all lock documents before issuing any transaction writes
      const newLockSnap = await tx.get(newLockRef);
      const oldLockSnap =
        oldLockRef && oldLockId !== newLockId ? await tx.get(oldLockRef) : null;

      if (newLockId !== oldLockId || wasInactive) {
        if (
          newLockSnap.exists() &&
          newLockSnap.data()?.appointmentId !== appointmentId
        ) {
          throw new Error(
            `Slot ${newTimeSlot} on ${newDate} is already booked. Please choose another slot.`
          );
        }
        if (
          oldLockRef &&
          oldLockId !== newLockId &&
          oldLockSnap?.exists() &&
          oldLockSnap.data()?.appointmentId === appointmentId
        ) {
          tx.delete(oldLockRef);
        }
        tx.set(newLockRef, {
          appointmentId,
          appointmentNumber: current.appointmentNumber || '',
          doctorUid: targetDoctorUid,
          appointmentDate: newDate,
          timeSlot: newTimeSlot,
          createdAt: nowIso,
        });
      }

      const historyEntry = {
        fromDate: current.appointmentDate,
        fromSlot: current.timeSlot,
        toDate: newDate,
        toSlot: newTimeSlot,
        reason: String(reason || '').trim(),
        rescheduledBy: String(rescheduledBy || '').trim(),
        rescheduledAt: nowIso,
      };

      const nextHistory = [...(current.rescheduleHistory || []), historyEntry];

      tx.update(aptRef, {
        appointmentDate: newDate,
        timeSlot: newTimeSlot,
        doctorUid: targetDoctorUid,
        ...(doctor ? { doctorId: { ...(current.doctorId || {}), ...doctor } } : {}),
        status: wasInactive ? 'Pending' : current.status,
        slotLockId: newLockId,
        isRescheduled: true,
        rescheduleHistory: nextHistory,
        updatedAt: nowIso,
      });
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to reschedule appointment.',
    };
  }
}

export async function cancelAppointmentFs(
  appointmentId,
  { reason = '', linkedCallIds = [], linkedWaIds = [] } = {}
) {
  const aptRef = doc(db, 'appointments', appointmentId);
  const nowIso = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const data = snap.data();

      const lockId =
        data.slotLockId ||
        buildSlotLockId(
          data.doctorUid || data.doctorId?._id,
          data.appointmentDate,
          data.timeSlot
        );
      const lockRef = lockId ? doc(db, 'slotLocks', lockId) : null;
      const lockSnap = lockRef ? await tx.get(lockRef) : null;

      const callIds = new Set(linkedCallIds || []);
      if (data.source === 'Call' && data.sourceRefId) {
        callIds.add(data.sourceRefId);
      }
      const waIds = new Set(linkedWaIds || []);
      if (data.source === 'WhatsApp' && data.sourceRefId) {
        waIds.add(data.sourceRefId);
      }

      const existingCalls = [];
      for (const cId of callIds) {
        const cRef = doc(db, 'calls', cId);
        const cSnap = await tx.get(cRef);
        if (cSnap.exists()) existingCalls.push(cRef);
      }
      const existingWas = [];
      for (const wId of waIds) {
        const wRef = doc(db, 'whatsappMessages', wId);
        const wSnap = await tx.get(wRef);
        if (wSnap.exists()) existingWas.push(wRef);
      }

      if (
        lockRef &&
        lockSnap?.exists() &&
        lockSnap.data()?.appointmentId === appointmentId
      ) {
        tx.delete(lockRef);
      }

      existingCalls.forEach((cRef) => {
        tx.update(cRef, {
          appointmentGiven: false,
          appointmentNumber: null,
          updatedAt: nowIso,
        });
      });

      existingWas.forEach((wRef) => {
        tx.update(wRef, {
          appointmentBooked: false,
          appointmentNumber: null,
          updatedAt: nowIso,
        });
      });

      tx.update(aptRef, {
        previousStatus: data.status,
        status: 'Cancelled',
        cancellationReason: String(reason || '').trim(),
        linkedCallIds: Array.from(callIds),
        linkedWaIds: Array.from(waIds),
        updatedAt: nowIso,
      });
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to cancel appointment.',
    };
  }
}

export async function restoreAppointmentFs(appointmentId) {
  const aptRef = doc(db, 'appointments', appointmentId);
  const nowIso = new Date().toISOString();

  try {
    let restoredStatus = 'Confirmed';
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const data = snap.data();

      if (isSlotInPastFs(data.appointmentDate, data.timeSlot)) {
        throw new Error(
          'This slot is already in the past. Please use Rebook with a future date and time.'
        );
      }

      const doctorUid = data.doctorUid || data.doctorId?._id;
      const lockId = buildSlotLockId(
        doctorUid,
        data.appointmentDate,
        data.timeSlot
      );
      const lockRef = doc(db, 'slotLocks', lockId);
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists() && lockSnap.data()?.appointmentId !== appointmentId) {
        throw new Error(
          `Slot ${data.timeSlot} on ${data.appointmentDate} is now occupied. Please use Rebook instead.`
        );
      }

      const callIds = new Set(data.linkedCallIds || []);
      if (data.source === 'Call' && data.sourceRefId) {
        callIds.add(data.sourceRefId);
      }
      const waIds = new Set(data.linkedWaIds || []);
      if (data.source === 'WhatsApp' && data.sourceRefId) {
        waIds.add(data.sourceRefId);
      }

      const existingCalls = [];
      for (const cId of callIds) {
        const cRef = doc(db, 'calls', cId);
        const cSnap = await tx.get(cRef);
        if (cSnap.exists()) existingCalls.push(cRef);
      }
      const existingWas = [];
      for (const wId of waIds) {
        const wRef = doc(db, 'whatsappMessages', wId);
        const wSnap = await tx.get(wRef);
        if (wSnap.exists()) existingWas.push(wRef);
      }

      restoredStatus =
        data.previousStatus &&
        data.previousStatus !== 'Cancelled' &&
        data.previousStatus !== 'No-Show'
          ? data.previousStatus
          : 'Confirmed';

      tx.set(lockRef, {
        appointmentId,
        appointmentNumber: data.appointmentNumber || '',
        doctorUid,
        appointmentDate: data.appointmentDate,
        timeSlot: data.timeSlot,
        createdAt: nowIso,
      });

      existingCalls.forEach((cRef) => {
        tx.update(cRef, {
          appointmentGiven: true,
          appointmentNumber: data.appointmentNumber || null,
          updatedAt: nowIso,
        });
      });

      existingWas.forEach((wRef) => {
        tx.update(wRef, {
          appointmentBooked: true,
          appointmentNumber: data.appointmentNumber || null,
          updatedAt: nowIso,
        });
      });

      tx.update(aptRef, {
        status: restoredStatus,
        cancellationReason: '',
        noShowNote: '',
        slotLockId: lockId,
        updatedAt: nowIso,
      });
    });

    return { ok: true, restoredStatus };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to restore appointment.',
    };
  }
}

export async function rebookAppointmentFs(
  appointmentId,
  {
    doctor,
    appointmentDate,
    timeSlot,
    appointmentType = 'General Consultation',
    paymentStatus = 'Unpaid',
    paymentMethod = '',
    bookedBy = '',
  }
) {
  if (!doctor?._id && !doctor?.uid) {
    return { ok: false, error: 'Please select an active doctor.' };
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(String(appointmentDate || '')) ||
    !/^\d{2}:\d{2}$/.test(String(timeSlot || ''))
  ) {
    return { ok: false, error: 'Valid new date and time slot are required.' };
  }
  if (isSlotInPastFs(appointmentDate, timeSlot)) {
    return {
      ok: false,
      error: 'Cannot rebook into a past date or time slot.',
    };
  }

  const aptRef = doc(db, 'appointments', appointmentId);
  const counterRef = doc(db, 'counters', 'sequences');
  const nowIso = new Date().toISOString();
  const doctorUid = doctor.uid || doctor._id;
  const newLockId = buildSlotLockId(doctorUid, appointmentDate, timeSlot);
  const newLockRef = doc(db, 'slotLocks', newLockId);

  try {
    let newAptNumber = '';
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(aptRef);
      if (!snap.exists()) {
        throw new Error('Appointment not found.');
      }
      const current = snap.data();

      const oldLockId =
        current.slotLockId ||
        buildSlotLockId(
          current.doctorUid || current.doctorId?._id,
          current.appointmentDate,
          current.timeSlot
        );
      const oldLockRef =
        oldLockId && oldLockId !== newLockId
          ? doc(db, 'slotLocks', oldLockId)
          : null;

      const lockSnap = await tx.get(newLockRef);
      const oldLockSnap = oldLockRef ? await tx.get(oldLockRef) : null;
      if (
        lockSnap.exists() &&
        lockSnap.data()?.appointmentId !== appointmentId
      ) {
        throw new Error(
          `Slot ${timeSlot} on ${appointmentDate} is already booked. Please choose another available slot.`
        );
      }

      const counterSnap = await tx.get(counterRef);
      const prevAptSeq = counterSnap.exists()
        ? Number(counterSnap.data().lastAppointmentSeq || 1000)
        : 1000;
      const nextAptSeq = prevAptSeq + 1;
      newAptNumber = buildAppointmentNumber(appointmentDate, nextAptSeq);

      const callIds = new Set(current.linkedCallIds || []);
      if (current.source === 'Call' && current.sourceRefId) {
        callIds.add(current.sourceRefId);
      }
      const waIds = new Set(current.linkedWaIds || []);
      if (current.source === 'WhatsApp' && current.sourceRefId) {
        waIds.add(current.sourceRefId);
      }

      const existingCalls = [];
      for (const cId of callIds) {
        const cRef = doc(db, 'calls', cId);
        const cSnap = await tx.get(cRef);
        if (cSnap.exists() && !cSnap.data().appointmentNumber) {
          existingCalls.push(cRef);
        }
      }
      const existingWas = [];
      for (const wId of waIds) {
        const wRef = doc(db, 'whatsappMessages', wId);
        const wSnap = await tx.get(wRef);
        if (wSnap.exists() && !wSnap.data().appointmentNumber) {
          existingWas.push(wRef);
        }
      }

      const doctorSnapshot = {
        _id: doctorUid,
        uid: doctorUid,
        employeeId: doctor.employeeId || '',
        name: doctor.name,
        department: doctor.department || 'Chest, Skin & Allergy',
        specialization: doctor.specialization || '',
        email: doctor.email || '',
        phone: doctor.phone || '',
      };

      const normalizedPaymentStatus =
        paymentStatus === 'Paid' ? 'Paid' : 'Unpaid';
      const normalizedPaymentMethod =
        normalizedPaymentStatus === 'Paid'
          ? paymentMethod === 'Cash'
            ? 'Cash'
            : 'UPI'
          : '';

      if (
        oldLockRef &&
        oldLockSnap?.exists() &&
        oldLockSnap.data()?.appointmentId === appointmentId
      ) {
        tx.delete(oldLockRef);
      }

      tx.set(
        counterRef,
        { lastAppointmentSeq: nextAptSeq, updatedAt: nowIso },
        { merge: true }
      );
      tx.set(newLockRef, {
        appointmentId,
        appointmentNumber: newAptNumber,
        doctorUid,
        appointmentDate,
        timeSlot,
        createdAt: nowIso,
      });

      existingCalls.forEach((cRef) => {
        tx.update(cRef, {
          appointmentGiven: true,
          appointmentNumber: newAptNumber,
          updatedAt: nowIso,
        });
      });
      existingWas.forEach((wRef) => {
        tx.update(wRef, {
          appointmentBooked: true,
          appointmentNumber: newAptNumber,
          updatedAt: nowIso,
        });
      });

      tx.update(aptRef, {
        appointmentNumber: newAptNumber,
        doctorUid,
        doctorId: doctorSnapshot,
        appointmentDate,
        timeSlot,
        appointmentType,
        status: 'Confirmed',
        cancellationReason: '',
        noShowNote: '',
        paymentStatus: normalizedPaymentStatus,
        paymentMethod: normalizedPaymentMethod,
        slotLockId: newLockId,
        rebookedFrom: `${current.appointmentDate} ${current.timeSlot}`,
        bookedBy: bookedBy || current.bookedBy || 'Front Desk',
        notes: `Rebooked from ${String(current.status || 'cancelled').toLowerCase()} ${current.appointmentNumber || ''} (${current.appointmentDate} ${current.timeSlot})`,
        updatedAt: nowIso,
      });
    });

    return { ok: true, appointmentNumber: newAptNumber };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to rebook appointment.',
    };
  }
}

// ============================================================================
// CALLS & WHATSAPP
// ============================================================================

export async function createManualCallFs(fields = {}) {
  try {
    const callRef = doc(collection(db, 'calls'));
    const nowIso = new Date().toISOString();
    const phone = String(fields.callerPhone || '').trim();
    const record = {
      _id: callRef.id,
      patientUid: fields.patientId?._id || null,
      patientId: fields.patientId || null,
      callerName: String(fields.callerName || 'Unknown Caller').trim(),
      callerPhone: phone,
      phoneLast10: last10DigitsFs(phone),
      callType: fields.callType === 'Outgoing' ? 'Outgoing' : 'Incoming',
      callDateTime: fields.callDateTime || nowIso,
      appointmentGiven: Boolean(fields.appointmentGiven),
      appointmentNumber: fields.appointmentNumber || null,
      notes: String(fields.notes || '').trim(),
      assignedTo: fields.assignedTo || null,
      source: fields.source || 'Manual',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await setDoc(callRef, record);
    return { ok: true, call: record };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to log call.' };
  }
}

export async function updateCallFs(callId, updates = {}) {
  try {
    await updateDoc(doc(db, 'calls', callId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to update call record.' };
  }
}

export async function deleteCallFs(callId) {
  try {
    await deleteDoc(doc(db, 'calls', callId));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to delete call record.' };
  }
}

export async function updateWhatsAppMessageFs(msgId, updates = {}) {
  try {
    await updateDoc(doc(db, 'whatsappMessages', msgId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to update WhatsApp message.' };
  }
}

// ============================================================================
// CLINIC SETTINGS & STAFF MANAGEMENT API (Doctor / Admin only)
// ============================================================================

export async function updateClinicSettingsFs(updates = {}) {
  try {
    await setDoc(
      doc(db, 'settings', 'clinic'),
      {
        ...updates,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to save clinic settings.' };
  }
}

export async function callManageStaffApi(action, payload = {}) {
  if (!auth?.currentUser) {
    return { ok: false, error: 'You must be signed in as Doctor / Admin.' };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch('/api/manage-staff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ action, ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error || `Request failed (${res.status}).`,
      };
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Unable to reach staff management endpoint.',
    };
  }
}

// ============================================================================
// META WHATSAPP CLOUD API (2-Way Replies, Confirmations, Media Proxy & Status)
// ============================================================================

export async function sendWhatsAppApi(payload = {}) {
  if (!auth?.currentUser) {
    return { ok: false, error: 'You must be signed in to send WhatsApp messages.' };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch('/api/whatsapp-send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        code: data?.code || 'WHATSAPP_SEND_FAILED',
        error: data?.error || `WhatsApp request failed (${res.status}).`,
      };
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Unable to reach WhatsApp send endpoint.',
    };
  }
}

export async function fetchWhatsAppMediaObjectUrl(mediaId) {
  if (!auth?.currentUser) {
    return { ok: false, error: 'Sign in required to load attachment.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(
      `/api/whatsapp-media?mediaId=${encodeURIComponent(mediaId)}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      return {
        ok: false,
        error: errJson?.error || `Could not load attachment (${res.status}).`,
      };
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    return { ok: true, url: objectUrl, mimeType: blob.type };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Failed to load media attachment.',
    };
  }
}
