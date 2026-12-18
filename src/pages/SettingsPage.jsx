import React, { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Clock,
  Check,
  Pencil,
  KeyRound,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import {
  getStoredUser,
  updateStoredUser,
  formatRoleLabel,
  USER_UPDATE_EVENT,
} from '../utils/auth';
import {
  mutateStore,
  resetDoctorAdminPassword,
  notifyHospitalPrefsUpdated,
  HOSPITAL_PREFS_KEY,
  PREFS_UPDATE_EVENT,
  isValidEmail,
  isValidPhone,
} from '../data/dummyStore';
import { Modal } from '../components/ui/Modal';

const PREFS_KEY = HOSPITAL_PREFS_KEY;

const DEFAULT_CLINIC_NAME = "Dr. Babu's Chest & Skin — Allergy Specialty Clinic";

function loadHospitalPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.hospitalName === 'MediCore General Hospital') {
        const migrated = { ...parsed, hospitalName: DEFAULT_CLINIC_NAME };
        localStorage.setItem(PREFS_KEY, JSON.stringify(migrated));
        return migrated;
      }
      return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return {
    hospitalName: DEFAULT_CLINIC_NAME,
    receptionNumber: '+91 98470 10100',
    frontDeskEmail: 'frontdesk@drbabuclinic.in',
    outpatientHours: '08:30 AM – 06:30 PM (Mon – Sat)',
  };
}

export function SettingsPage() {
  const user = getStoredUser();
  const role = user?.role || 'receptionist';
  const isAdminPanel = role === 'admin' || role === 'doctor';

  const [prefs, setPrefs] = useState(loadHospitalPrefs);
  const [isEditingHospital, setIsEditingHospital] = useState(false);
  const [hospitalMessage, setHospitalMessage] = useState('');
  const [hospitalError, setHospitalError] = useState('');
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    department: user?.department || user?.shift || '',
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  // Forgot Password (Admin / Doctor Panel) Modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');
  const [forgotConfirmPwd, setForgotConfirmPwd] = useState('');
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Live sync hospital preferences & signed-in profile across tabs
  useEffect(() => {
    const syncPrefs = () => {
      if (!isEditingHospital) {
        setPrefs(loadHospitalPrefs());
      }
    };
    const syncUser = () => {
      if (!isEditingProfile) {
        const latest = getStoredUser();
        if (latest) {
          setProfile({
            name: latest.name || '',
            email: latest.email || '',
            phone: latest.phone || '',
            department: latest.department || latest.shift || '',
          });
        }
      }
    };
    window.addEventListener(PREFS_UPDATE_EVENT, syncPrefs);
    window.addEventListener(USER_UPDATE_EVENT, syncUser);
    return () => {
      window.removeEventListener(PREFS_UPDATE_EVENT, syncPrefs);
      window.removeEventListener(USER_UPDATE_EVENT, syncUser);
    };
  }, [isEditingHospital, isEditingProfile]);

  const handleSaveHospitalInfo = () => {
    setHospitalError('');
    setHospitalMessage('');
    if (!prefs.hospitalName.trim()) {
      setHospitalError('Hospital name cannot be empty.');
      return;
    }
    if (prefs.receptionNumber.trim() && !isValidPhone(prefs.receptionNumber)) {
      setHospitalError('Please enter a valid main reception phone number (7–15 digits).');
      return;
    }
    if (prefs.frontDeskEmail.trim() && !isValidEmail(prefs.frontDeskEmail)) {
      setHospitalError('Please enter a valid front desk email address.');
      return;
    }
    const nextPrefs = {
      hospitalName: prefs.hospitalName.trim(),
      receptionNumber: prefs.receptionNumber.trim(),
      frontDeskEmail: prefs.frontDeskEmail.trim(),
      outpatientHours: prefs.outpatientHours.trim(),
    };
    localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
    notifyHospitalPrefsUpdated();
    setPrefs(nextPrefs);
    setIsEditingHospital(false);
    setHospitalMessage('Hospital information updated.');
  };

  const handleCancelHospitalEdit = () => {
    setPrefs(loadHospitalPrefs());
    setHospitalError('');
    setHospitalMessage('');
    setIsEditingHospital(false);
  };

  const handleSaveProfile = () => {
    setProfileError('');
    setProfileMessage('');
    const trimmedName = profile.name.trim();
    const trimmedEmail = profile.email.trim();
    const trimmedPhone = profile.phone.trim();
    const trimmedDept = profile.department.trim();

    if (!trimmedName) {
      setProfileError('Full name cannot be empty.');
      return;
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setProfileError('Please enter a valid work email address.');
      return;
    }
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setProfileError('Please enter a valid phone number (7–15 digits).');
      return;
    }

    const updatedUser = {
      name: trimmedName,
      email: trimmedEmail || user?.email || '',
      phone: trimmedPhone,
      department: trimmedDept,
      ...(role === 'receptionist' ? { shift: trimmedDept } : {}),
    };
    updateStoredUser(updatedUser);

    if ((role === 'doctor' || role === 'admin') && user?.id) {
      mutateStore((current) => ({
        ...current,
        doctors: (current.doctors || []).map((d) =>
          d._id === user.id
            ? {
                ...d,
                name: trimmedName,
                email: updatedUser.email,
                phone: trimmedPhone || d.phone,
                department: trimmedDept || d.department,
              }
            : d
        ),
        staffAccounts: (current.staffAccounts || []).map((acc) =>
          acc.id === user.id
            ? {
                ...acc,
                name: trimmedName,
                email: updatedUser.email,
                phone: trimmedPhone || acc.phone,
                department: trimmedDept || acc.department,
              }
            : acc
        ),
        appointments: (current.appointments || []).map((a) =>
          (a.doctorId?._id || a.doctorId) === user.id && typeof a.doctorId === 'object'
            ? {
                ...a,
                doctorId: {
                  ...a.doctorId,
                  name: trimmedName,
                  email: updatedUser.email,
                  phone: trimmedPhone || a.doctorId.phone,
                  department: trimmedDept || a.doctorId.department,
                },
              }
            : a
        ),
      }));
    } else if (role === 'receptionist' && user?.id) {
      mutateStore((current) => ({
        ...current,
        receptionists: (current.receptionists || []).map((r) =>
          r._id === user.id
            ? {
                ...r,
                name: trimmedName,
                email: updatedUser.email,
                phone: trimmedPhone || r.phone,
                shift: trimmedDept || r.shift,
              }
            : r
        ),
        staffAccounts: (current.staffAccounts || []).map((acc) =>
          acc.id === user.id
            ? {
                ...acc,
                name: trimmedName,
                email: updatedUser.email,
                phone: trimmedPhone || acc.phone,
                shift: trimmedDept || acc.shift,
              }
            : acc
        ),
      }));
    }

    setProfile({
      name: trimmedName,
      email: updatedUser.email,
      phone: trimmedPhone,
      department: trimmedDept,
    });
    setIsEditingProfile(false);
    setProfileMessage(`${formatRoleLabel(role)} account details updated.`);
  };

  const handleCancelProfileEdit = () => {
    const latestUser = getStoredUser();
    setProfile({
      name: latestUser?.name || '',
      email: latestUser?.email || '',
      phone: latestUser?.phone || '',
      department: latestUser?.department || latestUser?.shift || '',
    });
    setProfileError('');
    setProfileMessage('');
    setIsEditingProfile(false);
  };

  const openForgotPasswordModal = () => {
    setForgotIdentifier(profile.email || user?.email || user?.employeeId || '');
    setForgotNewPwd('');
    setForgotConfirmPwd('');
    setShowForgotPwd(false);
    setForgotError('');
    setForgotOpen(true);
  };

  const handleResetForgotPassword = (e) => {
    e.preventDefault();
    setForgotError('');

    if (forgotNewPwd.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPwd !== forgotConfirmPwd) {
      setForgotError('New password and Confirm Password do not match.');
      return;
    }

    const result = resetDoctorAdminPassword(forgotIdentifier, forgotNewPwd);
    if (!result.ok) {
      setForgotError(result.error);
      return;
    }

    setForgotOpen(false);
    setProfileError('');
    setProfileMessage(
      `Password reset successfully for ${result.account.name} (${result.account.employeeId}). Use your new password the next time you sign in.`
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
          Settings
        </h1>
        <p className="text-sm text-[#62777D] mt-0.5">
          Manage hospital front-desk preferences and {formatRoleLabel(role).toLowerCase()} account details.
        </p>
      </div>

      <div className="space-y-5">
        {/* Hospital Information */}
        <section className="hospital-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#17343D]">Hospital Information</h2>
                <p className="text-xs text-[#62777D]">Displayed across patient communications</p>
              </div>
            </div>
            {!isEditingHospital ? (
              <button
                type="button"
                onClick={() => {
                  setHospitalError('');
                  setHospitalMessage('');
                  setIsEditingHospital(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCancelHospitalEdit}
                  className="px-3 py-1.5 rounded-xl border border-[#DCEDEC] bg-white hover:bg-[#F1FAF9] text-xs font-medium text-[#62777D] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveHospitalInfo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Hospital Name
              </label>
              <input
                type="text"
                disabled={!isEditingHospital}
                value={prefs.hospitalName}
                onChange={(e) => setPrefs({ ...prefs, hospitalName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Main Reception Number
              </label>
              <input
                type="text"
                disabled={!isEditingHospital}
                value={prefs.receptionNumber}
                onChange={(e) => setPrefs({ ...prefs, receptionNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Front Desk Email
              </label>
              <input
                type="email"
                disabled={!isEditingHospital}
                value={prefs.frontDeskEmail}
                onChange={(e) => setPrefs({ ...prefs, frontDeskEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Outpatient Hours
              </label>
              <div className="relative">
                <Clock className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  disabled={!isEditingHospital}
                  value={prefs.outpatientHours}
                  onChange={(e) => setPrefs({ ...prefs, outpatientHours: e.target.value })}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {hospitalError && (
            <div className="px-3.5 py-2 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs font-medium text-[#A83838] flex items-center justify-between gap-2">
              <span>{hospitalError}</span>
              <button
                type="button"
                onClick={() => setHospitalError('')}
                aria-label="Dismiss error"
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {!hospitalError && hospitalMessage && (
            <div className="px-3.5 py-2 rounded-xl bg-[#E5F5EE] border border-[#C2E6D6] text-xs font-medium text-[#116445] flex items-center justify-between gap-2">
              <span>{hospitalMessage}</span>
              <button
                type="button"
                onClick={() => setHospitalMessage('')}
                aria-label="Dismiss message"
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>

        {/* Signed-in Account Profile */}
        <section className="hospital-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#17343D]">
                  {formatRoleLabel(role)} Account
                </h2>
                <p className="text-xs text-[#62777D]">
                  Role: {formatRoleLabel(role)}
                  {user?.employeeId ? ` • ID: ${user.employeeId}` : ''}
                </p>
              </div>
            </div>
            {!isEditingProfile ? (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {isAdminPanel && (
                  <button
                    type="button"
                    onClick={openForgotPasswordModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DDF3F2] hover:bg-[#159A9A] border border-[#159A9A]/60 text-xs font-semibold text-[#075B5B] hover:text-white transition-all cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset Password
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileError('');
                    setProfileMessage('');
                    setIsEditingProfile(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCancelProfileEdit}
                  className="px-3 py-1.5 rounded-xl border border-[#DCEDEC] bg-white hover:bg-[#F1FAF9] text-xs font-medium text-[#62777D] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                disabled={!isEditingProfile}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                value={profile.email}
                disabled={!isEditingProfile}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Phone
              </label>
              <input
                type="text"
                value={profile.phone}
                disabled={!isEditingProfile}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1.5">
                Department / Shift
              </label>
              <input
                type="text"
                value={profile.department}
                disabled={!isEditingProfile}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2] disabled:bg-[#F1FAF9] disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {profileError && (
            <div className="px-3.5 py-2 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs font-medium text-[#A83838] flex items-center justify-between gap-2">
              <span>{profileError}</span>
              <button
                type="button"
                onClick={() => setProfileError('')}
                aria-label="Dismiss error"
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {!profileError && profileMessage && (
            <div className="px-3.5 py-2 rounded-xl bg-[#E5F5EE] border border-[#C2E6D6] text-xs font-medium text-[#116445] flex items-center justify-between gap-2">
              <span>{profileMessage}</span>
              <button
                type="button"
                onClick={() => setProfileMessage('')}
                aria-label="Dismiss message"
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Admin / Doctor Reset Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="Enter your registered email or Employee ID and set a new login password."
      >
        <form onSubmit={handleResetForgotPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Registered Email or Employee ID *
            </label>
            <input
              type="text"
              required
              value={forgotIdentifier}
              onChange={(e) => setForgotIdentifier(e.target.value)}
              placeholder="babu.doc@medicore.com or DOC001"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              New Password *
            </label>
            <div className="relative">
              <input
                type={showForgotPwd ? 'text' : 'password'}
                required
                value={forgotNewPwd}
                onChange={(e) => setForgotNewPwd(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
              <button
                type="button"
                onClick={() => setShowForgotPwd((v) => !v)}
                aria-label={showForgotPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#62777D] hover:text-[#075B5B] cursor-pointer"
              >
                {showForgotPwd ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Confirm New Password *
            </label>
            <input
              type={showForgotPwd ? 'text' : 'password'}
              required
              value={forgotConfirmPwd}
              onChange={(e) => setForgotConfirmPwd(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
            />
          </div>

          {forgotError && (
            <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl font-medium">
              {forgotError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Reset Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
