import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALLOWED_STATUS_TRANSITIONS, TICKET_STATUSES } from '../config/ticket_config.js';
import {
  validateCreateComment,
  validateCreateTicket,
  validateListTickets,
  validateUpdateTicket,
} from '../validation/ticket.validation.js';

function runMiddleware(mw, req) {
  let captured;
  mw(req, {}, (err) => {
    captured = err;
  });
  return captured;
}

describe('Ticket transitions and validations', () => {
  it('blocks any transition out of closed status', () => {
    assert.deepEqual(ALLOWED_STATUS_TRANSITIONS[TICKET_STATUSES.CLOSED], []);
    assert.ok(
      ALLOWED_STATUS_TRANSITIONS[TICKET_STATUSES.OPEN].includes(TICKET_STATUSES.IN_PROGRESS)
    );
    assert.ok(
      ALLOWED_STATUS_TRANSITIONS[TICKET_STATUSES.RESOLVED].includes(TICKET_STATUSES.CLOSED)
    );
  });

  it('validates create ticket payload', () => {
    const err = runMiddleware(validateCreateTicket, { body: { title: '', description: '' } });
    assert.equal(err.statusCode, 400);
    assert.equal(err.code, 'VALIDATION_ERROR');

    const ok = runMiddleware(validateCreateTicket, {
      body: { title: 'Outage', description: 'API down', priority: 'urgent' },
    });
    assert.equal(ok, undefined);
  });

  it('validates ticket list filters and pagination bounds', () => {
    const badStatus = runMiddleware(validateListTickets, { query: { status: 'invalid' } });
    assert.equal(badStatus.statusCode, 400);

    const badLimit = runMiddleware(validateListTickets, { query: { limit: '500' } });
    assert.equal(badLimit.statusCode, 400);

    const valid = runMiddleware(validateListTickets, {
      query: { status: 'open', priority: 'high', assigneeId: 'unassigned', page: '1', limit: '10' },
    });
    assert.equal(valid, undefined);
  });

  it('validates update ticket and comment payloads', () => {
    const validId = '676a12345678901234567890';

    const emptyUpdate = runMiddleware(validateUpdateTicket, {
      params: { ticketId: validId },
      body: {},
    });
    assert.equal(emptyUpdate.statusCode, 400);

    const validUpdate = runMiddleware(validateUpdateTicket, {
      params: { ticketId: validId },
      body: { status: 'resolved' },
    });
    assert.equal(validUpdate, undefined);

    const emptyComment = runMiddleware(validateCreateComment, {
      params: { ticketId: validId },
      body: { message: '   ' },
    });
    assert.equal(emptyComment.statusCode, 400);

    const validComment = runMiddleware(validateCreateComment, {
      params: { ticketId: validId },
      body: { message: 'Working on this now' },
    });
    assert.equal(validComment, undefined);
  });
});
