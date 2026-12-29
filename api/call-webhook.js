import crypto from 'node:crypto';
import {
  applyCors,
  findActivePatientByPhone,
  formatPhoneDisplay,
  getAdminDb,
  last10Digits,
  normalizePhoneDigits,
  readRequestJson,
  sendJson,
} from './_firebaseAdmin.js';

function secretsMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided), 'utf8');
  const b = Buffer.from(String(expected), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function normalizeCallType(rawType = '') {
  const val = String(rawType || '').trim().toLowerCase();
  if (
    val === 'outgoing' ||
    val === 'outbound' ||
    val === 'outbound-api' ||
    val === 'outbound-dial'
  ) {
    return 'Outgoing';
  }
  return 'Incoming';
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'POST, OPTIONS')) return;

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  const expectedSecret = String(process.env.CALL_WEBHOOK_SECRET || '').trim();
  if (!expectedSecret) {
    return sendJson(res, 500, {
      ok: false,
      error: 'CALL_WEBHOOK_SECRET is not configured on the server.',
    });
  }

  const providedSecret = String(req.headers?.['x-webhook-secret'] || '').trim();

  if (!secretsMatch(providedSecret, expectedSecret)) {
    return sendJson(res, 401, { ok: false, error: 'Invalid webhook secret.' });
  }

  let body;
  try {
    body = await readRequestJson(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
  }

  const rawPhone =
    body.callerPhone ||
    body.phone ||
    body.From ||
    body.CallFrom ||
    body.caller ||
    '';
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits || digits.length < 7) {
    return sendJson(res, 400, {
      ok: false,
      error: 'Valid callerPhone is required.',
    });
  }

  const callType = normalizeCallType(
    body.callType || body.direction || body.Direction || body.type
  );
  const rawDateStr = String(body.callDateTime || '').trim();
  const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDateStr);
  const normalizedDateStr = rawDateStr
    ? hasExplicitTz
      ? rawDateStr
      : `${rawDateStr.replace(' ', 'T')}+05:30`
    : '';
  const parsedDate = normalizedDateStr ? new Date(normalizedDateStr) : new Date();
  const callDateObj = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const callDateTime = callDateObj.toISOString();
  const minuteBucket = callDateTime.slice(0, 16).replace(/[:\-T]/g, '');
  const phoneLast10 = last10Digits(digits);
  const dedupId = `call_${phoneLast10}_${callType.toLowerCase()}_${minuteBucket}`;

  try {
    const db = getAdminDb();
    const docRef = db.collection('calls').doc(dedupId);

    const matchedPatient = await findActivePatientByPhone(db, digits);
    const formattedPhone = matchedPatient?.phone || formatPhoneDisplay(rawPhone);
    const providedName = String(
      body.callerName || body.name || body.CallerName || ''
    ).trim();
    const callerName =
      matchedPatient?.name ||
      (providedName && providedName !== '[call_name]' ? providedName : '') ||
      'Unknown Caller';

    const callRecord = {
      _id: dedupId,
      patientUid: matchedPatient ? matchedPatient._id : null,
      patientId: matchedPatient
        ? {
            _id: matchedPatient._id,
            patientCode: matchedPatient.patientCode || '',
            name: matchedPatient.name,
            phone: matchedPatient.phone,
            email: matchedPatient.email || '',
          }
        : null,
      callerName,
      callerPhone: formattedPhone,
      phoneLast10,
      callType,
      callDateTime,
      appointmentGiven: false,
      appointmentNumber: null,
      notes: String(body.notes || '').trim(),
      assignedTo: body.assignedTo || null,
      source: String(body.source || 'MacroDroid Auto-Log').trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      await docRef.create(callRecord);
    } catch (createErr) {
      if (
        createErr?.code === 6 ||
        String(createErr?.message || '').toLowerCase().includes('already exists')
      ) {
        return sendJson(res, 200, {
          ok: true,
          duplicate: true,
          callId: dedupId,
        });
      }
      throw createErr;
    }

    return sendJson(res, 201, {
      ok: true,
      callId: dedupId,
      matchedPatient: Boolean(matchedPatient),
    });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Failed to save call log.',
    });
  }
}
