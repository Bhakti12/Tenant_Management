import { createAuditLog } from '../repository/audit_log.repository.js';

export function auditLog({ action, entity, description } = {}) {
  return (req, res, next) => {
    try {
      res.on('finish', async () => {
        try {
          if (res.statusCode < 200 || res.statusCode >= 400) {
            return;
          }

          const auditData = res.locals.audit || {};
          const organizationId = auditData.organizationId || req.auth?.organization?._id;

          if (!organizationId) {
            return;
          }

          const resolvedAction = auditData.action || action;
          const resolvedEntity = auditData.entity || entity;

          if (!resolvedAction || !resolvedEntity) {
            return;
          }

          await createAuditLog({
            organizationId,
            userId: auditData.userId ?? req.auth?.user?._id ?? null,
            action: resolvedAction,
            entity: resolvedEntity,
            entityId: auditData.entityId ?? null,
            description:
              auditData.description || description || `${resolvedAction} on ${resolvedEntity}`,
            changes: auditData.changes || { before: null, after: null },
            metadata: {
              ipAddress: req.ip || req.socket?.remoteAddress || null,
              userAgent: req.headers['user-agent'] || null,
            },
          });
        } catch (error) {
          console.error('Audit log error:', error.message);
        }
      });

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export default auditLog;
