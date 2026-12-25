import UserPermission from '../model/user_permission.model.js';

export async function findUserPermissionsByUserInOrg(organizationId, userId) {
  try {
    return await UserPermission.find({ organizationId, userId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}

export async function findUserPermissionsByOrg(organizationId) {
  try {
    return await UserPermission.find({ organizationId }).populate('permissionId');
  } catch (error) {
    throw error;
  }
}

export async function replaceUserPermissionsInOrg(organizationId, userId, items) {
  try {
    await UserPermission.deleteMany({ organizationId, userId });

    if (!items.length) {
      return [];
    }

    return await UserPermission.insertMany(items);
  } catch (error) {
    throw error;
  }
}

export async function deleteUserPermissionsInOrg(organizationId, userId) {
  try {
    return await UserPermission.deleteMany({ organizationId, userId });
  } catch (error) {
    throw error;
  }
}
