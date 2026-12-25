import Membership from '../model/membership.model.js';

export async function createMembership(data) {
  try {
    return await Membership.create(data);
  } catch (error) {
    throw error;
  }
}

export async function findMembershipByOrgAndUser(organizationId, userId) {
  try {
    return await Membership.findOne({ organizationId, userId });
  } catch (error) {
    throw error;
  }
}

export async function findMembershipByIdInOrg(id, organizationId) {
  try {
    return await Membership.findOne({ _id: id, organizationId })
      .populate('userId', 'name email roleId groupPermissionId')
      .populate('roleId', 'name description')
      .populate('groupPermissionId');
  } catch (error) {
    throw error;
  }
}

export async function findActiveMembershipForAuth(membershipId, organizationId, userId) {
  try {
    return await Membership.findOne({
      _id: membershipId,
      organizationId,
      userId,
      status: 'active',
    })
      .populate('userId', 'name email roleId groupPermissionId')
      .populate('organizationId', 'name slug settings')
      .populate('roleId', 'name description')
      .populate('groupPermissionId');
  } catch (error) {
    throw error;
  }
}

export async function findActiveMembershipsByUser(userId) {
  try {
    return await Membership.find({ userId, status: 'active' })
      .populate('organizationId', 'name slug settings')
      .populate('roleId', 'name description')
      .populate('groupPermissionId');
  } catch (error) {
    throw error;
  }
}

export async function findMembershipsByOrg(organizationId) {
  try {
    return await Membership.find({ organizationId, status: { $ne: 'removed' } })
      .populate('userId', 'name email roleId groupPermissionId')
      .populate('roleId', 'name description')
      .populate('groupPermissionId')
      .sort({ joinedAt: 1, _id: 1 });
  } catch (error) {
    throw error;
  }
}

export async function countActiveMembersByRole(organizationId, roleId) {
  try {
    return await Membership.countDocuments({
      organizationId,
      roleId,
      status: 'active',
    });
  } catch (error) {
    throw error;
  }
}

export async function updateMembershipByIdInOrg(id, organizationId, update) {
  try {
    return await Membership.findOneAndUpdate({ _id: id, organizationId }, update, {
      returnDocument: 'after',
      runValidators: true,
    })
      .populate('userId', 'name email roleId groupPermissionId')
      .populate('roleId', 'name description')
      .populate('groupPermissionId');
  } catch (error) {
    throw error;
  }
}
