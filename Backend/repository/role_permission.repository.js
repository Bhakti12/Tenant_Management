import RolePermission from '../model/role_permission.model.js';

export async function replaceUserRolePermissions(organizationId, userId, items) {
  try {
    await RolePermission.deleteMany({ organizationId, userId });

    if (!items.length) {
      return [];
    }

    return await RolePermission.insertMany(items);
  } catch (error) {
    throw error;
  }
}

export async function findUserRolePermissions(organizationId, userId) {
  try {
    return await RolePermission.find({ organizationId, userId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}

export async function findAssignedUserRolePermissions(organizationId, userId) {
  try {
    return await RolePermission.find({ organizationId, userId, assigned: 1 }).populate(
      'permissionId'
    );
  } catch (error) {
    throw error;
  }
}

export async function findOrgRolePermissions(organizationId) {
  try {
    return await RolePermission.find({ organizationId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}

export async function deleteUserRolePermissions(organizationId, userId) {
  try {
    return await RolePermission.deleteMany({ organizationId, userId });
  } catch (error) {
    throw error;
  }
}
