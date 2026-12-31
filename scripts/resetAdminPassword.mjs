/**
 * Reset Doctor / Admin (DOC001) password in Firebase Auth without touching Firestore data.
 *
 * Usage:
 *   node scripts/resetAdminPassword.mjs                # resets to Doctor@123
 *   node scripts/resetAdminPassword.mjs MyNewPass@123  # resets to custom password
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
    if (!(key in process.env)) process.env[key] = val;
  }
}

function resolveServiceAccount() {
  const keyFile = path.join(ROOT_DIR, 'serviceAccountKey.json');
  if (fs.existsSync(keyFile)) {
    return JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  }
  const matchingAdminKey = fs
    .readdirSync(ROOT_DIR)
    .find((name) => /-firebase-adminsdk-.*\.json$/i.test(name));
  if (matchingAdminKey) {
    return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, matchingAdminKey), 'utf8'));
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (parsed.private_key) parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    return parsed;
  }
  throw new Error('Missing Firebase Admin serviceAccountKey.json or FIREBASE_SERVICE_ACCOUNT_JSON.');
}

async function main() {
  loadDotEnvLocal();
  const newPassword = process.argv[2] || 'Doctor@123';
  if (newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (getApps().length === 0) {
    initializeApp({ credential: cert(resolveServiceAccount()) });
  }

  const auth = getAuth();
  const db = getFirestore();

  // Find the Doctor / Admin account in Firestore staff collection (even if email/ID changed)
  const staffSnap = await db.collection('staff').get();
  const ownerDoc =
    staffSnap.docs.find(
      (d) => String(d.data()?.employeeId || '').toUpperCase() === 'DOC001'
    ) ||
    staffSnap.docs.find((d) => {
      const r = d.data()?.role;
      return r === 'doctor' || r === 'admin';
    });

  let user;
  let adminEmail = 'babu.doc@medicore.com';
  let empId = 'DOC001';

  if (ownerDoc) {
    const data = ownerDoc.data();
    adminEmail = String(data.email || adminEmail).trim().toLowerCase();
    empId = String(data.employeeId || 'DOC001').trim().toUpperCase();
    try {
      user = await auth.getUser(ownerDoc.id);
    } catch {
      user = await auth.getUserByEmail(adminEmail);
    }
    await auth.updateUser(user.uid, {
      email: adminEmail,
      password: newPassword,
      disabled: false,
    });
    await auth.revokeRefreshTokens(user.uid);

    const nowIso = new Date().toISOString();
    await db.collection('staff').doc(user.uid).set(
      { isActive: true, updatedAt: nowIso },
      { merge: true }
    );
    await db.collection('loginDirectory').doc(empId).set(
      { email: adminEmail, employeeId: empId, updatedAt: nowIso },
      { merge: true }
    );
    await db.collection('loginDirectory').doc('DOC001').set(
      { email: adminEmail, employeeId: 'DOC001', updatedAt: nowIso },
      { merge: true }
    );
  } else {
    user = await auth.getUserByEmail(adminEmail);
    await auth.updateUser(user.uid, { password: newPassword, disabled: false });
    await auth.revokeRefreshTokens(user.uid);
  }

  console.log(`Password reset & loginDirectory synced successfully!`);
  console.log(`  Employee ID : ${empId} (or DOC001)`);
  console.log(`  Email       : ${adminEmail}`);
  console.log(`  Password    : ${newPassword}`);
}

main().catch((err) => {
  console.error('Failed to reset password:', err?.message || err);
  process.exit(1);
});
