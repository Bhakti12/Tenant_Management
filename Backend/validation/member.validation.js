import mongoose from 'mongoose';
import { AppError } from '../config/error_handler.js';
import { VALID_PERMISSION_KEYS, VALID_ROLE_NAMES } from '../config/rbac_config.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateMemberIdParam(req, _res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.memberId)) {
      return next(new AppError('Invalid member ID', 400, 'INVALID_ID'));
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateAddMember(req, _res, next) {
  try {
    const { name, email, password, role } = req.body || {};
    const errors = [];

    if (!name || typeof name !== 'string' || !name.trim()) {
      errors.push({ field: 'name', message: 'Name is required' });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push({ field: 'email', message: 'Valid email is required' });
    }

    if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
      errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }

    if (!role || !VALID_ROLE_NAMES.includes(role)) {
      errors.push({
        field: 'role',
        message: `Role must be one of: ${VALID_ROLE_NAMES.join(', ')}`,
      });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateUpdateMemberRole(req, _res, next) {
  try {
    const { role } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.memberId)) {
      return next(new AppError('Invalid member ID', 400, 'INVALID_ID'));
    }

    if (!role || !VALID_ROLE_NAMES.includes(role)) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', [
          {
            field: 'role',
            message: `Role must be one of: ${VALID_ROLE_NAMES.join(', ')}`,
          },
        ])
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateUpdateMemberPermissions(req, _res, next) {
  try {
    const { permissions } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.memberId)) {
      return next(new AppError('Invalid member ID', 400, 'INVALID_ID'));
    }

    if (!Array.isArray(permissions)) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', [
          { field: 'permissions', message: 'Permissions must be an array of permission keys' },
        ])
      );
    }

    const invalidKeys = permissions.filter((key) => !VALID_PERMISSION_KEYS.includes(key));
    if (invalidKeys.length > 0) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', [
          {
            field: 'permissions',
            message: `Invalid permission keys: ${invalidKeys.join(', ')}`,
          },
        ])
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
