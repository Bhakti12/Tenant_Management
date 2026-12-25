import GroupPermission from '../model/group_permission.model.js';

export async function upsertGroupPermission(roleId, permissionIds) {
  try {
    return await GroupPermission.findOneAndUpdate(
      { roleId },
      { $set: { permissions: permissionIds } },
      { upsert: true, returnDocument: 'after' }
    ).populate('permissions');
  } catch (error) {
    throw error;
  }
}

export async function findGroupPermissionByRole(roleId) {
  try {
    return await GroupPermission.findOne({ roleId }).populate('permissions');
  } catch (error) {
    throw error;
  }
}

export async function findAllGroupPermissions() {
  try {
    return await GroupPermission.find({}).populate('permissions');
  } catch (error) {
    throw error;
  }
}
