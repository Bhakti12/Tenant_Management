import Role from '../model/role.model.js';

export async function insertManyRoles(roles) {
  try {
    return await Role.insertMany(roles);
  } catch (error) {
    throw error;
  }
}

export async function findRoleByOrgAndName(organizationId, name) {
  try {
    return await Role.findOne({ organizationId, name });
  } catch (error) {
    throw error;
  }
}

export async function findRolesByOrg(organizationId) {
  try {
    return await Role.find({ organizationId });
  } catch (error) {
    throw error;
  }
}

export async function findRoleByIdInOrg(id, organizationId) {
  try {
    return await Role.findOne({ _id: id, organizationId });
  } catch (error) {
    throw error;
  }
}
