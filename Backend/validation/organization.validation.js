import { AppError } from '../config/error_handler.js';

export function validateUpdateOrgSettings(req, _res, next) {
  try {
    const { slaTimeLimitMinutes } = req.body || {};
    const parsed = Number(slaTimeLimitMinutes);

    if (
      slaTimeLimitMinutes === undefined ||
      slaTimeLimitMinutes === null ||
      Number.isNaN(parsed) ||
      parsed < 0.1 ||
      parsed > 10080
    ) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', [
          {
            field: 'slaTimeLimitMinutes',
            message: 'slaTimeLimitMinutes must be a number between 0.1 and 10080',
          },
        ])
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
