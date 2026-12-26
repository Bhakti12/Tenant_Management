import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env_config.js';
import { AppError } from '../config/error_handler.js';
import { findActiveMembershipForAuth } from '../repository/membership.repository.js';
import { getEffectivePermissionsForUser } from '../service/permission.service.js';

function extractToken(req) {
  try {
    if (req.cookies?.token) {
      return req.cookies.token;
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }

    if (req.baseUrl === '/api/events' && typeof req.query?.token === 'string' && req.query.token) {
      return req.query.token.trim();
    }

    return null;
  } catch (error) {
    throw error;
  }
}

export async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const membership = await findActiveMembershipForAuth(
      decoded.membershipId,
      decoded.organizationId,
      decoded.userId
    );

    if (!membership || !membership.userId || !membership.organizationId || !membership.roleId) {
      return next(new AppError('Active organization membership not found', 401, 'UNAUTHORIZED'));
    }

    if ((decoded.sessionVersion ?? 1) !== (membership.sessionVersion ?? 1)) {
      return next(
        new AppError('Your session has expired. Please log in again.', 401, 'SESSION_EXPIRED')
      );
    }

    const { effectivePermissions } = await getEffectivePermissionsForUser(
      membership.organizationId._id,
      membership.userId._id,
      membership.roleId._id
    );

    req.auth = {
      user: membership.userId,
      organization: membership.organizationId,
      membership,
      role: membership.roleId,
      permissions: effectivePermissions,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

export async function optionalAuthenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const membership = await findActiveMembershipForAuth(
      decoded.membershipId,
      decoded.organizationId,
      decoded.userId
    );

    if (
      membership &&
      membership.userId &&
      membership.organizationId &&
      membership.roleId &&
      (decoded.sessionVersion ?? 1) === (membership.sessionVersion ?? 1)
    ) {
      req.auth = {
        user: membership.userId,
        organization: membership.organizationId,
        membership,
        role: membership.roleId,
        permissions: [],
      };
    }

    return next();
  } catch {
    return next();
  }
}

export function authorizePermission(...requiredPermissions) {
  return (req, _res, next) => {
    try {
      const userPermissions = req.auth?.permissions || [];
      const hasAll = requiredPermissions.every((perm) => userPermissions.includes(perm));

      if (!hasAll) {
        return next(
          new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN')
        );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function authorizeAnyPermission(...allowedPermissions) {
  return (req, _res, next) => {
    try {
      const userPermissions = req.auth?.permissions || [];
      const hasAny = allowedPermissions.some((perm) => userPermissions.includes(perm));

      if (!hasAny) {
        return next(
          new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN')
        );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
