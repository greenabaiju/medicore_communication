import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getStoredUser, getRoleDashboardPath } from '../utils/auth';

export function ProtectedRoute({ allowedRoles }) {
  const user = getStoredUser();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}
