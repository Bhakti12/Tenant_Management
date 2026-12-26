import {
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
  VALID_PERMISSION_KEYS,
} from '../config/rbac_config.js';
import GroupPermission from '../model/group_permission.model.js';
import Membership from '../model/membership.model.js';
import Permission from '../model/permission.model.js';
import Role from '../model/role.model.js';
import RolePermission from '../model/role_permission.model.js';
import {
  findAllGroupPermissions,
  findGroupPermissionByRole,
  upsertGroupPermission,
} from '../repository/group_permission.repository.js';
import { findAllPermissions, upsertPermissions } from '../repository/permission.repository.js';
import { findAllRoles, upsertRoles } from '../repository/role.repository.js';
import {
  findUserRolePermissions,
  replaceUserRolePermissions,
} from '../repository/role_permission.repository.js';

export async function ensureRbacSeeded() {
  try {
    await Promise.all([
      Role.syncIndexes(),
      Permission.syncIndexes(),
      GroupPermission.syncIndexes(),
      RolePermission.syncIndexes(),
    ]);

    const obsoletePermissions = await Permission.find({
      key: { $nin: VALID_PERMISSION_KEYS },
    }).select('_id');

    if (obsoletePermissions.length > 0) {
      const obsoleteIds = obsoletePermissions.map((p) => p._id);
      await Promise.all([
        RolePermission.deleteMany({ permissionId: { $in: obsoleteIds } }),
        Permission.deleteMany({ _id: { $in: obsoleteIds } }),
      ]);
    }

    await Promise.all([
      upsertPermissions(PERMISSION_DEFINITIONS),
      upsertRoles(ROLE_DEFINITIONS),
    ]);

    const [allPermissions, allRoles] = await Promise.all([
      findAllPermissions(),
      findAllRoles(),
    ]);

    const permIdByKey = new Map(allPermissions.map((perm) => [perm.key, perm._id]));
    const roleByName = new Map(allRoles.map((role) => [role.name, role]));

    for (const def of ROLE_DEFINITIONS) {
      const roleDoc = roleByName.get(def.name);
      if (!roleDoc) continue;

      const permissionIds = def.permissions
        .map((key) => permIdByKey.get(key))
        .filter(Boolean);

      await upsertGroupPermission(roleDoc._id, permissionIds);
    }

    const groupPermissions = await findAllGroupPermissions();
    const defaultSetByRoleId = new Map(
      groupPermissions.map((gp) => [
        gp.roleId.toString(),
        new Set((gp.permissions || []).map((p) => p._id.toString())),
      ])
    );

    const activeMemberships = await Membership.find({ status: 'active' }).lean();
    for (const membership of activeMemberships) {
      const existingRows = await RolePermission.find({
        organizationId: membership.organizationId,
        userId: membership.userId,
      }).lean();

      const existingPermIds = new Set(existingRows.map((r) => r.permissionId.toString()));
      const defaultSet = defaultSetByRoleId.get(membership.roleId.toString()) || new Set();
      const missingDocs = allPermissions
        .filter((perm) => !existingPermIds.has(perm._id.toString()))
        .map((perm) => ({
          organizationId: membership.organizationId,
          userId: membership.userId,
          roleId: membership.roleId,
          permissionId: perm._id,
          assigned: defaultSet.has(perm._id.toString()) ? 1 : 0,
        }));

      if (missingDocs.length > 0) {
        await RolePermission.insertMany(missingDocs);
      }
    }

    return {
      permissions: allPermissions,
      roles: allRoles,
      groupPermissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function seedUserRolePermissionsFromGroup(organizationId, userId, roleId) {
  try {
    const [allPermissions, groupPermission] = await Promise.all([
      findAllPermissions(),
      findGroupPermissionByRole(roleId),
    ]);

    const defaultPermIdSet = new Set(
      (groupPermission?.permissions || []).map((perm) => perm._id.toString())
    );

    const items = allPermissions.map((perm) => ({
      organizationId,
      userId,
      roleId,
      permissionId: perm._id,
      assigned: defaultPermIdSet.has(perm._id.toString()) ? 1 : 0,
    }));

    return await replaceUserRolePermissions(organizationId, userId, items);
  } catch (error) {
    throw error;
  }
}

export function computeEffectivePermissions(groupPermissionDoc, userRolePermissionDocs) {
  try {
    const rolePermissions = (groupPermissionDoc?.permissions || [])
      .map((perm) => perm?.key)
      .filter(Boolean);
    const defaultSet = new Set(rolePermissions);

    if (!userRolePermissionDocs || userRolePermissionDocs.length === 0) {
      return {
        rolePermissions,
        overrides: [],
        effectivePermissions: rolePermissions,
        assignedPermissions: rolePermissions.map((key) => ({ key, assigned: 1 })),
      };
    }

    const effectivePermissions = [];
    const assignedPermissions = [];
    const overrides = [];

    for (const row of userRolePermissionDocs) {
      const key = row.permissionId?.key;
      if (!key) continue;

      const assigned = row.assigned === 1 ? 1 : 0;
      assignedPermissions.push({ key, assigned });

      if (assigned === 1) {
        effectivePermissions.push(key);
      }

      const isDefault = defaultSet.has(key);
      if (assigned === 1 && !isDefault) {
        overrides.push({ key, assigned: 1, effect: 'allow' });
      } else if (assigned === 0 && isDefault) {
        overrides.push({ key, assigned: 0, effect: 'deny' });
      }
    }

    return {
      rolePermissions,
      overrides,
      effectivePermissions,
      assignedPermissions,
    };
  } catch (error) {
    throw error;
  }
}

export async function getEffectivePermissionsForUser(organizationId, userId, roleId) {
  try {
    const [groupPermissionDoc, userRolePermissionDocs] = await Promise.all([
      findGroupPermissionByRole(roleId),
      findUserRolePermissions(organizationId, userId),
    ]);

    return computeEffectivePermissions(groupPermissionDoc, userRolePermissionDocs);
  } catch (error) {
    throw error;
  }
}
