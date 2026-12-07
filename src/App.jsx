import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { CallManagement } from './pages/CallManagement';
import { WhatsAppEnquiries } from './pages/WhatsAppEnquiries';
import { Patients } from './pages/Patients';
import { Appointments } from './pages/Appointments';
import { CalendarPage } from './pages/CalendarPage';
import { Reports } from './pages/Reports';
import { SettingsPage } from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calls" element={<CallManagement />} />
          <Route path="/whatsapp" element={<WhatsAppEnquiries />} />
          <Route path="/patients" element={<Patients />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
