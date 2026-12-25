export class AppError extends Error {
  constructor(
    message = 'Internal server error',
    statusCode = 500,
    code = 'INTERNAL_SERVER_ERROR',
    details = null
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function sendError(
  res,
  {
    statusCode = 500,
    message = 'Internal server error',
    code = 'INTERNAL_SERVER_ERROR',
    details = null,
  } = {}
) {
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    error: {
      code,
      details,
    },
  });
}

function normalizeError(err) {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      message: err.message,
      code: err.code,
      details: err.details,
    };
  }

  if (err?.type === 'entity.parse.failed') {
    return {
      statusCode: 400,
      message: 'Invalid JSON payload',
      code: 'INVALID_JSON',
      details: null,
    };
  }

  if (err?.name === 'JsonWebTokenError') {
    return {
      statusCode: 401,
      message: 'Invalid authentication token',
      code: 'INVALID_TOKEN',
      details: null,
    };
  }

  if (err?.name === 'TokenExpiredError') {
    return {
      statusCode: 401,
      message: 'Authentication token expired',
      code: 'TOKEN_EXPIRED',
      details: null,
    };
  }

  if (err?.name === 'ValidationError') {
    return {
      statusCode: 400,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: Object.values(err.errors || {}).map((item) => ({
        field: item.path,
        message: item.message,
      })),
    };
  }

  if (err?.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid ${err.path}`,
      code: 'INVALID_ID',
      details: null,
    };
  }

  if (err?.code === 11000) {
    return {
      statusCode: 409,
      message: 'Duplicate field value',
      code: 'DUPLICATE_KEY',
      details: err.keyValue ?? null,
    };
  }

  return {
    statusCode: err?.statusCode || 500,
    message: err?.message || 'Internal server error',
    code: typeof err?.code === 'string' ? err.code : 'INTERNAL_SERVER_ERROR',
    details: err?.details ?? null,
  };
}

export function errorHandler(err, _req, res, _next) {
  return sendError(res, normalizeError(err));
}

export default errorHandler;
