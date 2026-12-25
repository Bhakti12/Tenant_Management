import { Router } from 'express';
import {
  loginController,
  logoutController,
  meController,
  signupController,
} from '../controller/auth.controller.js';
import auditLog from '../middleware/audit.middleware.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { validateLogin, validateSignup } from '../validation/auth.validation.js';

const router = Router();

router.post(
  '/signup',
  validateSignup,
  auditLog({ action: 'ORGANIZATION_SIGNUP', entity: 'ORGANIZATION' }),
  signupController
);
router.post(
  '/login',
  validateLogin,
  auditLog({ action: 'USER_LOGIN', entity: 'USER' }),
  loginController
);
router.post(
  '/logout',
  optionalAuthenticate,
  auditLog({ action: 'USER_LOGOUT', entity: 'USER' }),
  logoutController
);
router.get('/me', authenticate, meController);

export default router;
