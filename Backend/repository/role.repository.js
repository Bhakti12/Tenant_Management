import Role from '../model/role.model.js';

export async function upsertRoles(definitions) {
  try {
    const operations = definitions.map((item) => ({
      updateOne: {
        filter: { name: item.name },
        update: {
          $set: {
            description: item.description,
            isSystemRole: item.isSystemRole,
          },
        },
        upsert: true,
      },
    }));

    return await Role.bulkWrite(operations);
  } catch (error) {
    throw error;
  }
}

export async function findRoleByName(name) {
  try {
    return await Role.findOne({ name });
  } catch (error) {
    throw error;
  }
}

export async function findAllRoles() {
  try {
    return await Role.find({}).sort({ name: 1 });
  } catch (error) {
    throw error;
  }
}
