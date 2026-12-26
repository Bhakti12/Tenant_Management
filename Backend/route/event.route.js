import { Router } from 'express';
import { streamOrganizationEventsController } from '../controller/event.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, streamOrganizationEventsController);

export default router;
