import { subscribeToOrganization } from '../service/realtime.service.js';

export function streamOrganizationEventsController(req, res, next) {
  try {
    return subscribeToOrganization(
      req.auth.organization._id,
      req.auth.user._id,
      req.auth.permissions,
      req,
      res
    );
  } catch (error) {
    return next(error);
  }
}
