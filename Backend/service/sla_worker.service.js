import { SLA_POLL_INTERVAL_MS } from '../config/env_config.js';
import { ROLES } from '../config/rbac_config.js';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../config/ticket_config.js';
import Membership from '../model/membership.model.js';
import Role from '../model/role.model.js';
import { createAuditLog } from '../repository/audit_log.repository.js';
import {
  claimNextDueSlaJob,
  markSlaJobCompleted,
  markSlaJobRetryOrFailed,
  recoverProcessingSlaJobs,
} from '../repository/background_job.repository.js';
import { findCommentsByTicketInOrg } from '../repository/comment.repository.js';
import { findTicketByIdInOrg, updateTicketByIdInOrg } from '../repository/ticket.repository.js';
import { emitToOrganization } from './realtime.service.js';
import { formatTicket } from './ticket.service.js';

let isProcessing = false;
let workerTimer = null;

async function hasAdminOrAgentComment(organizationId, ticketId) {
  try {
    const comments = await findCommentsByTicketInOrg(ticketId, organizationId);
    if (!comments.length) {
      return false;
    }

    const authorIds = Array.from(
      new Set(comments.map((c) => c.userId?._id?.toString()).filter(Boolean))
    );
    if (!authorIds.length) {
      return false;
    }

    const staffRoles = await Role.find({
      name: { $in: [ROLES.ADMIN, ROLES.AGENT] },
    }).select('_id');
    const staffRoleIds = staffRoles.map((r) => r._id);

    const staffMembership = await Membership.findOne({
      organizationId,
      userId: { $in: authorIds },
      roleId: { $in: staffRoleIds },
      status: 'active',
    });

    return Boolean(staffMembership);
  } catch (error) {
    throw error;
  }
}

async function processSingleSlaJob(job) {
  try {
    const ticketDoc = await findTicketByIdInOrg(job.ticketId, job.organizationId);
    if (!ticketDoc) {
      await markSlaJobCompleted(job._id);
      return;
    }

    const isActiveStatus =
      ticketDoc.status === TICKET_STATUSES.OPEN ||
      ticketDoc.status === TICKET_STATUSES.IN_PROGRESS;
    const isHighOrUrgent =
      ticketDoc.priority === TICKET_PRIORITIES.HIGH ||
      ticketDoc.priority === TICKET_PRIORITIES.URGENT;

    if (!isActiveStatus || !isHighOrUrgent || ticketDoc.sla?.isOverdue) {
      await markSlaJobCompleted(job._id);
      return;
    }

    const repliedByStaff = await hasAdminOrAgentComment(job.organizationId, job.ticketId);
    if (repliedByStaff) {
      await markSlaJobCompleted(job._id);
      return;
    }

    const updatedDoc = await updateTicketByIdInOrg(job.ticketId, job.organizationId, {
      $set: { 'sla.isOverdue': true },
    });

    await markSlaJobCompleted(job._id);

    if (!updatedDoc) {
      return;
    }

    const ticket = formatTicket(updatedDoc);

    await createAuditLog({
      organizationId: job.organizationId,
      userId: null,
      action: 'SLA_OVERDUE',
      entity: 'TICKET',
      entityId: updatedDoc._id,
      description: `SLA overdue for ${ticket.priority} ticket "${ticket.title}"`,
      changes: {
        before: { isOverdue: false },
        after: { isOverdue: true },
      },
    });

    emitToOrganization(job.organizationId, 'ticket:sla_overdue', {
      ticket,
      message: `SLA overdue: "${ticket.title}" (${ticket.priority}) has no Admin or Agent comment`,
    });
    emitToOrganization(job.organizationId, 'ticket:updated', { ticket });
  } catch (error) {
    throw error;
  }
}

export async function processDueSlaJobs() {
  if (isProcessing) {
    return;
  }

  isProcessing = true;
  try {
    while (true) {
      const job = await claimNextDueSlaJob(new Date());
      if (!job) {
        break;
      }

      try {
        await processSingleSlaJob(job);
      } catch (jobError) {
        console.error('SLA job failed:', jobError.message);
        await markSlaJobRetryOrFailed(job._id, job.attempts);
      }
    }
  } catch (error) {
    console.error('SLA worker cycle error:', error.message);
  } finally {
    isProcessing = false;
  }
}

export async function startSlaWorker(pollIntervalMs = SLA_POLL_INTERVAL_MS) {
  try {
    await recoverProcessingSlaJobs();
    await processDueSlaJobs();

    if (workerTimer) {
      clearInterval(workerTimer);
    }

    workerTimer = setInterval(() => {
      processDueSlaJobs();
    }, pollIntervalMs);

    return () => {
      if (workerTimer) {
        clearInterval(workerTimer);
        workerTimer = null;
      }
    };
  } catch (error) {
    throw error;
  }
}

export function stopSlaWorker() {
  try {
    if (workerTimer) {
      clearInterval(workerTimer);
      workerTimer = null;
    }
  } catch (error) {
    throw error;
  }
}
