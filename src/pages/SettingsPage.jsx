import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
  MessageSquare,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { formatRoleLabel } from '../utils/auth';
import { isValidEmail, isValidPhone } from '../data/dummyStore';
import { Modal } from '../components/ui/Modal';
import { useCrm } from '../firebase/useCrm';
import {
  callManageStaffApi,
  sendWhatsAppApi,
  updateClinicSettingsFs,
} from '../firebase/crmActions';
import { changeOwnPassword } from '../firebase/authService';

const DEFAULT_CLINIC_NAME = "Dr. Babu's Chest & Skin — Allergy Specialty Clinic";

export function SettingsPage() {
  const { user, clinicSettings } = useCrm();
  const role = user?.role || 'receptionist';
  const isAdminPanel = role === 'admin' || role === 'doctor';

  const livePrefs = useMemo(
    () => ({
      hospitalName:
        clinicSettings?.hospitalName &&
        clinicSettings.hospitalName !== 'MediCore General Hospital'
          ? clinicSettings.hospitalName
          : DEFAULT_CLINIC_NAME,
      receptionNumber:
        clinicSettings?.receptionNumber ||
        clinicSettings?.contactPhone ||
        '+91 98470 20301',
      frontDeskEmail:
        clinicSettings?.frontDeskEmail ||
        clinicSettings?.contactEmail ||
        'babu.doc@medicore.com',
      outpatientHours:
        clinicSettings?.outpatientHours ||
        clinicSettings?.workingHours ||
        '09:00 AM – 05:00 PM (Mon – Sat)',
    }),
    [clinicSettings]
  );

  const liveProfile = useMemo(
    () => ({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      department: user?.department || user?.shift || '',
    }),
    [user]
  );

  const [prefsDraft, setPrefsDraft] = useState(livePrefs);
  const [isEditingHospital, setIsEditingHospital] = useState(false);
  const [savingHospital, setSavingHospital] = useState(false);
  const [hospitalMessage, setHospitalMessage] = useState('');
  const [hospitalError, setHospitalError] = useState('');

  const [profileDraft, setProfileDraft] = useState(liveProfile);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  // Reset Password Modal state (Firebase Auth reauth + updatePassword)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');
  const [forgotConfirmPwd, setForgotConfirmPwd] = useState('');
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [updatingPwd, setUpdatingPwd] = useState(false);

  // WhatsApp Cloud API Status & Test Card (Doctor / Admin only)
  const [waStatus, setWaStatus] = useState(null);
  const [waStatusLoading, setWaStatusLoading] = useState(false);
  const [waStatusError, setWaStatusError] = useState('');
  const [waTestPhone, setWaTestPhone] = useState('');
  const [waTestSending, setWaTestSending] = useState(false);
  const [waTestFeedback, setWaTestFeedback] = useState(null);

  const loadWaStatus = useCallback(async () => {
    if (!isAdminPanel) return;
    setWaStatusLoading(true);
    setWaStatusError('');
    try {
      const res = await sendWhatsAppApi({ action: 'status' });
      if (!res?.ok) {
        setWaStatusError(res?.error || 'Could not check WhatsApp API status.');
        return;
      }
      setWaStatus(res.status || null);
    } catch (err) {
      setWaStatusError(err?.message || 'Could not reach WhatsApp status API.');
    } finally {
      setWaStatusLoading(false);
    }
  }, [isAdminPanel]);

  useEffect(() => {
    loadWaStatus();
  }, [loadWaStatus]);

  const handleSendWaTest = async (e) => {
    e.preventDefault();
    if (waTestSending) return;
    setWaTestFeedback(null);
    const trimmed = waTestPhone.trim();
    if (!trimmed || !isValidPhone(trimmed)) {
      setWaTestFeedback({
        tone: 'error',
        text: 'Please enter a valid mobile number with country code (e.g. +91 98470 20301).',
      });
      return;
    }
    setWaTestSending(true);
    try {
      const res = await sendWhatsAppApi({ action: 'test', phone: trimmed });
      if (!res?.ok) {
        setWaTestFeedback({
          tone: 'error',
          text: res?.error || 'Failed to send test WhatsApp message.',
        });
        return;
      }
      setWaTestFeedback({
        tone: 'success',
        text: res.message || `Test WhatsApp message sent to ${trimmed}.`,
      });
    } catch (err) {
      setWaTestFeedback({
        tone: 'error',
        text: err?.message || 'Failed to send test WhatsApp message.',
      });
    } finally {
      setWaTestSending(false);
    }
  };

  const prefs = isEditingHospital ? prefsDraft : livePrefs;
  const profile = isEditingProfile ? profileDraft : liveProfile;

  const handleSaveHospitalInfo = async () => {
    setHospitalError('');
    setHospitalMessage('');
    if (!prefsDraft.hospitalName.trim()) {
      setHospitalError('Hospital name cannot be empty.');
      return;
    }
    if (prefsDraft.receptionNumber.trim() && !isValidPhone(prefsDraft.receptionNumber)) {
      setHospitalError('Please enter a valid main reception phone number (7–15 digits).');
      return;
    }
    if (prefsDraft.frontDeskEmail.trim() && !isValidEmail(prefsDraft.frontDeskEmail)) {
      setHospitalError('Please enter a valid front desk email address.');
      return;
    }

    setSavingHospital(true);
    try {
      const nextPrefs = {
        hospitalName: prefsDraft.hospitalName.trim(),
        receptionNumber: prefsDraft.receptionNumber.trim(),
        contactPhone: prefsDraft.receptionNumber.trim(),
        frontDeskEmail: prefsDraft.frontDeskEmail.trim(),
        contactEmail: prefsDraft.frontDeskEmail.trim(),
        outpatientHours: prefsDraft.outpatientHours.trim(),
        workingHours: prefsDraft.outpatientHours.trim(),
      };
      await updateClinicSettingsFs(nextPrefs);
      setIsEditingHospital(false);
      setHospitalMessage('Hospital information saved to Firebase and synced across all devices.');
    } catch (err) {
      setHospitalError(err?.message || 'Failed to save hospital information.');
    } finally {
      setSavingHospital(false);
    }
  };

  const handleCancelHospitalEdit = () => {
    setPrefsDraft(livePrefs);
    setHospitalError('');
    setHospitalMessage('');
    setIsEditingHospital(false);
  };

  const handleSaveProfile = async () => {
    setProfileError('');
    setProfileMessage('');
    const trimmedName = profileDraft.name.trim();
    const trimmedEmail = profileDraft.email.trim().toLowerCase();
    const trimmedPhone = profileDraft.phone.trim();
    const trimmedDept = profileDraft.department.trim();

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

    setSavingProfile(true);
    try {
      const result = await callManageStaffApi('update', {
        uid: user?.uid || user?.id,
        name: trimmedName,
        email: trimmedEmail || user?.email || '',
        phone: trimmedPhone,
        department: trimmedDept,
        ...(role === 'receptionist' ? { shift: trimmedDept } : {}),
      });
      if (!result.ok) {
        setProfileError(result.error || 'Could not update profile details.');
        return;
      }
      setIsEditingProfile(false);
      setProfileMessage(`${formatRoleLabel(role)} account details updated in Firebase.`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelProfileEdit = () => {
    setProfileDraft(liveProfile);
    setProfileError('');
    setProfileMessage('');
    setIsEditingProfile(false);
  };

  const openForgotPasswordModal = () => {
    setCurrentPwd('');
    setForgotNewPwd('');
    setForgotConfirmPwd('');
    setShowForgotPwd(false);
    setForgotError('');
    setForgotOpen(true);
  };

  const handleResetForgotPassword = async (e) => {
    e.preventDefault();
    setForgotError('');

    if (!currentPwd) {
      setForgotError('Please enter your current password.');
      return;
    }
    if (forgotNewPwd.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPwd !== forgotConfirmPwd) {
      setForgotError('New password and Confirm Password do not match.');
      return;
    }

    setUpdatingPwd(true);
    try {
      const result = await changeOwnPassword(currentPwd, forgotNewPwd);
      if (!result.ok) {
        setForgotError(result.error || 'Could not update password.');
        return;
      }

      setForgotOpen(false);
      setProfileError('');
      setProfileMessage(
        'Password updated in Firebase Auth. Use your new password the next time you sign in.'
      );
    } finally {
      setUpdatingPwd(false);
    }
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
                  setPrefsDraft(livePrefs);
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
                  disabled={savingHospital}
                  onClick={handleSaveHospitalInfo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {savingHospital ? 'Saving...' : 'Save'}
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
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, hospitalName: e.target.value })
                }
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
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, receptionNumber: e.target.value })
                }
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
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, frontDeskEmail: e.target.value })
                }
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
                  onChange={(e) =>
                    setPrefsDraft({ ...prefsDraft, outpatientHours: e.target.value })
                  }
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
                    setProfileDraft(liveProfile);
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
                  disabled={savingProfile}
                  onClick={handleSaveProfile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {savingProfile ? 'Saving...' : 'Save'}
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
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, name: e.target.value })
                }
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
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, email: e.target.value })
                }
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
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, phone: e.target.value })
                }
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
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, department: e.target.value })
                }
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

        {/* WhatsApp Cloud API Status & Test (Doctor / Admin Only) */}
        {isAdminPanel && (
          <section className="hospital-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-[#DCEDEC]">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#17343D]">
                    WhatsApp Cloud API Integration
                  </h2>
                  <p className="text-xs text-[#62777D]">
                    Live connection health and quick outbound test
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={waStatusLoading}
                onClick={loadWaStatus}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${waStatusLoading ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>

            {waStatusError && (
              <div className="px-3.5 py-2 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs font-medium text-[#A83838]">
                {waStatusError}
              </div>
            )}

            {waStatus && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    label: 'Active Provider',
                    ok: true,
                    text:
                      waStatus.provider === 'twilio'
                        ? 'Twilio Sandbox'
                        : 'Meta Cloud API',
                  },
                  {
                    label: 'Webhook Token',
                    ok: Boolean(waStatus.hasVerifyToken),
                    text: waStatus.hasVerifyToken ? 'Configured' : 'Missing',
                  },
                  {
                    label: 'App Secret (HMAC)',
                    ok: Boolean(waStatus.hasAppSecret),
                    text: waStatus.hasAppSecret ? 'Verified' : 'Missing',
                  },
                  {
                    label: 'Phone Number ID',
                    ok: Boolean(waStatus.hasPhoneNumberId),
                    text: waStatus.hasPhoneNumberId ? 'Connected' : 'Missing',
                  },
                  {
                    label: 'Access Token',
                    ok: Boolean(waStatus.hasAccessToken),
                    text: waStatus.hasAccessToken ? 'Configured' : 'Missing',
                  },
                  {
                    label: 'Booking Templates',
                    ok: Boolean(waStatus.hasBookingTemplate),
                    text: waStatus.hasBookingTemplate ? 'Configured' : '24h Free Only',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="px-3 py-2.5 rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#62777D] truncate">
                        {item.label}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 truncate ${
                          item.ok ? 'text-[#116445]' : 'text-[#9A6B16]'
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>
                    {item.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16865D] shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-[#D99A32] shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSendWaTest}
              className="pt-2 border-t border-[#DCEDEC] space-y-2.5"
            >
              <label className="block text-xs font-medium text-[#62777D]">
                Send Test WhatsApp Message
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={waTestPhone}
                  onChange={(e) => setWaTestPhone(e.target.value)}
                  placeholder="Enter WhatsApp number (e.g. +91 70344 67318)"
                  className="flex-1 px-3.5 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
                <button
                  type="submit"
                  disabled={waTestSending || !waTestPhone.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  {waTestSending ? 'Sending...' : 'Send Test'}
                </button>
              </div>
              {waTestFeedback && (
                <div
                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium ${
                    waTestFeedback.tone === 'error'
                      ? 'bg-[#FDECEC] border-[#F6C8C8] text-[#A83838]'
                      : 'bg-[#E5F5EE] border-[#C2E6D6] text-[#116445]'
                  }`}
                >
                  {waTestFeedback.text}
                </div>
              )}
            </form>
          </section>
        )}
      </div>

      {/* Admin / Doctor Reset Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="Verify your current password and set a new Firebase login password."
      >
        <form onSubmit={handleResetForgotPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#62777D] mb-1.5">
              Current Password *
            </label>
            <input
              type={showForgotPwd ? 'text' : 'password'}
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              placeholder="Enter current password"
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
              disabled={updatingPwd}
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {updatingPwd ? 'Updating...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
