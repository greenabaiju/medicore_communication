const VALID_ROLES = ['doctor', 'receptionist'];

export function getStoredUser() {
  try {
    const rawUser = localStorage.getItem('user');
    if (!rawUser) return null;

    const parsed = JSON.parse(rawUser);
    if (
      parsed &&
      typeof parsed.employeeId === 'string' &&
      parsed.employeeId.trim() !== '' &&
      VALID_ROLES.includes(parsed.role)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getRoleDashboardPath(role) {
  if (role === 'doctor') return '/doctor/dashboard';
  if (role === 'receptionist') return '/receptionist/dashboard';
  return '/';
}
