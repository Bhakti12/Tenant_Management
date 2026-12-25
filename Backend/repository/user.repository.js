import User from '../model/user.model.js';

export async function createUser(data) {
  try {
    return await User.create(data);
  } catch (error) {
    throw error;
  }
}

export async function findUserByEmail(email) {
  try {
    return await User.findOne({ email });
  } catch (error) {
    throw error;
  }
}

export async function findUserByEmailWithPassword(email) {
  try {
    return await User.findOne({ email }).select('+password');
  } catch (error) {
    throw error;
  }
}

export async function findUserById(id) {
  try {
    return await User.findById(id);
  } catch (error) {
    throw error;
  }
}

export async function updateUserById(id, update) {
  try {
    return await User.findByIdAndUpdate(id, update, {
      returnDocument: 'after',
      runValidators: true,
    });
  } catch (error) {
    throw error;
  }
}
