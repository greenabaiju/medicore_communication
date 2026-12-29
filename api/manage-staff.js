import {
  applyCors,
  readRequestJson,
  sendJson,
  verifyDoctorOrAdmin,
} from './_firebaseAdmin.js';

function nextEmployeeIdFromList(staffList = [], role = 'receptionist') {
  const prefix = role === 'admin' ? 'ADM' : role === 'doctor' ? 'DOC' : 'REC';
  const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');
  let maxNum = 0;
  for (const member of staffList) {
    const match = String(member?.employeeId || '').trim().match(regex);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'POST, OPTIONS')) return;

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  let caller;
  try {
    caller = await verifyDoctorOrAdmin(req);
  } catch (err) {
    return sendJson(res, err.status || 401, {
      ok: false,
      error: err.message || 'Unauthorized.',
    });
  }

  let body;
  try {
    body = await readRequestJson(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
  }

  const { action } = body || {};
  const { auth, db, uid: callerUid } = caller;

  try {
    if (action === 'create') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const role =
        body.role === 'doctor' || body.role === 'admin'
          ? body.role
          : 'receptionist';
      const phone = String(body.phone || '').trim();
      const department = String(
        body.department ||
          (role === 'receptionist' ? 'Front Desk' : 'Chest, Skin & Allergy')
      ).trim();
      const specialization = String(
        body.specialization ||
          (role === 'receptionist' ? '' : 'Consultant Physician')
      ).trim();
      const shift = role === 'receptionist' ? String(body.shift || 'Morning') : '';

      if (!name || !email) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Full name and email address are required.',
        });
      }
      if (password.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Password must be at least 6 characters.',
        });
      }

      const existingStaffSnap = await db.collection('staff').get();
      const allStaff = existingStaffSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      const requestedEmpId = String(body.employeeId || '').trim().toUpperCase();
      const employeeId =
        requestedEmpId || nextEmployeeIdFromList(allStaff, role);

      if (!/^[A-Z0-9_-]{2,32}$/.test(employeeId)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Employee ID must be 2–32 characters (letters, numbers, - or _).',
        });
      }

      if (
        allStaff.some(
          (s) => String(s.employeeId || '').toUpperCase() === employeeId
        )
      ) {
        return sendJson(res, 409, {
          ok: false,
          error: `Employee ID ${employeeId} is already in use.`,
        });
      }

      const initialIsActive =
        body.isActive !== undefined ? Boolean(body.isActive) : true;

      const authUser = await auth.createUser({
        email,
        password,
        displayName: name,
        emailVerified: true,
        disabled: !initialIsActive,
      });

      const nowIso = new Date().toISOString();
      const staffRecord = {
        uid: authUser.uid,
        _id: authUser.uid,
        employeeId,
        name,
        email,
        role,
        phone,
        department,
        specialization,
        shift,
        isActive: initialIsActive,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const batch = db.batch();
      batch.set(db.collection('staff').doc(authUser.uid), staffRecord);
      batch.set(db.collection('loginDirectory').doc(employeeId), {
        email,
        employeeId,
        updatedAt: nowIso,
      });
      try {
        await batch.commit();
      } catch (commitErr) {
        await auth.deleteUser(authUser.uid).catch(() => {});
        throw commitErr;
      }

      return sendJson(res, 201, { ok: true, staff: staffRecord });
    }

    if (action === 'update') {
      const targetUid = String(body.uid || '').trim();
      if (!targetUid) {
        return sendJson(res, 400, { ok: false, error: 'Staff UID is required.' });
      }

      const staffRef = db.collection('staff').doc(targetUid);
      const staffSnap = await staffRef.get();
      if (!staffSnap.exists) {
        return sendJson(res, 404, { ok: false, error: 'Staff member not found.' });
      }

      const current = staffSnap.data();
      const nextName =
        body.name !== undefined ? String(body.name).trim() : current.name;
      const nextEmail =
        body.email !== undefined
          ? String(body.email).trim().toLowerCase()
          : current.email;
      const nextEmployeeId =
        body.employeeId !== undefined
          ? String(body.employeeId).trim().toUpperCase()
          : current.employeeId;
      const nextRole =
        body.role === 'doctor' ||
        body.role === 'admin' ||
        body.role === 'receptionist'
          ? body.role
          : current.role;
      const nextIsActive =
        body.isActive !== undefined ? Boolean(body.isActive) : current.isActive !== false;

      if (!nextName || !nextEmail || !nextEmployeeId) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Name, email, and employee ID are required.',
        });
      }
      if (!/^[A-Z0-9_-]{2,32}$/.test(nextEmployeeId)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Employee ID must be 2–32 characters (letters, numbers, - or _).',
        });
      }

      const allStaffSnap = await db.collection('staff').get();
      const duplicateEmp = allStaffSnap.docs.find((d) => {
        if (d.id === targetUid) return false;
        return String(d.data()?.employeeId || '').toUpperCase() === nextEmployeeId;
      });
      if (duplicateEmp) {
        return sendJson(res, 409, {
          ok: false,
          error: `Employee ID ${nextEmployeeId} is already assigned to another staff member.`,
        });
      }

      // Never allow deactivating or demoting the last active doctor/admin
      const wasOwner = current.role === 'doctor' || current.role === 'admin';
      const remainsActiveOwner =
        nextIsActive && (nextRole === 'doctor' || nextRole === 'admin');
      if (wasOwner && !remainsActiveOwner) {
        const otherActiveOwners = allStaffSnap.docs.filter((d) => {
          if (d.id === targetUid) return false;
          const data = d.data();
          return (
            data.isActive !== false &&
            (data.role === 'doctor' || data.role === 'admin')
          );
        });
        if (otherActiveOwners.length === 0) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Cannot deactivate the last active Doctor / Admin account.',
          });
        }
      }

      await auth.updateUser(targetUid, {
        email: nextEmail,
        displayName: nextName,
        disabled: !nextIsActive,
      });

      if (!nextIsActive) {
        await auth.revokeRefreshTokens(targetUid);
      }

      const nowIso = new Date().toISOString();
      const updates = {
        name: nextName,
        email: nextEmail,
        employeeId: nextEmployeeId,
        role: nextRole,
        phone:
          body.phone !== undefined ? String(body.phone).trim() : current.phone || '',
        department:
          body.department !== undefined
            ? String(body.department).trim()
            : current.department || '',
        specialization:
          body.specialization !== undefined
            ? String(body.specialization).trim()
            : current.specialization || '',
        shift:
          body.shift !== undefined ? String(body.shift).trim() : current.shift || '',
        isActive: nextIsActive,
        updatedAt: nowIso,
      };

      const batch = db.batch();
      batch.update(staffRef, updates);

      const oldEmpKey = String(current.employeeId || '').toUpperCase();
      if (oldEmpKey && oldEmpKey !== nextEmployeeId) {
        batch.delete(db.collection('loginDirectory').doc(oldEmpKey));
        if (oldEmpKey === 'DOC001') {
          batch.delete(db.collection('loginDirectory').doc('ADM001'));
          batch.delete(db.collection('loginDirectory').doc('ADMIN@MEDICORE.COM'));
        }
      }
      batch.set(db.collection('loginDirectory').doc(nextEmployeeId), {
        email: nextEmail,
        employeeId: nextEmployeeId,
        updatedAt: nowIso,
      });

      if (nextEmployeeId === 'DOC001') {
        batch.set(db.collection('loginDirectory').doc('ADM001'), {
          email: nextEmail,
          employeeId: 'ADM001',
          aliasFor: 'DOC001',
          updatedAt: nowIso,
        });
        batch.set(db.collection('loginDirectory').doc('ADMIN@MEDICORE.COM'), {
          email: nextEmail,
          employeeId: 'ADM001',
          aliasFor: 'DOC001',
          updatedAt: nowIso,
        });
      }

      await batch.commit();

      return sendJson(res, 200, {
        ok: true,
        staff: { ...current, ...updates, uid: targetUid, _id: targetUid },
      });
    }

    if (action === 'reset-password') {
      const targetUid = String(body.uid || '').trim();
      const newPassword = String(body.password || '');
      if (!targetUid || newPassword.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Valid staff UID and a password of at least 6 characters are required.',
        });
      }

      const staffSnap = await db.collection('staff').doc(targetUid).get();
      if (!staffSnap.exists) {
        return sendJson(res, 404, { ok: false, error: 'Staff member not found.' });
      }

      await auth.updateUser(targetUid, { password: newPassword });
      await auth.revokeRefreshTokens(targetUid);

      return sendJson(res, 200, {
        ok: true,
        message: 'Staff password updated successfully.',
      });
    }

    if (action === 'delete') {
      const targetUid = String(body.uid || '').trim();
      if (!targetUid) {
        return sendJson(res, 400, { ok: false, error: 'Staff UID is required.' });
      }
      if (targetUid === callerUid) {
        return sendJson(res, 400, {
          ok: false,
          error: 'You cannot delete your own currently signed-in account.',
        });
      }

      const staffRef = db.collection('staff').doc(targetUid);
      const staffSnap = await staffRef.get();
      if (!staffSnap.exists) {
        return sendJson(res, 404, { ok: false, error: 'Staff member not found.' });
      }

      const target = staffSnap.data();

      if (target.role === 'doctor' || target.role === 'admin') {
        const allStaffSnap = await db.collection('staff').get();
        const otherActiveOwners = allStaffSnap.docs.filter((d) => {
          if (d.id === targetUid) return false;
          const data = d.data();
          return (
            data.isActive !== false &&
            (data.role === 'doctor' || data.role === 'admin')
          );
        });
        if (otherActiveOwners.length === 0) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Cannot delete the last active Doctor / Admin account.',
          });
        }

        const aptSnap = await db
          .collection('appointments')
          .where('doctorUid', '==', targetUid)
          .get();
        const activeCount = aptSnap.docs.filter((d) => {
          const st = d.data().status;
          return st === 'Pending' || st === 'Confirmed';
        }).length;
        if (activeCount > 0) {
          return sendJson(res, 409, {
            ok: false,
            error: `Cannot delete doctor with ${activeCount} active appointment(s). Reassign or complete them first.`,
          });
        }
      }

      try {
        await auth.deleteUser(targetUid);
      } catch (authErr) {
        if (authErr?.code !== 'auth/user-not-found') throw authErr;
      }

      const batch = db.batch();
      batch.delete(staffRef);
      if (target.employeeId) {
        const empKey = String(target.employeeId).toUpperCase();
        batch.delete(db.collection('loginDirectory').doc(empKey));
        if (empKey === 'DOC001') {
          batch.delete(db.collection('loginDirectory').doc('ADM001'));
          batch.delete(db.collection('loginDirectory').doc('ADMIN@MEDICORE.COM'));
        }
      }
      await batch.commit();

      return sendJson(res, 200, { ok: true, deletedUid: targetUid });
    }

    return sendJson(res, 400, {
      ok: false,
      error: `Unknown action "${action}". Expected create, update, reset-password, or delete.`,
    });
  } catch (err) {
    const code = err?.code || '';
    if (code === 'auth/email-already-exists') {
      return sendJson(res, 409, {
        ok: false,
        error: 'An account with this email address already exists.',
      });
    }
    if (code === 'auth/user-not-found') {
      return sendJson(res, 404, {
        ok: false,
        error: 'Authentication account not found for this staff member.',
      });
    }
    if (code === 'auth/invalid-email' || code === 'auth/invalid-password') {
      return sendJson(res, 400, {
        ok: false,
        error: err?.message || 'Invalid email or password format.',
      });
    }
    return sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Internal server error while managing staff.',
    });
  }
}
