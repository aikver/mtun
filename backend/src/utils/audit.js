const prisma = require('../config/db');

async function logAudit({ actorId, actorRole, action, entity, entityId, before, after }) {
  try {
    await prisma.auditLog.create({ data: { actorId, actorRole, action, entity, entityId, before, after } });
  } catch (e) {
    // ignore logging errors
  }
}

module.exports = { logAudit };

