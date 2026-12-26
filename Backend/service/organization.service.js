import { SLA_TIME_LIMIT_MINUTES } from '../config/env_config.js';
import { AppError } from '../config/error_handler.js';
import {
  findOrganizationById,
  updateOrganizationSettings,
} from '../repository/organization.repository.js';

export async function getOrganizationSettings(organizationId) {
  try {
    const org = await findOrganizationById(organizationId);
    if (!org) {
      throw new AppError('Organization not found', 404, 'ORGANIZATION_NOT_FOUND');
    }

    return {
      slaTimeLimitMinutes: org.settings?.slaTimeLimitMinutes ?? SLA_TIME_LIMIT_MINUTES,
    };
  } catch (error) {
    throw error;
  }
}

export async function updateOrganizationSlaSettings(organizationId, { slaTimeLimitMinutes }) {
  try {
    const existing = await findOrganizationById(organizationId);
    if (!existing) {
      throw new AppError('Organization not found', 404, 'ORGANIZATION_NOT_FOUND');
    }

    const previousMinutes = existing.settings?.slaTimeLimitMinutes ?? SLA_TIME_LIMIT_MINUTES;
    const nextMinutes = Number(slaTimeLimitMinutes);

    const updated = await updateOrganizationSettings(organizationId, nextMinutes);

    return {
      settings: {
        slaTimeLimitMinutes: updated.settings?.slaTimeLimitMinutes ?? nextMinutes,
      },
      audit: {
        entityId: updated._id,
        description: `Updated SLA time limit from ${previousMinutes} to ${nextMinutes} minutes`,
        changes: {
          before: { slaTimeLimitMinutes: previousMinutes },
          after: { slaTimeLimitMinutes: nextMinutes },
        },
      },
    };
  } catch (error) {
    throw error;
  }
}
