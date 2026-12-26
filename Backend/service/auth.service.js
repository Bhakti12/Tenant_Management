import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { JWT_EXPIRES_IN, JWT_SECRET, SLA_TIME_LIMIT_MINUTES } from '../config/env_config.js';
import { AppError } from '../config/error_handler.js';
import { ROLES } from '../config/rbac_config.js';
import {
  createMembership,
  findActiveMembershipsByUser,
} from '../repository/membership.repository.js';
import {
  createOrganization,
  findOrganizationBySlug,
} from '../repository/organization.repository.js';
import {
  createUser,
  findUserByEmail,
  findUserByEmailWithPassword,
} from '../repository/user.repository.js';
import {
  ensureRbacSeeded,
  getEffectivePermissionsForUser,
  seedUserRolePermissionsFromGroup,
} from './permission.service.js';

function signAuthToken(payload) {
  try {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  } catch (error) {
    throw error;
  }
}

async function generateUniqueSlug(name) {
  try {
    const baseSlug =
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'organization';

    const existing = await findOrganizationBySlug(baseSlug);
    if (!existing) {
      return baseSlug;
    }

    return `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
  } catch (error) {
    throw error;
  }
}

function formatAuthSession({ token, user, organization, role, groupPermissionId, permissions }) {
  try {
    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roleId: role._id,
        groupPermissionId,
      },
      organization: {
        id: organization._id,
        name: organization.name,
        slug: organization.slug,
        settings: organization.settings,
      },
      role: {
        id: role._id,
        name: role.name,
        description: role.description,
      },
      permissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function signup({ organizationName, name, email, password }) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      throw new AppError('Email is already registered', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const [hashedPassword, slug, rbac] = await Promise.all([
      bcrypt.hash(password, 10),
      generateUniqueSlug(organizationName),
      ensureRbacSeeded(),
    ]);

    const adminRole = rbac.roles.find((roleDoc) => roleDoc.name === ROLES.ADMIN);
    if (!adminRole) {
      throw new AppError('Admin role not initialized', 500, 'RBAC_INIT_ERROR');
    }

    const adminGroupPermission = rbac.groupPermissions.find(
      (gp) => gp.roleId.toString() === adminRole._id.toString()
    );

    const user = await createUser({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      roleId: adminRole._id,
      groupPermissionId: adminGroupPermission?._id || null,
    });

    const organization = await createOrganization({
      name: organizationName.trim(),
      slug,
      settings: {
        slaTimeLimitMinutes: SLA_TIME_LIMIT_MINUTES,
      },
    });

    const membership = await createMembership({
      organizationId: organization._id,
      userId: user._id,
      roleId: adminRole._id,
      groupPermissionId: adminGroupPermission?._id || null,
      status: 'active',
      joinedAt: new Date(),
    });

    await seedUserRolePermissionsFromGroup(organization._id, user._id, adminRole._id);

    const { effectivePermissions } = await getEffectivePermissionsForUser(
      organization._id,
      user._id,
      adminRole._id
    );

    const token = signAuthToken({
      userId: user._id.toString(),
      organizationId: organization._id.toString(),
      membershipId: membership._id.toString(),
      sessionVersion: membership.sessionVersion ?? 1,
    });

    return formatAuthSession({
      token,
      user,
      organization,
      role: adminRole,
      groupPermissionId: adminGroupPermission?._id || null,
      permissions: effectivePermissions,
    });
  } catch (error) {
    throw error;
  }
}

export async function login({ email, password, organizationId }) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmailWithPassword(normalizedEmail);

    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const memberships = await findActiveMembershipsByUser(user._id);
    if (!memberships.length) {
      throw new AppError('No active organization membership found', 403, 'NO_ACTIVE_MEMBERSHIP');
    }

    let selectedMembership = memberships[0];
    if (organizationId) {
      selectedMembership = memberships.find(
        (item) => item.organizationId?._id.toString() === organizationId
      );
      if (!selectedMembership) {
        throw new AppError('You do not belong to the requested organization', 403, 'FORBIDDEN');
      }
    }

    const organization = selectedMembership.organizationId;
    const role = selectedMembership.roleId;
    const { effectivePermissions } = await getEffectivePermissionsForUser(
      organization._id,
      user._id,
      role._id
    );

    const token = signAuthToken({
      userId: user._id.toString(),
      organizationId: organization._id.toString(),
      membershipId: selectedMembership._id.toString(),
      sessionVersion: selectedMembership.sessionVersion ?? 1,
    });

    return formatAuthSession({
      token,
      user,
      organization,
      role,
      groupPermissionId:
        selectedMembership.groupPermissionId?._id || user.groupPermissionId || null,
      permissions: effectivePermissions,
    });
  } catch (error) {
    throw error;
  }
}

export function formatCurrentSession(auth) {
  try {
    return {
      user: {
        id: auth.user._id,
        name: auth.user.name,
        email: auth.user.email,
        roleId: auth.role._id,
        groupPermissionId:
          auth.membership.groupPermissionId?._id || auth.user.groupPermissionId || null,
      },
      organization: {
        id: auth.organization._id,
        name: auth.organization.name,
        slug: auth.organization.slug,
        settings: auth.organization.settings,
      },
      role: {
        id: auth.role._id,
        name: auth.role.name,
        description: auth.role.description,
      },
      permissions: auth.permissions,
    };
  } catch (error) {
    throw error;
  }
}
