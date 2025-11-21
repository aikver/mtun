const prisma = require('../config/db');

exports.list = async (req, res, next) => {
  try {
    // Allow all authenticated roles to list universities; VIEWER is allowed (no publish concept for university)
    const data = await prisma.university.findMany();
    res.json(data);
  } catch (err) { next(err); }
};

const { logAudit } = require('../utils/audit');

exports.create = async (req, res, next) => {
  try {
    const { name, shortCode, domain, address, deanName, deanEmail, phone, logoUrl, status } = req.body;
    if (!name) return res.status(400).json({ message: 'name required' });
    const uni = await prisma.university.create({ data: { name, shortCode, domain, address, deanName, deanEmail, phone, logoUrl, status } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'create', entity: 'University', entityId: uni.id, before: null, after: uni });
    res.status(201).json(uni);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const uni = await prisma.university.findUnique({ where: { id: req.params.id } });
    if (!uni) return res.status(404).json({ message: 'Not found' });
    res.json(uni);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const before = await prisma.university.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ message: 'Not found' });
    const { name, shortCode, domain, address, deanName, deanEmail, phone, logoUrl, status } = req.body;
    const uni = await prisma.university.update({ where: { id: req.params.id }, data: { name, shortCode, domain, address, deanName, deanEmail, phone, logoUrl, status } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'update', entity: 'University', entityId: uni.id, before, after: uni });
    res.json(uni);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const before = await prisma.university.findUnique({ where: { id: req.params.id } });
    await prisma.university.delete({ where: { id: req.params.id } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'delete', entity: 'University', entityId: req.params.id, before, after: null });
    res.status(204).end();
  } catch (err) { next(err); }
};
