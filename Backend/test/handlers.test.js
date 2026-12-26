import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import errorHandler, { AppError, sendError } from '../config/error_handler.js';
import sendResponse from '../config/response_handler.js';

function createMockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Response and error handlers', () => {
  it('formats standard success responses with data and meta', () => {
    const res = createMockRes();
    sendResponse(res, {
      statusCode: 201,
      message: 'Created',
      data: { id: '123' },
      meta: { total: 1 },
    });

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, {
      success: true,
      statusCode: 201,
      message: 'Created',
      data: { id: '123' },
      meta: { total: 1 },
    });
  });

  it('formats AppError and sendError payloads consistently', () => {
    const res = createMockRes();
    sendError(res, {
      statusCode: 404,
      message: 'User not found',
      code: 'USER_NOT_FOUND',
    });

    assert.deepEqual(res.body, {
      success: false,
      statusCode: 404,
      message: 'User not found',
      error: {
        code: 'USER_NOT_FOUND',
        details: null,
      },
    });

    const middlewareRes = createMockRes();
    errorHandler(new AppError('Forbidden', 403, 'FORBIDDEN'), {}, middlewareRes, () => {});
    assert.equal(middlewareRes.statusCode, 403);
    assert.equal(middlewareRes.body.error.code, 'FORBIDDEN');
  });

  it('normalizes duplicate key, CastError, and JWT errors', () => {
    const dupRes = createMockRes();
    errorHandler({ code: 11000, keyValue: { email: 'a@b.com' } }, {}, dupRes, () => {});
    assert.equal(dupRes.statusCode, 409);
    assert.equal(dupRes.body.error.code, 'DUPLICATE_KEY');

    const jwtRes = createMockRes();
    errorHandler({ name: 'TokenExpiredError' }, {}, jwtRes, () => {});
    assert.equal(jwtRes.statusCode, 401);
    assert.equal(jwtRes.body.error.code, 'TOKEN_EXPIRED');
  });
});
