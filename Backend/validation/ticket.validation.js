import mongoose from 'mongoose';
import { AppError } from '../config/error_handler.js';
import { VALID_TICKET_PRIORITIES, VALID_TICKET_STATUSES } from '../config/ticket_config.js';

export function validateTicketIdParam(req, _res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.ticketId)) {
      return next(new AppError('Invalid ticket ID', 400, 'INVALID_ID'));
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateCreateTicket(req, _res, next) {
  try {
    const { title, description, priority, assigneeId } = req.body || {};
    const errors = [];

    if (!title || typeof title !== 'string' || !title.trim()) {
      errors.push({ field: 'title', message: 'Title is required' });
    }

    if (!description || typeof description !== 'string' || !description.trim()) {
      errors.push({ field: 'description', message: 'Description is required' });
    }

    if (priority !== undefined && !VALID_TICKET_PRIORITIES.includes(priority)) {
      errors.push({
        field: 'priority',
        message: `Priority must be one of: ${VALID_TICKET_PRIORITIES.join(', ')}`,
      });
    }

    if (
      assigneeId !== undefined &&
      assigneeId !== null &&
      assigneeId !== '' &&
      !mongoose.Types.ObjectId.isValid(assigneeId)
    ) {
      errors.push({ field: 'assigneeId', message: 'Invalid assigneeId' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateListTickets(req, _res, next) {
  try {
    const { status, priority, assigneeId, assignee, page, limit } = req.query || {};
    const errors = [];

    if (status && !VALID_TICKET_STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${VALID_TICKET_STATUSES.join(', ')}`,
      });
    }

    if (priority && !VALID_TICKET_PRIORITIES.includes(priority)) {
      errors.push({
        field: 'priority',
        message: `Priority must be one of: ${VALID_TICKET_PRIORITIES.join(', ')}`,
      });
    }

    const rawAssignee = assigneeId ?? assignee;
    if (
      rawAssignee &&
      rawAssignee !== 'unassigned' &&
      rawAssignee !== 'null' &&
      !mongoose.Types.ObjectId.isValid(rawAssignee)
    ) {
      errors.push({ field: 'assigneeId', message: 'Invalid assignee filter' });
    }

    if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
      errors.push({ field: 'page', message: 'Page must be a positive integer' });
    }

    if (
      limit !== undefined &&
      (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)
    ) {
      errors.push({ field: 'limit', message: 'Limit must be an integer between 1 and 100' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateUpdateTicket(req, _res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.ticketId)) {
      return next(new AppError('Invalid ticket ID', 400, 'INVALID_ID'));
    }

    const { status, priority, assigneeId, title, description } = req.body || {};
    const errors = [];

    if (
      status === undefined &&
      priority === undefined &&
      assigneeId === undefined &&
      title === undefined &&
      description === undefined
    ) {
      errors.push({
        field: 'body',
        message: 'At least one updatable field (status, priority, assigneeId) is required',
      });
    }

    if (status !== undefined && !VALID_TICKET_STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${VALID_TICKET_STATUSES.join(', ')}`,
      });
    }

    if (priority !== undefined && !VALID_TICKET_PRIORITIES.includes(priority)) {
      errors.push({
        field: 'priority',
        message: `Priority must be one of: ${VALID_TICKET_PRIORITIES.join(', ')}`,
      });
    }

    if (
      assigneeId !== undefined &&
      assigneeId !== null &&
      assigneeId !== '' &&
      !mongoose.Types.ObjectId.isValid(assigneeId)
    ) {
      errors.push({ field: 'assigneeId', message: 'Invalid assigneeId' });
    }

    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      errors.push({ field: 'title', message: 'Title cannot be empty' });
    }

    if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
      errors.push({ field: 'description', message: 'Description cannot be empty' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateCreateComment(req, _res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.ticketId)) {
      return next(new AppError('Invalid ticket ID', 400, 'INVALID_ID'));
    }

    const { message } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', [
          { field: 'message', message: 'Comment message is required' },
        ])
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
