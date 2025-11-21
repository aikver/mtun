const prisma = require('../config/db');

exports.listSettings = async (req, res, next) => {
  try {
    const rows = await prisma.setting.findMany();
    res.json(rows);
  } catch (e) { next(e); }
};

exports.setSetting = async (req, res, next) => {
  try {
    const { key, value } = req.body;
    if (!key) return res.status(400).json({ message: 'key required' });
    const row = await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
    res.json(row);
  } catch (e) { next(e); }
};

exports.listAudit = async (req, res, next) => {
  try {
    const { actorId, action, entity, take = 100 } = req.query;
    const where = { };
    if (actorId) where.actorId = actorId;
    if (action) where.action = action;
    if (entity) where.entity = entity;
    const rows = await prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: Number(take) });
    res.json(rows);
  } catch (e) { next(e); }
};

