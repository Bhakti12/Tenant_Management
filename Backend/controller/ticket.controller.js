import { PERMISSIONS } from '../config/rbac_config.js';
import sendResponse from '../config/response_handler.js';
import {
  addTicketComment,
  createOrganizationTicket,
  getOrganizationTicketById,
  listOrganizationTickets,
  listTicketAssignees,
  listTicketComments,
  updateOrganizationTicket,
} from '../service/ticket.service.js';

export async function listAssigneesController(req, res, next) {
  try {
    const assignees = await listTicketAssignees(req.auth.organization._id);

    return sendResponse(res, {
      statusCode: 200,
      message: 'Assignees fetched successfully',
      data: { assignees },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createTicketController(req, res, next) {
  try {
    const { ticket, audit } = await createOrganizationTicket(req.auth, req.body);
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 201,
      message: 'Ticket created successfully',
      data: ticket,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listTicketsController(req, res, next) {
  try {
    const { tickets, meta } = await listOrganizationTickets(req.auth.organization._id, req.query);

    return sendResponse(res, {
      statusCode: 200,
      message: 'Tickets fetched successfully',
      data: { tickets },
      meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTicketController(req, res, next) {
  try {
    const canViewComments = req.auth.permissions.includes(PERMISSIONS.COMMENT_VIEW);
    const data = await getOrganizationTicketById(
      req.auth.organization._id,
      req.params.ticketId,
      canViewComments
    );

    return sendResponse(res, {
      statusCode: 200,
      message: 'Ticket fetched successfully',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateTicketController(req, res, next) {
  try {
    const { ticket, audit } = await updateOrganizationTicket(
      req.auth,
      req.params.ticketId,
      req.body
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 200,
      message: 'Ticket updated successfully',
      data: ticket,
    });
  } catch (error) {
    return next(error);
  }
}

export async function addCommentController(req, res, next) {
  try {
    const { comment, audit } = await addTicketComment(
      req.auth,
      req.params.ticketId,
      req.body
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 201,
      message: 'Comment added successfully',
      data: comment,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listCommentsController(req, res, next) {
  try {
    const comments = await listTicketComments(req.auth.organization._id, req.params.ticketId);

    return sendResponse(res, {
      statusCode: 200,
      message: 'Comments fetched successfully',
      data: { comments },
    });
  } catch (error) {
    return next(error);
  }
}
