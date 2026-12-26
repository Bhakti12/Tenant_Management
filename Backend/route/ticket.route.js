import { Router } from 'express';
import { PERMISSIONS } from '../config/rbac_config.js';
import {
  addCommentController,
  createTicketController,
  getTicketController,
  listAssigneesController,
  listCommentsController,
  listTicketsController,
  updateTicketController,
} from '../controller/ticket.controller.js';
import auditLog from '../middleware/audit.middleware.js';
import {
  authenticate,
  authorizeAnyPermission,
  authorizePermission,
} from '../middleware/auth.middleware.js';
import {
  validateCreateComment,
  validateCreateTicket,
  validateListTickets,
  validateTicketIdParam,
  validateUpdateTicket,
} from '../validation/ticket.validation.js';

const router = Router();

router.use(authenticate);

router.get(
  '/assignees',
  authorizePermission(PERMISSIONS.TICKET_VIEW),
  listAssigneesController
);

router.get(
  '/',
  authorizePermission(PERMISSIONS.TICKET_VIEW),
  validateListTickets,
  listTicketsController
);

router.post(
  '/',
  authorizePermission(PERMISSIONS.TICKET_CREATE),
  validateCreateTicket,
  auditLog({ action: 'TICKET_CREATED', entity: 'TICKET' }),
  createTicketController
);

router.get(
  '/:ticketId',
  authorizePermission(PERMISSIONS.TICKET_VIEW),
  validateTicketIdParam,
  getTicketController
);

router.patch(
  '/:ticketId',
  authorizeAnyPermission(
    PERMISSIONS.TICKET_UPDATE_STATUS,
    PERMISSIONS.TICKET_UPDATE_PRIORITY,
    PERMISSIONS.TICKET_UPDATE_ASSIGNEE
  ),
  validateUpdateTicket,
  auditLog({ action: 'TICKET_UPDATED', entity: 'TICKET' }),
  updateTicketController
);

router.get(
  '/:ticketId/comments',
  authorizePermission(PERMISSIONS.COMMENT_VIEW),
  validateTicketIdParam,
  listCommentsController
);

router.post(
  '/:ticketId/comments',
  authorizePermission(PERMISSIONS.COMMENT_CREATE),
  validateCreateComment,
  auditLog({ action: 'COMMENT_ADDED', entity: 'COMMENT' }),
  addCommentController
);

export default router;
