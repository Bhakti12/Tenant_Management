import { AppError } from '../config/error_handler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignup(req, _res, next) {
  try {
    const { organizationName, name, email, password } = req.body || {};
    const errors = [];

    if (!organizationName || typeof organizationName !== 'string' || !organizationName.trim()) {
      errors.push({ field: 'organizationName', message: 'Organization name is required' });
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      errors.push({ field: 'name', message: 'Name is required' });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push({ field: 'email', message: 'Valid email is required' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateLogin(req, _res, next) {
  try {
    const { email, password } = req.body || {};
    const errors = [];

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push({ field: 'email', message: 'Valid email is required' });
    }

    if (!password || typeof password !== 'string') {
      errors.push({ field: 'password', message: 'Password is required' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
