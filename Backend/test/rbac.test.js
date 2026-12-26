import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALLOWED_ROLE_CHANGES,
  PERMISSIONS,
  ROLE_DEFINITIONS,
  ROLES,
} from '../config/rbac_config.js';
import { authorizeAnyPermission, authorizePermission } from '../middleware/auth.middleware.js';
import { computeEffectivePermissions } from '../service/permission.service.js';

describe('RBAC permissions and role transitions', () => {
  it('defines expected default permissions for admin, agent, and viewer', () => {
    const adminDef = ROLE_DEFINITIONS.find((r) => r.name === ROLES.ADMIN);
    const agentDef = ROLE_DEFINITIONS.find((r) => r.name === ROLES.AGENT);
    const viewerDef = ROLE_DEFINITIONS.find((r) => r.name === ROLES.VIEWER);

    assert.equal(adminDef.permissions.length, 8);
    assert.ok(adminDef.permissions.includes(PERMISSIONS.MEMBER_MANAGE));
    assert.equal(agentDef.permissions.length, 7);
    assert.ok(!agentDef.permissions.includes(PERMISSIONS.MEMBER_MANAGE));
    assert.deepEqual(viewerDef.permissions, [PERMISSIONS.TICKET_VIEW, PERMISSIONS.COMMENT_VIEW]);
  });

  it('prevents promoting agent to admin and viewer to agent or admin', () => {
    assert.deepEqual(ALLOWED_ROLE_CHANGES[ROLES.AGENT], [ROLES.AGENT, ROLES.VIEWER]);
    assert.deepEqual(ALLOWED_ROLE_CHANGES[ROLES.VIEWER], [ROLES.VIEWER]);
    assert.ok(!ALLOWED_ROLE_CHANGES[ROLES.AGENT].includes(ROLES.ADMIN));
    assert.ok(!ALLOWED_ROLE_CHANGES[ROLES.VIEWER].includes(ROLES.AGENT));
    assert.ok(!ALLOWED_ROLE_CHANGES[ROLES.VIEWER].includes(ROLES.ADMIN));
  });

  it('computes per-user assigned=0/1 overrides on top of group defaults', () => {
    const groupPermissionDoc = {
      permissions: [
        { key: PERMISSIONS.TICKET_VIEW },
        { key: PERMISSIONS.COMMENT_VIEW },
        { key: PERMISSIONS.TICKET_CREATE },
        { key: PERMISSIONS.COMMENT_CREATE },
      ],
    };

    const userRolePermissionDocs = [
      { permissionId: { key: PERMISSIONS.TICKET_VIEW }, assigned: 1 },
      { permissionId: { key: PERMISSIONS.COMMENT_VIEW }, assigned: 1 },
      { permissionId: { key: PERMISSIONS.TICKET_CREATE }, assigned: 0 },
      { permissionId: { key: PERMISSIONS.COMMENT_CREATE }, assigned: 0 },
      { permissionId: { key: PERMISSIONS.TICKET_UPDATE_STATUS }, assigned: 1 },
    ];

    const result = computeEffectivePermissions(groupPermissionDoc, userRolePermissionDocs);

    assert.deepEqual(result.effectivePermissions, [
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.COMMENT_VIEW,
      PERMISSIONS.TICKET_UPDATE_STATUS,
    ]);
    assert.equal(result.overrides.length, 3);
  });

  it('authorizePermission allows when present and returns 403 AppError when missing', () => {
    const middleware = authorizePermission(PERMISSIONS.MEMBER_MANAGE);

    let nextArg = 'NOT_CALLED';
    middleware({ auth: { permissions: [PERMISSIONS.MEMBER_MANAGE] } }, {}, (err) => {
      nextArg = err;
    });
    assert.equal(nextArg, undefined);

    let forbiddenErr;
    middleware({ auth: { permissions: [PERMISSIONS.TICKET_VIEW] } }, {}, (err) => {
      forbiddenErr = err;
    });
    assert.equal(forbiddenErr.statusCode, 403);
    assert.equal(forbiddenErr.code, 'FORBIDDEN');
  });

  it('authorizeAnyPermission passes if at least one permission matches', () => {
    const middleware = authorizeAnyPermission(
      PERMISSIONS.TICKET_UPDATE_STATUS,
      PERMISSIONS.TICKET_UPDATE_PRIORITY
    );

    let nextArg = 'NOT_CALLED';
    middleware({ auth: { permissions: [PERMISSIONS.TICKET_UPDATE_PRIORITY] } }, {}, (err) => {
      nextArg = err;
    });
    assert.equal(nextArg, undefined);

    let forbiddenErr;
    middleware({ auth: { permissions: [PERMISSIONS.TICKET_VIEW] } }, {}, (err) => {
      forbiddenErr = err;
    });
    assert.equal(forbiddenErr.statusCode, 403);
  });
});
