import { PERMISSION_DEFINITIONS } from '../config/rbac_config.js';
import {
  findAllPermissions,
  upsertPermissions,
} from '../repository/permission.repository.js';
import { findRolePermissionsByRole } from '../repository/role_permission.repository.js';
import { findUserPermissionsByUserInOrg } from '../repository/user_permission.repository.js';

export async function ensurePermissionsSeeded() {
  try {
    await upsertPermissions(PERMISSION_DEFINITIONS);
    return await findAllPermissions();
  } catch (error) {
    throw error;
  }
}

export function computeEffectivePermissions(rolePermissionDocs, userPermissionDocs) {
  try {
    const roleDefaults = rolePermissionDocs
      .map((item) => item.permissionId?.key)
      .filter(Boolean);

    const effectiveSet = new Set(roleDefaults);
    const overrides = [];

    for (const override of userPermissionDocs) {
      const key = override.permissionId?.key;
      if (!key) continue;

      overrides.push({
        key,
        effect: override.effect,
      });

      if (override.effect === 'allow') {
        effectiveSet.add(key);
      } else if (override.effect === 'deny') {
        effectiveSet.delete(key);
      }
    }

    return {
      rolePermissions: roleDefaults,
      overrides,
      effectivePermissions: Array.from(effectiveSet),
    };
  } catch (error) {
    throw error;
  }
}

export async function getEffectivePermissionsForUser(organizationId, userId, roleId) {
  try {
    const [rolePermissionDocs, userPermissionDocs] = await Promise.all([
      findRolePermissionsByRole(organizationId, roleId),
      findUserPermissionsByUserInOrg(organizationId, userId),
    ]);

    return computeEffectivePermissions(rolePermissionDocs, userPermissionDocs);
  } catch (error) {
    throw error;
  }
}
