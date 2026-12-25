import { NODE_ENV } from '../config/env_config.js';
import sendResponse from '../config/response_handler.js';
import { formatCurrentSession, login, signup } from '../service/auth.service.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export async function signupController(req, res, next) {
  try {
    const result = await signup(req.body);
    res.cookie('token', result.token, getCookieOptions());

    res.locals.audit = {
      organizationId: result.organization.id,
      userId: result.user.id,
      action: 'ORGANIZATION_SIGNUP',
      entity: 'ORGANIZATION',
      entityId: result.organization.id,
      description: `Organization ${result.organization.name} created with admin ${result.user.email}`,
      changes: {
        before: null,
        after: {
          organizationName: result.organization.name,
          adminEmail: result.user.email,
        },
      },
    };

    return sendResponse(res, {
      statusCode: 201,
      message: 'Organization and admin account created successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function loginController(req, res, next) {
  try {
    const result = await login(req.body);
    res.cookie('token', result.token, getCookieOptions());

    res.locals.audit = {
      organizationId: result.organization.id,
      userId: result.user.id,
      action: 'USER_LOGIN',
      entity: 'USER',
      entityId: result.user.id,
      description: `User ${result.user.email} logged in`,
    };

    return sendResponse(res, {
      statusCode: 200,
      message: 'Logged in successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function logoutController(req, res, next) {
  try {
    res.clearCookie('token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: NODE_ENV === 'production',
    });

    if (req.auth?.organization?._id && req.auth?.user?._id) {
      res.locals.audit = {
        organizationId: req.auth.organization._id,
        userId: req.auth.user._id,
        action: 'USER_LOGOUT',
        entity: 'USER',
        entityId: req.auth.user._id,
        description: `User ${req.auth.user.email} logged out`,
      };
    }

    return sendResponse(res, {
      statusCode: 200,
      message: 'Logged out successfully',
    });
  } catch (error) {
    return next(error);
  }
}

export async function meController(req, res, next) {
  try {
    return sendResponse(res, {
      statusCode: 200,
      message: 'Current session fetched successfully',
      data: formatCurrentSession(req.auth),
    });
  } catch (error) {
    return next(error);
  }
}
