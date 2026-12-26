import BackgroundJob from '../model/background_job.model.js';

export async function createSlaAlertJob({ organizationId, ticketId, scheduledAt }) {
  try {
    return await BackgroundJob.create({
      organizationId,
      ticketId,
      type: 'SLA_ALERT',
      status: 'pending',
      scheduledAt,
      attempts: 0,
    });
  } catch (error) {
    throw error;
  }
}

export async function completePendingSlaJobsForTicket(organizationId, ticketId) {
  try {
    return await BackgroundJob.updateMany(
      {
        organizationId,
        ticketId,
        type: 'SLA_ALERT',
        status: 'pending',
      },
      {
        $set: {
          status: 'completed',
          processedAt: new Date(),
        },
      }
    );
  } catch (error) {
    throw error;
  }
}

export async function findPendingSlaJobForTicket(organizationId, ticketId) {
  try {
    return await BackgroundJob.findOne({
      organizationId,
      ticketId,
      type: 'SLA_ALERT',
      status: 'pending',
    });
  } catch (error) {
    throw error;
  }
}

export async function recoverProcessingSlaJobs() {
  try {
    return await BackgroundJob.updateMany(
      {
        type: 'SLA_ALERT',
        status: 'processing',
      },
      {
        $set: {
          status: 'pending',
        },
      }
    );
  } catch (error) {
    throw error;
  }
}

export async function claimNextDueSlaJob(now = new Date()) {
  try {
    return await BackgroundJob.findOneAndUpdate(
      {
        type: 'SLA_ALERT',
        status: 'pending',
        scheduledAt: { $lte: now },
      },
      {
        $set: {
          status: 'processing',
        },
        $inc: {
          attempts: 1,
        },
      },
      {
        sort: { scheduledAt: 1 },
        returnDocument: 'after',
      }
    );
  } catch (error) {
    throw error;
  }
}

export async function markSlaJobCompleted(jobId) {
  try {
    return await BackgroundJob.findByIdAndUpdate(
      jobId,
      {
        $set: {
          status: 'completed',
          processedAt: new Date(),
        },
      },
      {
        returnDocument: 'after',
      }
    );
  } catch (error) {
    throw error;
  }
}

export async function markSlaJobRetryOrFailed(jobId, attempts) {
  try {
    const nextStatus = attempts >= 3 ? 'failed' : 'pending';
    return await BackgroundJob.findByIdAndUpdate(
      jobId,
      {
        $set: {
          status: nextStatus,
          processedAt: nextStatus === 'failed' ? new Date() : null,
        },
      },
      {
        returnDocument: 'after',
      }
    );
  } catch (error) {
    throw error;
  }
}
