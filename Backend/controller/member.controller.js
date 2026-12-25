import sendResponse from '../config/response_handler.js';
import {
  addOrganizationMember,
  changeMemberRole,
  listOrganizationMembers,
  removeMember,
  updateMemberPermissions,
} from '../service/member.service.js';

export async function listMembersController(req, res, next) {
  try {
    const data = await listOrganizationMembers(req.auth.organization._id);

    return sendResponse(res, {
      statusCode: 200,
      message: 'Organization members fetched successfully',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function addMemberController(req, res, next) {
  try {
    const { member, audit } = await addOrganizationMember(req.auth.organization._id, req.body);
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 201,
      message: 'Member added successfully',
      data: member,
    });
  } catch (error) {
    return next(error);
  }
}

export async function changeMemberRoleController(req, res, next) {
  try {
    const { member, audit } = await changeMemberRole(
      req.auth.organization._id,
      req.auth.user._id,
      req.params.memberId,
      req.body
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 200,
      message: 'Member role updated successfully',
      data: member,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateMemberPermissionsController(req, res, next) {
  try {
    const { member, audit } = await updateMemberPermissions(
      req.auth.organization._id,
      req.auth.user._id,
      req.params.memberId,
      req.body
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 200,
      message: 'Member permissions updated successfully',
      data: member,
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeMemberController(req, res, next) {
  try {
    const { result, audit } = await removeMember(
      req.auth.organization._id,
      req.auth.user._id,
      req.params.memberId
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 200,
      message: 'Member removed successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
