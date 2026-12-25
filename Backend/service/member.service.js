import bcrypt from 'bcryptjs';
import { AppError } from '../config/error_handler.js';
import { PERMISSIONS, ROLES } from '../config/rbac_config.js';
import {
  countActiveMembersByRole,
  createMembership,
  findMembershipByIdInOrg,
  findMembershipByOrgAndUser,
  findMembershipsByOrg,
  updateMembershipByIdInOrg,
} from '../repository/membership.repository.js';
import { findAllPermissions, findPermissionsByKeys } from '../repository/permission.repository.js';
import { findRolePermissionsByOrg, findRolePermissionsByRole } from '../repository/role_permission.repository.js';
import { findRoleByOrgAndName, findRolesByOrg } from '../repository/role.repository.js';
import { createUser, findUserByEmail } from '../repository/user.repository.js';
import {
  deleteUserPermissionsInOrg,
  findUserPermissionsByOrg,
  findUserPermissionsByUserInOrg,
  replaceUserPermissionsInOrg,
} from '../repository/user_permission.repository.js';
import { computeEffectivePermissions, getEffectivePermissionsForUser } from './permission.service.js';

function formatMemberRecord(membership, rolePermissionDocs, userPermissionDocs) {
  try {
    const { rolePermissions, overrides, effectivePermissions } = computeEffectivePermissions(
      rolePermissionDocs,
      userPermissionDocs
    );

    return {
      id: membership._id,
      userId: membership.userId?._id,
      name: membership.userId?.name,
      email: membership.userId?.email,
      status: membership.status,
      joinedAt: membership.joinedAt,
      role: {
        id: membership.roleId?._id,
        name: membership.roleId?.name,
        description: membership.roleId?.description,
      },
      rolePermissions,
      overrides,
      effectivePermissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function listOrganizationMembers(organizationId) {
  try {
    const [memberships, roles, permissions, rolePermissionDocs, userPermissionDocs] =
      await Promise.all([
        findMembershipsByOrg(organizationId),
        findRolesByOrg(organizationId),
        findAllPermissions(),
        findRolePermissionsByOrg(organizationId),
        findUserPermissionsByOrg(organizationId),
      ]);

    const rolePermByRoleId = new Map();
    for (const rp of rolePermissionDocs) {
      const key = rp.roleId.toString();
      if (!rolePermByRoleId.has(key)) {
        rolePermByRoleId.set(key, []);
      }
      rolePermByRoleId.get(key).push(rp);
    }

    const userPermByUserId = new Map();
    for (const up of userPermissionDocs) {
      const key = up.userId.toString();
      if (!userPermByUserId.has(key)) {
        userPermByUserId.set(key, []);
      }
      userPermByUserId.get(key).push(up);
    }

    const members = memberships.map((membership) =>
      formatMemberRecord(
        membership,
        rolePermByRoleId.get(membership.roleId?._id.toString()) || [],
        userPermByUserId.get(membership.userId?._id.toString()) || []
      )
    );

    const formattedRoles = roles.map((roleDoc) => ({
      id: roleDoc._id,
      name: roleDoc.name,
      description: roleDoc.description,
      defaultPermissions: (rolePermByRoleId.get(roleDoc._id.toString()) || [])
        .map((rp) => rp.permissionId?.key)
        .filter(Boolean),
    }));

    const formattedPermissions = permissions.map((perm) => ({
      id: perm._id,
      key: perm.key,
      description: perm.description,
      module: perm.module,
    }));

    return {
      members,
      roles: formattedRoles,
      permissions: formattedPermissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function addOrganizationMember(organizationId, { name, email, password, role }) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const targetRole = await findRoleByOrgAndName(organizationId, role);

    if (!targetRole) {
      throw new AppError('Role not found in organization', 404, 'ROLE_NOT_FOUND');
    }

    let user = await findUserByEmail(normalizedEmail);
    if (!user) {
      if (!password || password.length < 6) {
        throw new AppError(
          'Password of at least 6 characters is required for a new user',
          400,
          'PASSWORD_REQUIRED'
        );
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      user = await createUser({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
      });
    }

    const existingMembership = await findMembershipByOrgAndUser(organizationId, user._id);
    if (existingMembership && existingMembership.status === 'active') {
      throw new AppError(
        'User is already a member of this organization',
        409,
        'MEMBER_ALREADY_EXISTS'
      );
    }

    let membership;
    if (existingMembership) {
      await deleteUserPermissionsInOrg(organizationId, user._id);
      membership = await updateMembershipByIdInOrg(existingMembership._id, organizationId, {
        roleId: targetRole._id,
        status: 'active',
        joinedAt: new Date(),
      });
    } else {
      const created = await createMembership({
        organizationId,
        userId: user._id,
        roleId: targetRole._id,
        status: 'active',
        joinedAt: new Date(),
      });
      membership = await findMembershipByIdInOrg(created._id, organizationId);
    }

    const [rolePermissionDocs, userPermissionDocs] = await Promise.all([
      findRolePermissionsByRole(organizationId, targetRole._id),
      findUserPermissionsByUserInOrg(organizationId, user._id),
    ]);

    const member = formatMemberRecord(membership, rolePermissionDocs, userPermissionDocs);

    return {
      member,
      audit: {
        entityId: member.id,
        description: `Added ${user.email} with role ${targetRole.name}`,
        changes: {
          before: null,
          after: {
            email: user.email,
            role: targetRole.name,
            status: 'active',
          },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function changeMemberRole(organizationId, memberId, { role }) {
  try {
    const membership = await findMembershipByIdInOrg(memberId, organizationId);
    if (!membership || membership.status !== 'active') {
      throw new AppError('Member not found in organization', 404, 'MEMBER_NOT_FOUND');
    }

    const targetRole = await findRoleByOrgAndName(organizationId, role);
    if (!targetRole) {
      throw new AppError('Role not found in organization', 404, 'ROLE_NOT_FOUND');
    }

    const previousRoleName = membership.roleId?.name;
    if (previousRoleName === ROLES.ADMIN && targetRole.name !== ROLES.ADMIN) {
      const adminCount = await countActiveMembersByRole(organizationId, membership.roleId._id);
      if (adminCount <= 1) {
        throw new AppError(
          'Cannot change role of the last active admin in the organization',
          400,
          'LAST_ADMIN_REQUIRED'
        );
      }
    }

    await deleteUserPermissionsInOrg(organizationId, membership.userId._id);

    const updatedMembership = await updateMembershipByIdInOrg(membership._id, organizationId, {
      roleId: targetRole._id,
    });

    const rolePermissionDocs = await findRolePermissionsByRole(organizationId, targetRole._id);
    const member = formatMemberRecord(updatedMembership, rolePermissionDocs, []);

    return {
      member,
      audit: {
        entityId: membership._id,
        description: `Changed role for ${membership.userId.email} from ${previousRoleName} to ${targetRole.name}`,
        changes: {
          before: { role: previousRoleName },
          after: { role: targetRole.name },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function updateMemberPermissions(
  organizationId,
  actorUserId,
  memberId,
  { permissions }
) {
  try {
    const membership = await findMembershipByIdInOrg(memberId, organizationId);
    if (!membership || membership.status !== 'active') {
      throw new AppError('Member not found in organization', 404, 'MEMBER_NOT_FOUND');
    }

    const uniqueRequested = Array.from(new Set(permissions));

    if (
      membership.roleId?.name === ROLES.ADMIN &&
      !uniqueRequested.includes(PERMISSIONS.MEMBER_MANAGE)
    ) {
      const adminCount = await countActiveMembersByRole(organizationId, membership.roleId._id);
      if (adminCount <= 1) {
        throw new AppError(
          'Cannot revoke member management permission from the last active admin',
          400,
          'LAST_ADMIN_REQUIRED'
        );
      }
    }

    const [rolePermissionDocs, previousPermResult] = await Promise.all([
      findRolePermissionsByRole(organizationId, membership.roleId._id),
      getEffectivePermissionsForUser(organizationId, membership.userId._id, membership.roleId._id),
    ]);

    const roleDefaultKeys = new Set(
      rolePermissionDocs.map((rp) => rp.permissionId?.key).filter(Boolean)
    );
    const allPermissionDocs = await findPermissionsByKeys(
      Array.from(new Set([...uniqueRequested, ...roleDefaultKeys]))
    );

    const requestedSet = new Set(uniqueRequested);
    const permIdByKey = new Map(allPermissionDocs.map((perm) => [perm.key, perm._id]));
    const overridesToInsert = [];

    for (const defaultKey of roleDefaultKeys) {
      if (!requestedSet.has(defaultKey)) {
        const permissionId = permIdByKey.get(defaultKey);
        if (permissionId) {
          overridesToInsert.push({
            organizationId,
            userId: membership.userId._id,
            permissionId,
            effect: 'deny',
            createdBy: actorUserId,
          });
        }
      }
    }

    for (const reqKey of requestedSet) {
      if (!roleDefaultKeys.has(reqKey)) {
        const permissionId = permIdByKey.get(reqKey);
        if (permissionId) {
          overridesToInsert.push({
            organizationId,
            userId: membership.userId._id,
            permissionId,
            effect: 'allow',
            createdBy: actorUserId,
          });
        }
      }
    }

    await replaceUserPermissionsInOrg(organizationId, membership.userId._id, overridesToInsert);

    const updatedUserPermissionDocs = await findUserPermissionsByUserInOrg(
      organizationId,
      membership.userId._id
    );
    const member = formatMemberRecord(membership, rolePermissionDocs, updatedUserPermissionDocs);

    return {
      member,
      audit: {
        entityId: membership.userId._id,
        description: `Updated permissions for ${membership.userId.email}`,
        changes: {
          before: { permissions: previousPermResult.effectivePermissions },
          after: { permissions: member.effectivePermissions },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function removeMember(organizationId, actorUserId, memberId) {
  try {
    const membership = await findMembershipByIdInOrg(memberId, organizationId);
    if (!membership || membership.status !== 'active') {
      throw new AppError('Member not found in organization', 404, 'MEMBER_NOT_FOUND');
    }

    if (membership.userId._id.toString() === actorUserId.toString()) {
      throw new AppError(
        'You cannot remove yourself from the organization',
        400,
        'CANNOT_REMOVE_SELF'
      );
    }

    if (membership.roleId?.name === ROLES.ADMIN) {
      const adminCount = await countActiveMembersByRole(organizationId, membership.roleId._id);
      if (adminCount <= 1) {
        throw new AppError(
          'Cannot remove the last active admin from the organization',
          400,
          'LAST_ADMIN_REQUIRED'
        );
      }
    }

    await Promise.all([
      updateMembershipByIdInOrg(membership._id, organizationId, { status: 'removed' }),
      deleteUserPermissionsInOrg(organizationId, membership.userId._id),
    ]);

    return {
      result: {
        id: membership._id,
        email: membership.userId.email,
        status: 'removed',
      },
      audit: {
        entityId: membership._id,
        description: `Removed ${membership.userId.email} from organization`,
        changes: {
          before: { status: 'active', role: membership.roleId?.name },
          after: { status: 'removed' },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}
