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

  // Look up current DOC001 email from loginDirectory (handles custom updated email too)
  let adminEmail = 'babu.doc@medicore.com';
  const dirSnap = await db.collection('loginDirectory').doc('DOC001').get();
  if (dirSnap.exists && dirSnap.data()?.email) {
    adminEmail = String(dirSnap.data().email).trim().toLowerCase();
  }

  const user = await auth.getUserByEmail(adminEmail);
  await auth.updateUser(user.uid, { password: newPassword, disabled: false });
  await auth.revokeRefreshTokens(user.uid);

  console.log(`Password reset successfully for DOC001 (${adminEmail})!`);
}

main().catch((err) => {
  console.error('Failed to reset password:', err?.message || err);
  process.exit(1);
});
