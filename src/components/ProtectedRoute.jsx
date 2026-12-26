import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getRoleDashboardPath } from '../utils/auth';
import { useCrm } from '../firebase/useCrm';

export function ProtectedRoute({ allowedRoles }) {
  const { user, authLoading } = useCrm();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F1FAF9] flex flex-col items-center justify-center gap-3 text-[#075B5B]">
        <div className="h-9 w-9 rounded-full border-[3px] border-[#BCE3E1] border-t-[#159A9A] animate-spin" />
        <p className="text-xs font-medium tracking-wide text-[#5E7C82]">
          Connecting to clinic portal...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}
