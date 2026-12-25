import Permission from '../model/permission.model.js';

export async function findAllPermissions() {
  try {
    return await Permission.find({}).sort({ module: 1, key: 1 });
  } catch (error) {
    throw error;
  }
}

export async function findPermissionsByKeys(keys) {
  try {
    return await Permission.find({ key: { $in: keys } });
  } catch (error) {
    throw error;
  }
}

export async function upsertPermissions(definitions) {
  try {
    const operations = definitions.map((item) => ({
      updateOne: {
        filter: { key: item.key },
        update: {
          $set: {
            description: item.description,
            module: item.module,
          },
        },
        upsert: true,
      },
    }));

    return await Permission.bulkWrite(operations);
  } catch (error) {
    throw error;
  }
}
