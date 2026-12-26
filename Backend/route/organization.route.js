import { Router } from 'express';
import { PERMISSIONS } from '../config/rbac_config.js';
import {
  getOrganizationSettingsController,
  updateOrganizationSettingsController,
} from '../controller/organization.controller.js';
import auditLog from '../middleware/audit.middleware.js';
import { authenticate, authorizePermission } from '../middleware/auth.middleware.js';
import { validateUpdateOrgSettings } from '../validation/organization.validation.js';

const router = Router();

router.use(authenticate);

router.get(
  '/settings',
  authorizePermission(PERMISSIONS.TICKET_VIEW),
  getOrganizationSettingsController
);

router.patch(
  '/settings',
  authorizePermission(PERMISSIONS.MEMBER_MANAGE),
  validateUpdateOrgSettings,
  auditLog({ action: 'ORG_SETTINGS_UPDATED', entity: 'ORGANIZATION' }),
  updateOrganizationSettingsController
);

export default router;
