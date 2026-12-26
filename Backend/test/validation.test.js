import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateLogin, validateSignup } from '../validation/auth.validation.js';
import {
  validateAddMember,
  validateUpdateMemberPermissions,
  validateUpdateMemberRole,
} from '../validation/member.validation.js';
import { validateUpdateOrgSettings } from '../validation/organization.validation.js';

function runMiddleware(mw, req) {
  let captured;
  mw(req, {}, (err) => {
    captured = err;
  });
  return captured;
}

describe('Auth, member, and organization validations', () => {
  it('validates signup and login payloads', () => {
    const badSignup = runMiddleware(validateSignup, {
      body: { organizationName: '', name: '', email: 'not-email', password: '123' },
    });
    assert.equal(badSignup.statusCode, 400);

    const goodSignup = runMiddleware(validateSignup, {
      body: {
        organizationName: 'Acme',
        name: 'Admin',
        email: 'admin@acme.com',
        password: 'password123',
      },
    });
    assert.equal(goodSignup, undefined);

    const badLogin = runMiddleware(validateLogin, { body: { email: 'bad', password: '' } });
    assert.equal(badLogin.statusCode, 400);
  });

  it('validates member addition, role changes, and permission arrays', () => {
    const validId = '676a12345678901234567890';

    const badMember = runMiddleware(validateAddMember, {
      body: { name: 'A', email: 'a@b.com', role: 'superadmin' },
    });
    assert.equal(badMember.statusCode, 400);

    const badRole = runMiddleware(validateUpdateMemberRole, {
      params: { memberId: validId },
      body: { role: 'owner' },
    });
    assert.equal(badRole.statusCode, 400);

    const badPerms = runMiddleware(validateUpdateMemberPermissions, {
      params: { memberId: validId },
      body: { permissions: ['invalid:perm'] },
    });
    assert.equal(badPerms.statusCode, 400);

    const goodPerms = runMiddleware(validateUpdateMemberPermissions, {
      params: { memberId: validId },
      body: { permissions: ['ticket:view', 'comment:view'] },
    });
    assert.equal(goodPerms, undefined);
  });

  it('validates organization SLA settings bounds', () => {
    const tooLow = runMiddleware(validateUpdateOrgSettings, {
      body: { slaTimeLimitMinutes: 0 },
    });
    assert.equal(tooLow.statusCode, 400);

    const valid = runMiddleware(validateUpdateOrgSettings, {
      body: { slaTimeLimitMinutes: 1.5 },
    });
    assert.equal(valid, undefined);
  });
});
