import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { getStoredUser, getRoleDashboardPath } from './utils/auth';
import { Dashboard } from './pages/Dashboard';
import { CallManagement } from './pages/CallManagement';
import { WhatsAppEnquiries } from './pages/WhatsAppEnquiries';
import { Patients } from './pages/Patients';
import { Appointments } from './pages/Appointments';
import { CalendarPage } from './pages/CalendarPage';
import { Reports } from './pages/Reports';
import { SettingsPage } from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';

function RoleDashboardRedirect() {
  const user = getStoredUser();
  return <Navigate to={getRoleDashboardPath(user?.role)} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default Login Page */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<Navigate to="/" replace />} />

        {/* Protected Dashboard & CRM Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<RoleDashboardRedirect />} />

            {/* Doctor-only routes */}
            <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
              <Route path="/doctor/dashboard" element={<Dashboard />} />
            </Route>

            {/* Receptionist-only routes */}
            <Route element={<ProtectedRoute allowedRoles={['receptionist']} />}>
              <Route path="/receptionist/dashboard" element={<Dashboard />} />
              <Route path="/calls" element={<CallManagement />} />
              <Route path="/whatsapp" element={<WhatsAppEnquiries />} />
            </Route>

            {/* Shared authenticated routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['doctor', 'receptionist']} />
              }
            >
              <Route path="/patients" element={<Patients />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
