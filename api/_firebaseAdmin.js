import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function loadServiceAccountFromEnv() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim()) {
    const parsed = JSON.parse(rawJson);
    if (parsed.private_key && typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return parsed;
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : '';

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey,
    };
  }

  // Local development fallback: check serviceAccountKey.json or *-firebase-adminsdk-*.json
  try {
    const cwd = process.cwd();
    const explicitFile = path.join(cwd, 'serviceAccountKey.json');
    if (fs.existsSync(explicitFile)) {
      return JSON.parse(fs.readFileSync(explicitFile, 'utf8'));
    }
    const autoKey = fs
      .readdirSync(cwd)
      .find((name) => /-firebase-adminsdk-.*\.json$/i.test(name));
    if (autoKey) {
      return JSON.parse(fs.readFileSync(path.join(cwd, autoKey), 'utf8'));
    }
  } catch {
    // Ignore fs errors in serverless environments
  }

  throw new Error(
    'Firebase Admin credentials missing. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.'
  );
}

function ensureAdminApp() {
  if (getApps().length === 0) {
    const credential = cert(loadServiceAccountFromEnv());
    initializeApp({ credential });
  }
}

export function getAdminDb() {
  ensureAdminApp();
  return getFirestore();
}

export async function getAdminServices() {
  ensureAdminApp();
  const { getAuth } = await import('firebase-admin/auth');
  return {
    auth: getAuth(),
    db: getFirestore(),
  };
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function applyCors(req, res, methods = 'POST, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, x-webhook-secret'
  );
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export async function readRequestJson(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export async function readRawBody(req) {
  if (typeof req.rawBody === 'string') return Buffer.from(req.rawBody, 'utf8');
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody;
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length > 0) return Buffer.concat(chunks);
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (req.body && typeof req.body === 'object') {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }
  return Buffer.alloc(0);
}

export async function verifyActiveStaff(req) {
  const header =
    req.headers?.authorization || req.headers?.Authorization || '';
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const err = new Error('Missing Authorization Bearer token.');
    err.status = 401;
    throw err;
  }

  const { auth, db } = await getAdminServices();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(match[1].trim(), true);
  } catch {
    const err = new Error('Invalid or expired session token. Please sign in again.');
    err.status = 401;
    throw err;
  }

  const staffSnap = await db.collection('staff').doc(decoded.uid).get();
  if (!staffSnap.exists) {
    const err = new Error('Staff profile not found.');
    err.status = 403;
    throw err;
  }

  const staff = staffSnap.data();
  if (staff.isActive === false) {
    const err = new Error('Account is deactivated.');
    err.status = 403;
    throw err;
  }

  return {
    uid: decoded.uid,
    staff: { id: staffSnap.id, ...staff },
    auth,
    db,
  };
}

export async function verifyDoctorOrAdmin(req) {
  const caller = await verifyActiveStaff(req);
  if (caller.staff.role !== 'doctor' && caller.staff.role !== 'admin') {
    const err = new Error('Only Doctor / Admin accounts can perform this action.');
    err.status = 403;
    throw err;
  }
  return caller;
}

export function normalizePhoneDigits(phone = '') {
  return String(phone || '').replace(/\D/g, '');
}

export function last10Digits(phone = '') {
  const digits = normalizePhoneDigits(phone);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function formatE164Digits(phone = '') {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function formatPhoneDisplay(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  const digits = normalizePhoneDigits(trimmed);
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export async function findActivePatientByPhone(db, rawPhone) {
  const targetLast10 = last10Digits(rawPhone);
  if (!targetLast10) return null;

  const indexed = await db
    .collection('patients')
    .where('phoneLast10', '==', targetLast10)
    .limit(5)
    .get();

  for (const docSnap of indexed.docs) {
    const data = docSnap.data();
    if (data.isArchived !== true) {
      return { _id: docSnap.id, ...data };
    }
  }

  // Fallback for any legacy patient docs that lack phoneLast10
  const allSnap = await db.collection('patients').limit(500).get();
  for (const docSnap of allSnap.docs) {
    const data = docSnap.data();
    if (data.isArchived === true) continue;
    if (last10Digits(data.phone) === targetLast10) {
      return { _id: docSnap.id, ...data };
    }
  }

  return null;
}
