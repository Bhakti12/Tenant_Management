import { SLA_TIME_LIMIT_MINUTES } from '../config/env_config.js';
import { AppError } from '../config/error_handler.js';
import { PERMISSIONS, ROLES } from '../config/rbac_config.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../config/ticket_config.js';
import {
  completePendingSlaJobsForTicket,
  createSlaAlertJob,
  findPendingSlaJobForTicket,
} from '../repository/background_job.repository.js';
import { createComment, findCommentsByTicketInOrg } from '../repository/comment.repository.js';
import {
  findMembershipByOrgAndUser,
  findMembershipsByOrg,
} from '../repository/membership.repository.js';
import {
  createTicket,
  findTicketByIdInOrg,
  findTicketsPaginated,
  updateTicketByIdInOrg,
} from '../repository/ticket.repository.js';
import { emitToOrganization } from './realtime.service.js';

function isSlaPriority(priority) {
  return priority === TICKET_PRIORITIES.HIGH || priority === TICKET_PRIORITIES.URGENT;
}

function formatUserSummary(userDoc) {
  try {
    if (!userDoc) return null;
    return {
      id: userDoc._id,
      name: userDoc.name,
      email: userDoc.email,
    };
  } catch (error) {
    throw error;
  }
}

export function formatTicket(doc) {
  try {
    return {
      id: doc._id,
      organizationId: doc.organizationId,
      title: doc.title,
      description: doc.description,
      status: doc.status,
      priority: doc.priority,
      assignee: formatUserSummary(doc.assigneeId),
      createdBy: formatUserSummary(doc.createdBy),
      sla: doc.sla,
      closedAt: doc.closedAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  } catch (error) {
    throw error;
  }
}

function formatComment(doc) {
  try {
    return {
      id: doc._id,
      organizationId: doc.organizationId,
      ticketId: doc.ticketId,
      author: formatUserSummary(doc.userId),
      message: doc.message,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  } catch (error) {
    throw error;
  }
}

async function resolveAssigneeId(organizationId, assigneeId) {
  try {
    if (assigneeId === undefined) {
      return undefined;
    }

    if (assigneeId === null || assigneeId === '') {
      return null;
    }

    const membership = await findMembershipByOrgAndUser(organizationId, assigneeId);
    if (!membership || membership.status !== 'active') {
      throw new AppError(
        'Assignee must be an active member of this organization',
        400,
        'INVALID_ASSIGNEE'
      );
    }

    return assigneeId;
  } catch (error) {
    throw error;
  }
}

export async function listTicketAssignees(organizationId) {
  try {
    const memberships = await findMembershipsByOrg(organizationId);
    return memberships.map((item) => ({
      id: item.userId?._id,
      name: item.userId?.name,
      email: item.userId?.email,
      role: item.roleId?.name,
    }));
  } catch (error) {
    throw error;
  }
}

export async function createOrganizationTicket(auth, { title, description, priority, assigneeId }) {
  try {
    const organizationId = auth.organization._id;
    const resolvedAssigneeId = await resolveAssigneeId(organizationId, assigneeId);
    const resolvedPriority = priority || TICKET_PRIORITIES.MEDIUM;
    const now = new Date();
    const slaMinutes = auth.organization.settings?.slaTimeLimitMinutes ?? SLA_TIME_LIMIT_MINUTES;
    const requiresSla = isSlaPriority(resolvedPriority);
    const dueAt = requiresSla ? new Date(now.getTime() + slaMinutes * 60 * 1000) : null;

    const created = await createTicket({
      organizationId,
      title: title.trim(),
      description: description.trim(),
      status: TICKET_STATUSES.OPEN,
      priority: resolvedPriority,
      assigneeId: resolvedAssigneeId ?? null,
      createdBy: auth.user._id,
      sla: {
        isOverdue: false,
        dueAt,
        lastActivityAt: now,
      },
    });

    if (requiresSla && dueAt) {
      await createSlaAlertJob({
        organizationId,
        ticketId: created._id,
        scheduledAt: dueAt,
      });
    }

    const ticket = formatTicket(created);
    emitToOrganization(organizationId, 'ticket:created', { ticket });

    return {
      ticket,
      audit: {
        entityId: ticket.id,
        description: `Created ticket "${ticket.title}"`,
        changes: {
          before: null,
          after: {
            title: ticket.title,
            status: ticket.status,
            priority: ticket.priority,
            assigneeId: ticket.assignee?.id || null,
          },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function listOrganizationTickets(organizationId, query) {
  try {
    const filter = { organizationId };

    if (query.status) {
      filter.status = query.status;
    }

    if (query.priority) {
      filter.priority = query.priority;
    }

    const rawAssignee = query.assigneeId ?? query.assignee;
    if (rawAssignee !== undefined && rawAssignee !== '') {
      filter.assigneeId =
        rawAssignee === 'unassigned' || rawAssignee === 'null' ? null : rawAssignee;
    }

    const page = Number(query.page || 1);
    const limit = Number(query.limit || 10);

    const { tickets, total } = await findTicketsPaginated(filter, { page, limit });
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      tickets: tickets.map(formatTicket),
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function getOrganizationTicketById(
  organizationId,
  ticketId,
  canViewComments = true
) {
  try {
    const ticketDoc = await findTicketByIdInOrg(ticketId, organizationId);
    if (!ticketDoc) {
      throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    const commentDocs = canViewComments
      ? await findCommentsByTicketInOrg(ticketId, organizationId)
      : [];

    return {
      ticket: formatTicket(ticketDoc),
      comments: commentDocs.map(formatComment),
    };
  } catch (error) {
    throw error;
  }
}

export async function updateOrganizationTicket(auth, ticketId, updates) {
  try {
    const organizationId = auth.organization._id;
    const existing = await findTicketByIdInOrg(ticketId, organizationId);

    if (!existing) {
      throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    if (existing.status === TICKET_STATUSES.CLOSED) {
      throw new AppError('Closed ticket cannot be changed', 400, 'TICKET_CLOSED');
    }

    if (auth.role.name !== ROLES.ADMIN) {
      const currentAssigneeId = existing.assigneeId?._id?.toString() || null;
      if (currentAssigneeId && currentAssigneeId !== auth.user._id.toString()) {
        throw new AppError(
          'Agents can only update tickets assigned to them or unassigned tickets',
          403,
          'FORBIDDEN'
        );
      }
    }

    const before = {
      status: existing.status,
      priority: existing.priority,
      assigneeId: existing.assigneeId?._id || null,
      title: existing.title,
      description: existing.description,
    };

    const now = new Date();
    const setFields = {
      'sla.lastActivityAt': now,
    };

    let nextStatus = existing.status;
    if (updates.status !== undefined && updates.status !== existing.status) {
      if (!auth.permissions.includes(PERMISSIONS.TICKET_UPDATE_STATUS)) {
        throw new AppError('You do not have permission to update ticket status', 403, 'FORBIDDEN');
      }
      const allowed = ALLOWED_STATUS_TRANSITIONS[existing.status] || [];
      if (!allowed.includes(updates.status)) {
        throw new AppError(
          `Cannot transition ticket from ${existing.status} to ${updates.status}`,
          400,
          'INVALID_STATUS_TRANSITION'
        );
      }
      setFields.status = updates.status;
      nextStatus = updates.status;
      if (updates.status === TICKET_STATUSES.CLOSED) {
        setFields.closedAt = now;
      }
    }

    let nextPriority = existing.priority;
    if (updates.priority !== undefined && updates.priority !== existing.priority) {
      if (!auth.permissions.includes(PERMISSIONS.TICKET_UPDATE_PRIORITY)) {
        throw new AppError(
          'You do not have permission to update ticket priority',
          403,
          'FORBIDDEN'
        );
      }
      setFields.priority = updates.priority;
      nextPriority = updates.priority;
    }

    if (updates.assigneeId !== undefined) {
      const currentAssigneeStr = existing.assigneeId?._id?.toString() || null;
      const requestedAssigneeStr = updates.assigneeId ? updates.assigneeId.toString() : null;
      if (requestedAssigneeStr !== currentAssigneeStr) {
        if (!auth.permissions.includes(PERMISSIONS.TICKET_UPDATE_ASSIGNEE)) {
          throw new AppError(
            'You do not have permission to update ticket assignee',
            403,
            'FORBIDDEN'
          );
        }
        setFields.assigneeId = await resolveAssigneeId(organizationId, updates.assigneeId);
      }
    }

    if (updates.title !== undefined) {
      setFields.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      setFields.description = updates.description.trim();
    }

    const isActiveStatus =
      nextStatus === TICKET_STATUSES.OPEN || nextStatus === TICKET_STATUSES.IN_PROGRESS;
    const requiresSla = isSlaPriority(nextPriority) && isActiveStatus;

    let shouldCreateSlaJob = false;
    let scheduledAt = null;

    if (!requiresSla) {
      await completePendingSlaJobsForTicket(organizationId, existing._id);
    } else if (!existing.sla?.isOverdue) {
      const existingPendingJob = await findPendingSlaJobForTicket(organizationId, existing._id);
      if (!existingPendingJob && !isSlaPriority(existing.priority)) {
        const slaMinutes =
          auth.organization.settings?.slaTimeLimitMinutes ?? SLA_TIME_LIMIT_MINUTES;
        scheduledAt = new Date(now.getTime() + slaMinutes * 60 * 1000);
        setFields['sla.dueAt'] = scheduledAt;
        shouldCreateSlaJob = true;
      }
    }

    const updatedDoc = await updateTicketByIdInOrg(ticketId, organizationId, {
      $set: setFields,
    });

    if (shouldCreateSlaJob && scheduledAt) {
      await createSlaAlertJob({
        organizationId,
        ticketId: updatedDoc._id,
        scheduledAt,
      });
    }

    const ticket = formatTicket(updatedDoc);
    emitToOrganization(organizationId, 'ticket:updated', { ticket });

    const after = {
      status: ticket.status,
      priority: ticket.priority,
      assigneeId: ticket.assignee?.id || null,
      title: ticket.title,
      description: ticket.description,
    };

    const statusChanged = before.status !== after.status;

    return {
      ticket,
      audit: {
        action: statusChanged ? 'STATUS_CHANGE' : 'TICKET_UPDATED',
        entityId: ticket.id,
        description: statusChanged
          ? `Ticket status changed from ${before.status} to ${after.status}`
          : `Updated ticket "${ticket.title}"`,
        changes: {
          before,
          after,
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function addTicketComment(auth, ticketId, { message }) {
  try {
    const organizationId = auth.organization._id;
    const existingTicket = await findTicketByIdInOrg(ticketId, organizationId);

    if (!existingTicket) {
      throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    const isAdminOrAgent =
      auth.role.name === ROLES.ADMIN || auth.role.name === ROLES.AGENT;

    const tasks = [
      createComment({
        organizationId,
        ticketId: existingTicket._id,
        userId: auth.user._id,
        message: message.trim(),
      }),
      updateTicketByIdInOrg(existingTicket._id, organizationId, {
        $set: { 'sla.lastActivityAt': new Date() },
      }),
    ];

    if (isAdminOrAgent) {
      tasks.push(completePendingSlaJobsForTicket(organizationId, existingTicket._id));
    }

    const [createdDoc] = await Promise.all(tasks);

    const comment = formatComment(createdDoc);
    emitToOrganization(organizationId, 'comment:created', {
      ticketId: existingTicket._id.toString(),
      comment,
    });

    return {
      comment,
      audit: {
        entityId: comment.id,
        description: `Added comment on ticket "${existingTicket.title}"`,
        changes: {
          before: null,
          after: {
            ticketId: existingTicket._id,
            message: comment.message,
          },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function listTicketComments(organizationId, ticketId) {
  try {
    const existingTicket = await findTicketByIdInOrg(ticketId, organizationId);
    if (!existingTicket) {
      throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    const commentDocs = await findCommentsByTicketInOrg(ticketId, organizationId);
    return commentDocs.map(formatComment);
  } catch (error) {
    throw error;
  }
}
