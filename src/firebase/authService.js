import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './config';

function mapAuthError(err) {
  const code = err?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return 'Invalid Employee ID, Email, or Password.';
  }
  if (code === 'auth/user-disabled') {
    return 'This account is currently deactivated. Please contact Dr. Babu.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many login attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export async function resolveEmailFromIdentifier(identifier) {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) return null;

  const upperKey = trimmed.toUpperCase();
  const isEmailInput = trimmed.includes('@');

  // Check loginDirectory for Employee IDs (DOC001, ADM001, REC001...) and owner alias admin@medicore.com
  if (!isEmailInput || trimmed.toLowerCase() === 'admin@medicore.com') {
    if (!db) return isEmailInput ? trimmed.toLowerCase() : null;
    try {
      const lookupSnap = await getDoc(doc(db, 'loginDirectory', upperKey));
      if (lookupSnap.exists() && lookupSnap.data()?.email) {
        return String(lookupSnap.data().email).trim().toLowerCase();
      }
    } catch {
      // Fall through if lookup fails
    }
    return isEmailInput ? trimmed.toLowerCase() : null;
  }

  return trimmed.toLowerCase();
}

export async function signInWithIdOrEmail(identifier, password) {
  if (!isFirebaseConfigured || !auth || !db) {
    return {
      ok: false,
      error: 'Firebase is not configured yet. Please check your environment settings.',
    };
  }

  const email = await resolveEmailFromIdentifier(identifier);
  if (!email) {
    return { ok: false, error: 'Invalid Employee ID, Email, or Password.' };
  }

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      String(password || '')
    );
    const staffSnap = await getDoc(doc(db, 'staff', credential.user.uid));
    if (!staffSnap.exists()) {
      await signOut(auth);
      return {
        ok: false,
        error: 'No clinic staff profile is linked to this account.',
      };
    }

    const staff = staffSnap.data();
    if (staff.isActive === false) {
      await signOut(auth);
      return {
        ok: false,
        error: 'This account is currently deactivated. Please contact Dr. Babu.',
      };
    }

    return {
      ok: true,
      user: {
        id: staffSnap.id,
        uid: staffSnap.id,
        ...staff,
      },
    };
  } catch (err) {
    return { ok: false, error: mapAuthError(err) };
  }
}

export async function sendForgotPasswordEmail(identifier) {
  if (!isFirebaseConfigured || !auth) {
    return { ok: false, error: 'Firebase Authentication is not configured.' };
  }

  const email = await resolveEmailFromIdentifier(identifier);
  if (!email) {
    return {
      ok: false,
      error: 'No clinic account was found for that Employee ID or email address.',
    };
  }

  try {
    await sendPasswordResetEmail(auth, email);
    return {
      ok: true,
      email,
      message: `Password reset link sent to ${email}. Please check your inbox and spam folder.`,
    };
  } catch (err) {
    return { ok: false, error: mapAuthError(err) };
  }
}

export async function changeOwnPassword(currentPassword, newPassword) {
  if (!auth?.currentUser || !auth.currentUser.email) {
    return { ok: false, error: 'You must be signed in to change your password.' };
  }
  if (!newPassword || newPassword.length < 6) {
    return {
      ok: false,
      error: 'New password must be at least 6 characters long.',
    };
  }

  try {
    const cred = EmailAuthProvider.credential(
      auth.currentUser.email,
      String(currentPassword || '')
    );
    await reauthenticateWithCredential(auth.currentUser, cred);
    await updatePassword(auth.currentUser, String(newPassword));
    return { ok: true, message: 'Password updated successfully.' };
  } catch (err) {
    const code = err?.code || '';
    if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    return { ok: false, error: mapAuthError(err) };
  }
}

export async function signOutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeStaffSession(onChange) {
  if (!isFirebaseConfigured || !auth || !db) {
    onChange({ loading: false, user: null, error: null });
    return () => {};
  }

  let unsubStaffDoc = null;

  const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
    if (unsubStaffDoc) {
      unsubStaffDoc();
      unsubStaffDoc = null;
    }

    if (!firebaseUser) {
      onChange({ loading: false, user: null, error: null });
      return;
    }

    const staffRef = doc(db, 'staff', firebaseUser.uid);
    unsubStaffDoc = onSnapshot(
      staffRef,
      async (snap) => {
        if (!snap.exists()) {
          await signOut(auth);
          onChange({
            loading: false,
            user: null,
            error: 'Staff profile no longer exists.',
          });
          return;
        }
        const data = snap.data();
        if (data.isActive === false) {
          await signOut(auth);
          onChange({
            loading: false,
            user: null,
            error: 'Your account has been deactivated.',
          });
          return;
        }
        onChange({
          loading: false,
          user: {
            id: snap.id,
            uid: snap.id,
            ...data,
          },
          error: null,
        });
      },
      (err) => {
        onChange({
          loading: false,
          user: null,
          error: err?.message || 'Failed to sync staff session.',
        });
      }
    );
  });

  return () => {
    if (unsubStaffDoc) unsubStaffDoc();
    unsubAuth();
  };
}
