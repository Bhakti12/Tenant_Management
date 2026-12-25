import AuditLog from '../model/audit_log.model.js';

export async function createAuditLog(data) {
  try {
    return await AuditLog.create(data);
  } catch (error) {
    throw error;
  }
}
