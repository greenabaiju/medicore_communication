const VALID_ROLES = ['admin', 'doctor', 'receptionist'];
const USER_STORAGE_KEY = 'user';
export const USER_UPDATE_EVENT = 'medicore-user-updated';

const LEGACY_DEMO_USER_MAP = {
  'Dr. Elena Carter': {
    name: 'Dr. Babu',
    phone: '+91 98470 20301',
  },
  'Dr. Kavitha Suresh': {
    name: 'Dr. Babu',
    phone: '+91 98470 20301',
  },
  'Dr. Priya Nair': {
    name: 'Dr. Babu',
  },
  'Sarah Jenkins': {
    name: 'Meera Krishnan',
    email: 'meera.rec@medicore.com',
    phone: '+91 98470 10210',
  },
};

export function getStoredUser() {
  try {
    // Use per-tab sessionStorage so different tabs can sign in as different users
    // (e.g. Receptionist 1, Receptionist 2, Doctor/Admin) while sharing live CRM data.
    let rawUser = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!rawUser) {
      // One-time migration if a user was already signed in via legacy localStorage
      const legacyRaw = localStorage.getItem(USER_STORAGE_KEY);
      if (legacyRaw) {
        sessionStorage.setItem(USER_STORAGE_KEY, legacyRaw);
        localStorage.removeItem(USER_STORAGE_KEY);
        rawUser = legacyRaw;
      }
    }
    if (!rawUser) return null;

    const parsed = JSON.parse(rawUser);
    if (
      parsed &&
      VALID_ROLES.includes(parsed.role) &&
      (typeof parsed.id === 'string' ||
        typeof parsed._id === 'string' ||
        typeof parsed.employeeId === 'string')
    ) {
      const trimmedName = String(parsed.name || '').trim();
      const legacyFix =
        LEGACY_DEMO_USER_MAP[trimmedName] ||
        (/priya\s*nair/i.test(trimmedName) ? { name: 'Dr. Babu' } : null);
      const phoneFix =
        parsed.phone === '+1 (555) 200-3101'
          ? '+91 98470 20301'
          : parsed.phone === '+1 (555) 100-4200'
            ? '+91 98470 10100'
            : parsed.phone === '+1 (555) 100-4210'
              ? '+91 98470 10210'
              : parsed.phone;
      const emailFix =
        String(parsed.email || '').toLowerCase() === 'priya.doc@medicore.com'
          ? 'babu.doc@medicore.com'
          : parsed.email;
      const normalized = {
        ...parsed,
        ...(legacyFix || {}),
        email: legacyFix?.email ? legacyFix.email : emailFix,
        phone: legacyFix?.phone ? legacyFix.phone : phoneFix,
        id: parsed.id || parsed._id || parsed.employeeId,
      };
      if (legacyFix || phoneFix !== parsed.phone || emailFix !== parsed.email) {
        try {
          sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // Ignore storage issues
        }
      }
      return normalized;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(user) {
  const normalized = {
    id: user.id || user._id || user.employeeId || `USR-${Date.now()}`,
    name: user.name || '',
    email: user.email || '',
    employeeId: user.employeeId || '',
    role: user.role,
    department: user.department || '',
    specialization: user.specialization || '',
    shift: user.shift || '',
    phone: user.phone || '',
  };
  sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalized));
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
  window.dispatchEvent(new CustomEvent(USER_UPDATE_EVENT));
  return normalized;
}

export function updateStoredUser(partial) {
  const current = getStoredUser();
  if (!current) return null;
  const updated = { ...current, ...partial };
  sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent(USER_UPDATE_EVENT));
  return updated;
}

export function syncSessionWithStaffAccounts(staffAccounts = []) {
  const current = getStoredUser();
  if (!current || !Array.isArray(staffAccounts) || staffAccounts.length === 0) {
    return { status: 'unchanged', user: current };
  }

  const matched = staffAccounts.find(
    (acc) =>
      (current.id && acc.id === current.id) ||
      (current.employeeId &&
        String(acc.employeeId || '').toUpperCase() ===
          String(current.employeeId || '').toUpperCase())
  );

  if (!matched || matched.isActive === false) {
    clearAuthSession();
    return { status: 'revoked', user: null };
  }

  const changed =
    matched.name !== current.name ||
    matched.email !== current.email ||
    (matched.employeeId || '') !== (current.employeeId || '') ||
    (matched.phone || '') !== (current.phone || '') ||
    (matched.department || '') !== (current.department || '') ||
    (matched.shift || '') !== (current.shift || '') ||
    (matched.specialization || '') !== (current.specialization || '');

  if (changed) {
    const updated = updateStoredUser({
      name: matched.name,
      email: matched.email,
      employeeId: matched.employeeId || '',
      phone: matched.phone || '',
      department: matched.department || '',
      shift: matched.shift || '',
      specialization: matched.specialization || '',
    });
    return { status: 'updated', user: updated };
  }

  return { status: 'unchanged', user: current };
}

export function clearAuthSession() {
  sessionStorage.removeItem(USER_STORAGE_KEY);
  sessionStorage.removeItem('token');
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem('token');
  } catch {
    // Ignore storage issues
  }
}

export function getRoleDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'doctor') return '/doctor/dashboard';
  if (role === 'receptionist') return '/receptionist/dashboard';
  return '/';
}

export function getUserInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRoleLabel(role = '') {
  if (role === 'admin' || role === 'doctor') return 'Doctor / Admin';
  if (role === 'receptionist') return 'Receptionist';
  return 'Staff';
}
