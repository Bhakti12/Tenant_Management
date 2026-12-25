import RolePermission from '../model/role_permission.model.js';

export async function insertManyRolePermissions(items) {
  try {
    return await RolePermission.insertMany(items);
  } catch (error) {
    throw error;
  }
}

export async function findRolePermissionsByRole(organizationId, roleId) {
  try {
    return await RolePermission.find({ organizationId, roleId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}

export async function findRolePermissionsByOrg(organizationId) {
  try {
    return await RolePermission.find({ organizationId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}
