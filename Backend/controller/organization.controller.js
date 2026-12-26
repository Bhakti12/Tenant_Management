import sendResponse from '../config/response_handler.js';
import {
  getOrganizationSettings,
  updateOrganizationSlaSettings,
} from '../service/organization.service.js';

export async function getOrganizationSettingsController(req, res, next) {
  try {
    const settings = await getOrganizationSettings(req.auth.organization._id);

    return sendResponse(res, {
      statusCode: 200,
      message: 'Organization settings fetched successfully',
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateOrganizationSettingsController(req, res, next) {
  try {
    const { settings, audit } = await updateOrganizationSlaSettings(
      req.auth.organization._id,
      req.body
    );
    res.locals.audit = audit;

    return sendResponse(res, {
      statusCode: 200,
      message: 'Organization settings updated successfully',
      data: settings,
    });
  } catch (error) {
    return next(error);
  }
}
