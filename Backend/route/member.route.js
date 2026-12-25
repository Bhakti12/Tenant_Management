import { Router } from 'express';
import { PERMISSIONS } from '../config/rbac_config.js';
import {
  addMemberController,
  changeMemberRoleController,
  listMembersController,
  removeMemberController,
  updateMemberPermissionsController,
} from '../controller/member.controller.js';
import auditLog from '../middleware/audit.middleware.js';
import { authenticate, authorizePermission } from '../middleware/auth.middleware.js';
import {
  validateAddMember,
  validateMemberIdParam,
  validateUpdateMemberPermissions,
  validateUpdateMemberRole,
} from '../validation/member.validation.js';

const router = Router();

router.use(authenticate, authorizePermission(PERMISSIONS.MEMBER_MANAGE));

router.get('/', listMembersController);
router.post(
  '/',
  validateAddMember,
  auditLog({ action: 'MEMBER_ADDED', entity: 'MEMBERSHIP' }),
  addMemberController
);
router.patch(
  '/:memberId/role',
  validateUpdateMemberRole,
  auditLog({ action: 'MEMBER_ROLE_CHANGED', entity: 'MEMBERSHIP' }),
  changeMemberRoleController
);
router.put(
  '/:memberId/permissions',
  validateUpdateMemberPermissions,
  auditLog({ action: 'MEMBER_PERMISSIONS_UPDATED', entity: 'ROLE_PERMISSION' }),
  updateMemberPermissionsController
);
router.delete(
  '/:memberId',
  validateMemberIdParam,
  auditLog({ action: 'MEMBER_REMOVED', entity: 'MEMBERSHIP' }),
  removeMemberController
);

export default router;
