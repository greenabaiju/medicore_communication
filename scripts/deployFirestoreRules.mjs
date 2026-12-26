/**
 * Publishes Hospital_FE/firestore.rules to Firebase Cloud Firestore
 * using the official firebase-admin Security Rules SDK.
 *
 * Usage: node scripts/deployFirestoreRules.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function resolveServiceAccount() {
  const keyFile = path.join(ROOT_DIR, 'serviceAccountKey.json');
  if (fs.existsSync(keyFile)) {
    return JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  }
  const matchingAdminKey = fs
    .readdirSync(ROOT_DIR)
    .find((name) => /-firebase-adminsdk-.*\.json$/i.test(name));
  if (matchingAdminKey) {
    return JSON.parse(
      fs.readFileSync(path.join(ROOT_DIR, matchingAdminKey), 'utf8')
    );
  }
  throw new Error('Missing serviceAccountKey.json in Hospital_FE.');
}

async function main() {
  const serviceAccount = resolveServiceAccount();
  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
  }

  const rulesSource = fs.readFileSync(
    path.join(ROOT_DIR, 'firestore.rules'),
    'utf8'
  );
  const ruleset =
    await getSecurityRules().releaseFirestoreRulesetFromSource(rulesSource);
  console.log('Published firestore.rules successfully! Ruleset:', ruleset.name);
}

main().catch((err) => {
  console.error('Failed to publish firestore.rules:', err?.message || err);
  process.exit(1);
});
