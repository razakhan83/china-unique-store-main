'use server';

import { revalidatePath } from 'next/cache';
import { getServerSession } from 'next-auth';
import { z } from 'zod';

import { isAdminEmail, normalizeEmail } from '@/features/user/user-admin-emails';
import { authOptions } from '@/features/user/user-auth';
import { DEMO_MODE_MESSAGE, NO_PERMISSION_MESSAGE } from '@/features/user/user-guards';
import { hasPermission } from '@/features/user/user-permissions';
import { ROLE_PRESETS } from '@/features/user/user-staff-roles';
import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import { userProfileSchema } from '@/lib/validation';
import Settings from '@/models/Settings';
import User from '@/models/User';

const SETTINGS_KEY = 'site-settings';

const newEmailSchema = z
  .string('Email is required')
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .email('A valid email address is required.');

const permissionsSchema = z.object(
  Object.fromEntries(Object.keys(ROLE_PRESETS.Administrator).map((key) => [key, z.boolean().optional()])),
);

const newStaffSchema = z.object({
  email: newEmailSchema,
  name: z.string().trim().max(100, 'Name is too long').nullish(),
  role: z.string().trim().max(50, 'Role is too long').nullish(),
  permissions: permissionsSchema.nullish(),
});

// Finds a saved member. The email is not checked for format, so old entries can still be managed.
const staffLookupSchema = z.object({
  id: z.string().max(100).nullish(),
  email: z.string().trim().toLowerCase().max(254).nullish(),
});

const staffUpdateSchema = staffLookupSchema.extend({
  role: newStaffSchema.shape.role,
  permissions: newStaffSchema.shape.permissions,
  status: z.string().trim().max(30).nullish(),
});

const userIdSchema = z.string().regex(/^[0-9a-f]{24}$/i);
const userAccessSchema = z.union([
  z.object({ action: z.literal('force-logout') }),
  z.object({ disabled: z.boolean() }),
]);

const toPlain = (value) => JSON.parse(JSON.stringify(value));
const firstIssue = (parsed) => parsed.error.issues[0].message;

/** Admin emails and staff are read uncached by these two pages. */
function refreshAdminAccess() {
  revalidatePath('/admin/settings');
  revalidatePath('/admin/roles/access');
}

/** Only the owner emails from the environment may change who is an admin. */
async function isRootAdmin() {
  const session = await getServerSession(authOptions);
  return Boolean(session?.user?.email) && isAdminEmail(session.user.email);
}

/** Staff can hold every permission, so only the owner may hand them out. Error message, or null. */
async function getStaffAccessError() {
  return (await isRootAdmin()) ? null : NO_PERMISSION_MESSAGE;
}

export async function addAdminEmailAction(rawEmail) {
  try {
    if (!(await isRootAdmin())) return { success: false, error: 'Unauthorized' };

    const parsed = newEmailSchema.safeParse(rawEmail);
    if (!parsed.success) return { success: false, error: firstIssue(parsed) };

    await mongooseConnect();
    const settings = await Settings.findOneAndUpdate(
      { singletonKey: SETTINGS_KEY },
      { $addToSet: { adminEmails: parsed.data } }, // addToSet avoids duplicates
      { upsert: true, new: true },
    ).lean();

    refreshAdminAccess();
    return { success: true, data: toPlain(settings.adminEmails) };
  } catch (error) {
    return actionFailure(error, 'addAdminEmailAction failed', 'Could not add the admin email. Please try again.');
  }
}

export async function removeAdminEmailAction(rawEmail) {
  try {
    if (!(await isRootAdmin())) return { success: false, error: 'Unauthorized' };

    const email = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
    if (!email) return { success: false, error: 'Email is required' };

    await mongooseConnect();
    const settings = await Settings.findOneAndUpdate(
      { singletonKey: SETTINGS_KEY },
      { $pull: { adminEmails: email } },
      { new: true },
    ).lean();

    refreshAdminAccess();
    return { success: true, data: toPlain(settings?.adminEmails || []) };
  } catch (error) {
    return actionFailure(error, 'removeAdminEmailAction failed', 'Could not remove the admin email. Please try again.');
  }
}

export async function saveStaffMemberAction(payload) {
  try {
    const accessError = await getStaffAccessError();
    if (accessError) return { success: false, error: accessError };

    const parsed = newStaffSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: firstIssue(parsed) };
    const { email, name } = parsed.data;
    const role = parsed.data.role || 'Store Manager';

    const defaultPerms = ROLE_PRESETS[role] || ROLE_PRESETS['Store Manager'];
    const permissions = { ...defaultPerms, ...parsed.data.permissions };

    await mongooseConnect();
    const settings = await Settings.findOne({ singletonKey: SETTINGS_KEY });
    if (!settings) return { success: false, error: 'Settings not found' };

    if (!Array.isArray(settings.staffMembers)) {
      settings.staffMembers = [];
    }

    const existingIdx = settings.staffMembers.findIndex((m) => normalizeEmail(m.email) === email);
    const newStaffMember = {
      name: name || email.split('@')[0],
      email,
      role,
      permissions,
      status: 'Active',
      createdAt: new Date(),
    };

    if (existingIdx >= 0) {
      settings.staffMembers[existingIdx] = { ...settings.staffMembers[existingIdx].toObject(), ...newStaffMember };
    } else {
      settings.staffMembers.push(newStaffMember);
    }

    // Also add to adminEmails so they can access admin routes
    if (!Array.isArray(settings.adminEmails)) {
      settings.adminEmails = [];
    }
    if (!settings.adminEmails.includes(email)) {
      settings.adminEmails.push(email);
    }

    await settings.save();
    refreshAdminAccess();

    return {
      success: true,
      message: `Staff member ${name || email} saved successfully with role ${role}.`,
      staffMembers: toPlain(settings.staffMembers),
    };
  } catch (error) {
    return actionFailure(error, 'saveStaffMemberAction failed', 'Could not save the staff member. Please try again.');
  }
}

export async function updateStaffMemberAction(payload) {
  try {
    const accessError = await getStaffAccessError();
    if (accessError) return { success: false, error: accessError };

    const parsed = staffUpdateSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: firstIssue(parsed) };
    const { id, email, role, permissions, status } = parsed.data;

    await mongooseConnect();
    const settings = await Settings.findOne({ singletonKey: SETTINGS_KEY });
    if (!settings || !Array.isArray(settings.staffMembers)) {
      return { success: false, error: 'No staff members configured.' };
    }

    const member = settings.staffMembers.find((m) => String(m._id) === String(id) || (email && normalizeEmail(m.email) === email));
    if (!member) return { success: false, error: 'Staff member not found.' };

    if (role) {
      member.role = role;
      if (ROLE_PRESETS[role]) {
        member.permissions = { ...ROLE_PRESETS[role], ...(permissions || {}) };
      }
    }
    if (permissions) {
      member.permissions = { ...member.permissions, ...permissions };
    }
    if (status) {
      member.status = status;
    }
    settings.markModified('staffMembers');

    await settings.save();
    refreshAdminAccess();

    return {
      success: true,
      message: 'Staff permissions updated successfully.',
      staffMembers: toPlain(settings.staffMembers),
    };
  } catch (error) {
    return actionFailure(error, 'updateStaffMemberAction failed', 'Could not update the staff member. Please try again.');
  }
}

export async function removeStaffMemberAction(payload) {
  try {
    const accessError = await getStaffAccessError();
    if (accessError) return { success: false, error: accessError };

    const parsed = staffLookupSchema.safeParse(payload);
    const { id, email } = parsed.data || {};
    if (!id && !email) return { success: false, error: 'Staff ID or email is required' };

    await mongooseConnect();
    const settings = await Settings.findOne({ singletonKey: SETTINGS_KEY });
    if (!settings || !Array.isArray(settings.staffMembers)) {
      return { success: true, staffMembers: [] };
    }

    const isTarget = (m) => String(m._id) === String(id) || (email && normalizeEmail(m.email) === email);
    const removedEmails = new Set(settings.staffMembers.filter(isTarget).map((m) => normalizeEmail(m.email)));
    settings.staffMembers = settings.staffMembers.filter((m) => !isTarget(m));
    // Otherwise they would fall back to a full admin, because their email is still listed.
    settings.adminEmails = (settings.adminEmails || []).filter((e) => !removedEmails.has(normalizeEmail(e)));

    await settings.save();
    refreshAdminAccess();

    return {
      success: true,
      message: 'Staff member removed successfully.',
      staffMembers: toPlain(settings.staffMembers),
    };
  } catch (error) {
    return actionFailure(error, 'removeStaffMemberAction failed', 'Could not remove the staff member. Please try again.');
  }
}

/** Disables, enables or signs out a registered user. */
export async function updateUserAccessAction(id, payload) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.isDemo) return { success: false, error: DEMO_MODE_MESSAGE };
    if (!hasPermission(session, 'viewCustomers')) return { success: false, error: 'Unauthorized' };

    if (!userIdSchema.safeParse(id).success) return { success: false, error: 'User not found' };
    const parsed = userAccessSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: 'Invalid action' };
    const { disabled } = parsed.data; // undefined for a forced logout

    const update = {};
    if (disabled !== undefined) update.disabled = disabled;
    // Disabling also ends the sessions that are already open.
    if (disabled !== false) update.forceLogoutAt = new Date();

    await mongooseConnect();
    const user = await User.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!user) return { success: false, error: 'User not found' };

    revalidatePath('/admin/users');
    return { success: true, data: toPlain(user) };
  } catch (error) {
    return actionFailure(error, 'updateUserAccessAction failed', 'Could not update the user. Please try again.');
  }
}

/** Saves the signed-in shopper's own contact and delivery details. */
export async function updateUserSettingsAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { success: false, error: 'Unauthorized' };

    const validation = userProfileSchema.safeParse(payload);
    if (!validation.success) {
      return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
    }
    const { name, phone, city, address, landmark } = validation.data;

    await mongooseConnect();
    const user = await User.findOneAndUpdate(
      { email: session.user.email },
      { name, phone, city, address, landmark },
      { new: true },
    );
    if (!user) return { success: false, error: 'User not found' };

    revalidatePath('/settings');

    return {
      success: true,
      message: 'Settings updated successfully',
      name: user.name,
      phone: user.phone,
      city: user.city,
      address: user.address,
      landmark: user.landmark,
    };
  } catch (error) {
    console.error('Error updating user settings:', error);
    return { success: false, error: 'Internal Server Error' };
  }
}
