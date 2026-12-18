import React, { useEffect, useState, useMemo } from 'react';
import {
  UserCog,
  UserPlus,
  Users,
  ShieldCheck,
  Stethoscope,
  Headset,
  Search,
  Pencil,
  KeyRound,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  X,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { Modal } from '../components/ui/Modal';
import { getStoredUser, updateStoredUser } from '../utils/auth';
import { getInitials, getTodayYmd } from '../utils/formatters';
import {
  loadStore,
  mutateStore,
  addNotificationToStore,
  generateNextEmployeeId,
  isValidEmail,
  isValidPhone,
  STORE_UPDATE_EVENT,
} from '../data/dummyStore';

const ROLE_META = {
  admin: {
    label: 'Doctor / Admin',
    badgeClass: 'bg-[#E5F5EE] text-[#116445] border border-[#C2E6D6]',
  },
  doctor: {
    label: 'Doctor / Admin',
    badgeClass: 'bg-[#E5F5EE] text-[#116445] border border-[#C2E6D6]',
  },
  receptionist: {
    label: 'Receptionist',
    badgeClass: 'bg-[#DDF3F2] text-[#075B5B] border border-[#BCE3E1]',
  },
};

function generateStrongPassword(role = 'receptionist') {
  const prefix = role === 'admin' ? 'Adm' : role === 'doctor' ? 'Doc' : 'Rec';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}@${num}`;
}

export function StaffManagement() {
  const currentUser = getStoredUser();
  const [store, setStore] = useState(loadStore);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [statusFilter, setStatusFilter] = useState('All Statuses');

  // Feedback & newly assigned credentials banner
  const [actionBanner, setActionBanner] = useState('');
  const [assignedCreds, setAssignedCreds] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Create / Edit Staff Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [formState, setFormState] = useState({
    role: 'receptionist',
    name: '',
    employeeId: '',
    email: '',
    phone: '',
    department: 'Front Desk',
    specialization: '',
    shift: 'Morning',
    password: '',
    confirmPassword: '',
    isActive: true,
  });

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [resetError, setResetError] = useState('');

  // Deactivate / Delete Confirmation Modals
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const sync = () => setStore(loadStore());
    window.addEventListener(STORE_UPDATE_EVENT, sync);
    return () => window.removeEventListener(STORE_UPDATE_EVENT, sync);
  }, []);

  const staffAccounts = useMemo(() => store.staffAccounts || [], [store.staffAccounts]);

  const stats = useMemo(() => {
    const total = staffAccounts.length;
    const active = staffAccounts.filter((s) => s.isActive !== false).length;
    const doctorAdmins = staffAccounts.filter(
      (s) => s.role === 'doctor' || s.role === 'admin'
    ).length;
    const receptionists = staffAccounts.filter((s) => s.role === 'receptionist').length;
    return { total, active, doctorAdmins, receptionists };
  }, [staffAccounts]);

  const filteredStaff = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return staffAccounts.filter((acc) => {
      if (roleFilter === 'doctor_admin' && acc.role !== 'doctor' && acc.role !== 'admin') {
        return false;
      }
      if (roleFilter === 'receptionist' && acc.role !== 'receptionist') return false;
      if (statusFilter === 'Active' && acc.isActive === false) return false;
      if (statusFilter === 'Inactive' && acc.isActive !== false) return false;
      if (!q) return true;
      const hay = [
        acc.name,
        acc.employeeId,
        acc.email,
        acc.phone,
        acc.role,
        ROLE_META[acc.role]?.label,
        acc.department,
        acc.specialization,
        acc.shift,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [staffAccounts, searchTerm, roleFilter, statusFilter]);

  const openCreateModal = (defaultRole = 'receptionist') => {
    const latestAccounts = loadStore().staffAccounts || [];
    const suggestedId = generateNextEmployeeId(latestAccounts, defaultRole);
    const suggestedPwd = generateStrongPassword(defaultRole);
    setEditingId(null);
    setFormError('');
    setShowPassword(true);
    setFormState({
      role: defaultRole,
      name: '',
      employeeId: suggestedId,
      email: '',
      phone: '',
      department:
        defaultRole === 'admin'
          ? 'Hospital Administration'
          : defaultRole === 'doctor'
            ? 'General Medicine'
            : 'Front Desk',
      specialization: defaultRole === 'doctor' ? 'Consultant Physician' : '',
      shift: 'Morning',
      password: suggestedPwd,
      confirmPassword: suggestedPwd,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (acc) => {
    setEditingId(acc.id);
    setFormError('');
    setShowPassword(false);
    setFormState({
      role: acc.role,
      name: acc.name || '',
      employeeId: acc.employeeId || '',
      email: acc.email || '',
      phone: acc.phone || '',
      department: acc.department || '',
      specialization: acc.specialization || '',
      shift: acc.shift || 'Morning',
      password: '',
      confirmPassword: '',
      isActive: acc.isActive !== false,
    });
    setFormOpen(true);
  };

  const handleRoleChangeInForm = (nextRole) => {
    const latestAccounts = loadStore().staffAccounts || [];
    const suggestedId = generateNextEmployeeId(latestAccounts, nextRole);
    const suggestedPwd = generateStrongPassword(nextRole);
    setFormState((prev) => ({
      ...prev,
      role: nextRole,
      employeeId: suggestedId,
      department:
        nextRole === 'admin'
          ? 'Hospital Administration'
          : nextRole === 'doctor'
            ? 'General Medicine'
            : 'Front Desk',
      specialization: nextRole === 'doctor' ? 'Consultant Physician' : '',
      shift: 'Morning',
      password: suggestedPwd,
      confirmPassword: suggestedPwd,
    }));
  };

  const handleCopyCredentials = async () => {
    if (!assignedCreds) return;
    const text = [
      `Dr. Babu's Chest & Skin Clinic — Staff Login Details`,
      `Name: ${assignedCreds.name}`,
      `Role: ${ROLE_META[assignedCreds.role]?.label || assignedCreds.role}`,
      `Employee ID: ${assignedCreds.employeeId}`,
      `Email: ${assignedCreds.email}`,
      `Password: ${assignedCreds.password}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2000);
    } catch {
      setCopiedCreds(false);
    }
  };

  const handleSubmitStaff = (e) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = formState.name.trim();
    const trimmedEmpId = formState.employeeId.trim().toUpperCase();
    const trimmedEmail = formState.email.trim().toLowerCase();
    const trimmedPhone = formState.phone.trim();
    const trimmedDept = formState.department.trim();
    const trimmedSpec = formState.specialization.trim();

    if (!trimmedName) {
      setFormError('Full name is required.');
      return;
    }
    if (!trimmedEmpId || !/^[A-Z0-9_-]{3,20}$/.test(trimmedEmpId)) {
      setFormError('Employee ID must be 3–20 alphanumeric characters (e.g. REC003, DOC002).');
      return;
    }
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setFormError('Please enter a valid login email address.');
      return;
    }
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setFormError('Please enter a valid mobile number (7–15 digits).');
      return;
    }

    const latestAccounts = loadStore().staffAccounts || [];
    const dupEmpId = latestAccounts.find(
      (a) =>
        a.id !== editingId &&
        String(a.employeeId || '').toUpperCase() === trimmedEmpId
    );
    if (dupEmpId) {
      setFormError(
        `Employee ID "${trimmedEmpId}" is already assigned to ${dupEmpId.name}.`
      );
      return;
    }

    const dupEmail = latestAccounts.find(
      (a) =>
        a.id !== editingId &&
        String(a.email || '').toLowerCase() === trimmedEmail
    );
    if (dupEmail) {
      setFormError(
        `Login email "${trimmedEmail}" is already assigned to ${dupEmail.name}.`
      );
      return;
    }

    if (!editingId) {
      if (formState.password.length < 6) {
        setFormError('Assigned password must be at least 6 characters.');
        return;
      }
      if (formState.password !== formState.confirmPassword) {
        setFormError('Password and Confirm Password do not match.');
        return;
      }

      const prefix =
        formState.role === 'admin'
          ? 'adm'
          : formState.role === 'doctor'
            ? 'doc'
            : 'rec';
      const newId = `${prefix}-${Date.now()}`;
      const createdAccount = {
        id: newId,
        employeeId: trimmedEmpId,
        name: trimmedName,
        email: trimmedEmail,
        password: formState.password,
        role: formState.role,
        phone: trimmedPhone,
        department:
          trimmedDept ||
          (formState.role === 'admin'
            ? 'Hospital Administration'
            : formState.role === 'doctor'
              ? 'General Medicine'
              : 'Front Desk'),
        ...(formState.role === 'doctor'
          ? { specialization: trimmedSpec || 'Consultant Physician' }
          : {}),
        ...(formState.role === 'receptionist'
          ? { shift: formState.shift || 'Morning' }
          : {}),
        isActive: formState.isActive,
        createdAt: new Date().toISOString(),
      };

      mutateStore((current) => {
        let nextDoctors = current.doctors || [];
        let nextReceptionists = current.receptionists || [];

        if (createdAccount.role === 'doctor') {
          nextDoctors = [
            ...nextDoctors,
            {
              _id: newId,
              employeeId: createdAccount.employeeId,
              name: createdAccount.name,
              department: createdAccount.department,
              specialization: createdAccount.specialization,
              email: createdAccount.email,
              phone: createdAccount.phone,
              isActive: createdAccount.isActive,
            },
          ];
        } else if (createdAccount.role === 'receptionist') {
          nextReceptionists = [
            ...nextReceptionists,
            {
              _id: newId,
              employeeId: createdAccount.employeeId,
              name: createdAccount.name,
              email: createdAccount.email,
              phone: createdAccount.phone,
              shift: createdAccount.shift,
              isActive: createdAccount.isActive,
            },
          ];
        }

        const next = {
          ...current,
          staffAccounts: [createdAccount, ...(current.staffAccounts || [])],
          doctors: nextDoctors,
          receptionists: nextReceptionists,
        };
        return addNotificationToStore(next, {
          type: 'NEW_PATIENT',
          title: 'New Staff Login Created',
          message: `${createdAccount.name} (${createdAccount.employeeId} • ${ROLE_META[createdAccount.role]?.label}) login created by Admin.`,
        });
      });

      setAssignedCreds({
        action: 'created',
        name: createdAccount.name,
        role: createdAccount.role,
        employeeId: createdAccount.employeeId,
        email: createdAccount.email,
        password: createdAccount.password,
      });
      setCopiedCreds(false);
      setActionBanner('');
      setFormOpen(false);
      return;
    }

    // Edit existing staff account
    const isSelf = currentUser?.id === editingId;
    const effectiveActive = isSelf ? true : formState.isActive;

    mutateStore((current) => {
      const target = (current.staffAccounts || []).find((a) => a.id === editingId);
      if (!target) return current;

      const updatedAccount = {
        ...target,
        name: trimmedName,
        employeeId: trimmedEmpId,
        email: trimmedEmail,
        phone: trimmedPhone,
        department: trimmedDept || target.department || '',
        ...(target.role === 'doctor'
          ? { specialization: trimmedSpec || target.specialization || 'Consultant Physician' }
          : {}),
        ...(target.role === 'receptionist'
          ? { shift: formState.shift || target.shift || 'Morning' }
          : {}),
        isActive: effectiveActive,
      };

      let nextDoctors = current.doctors || [];
      let nextReceptionists = current.receptionists || [];
      let nextAppointments = current.appointments || [];

      if (target.role === 'doctor') {
        nextDoctors = nextDoctors.map((d) =>
          d._id === editingId
            ? {
                ...d,
                employeeId: updatedAccount.employeeId,
                name: updatedAccount.name,
                email: updatedAccount.email,
                phone: updatedAccount.phone,
                department: updatedAccount.department,
                specialization: updatedAccount.specialization,
                isActive: updatedAccount.isActive,
              }
            : d
        );
        nextAppointments = nextAppointments.map((a) =>
          (a.doctorId?._id || a.doctorId) === editingId && typeof a.doctorId === 'object'
            ? {
                ...a,
                doctorId: {
                  ...a.doctorId,
                  employeeId: updatedAccount.employeeId,
                  name: updatedAccount.name,
                  email: updatedAccount.email,
                  phone: updatedAccount.phone,
                  department: updatedAccount.department,
                  specialization: updatedAccount.specialization,
                },
              }
            : a
        );
      } else if (target.role === 'receptionist') {
        nextReceptionists = nextReceptionists.map((r) =>
          r._id === editingId
            ? {
                ...r,
                employeeId: updatedAccount.employeeId,
                name: updatedAccount.name,
                email: updatedAccount.email,
                phone: updatedAccount.phone,
                shift: updatedAccount.shift,
                isActive: updatedAccount.isActive,
              }
            : r
        );
      }

      return {
        ...current,
        staffAccounts: (current.staffAccounts || []).map((a) =>
          a.id === editingId ? updatedAccount : a
        ),
        doctors: nextDoctors,
        receptionists: nextReceptionists,
        appointments: nextAppointments,
      };
    });

    if (isSelf) {
      updateStoredUser({
        name: trimmedName,
        employeeId: trimmedEmpId,
        email: trimmedEmail,
        phone: trimmedPhone,
        department: trimmedDept,
      });
    }

    setActionBanner(`Updated staff account for ${trimmedName} (${trimmedEmpId}).`);
    setFormOpen(false);
  };

  const applyToggleActive = (acc) => {
    const nextActive = acc.isActive === false;
    mutateStore((current) => ({
      ...current,
      staffAccounts: (current.staffAccounts || []).map((a) =>
        a.id === acc.id ? { ...a, isActive: nextActive } : a
      ),
      doctors:
        acc.role === 'doctor'
          ? (current.doctors || []).map((d) =>
              d._id === acc.id ? { ...d, isActive: nextActive } : d
            )
          : current.doctors,
      receptionists:
        acc.role === 'receptionist'
          ? (current.receptionists || []).map((r) =>
              r._id === acc.id ? { ...r, isActive: nextActive } : r
            )
          : current.receptionists,
    }));
    setActionBanner(
      `${acc.name} (${acc.employeeId}) has been ${nextActive ? 'activated' : 'deactivated'}.`
    );
  };

  const handleRequestToggleStatus = (acc) => {
    if (acc.id === currentUser?.id) return;
    if (acc.isActive !== false) {
      const latest = loadStore();
      const todayYmd = getTodayYmd();
      const upcomingCount =
        acc.role === 'doctor'
          ? (latest.appointments || []).filter(
              (a) =>
                (a.doctorId?._id || a.doctorId) === acc.id &&
                a.status !== 'Cancelled' &&
                a.status !== 'Completed' &&
                a.status !== 'No-Show' &&
                a.appointmentDate >= todayYmd
            ).length
          : 0;
      const isSoleActiveDoctor =
        acc.role === 'doctor' &&
        (latest.doctors || []).filter((d) => d.isActive !== false).length <= 1;

      setDeactivateTarget({
        account: acc,
        upcomingCount,
        isSoleActiveDoctor,
      });
      return;
    }
    applyToggleActive(acc);
  };

  const handleConfirmDeactivate = () => {
    if (!deactivateTarget) return;
    applyToggleActive(deactivateTarget.account);
    setDeactivateTarget(null);
  };

  const openResetPasswordModal = (acc) => {
    const suggested = generateStrongPassword(acc.role);
    setResetTarget(acc);
    setResetPwd(suggested);
    setResetConfirmPwd(suggested);
    setShowResetPwd(true);
    setResetError('');
  };

  const handleConfirmResetPassword = (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError('');
    if (resetPwd.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (resetPwd !== resetConfirmPwd) {
      setResetError('Passwords do not match.');
      return;
    }

    const target = resetTarget;
    mutateStore((current) => ({
      ...current,
      staffAccounts: (current.staffAccounts || []).map((a) =>
        a.id === target.id ? { ...a, password: resetPwd } : a
      ),
    }));

    setAssignedCreds({
      action: 'reset',
      name: target.name,
      role: target.role,
      employeeId: target.employeeId,
      email: target.email,
      password: resetPwd,
    });
    setCopiedCreds(false);
    setResetTarget(null);
  };

  const handleConfirmDeleteStaff = () => {
    if (!deleteTarget) return;
    setDeleteError('');
    const latest = loadStore();

    if (deleteTarget.id === currentUser?.id) {
      setDeleteError('You cannot delete your own active administrator account.');
      return;
    }

    if (deleteTarget.role === 'doctor') {
      const activeDoctors = (latest.doctors || []).filter((d) => d.isActive !== false);
      if (activeDoctors.length <= 1 && deleteTarget.isActive !== false) {
        setDeleteError(
          'Cannot delete the only active doctor in the clinic. Add or activate another doctor first.'
        );
        return;
      }
      const activeApts = (latest.appointments || []).filter(
        (a) =>
          (a.doctorId?._id || a.doctorId) === deleteTarget.id &&
          (a.status === 'Pending' || a.status === 'Confirmed')
      );
      if (activeApts.length > 0) {
        setDeleteError(
          `Cannot delete ${deleteTarget.name} because they have ${activeApts.length} active upcoming ${activeApts.length === 1 ? 'appointment' : 'appointments'}.`
        );
        return;
      }
    }

    const removed = deleteTarget;
    mutateStore((current) => ({
      ...current,
      staffAccounts: (current.staffAccounts || []).filter((a) => a.id !== removed.id),
      doctors:
        removed.role === 'doctor'
          ? (current.doctors || []).filter((d) => d._id !== removed.id)
          : current.doctors,
      receptionists:
        removed.role === 'receptionist'
          ? (current.receptionists || []).filter((r) => r._id !== removed.id)
          : current.receptionists,
    }));

    setDeleteTarget(null);
    setActionBanner(`Removed staff account ${removed.name} (${removed.employeeId}).`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
              Staff Management
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DDF3F2] border border-[#BCE3E1] text-xs font-semibold text-[#075B5B] tabular-nums">
              {stats.total} Accounts
            </span>
          </div>
          <p className="text-sm text-[#62777D] mt-0.5">
            Create hospital staff users, assign role-based login credentials, and control account access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal('receptionist')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          Create Staff User
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Staff"
          value={stats.total}
          subtitle="All hospital login accounts"
          icon={Users}
          accent="teal"
        />
        <StatCard
          label="Doctor / Admin"
          value={stats.doctorAdmins}
          subtitle="Full clinic & admin access"
          icon={Stethoscope}
          accent="green"
        />
        <StatCard
          label="Receptionists"
          value={stats.receptionists}
          subtitle="Front-desk & booking access"
          icon={Headset}
          accent="orange"
        />
        <StatCard
          label="Active Logins"
          value={stats.active}
          subtitle={`${stats.total - stats.active} deactivated`}
          icon={ShieldCheck}
          accent="blue"
        />
      </div>

      {/* Newly Created / Reset Login Credentials Card */}
      {assignedCreds && (
        <div className="hospital-card p-4 bg-[#E8F6F5]/80 border-[#BCE3E1] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#159A9A] text-white flex items-center justify-center shrink-0">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#075B5B]">
                  {assignedCreds.action === 'created'
                    ? `Staff Login Created for ${assignedCreds.name}`
                    : `Password Reset for ${assignedCreds.name}`}
                </p>
                <p className="text-xs text-[#62777D]">
                  Share these credentials with the staff member to sign in on the Login page.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {copiedCreds ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Login Details
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAssignedCreds(null)}
                aria-label="Dismiss credentials"
                className="p-1.5 rounded-lg text-[#62777D] hover:bg-white/70 hover:text-[#17343D] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="px-3 py-2 rounded-xl bg-white border border-[#DCEDEC]">
              <p className="text-[#62777D]">Role</p>
              <p className="font-semibold text-[#17343D] mt-0.5">
                {ROLE_META[assignedCreds.role]?.label || assignedCreds.role}
              </p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white border border-[#DCEDEC]">
              <p className="text-[#62777D]">Employee ID</p>
              <p className="font-mono font-semibold text-[#075B5B] mt-0.5">
                {assignedCreds.employeeId}
              </p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white border border-[#DCEDEC]">
              <p className="text-[#62777D]">Login Email</p>
              <p className="font-semibold text-[#17343D] mt-0.5 truncate">
                {assignedCreds.email}
              </p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white border border-[#DCEDEC]">
              <p className="text-[#62777D]">Assigned Password</p>
              <p className="font-mono font-semibold text-[#116445] mt-0.5">
                {assignedCreds.password}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action Feedback Banner */}
      {actionBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-[#E8F6F5] border border-[#BCE3E1] text-xs font-medium text-[#075B5B] flex items-center justify-between gap-2">
          <span>{actionBanner}</span>
          <button
            type="button"
            onClick={() => setActionBanner('')}
            aria-label="Dismiss message"
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Staff Directory Table */}
      <div className="hospital-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#075B5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, Employee ID, email, or role..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] focus:ring-2 focus:ring-[#DDF3F2]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by role"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
            >
              <option value="All Roles">All Roles</option>
              <option value="doctor_admin">Doctor / Admin</option>
              <option value="receptionist">Receptionist</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-3 py-2 text-sm bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                <th className="py-3 px-3">Staff Member</th>
                <th className="py-3 px-3">Employee ID</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Login Email &amp; Phone</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDEC] text-[13px]">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#62777D]">
                    No staff accounts match your search or filters.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((acc) => {
                  const isSelf = acc.id === currentUser?.id;
                  const isActive = acc.isActive !== false;
                  const roleInfo = ROLE_META[acc.role] || ROLE_META.receptionist;
                  const subDetail =
                    acc.role === 'doctor'
                      ? [acc.department, acc.specialization].filter(Boolean).join(' • ')
                      : acc.role === 'receptionist'
                        ? `${acc.shift || 'Morning'} Shift • Front Desk`
                        : acc.department || 'Hospital Administration';
                  return (
                    <tr key={acc.id} className="hover:bg-[#F1FAF9] transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 rounded-full bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(acc.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-semibold text-[#17343D] leading-snug">
                                {acc.name}
                              </p>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#E8F6F5] border border-[#BCE3E1] text-[10px] font-semibold text-[#075B5B]">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#62777D] truncate max-w-[240px]">
                              {subDetail}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F1FAF9] border border-[#DCEDEC] text-xs font-mono font-semibold text-[#075B5B]">
                          {acc.employeeId}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${roleInfo.badgeClass}`}
                        >
                          {roleInfo.label}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-xs font-medium text-[#17343D]">{acc.email}</p>
                        <p className="text-xs text-[#62777D] tabular-nums mt-0.5">
                          {acc.phone || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleRequestToggleStatus(acc)}
                          title={
                            isSelf
                              ? 'You cannot deactivate your own active session'
                              : isActive
                                ? 'Click to deactivate login access'
                                : 'Click to reactivate login access'
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                            isSelf ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                          } ${
                            isActive
                              ? 'bg-[#E5F5EE] text-[#116445] border border-[#C2E6D6] hover:bg-[#D2EEDF]'
                              : 'bg-[#FDECEC] text-[#A83838] border border-[#F6C8C8] hover:bg-[#FADADA]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#075B5B] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(acc)}
                            title="Assign a new login password"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] transition-colors cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Password
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(acc);
                              }}
                              title="Remove staff account"
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#F6C8C8] bg-[#FDECEC] hover:bg-[#FADADA] text-xs font-medium text-[#A83838] transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Staff User Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Staff Account' : 'Create New Staff User'}
        subtitle={
          editingId
            ? 'Update staff details, Employee ID, login email, or access status.'
            : 'Assign a role, Employee ID, email, and login password for the new staff member.'
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmitStaff} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Staff Role *
              </label>
              <select
                value={formState.role === 'admin' ? 'doctor' : formState.role}
                disabled={Boolean(editingId)}
                onChange={(e) => handleRoleChangeInForm(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] disabled:opacity-70"
              >
                <option value="receptionist">Receptionist (Staff)</option>
                <option value="doctor">Doctor / Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Employee ID (Login ID) *
              </label>
              <input
                type="text"
                required
                value={formState.employeeId}
                onChange={(e) =>
                  setFormState({ ...formState, employeeId: e.target.value.toUpperCase() })
                }
                placeholder="e.g. REC003"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder={
                  formState.role === 'doctor' ? 'e.g. Dr. Arun Kumar' : 'e.g. Priya Menon'
                }
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Mobile Number
              </label>
              <input
                type="text"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                placeholder="+91 98470 55667"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Login Email *
              </label>
              <input
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                placeholder="staff.name@medicore.com"
                className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>

            {formState.role === 'receptionist' ? (
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Work Shift
                </label>
                <select
                  value={formState.shift}
                  onChange={(e) => setFormState({ ...formState, shift: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                >
                  <option value="Morning">Morning Shift</option>
                  <option value="Afternoon">Afternoon Shift</option>
                  <option value="Evening">Evening Shift</option>
                  <option value="Night">Night Shift</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={formState.department}
                  onChange={(e) =>
                    setFormState({ ...formState, department: e.target.value })
                  }
                  placeholder={
                    formState.role === 'doctor'
                      ? 'e.g. Chest, Skin & Allergy'
                      : 'Hospital Administration'
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>
            )}

            {formState.role === 'doctor' ? (
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Specialization
                </label>
                <input
                  type="text"
                  value={formState.specialization}
                  onChange={(e) =>
                    setFormState({ ...formState, specialization: e.target.value })
                  }
                  placeholder="e.g. Consultant Physician"
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#62777D] mb-1">
                  Account Status
                </label>
                <select
                  value={formState.isActive ? 'active' : 'inactive'}
                  disabled={editingId === currentUser?.id}
                  onChange={(e) =>
                    setFormState({ ...formState, isActive: e.target.value === 'active' })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A] disabled:opacity-70"
                >
                  <option value="active">Active (Can Sign In)</option>
                  <option value="inactive">Inactive (Login Blocked)</option>
                </select>
              </div>
            )}
          </div>

          {!editingId && (
            <div className="p-3.5 rounded-xl bg-[#F1FAF9] border border-[#DCEDEC] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#075B5B]">
                  <UserCog className="h-3.5 w-3.5 text-[#159A9A]" />
                  Assign Login Password
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pwd = generateStrongPassword(formState.role);
                    setFormState((prev) => ({
                      ...prev,
                      password: pwd,
                      confirmPassword: pwd,
                    }));
                    setShowPassword(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#159A9A] hover:text-[#075B5B] cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Generate
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formState.password}
                      onChange={(e) =>
                        setFormState({ ...formState, password: e.target.value })
                      }
                      placeholder="Min. 6 characters"
                      className="w-full pl-3 pr-9 py-2 text-sm font-mono bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#62777D] hover:text-[#075B5B] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#62777D] mb-1">
                    Confirm Password *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formState.confirmPassword}
                    onChange={(e) =>
                      setFormState({ ...formState, confirmPassword: e.target.value })
                    }
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:border-[#159A9A]"
                  />
                </div>
              </div>
            </div>
          )}

          {formError && (
            <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl font-medium">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Create & Assign Login'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Assign / Reset Login Password"
        subtitle={
          resetTarget
            ? `${resetTarget.name} (${resetTarget.employeeId} • ${resetTarget.email})`
            : ''
        }
      >
        {resetTarget && (
          <form onSubmit={handleConfirmResetPassword} className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#62777D]">
                Set a new password for this staff login
              </span>
              <button
                type="button"
                onClick={() => {
                  const pwd = generateStrongPassword(resetTarget.role);
                  setResetPwd(pwd);
                  setResetConfirmPwd(pwd);
                  setShowResetPwd(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#159A9A] hover:text-[#075B5B] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Generate
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showResetPwd ? 'text' : 'password'}
                  required
                  value={resetPwd}
                  onChange={(e) => setResetPwd(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full pl-3 pr-9 py-2 text-sm font-mono bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPwd((v) => !v)}
                  aria-label={showResetPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#62777D] hover:text-[#075B5B] cursor-pointer"
                >
                  {showResetPwd ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#62777D] mb-1">
                Confirm New Password *
              </label>
              <input
                type={showResetPwd ? 'text' : 'password'}
                required
                value={resetConfirmPwd}
                onChange={(e) => setResetConfirmPwd(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] focus:outline-none focus:bg-white focus:border-[#159A9A]"
              />
            </div>

            {resetError && (
              <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl font-medium">
                {resetError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Deactivate Staff Confirmation Modal */}
      <Modal
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        title={`Deactivate ${deactivateTarget?.account?.name || 'Staff Member'}?`}
        subtitle="Deactivated accounts are immediately blocked from signing in."
      >
        {deactivateTarget && (
          <div className="space-y-4">
            {deactivateTarget.isSoleActiveDoctor && (
              <div className="p-3 rounded-xl bg-[#FDECEC] border border-[#F6C8C8] text-xs text-[#A83838] leading-relaxed">
                <strong>Clinic Warning:</strong> {deactivateTarget.account.name} is the{' '}
                <strong>only active doctor</strong> in the clinic. Deactivating them will pause all new appointment bookings until a doctor is active.
              </div>
            )}
            {deactivateTarget.upcomingCount > 0 && (
              <div className="p-3 rounded-xl bg-[#FDF4E3] border border-[#F2D9AA] text-xs text-[#9A6B16] leading-relaxed">
                <strong>Upcoming Appointments:</strong> {deactivateTarget.account.name} has{' '}
                <strong>{deactivateTarget.upcomingCount}</strong> active upcoming{' '}
                {deactivateTarget.upcomingCount === 1 ? 'appointment' : 'appointments'}.
              </div>
            )}
            <p className="text-xs text-[#62777D]">
              You can reactivate {deactivateTarget.account.name} ({deactivateTarget.account.employeeId}) at any time from Staff Management.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                className="px-4 py-2 rounded-xl bg-[#C23B3B] hover:bg-[#A83838] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Yes, Deactivate
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Staff Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title="Remove Staff Account?"
        subtitle={
          deleteTarget
            ? `${deleteTarget.name} (${deleteTarget.employeeId} • ${ROLE_META[deleteTarget.role]?.label})`
            : ''
        }
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[#62777D] leading-relaxed">
              This will permanently remove <strong>{deleteTarget.name}</strong>&apos;s login credentials so they can no longer access Dr. Babu&apos;s Chest &amp; Skin Clinic CRM.
            </p>
            {deleteError && (
              <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl font-medium">
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                className="px-4 py-2 rounded-xl border border-[#DCEDEC] text-sm font-medium text-[#62777D] hover:bg-[#F1FAF9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteStaff}
                className="px-4 py-2 rounded-xl bg-[#C23B3B] hover:bg-[#A83838] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Yes, Remove Account
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default StaffManagement;
