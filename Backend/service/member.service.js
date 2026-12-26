import bcrypt from 'bcryptjs';
import { AppError } from '../config/error_handler.js';
import { ALLOWED_ROLE_CHANGES, PERMISSIONS, ROLES } from '../config/rbac_config.js';
import {
  findAllGroupPermissions,
  findGroupPermissionByRole,
} from '../repository/group_permission.repository.js';
import {
  countActiveMembersByRole,
  createMembership,
  findMembershipByIdInOrg,
  findMembershipByOrgAndUser,
  findMembershipsByOrg,
  updateMembershipByIdInOrg,
} from '../repository/membership.repository.js';
import { findAllPermissions } from '../repository/permission.repository.js';
import { findAllRoles, findRoleByName } from '../repository/role.repository.js';
import {
  deleteUserRolePermissions,
  findOrgRolePermissions,
  findUserRolePermissions,
  replaceUserRolePermissions,
} from '../repository/role_permission.repository.js';
import { createUser, findUserByEmail, updateUserById } from '../repository/user.repository.js';
import {
  computeEffectivePermissions,
  getEffectivePermissionsForUser,
  seedUserRolePermissionsFromGroup,
} from './permission.service.js';
import { disconnectUserFromOrganization, emitToOrganization } from './realtime.service.js';

function formatMemberRecord(membership, groupPermissionDoc, userRolePermissionDocs) {
  try {
    const { rolePermissions, overrides, effectivePermissions, assignedPermissions } =
      computeEffectivePermissions(groupPermissionDoc, userRolePermissionDocs);

    return {
      id: membership._id,
      userId: membership.userId?._id,
      name: membership.userId?.name,
      email: membership.userId?.email,
      status: membership.status,
      joinedAt: membership.joinedAt,
      groupPermissionId: membership.groupPermissionId?._id || groupPermissionDoc?._id || null,
      role: {
        id: membership.roleId?._id,
        name: membership.roleId?.name,
        description: membership.roleId?.description,
      },
      rolePermissions,
      overrides,
      assignedPermissions,
      effectivePermissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function listOrganizationMembers(organizationId) {
  try {
    const [memberships, roles, permissions, groupPermissions, orgRolePermissions] =
      await Promise.all([
        findMembershipsByOrg(organizationId),
        findAllRoles(),
        findAllPermissions(),
        findAllGroupPermissions(),
        findOrgRolePermissions(organizationId),
      ]);

    const groupPermByRoleId = new Map(
      groupPermissions.map((gp) => [gp.roleId.toString(), gp])
    );

    const rolePermByUserId = new Map();
    for (const row of orgRolePermissions) {
      const key = row.userId.toString();
      if (!rolePermByUserId.has(key)) {
        rolePermByUserId.set(key, []);
      }
      rolePermByUserId.get(key).push(row);
    }

    const members = memberships.map((membership) =>
      formatMemberRecord(
        membership,
        groupPermByRoleId.get(membership.roleId?._id.toString()),
        rolePermByUserId.get(membership.userId?._id.toString()) || []
      )
    );

    const formattedRoles = roles.map((roleDoc) => {
      const gp = groupPermByRoleId.get(roleDoc._id.toString());
      return {
        id: roleDoc._id,
        name: roleDoc.name,
        description: roleDoc.description,
        groupPermissionId: gp?._id || null,
        defaultPermissions: (gp?.permissions || []).map((perm) => perm.key),
      };
    });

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
    const targetRole = await findRoleByName(role);

    if (!targetRole) {
      throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    const groupPermission = await findGroupPermissionByRole(targetRole._id);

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
        roleId: targetRole._id,
        groupPermissionId: groupPermission?._id || null,
      });
    } else {
      user = await updateUserById(user._id, {
        roleId: targetRole._id,
        groupPermissionId: groupPermission?._id || null,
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
      membership = await updateMembershipByIdInOrg(existingMembership._id, organizationId, {
        roleId: targetRole._id,
        groupPermissionId: groupPermission?._id || null,
        status: 'active',
        joinedAt: new Date(),
      });
    } else {
      const created = await createMembership({
        organizationId,
        userId: user._id,
        roleId: targetRole._id,
        groupPermissionId: groupPermission?._id || null,
        status: 'active',
        joinedAt: new Date(),
      });
      membership = await findMembershipByIdInOrg(created._id, organizationId);
    }

    await seedUserRolePermissionsFromGroup(organizationId, user._id, targetRole._id);
    const userRolePermissions = await findUserRolePermissions(organizationId, user._id);

    const member = formatMemberRecord(membership, groupPermission, userRolePermissions);
    emitToOrganization(organizationId, 'member:added', { member });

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

export async function changeMemberRole(organizationId, actorUserId, memberId, { role }) {
  try {
    const membership = await findMembershipByIdInOrg(memberId, organizationId);
    if (!membership || membership.status !== 'active') {
      throw new AppError('Member not found in organization', 404, 'MEMBER_NOT_FOUND');
    }

    if (membership.userId._id.toString() === actorUserId.toString()) {
      throw new AppError('You cannot change your own role', 403, 'CANNOT_MODIFY_SELF');
    }

    const targetRole = await findRoleByName(role);
    if (!targetRole) {
      throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    const previousRoleName = membership.roleId?.name;
    const allowedTargets = ALLOWED_ROLE_CHANGES[previousRoleName] || [];
    if (!allowedTargets.includes(targetRole.name)) {
      throw new AppError(
        `Cannot change role from ${previousRoleName} to ${targetRole.name}`,
        403,
        'ROLE_CHANGE_NOT_ALLOWED'
      );
    }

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

    const groupPermission = await findGroupPermissionByRole(targetRole._id);

    const [updatedMembership] = await Promise.all([
      updateMembershipByIdInOrg(membership._id, organizationId, {
        $set: {
          roleId: targetRole._id,
          groupPermissionId: groupPermission?._id || null,
        },
        $inc: {
          sessionVersion: 1,
        },
      }),
      updateUserById(membership.userId._id, {
        roleId: targetRole._id,
        groupPermissionId: groupPermission?._id || null,
      }),
    ]);

    await seedUserRolePermissionsFromGroup(
      organizationId,
      membership.userId._id,
      targetRole._id
    );
    const userRolePermissions = await findUserRolePermissions(
      organizationId,
      membership.userId._id
    );

    const member = formatMemberRecord(updatedMembership, groupPermission, userRolePermissions);
    emitToOrganization(organizationId, 'member:updated', { member });
    disconnectUserFromOrganization(
      organizationId,
      membership.userId._id,
      'Your role was updated by an Admin. Please log in again.'
    );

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

    if (membership.userId._id.toString() === actorUserId.toString()) {
      throw new AppError('You cannot change your own permissions', 403, 'CANNOT_MODIFY_SELF');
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

    const [allPermissions, groupPermission, previousPermResult] = await Promise.all([
      findAllPermissions(),
      findGroupPermissionByRole(membership.roleId._id),
      getEffectivePermissionsForUser(organizationId, membership.userId._id, membership.roleId._id),
    ]);

    const requestedSet = new Set(uniqueRequested);
    const items = allPermissions.map((perm) => ({
      organizationId,
      userId: membership.userId._id,
      roleId: membership.roleId._id,
      permissionId: perm._id,
      assigned: requestedSet.has(perm.key) ? 1 : 0,
    }));

    await replaceUserRolePermissions(organizationId, membership.userId._id, items);

    const [updatedMembership, updatedRolePermissions] = await Promise.all([
      updateMembershipByIdInOrg(membership._id, organizationId, {
        $inc: { sessionVersion: 1 },
      }),
      findUserRolePermissions(organizationId, membership.userId._id),
    ]);

    const member = formatMemberRecord(
      updatedMembership || membership,
      groupPermission,
      updatedRolePermissions
    );
    emitToOrganization(organizationId, 'member:updated', { member });
    disconnectUserFromOrganization(
      organizationId,
      membership.userId._id,
      'Your permissions were updated by an Admin. Please log in again.'
    );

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
      updateMembershipByIdInOrg(membership._id, organizationId, {
        $set: { status: 'removed' },
        $inc: { sessionVersion: 1 },
      }),
      deleteUserRolePermissions(organizationId, membership.userId._id),
    ]);
    emitToOrganization(organizationId, 'member:removed', {
      memberId: membership._id.toString(),
      userId: membership.userId._id.toString(),
    });
    disconnectUserFromOrganization(
      organizationId,
      membership.userId._id,
      'Your organization access was removed. Please contact an Admin.'
    );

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
