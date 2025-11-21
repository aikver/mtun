const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.json([]);
    const where = req.user?.role === 'SUPER_ADMIN' ? {} : { universityId: req.user.universityId };
    const data = await prisma.industry.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(data);
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    try {
      assertBusinessWriteAccess(req);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'name required' });
    const data = await prisma.industry.create({
      data: {
        name,
        universityId: req.user.universityId,
      },
    });
    res.status(201).json(data);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    const item = await prisma.industry.findUnique({ where });
    if (!item) return res.status(404).json({ message: 'Not found' });
    if (req.user?.role !== 'SUPER_ADMIN' && item.universityId !== req.user.universityId) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(item);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const item = await prisma.industry.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { name } = req.body;
    const updated = await prisma.industry.update({ where: { id: item.id }, data: { name } });
    res.json(updated);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await prisma.industry.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.industry.delete({ where: { id: item.id } });
    res.status(204).end();
  } catch (err) { next(err); }
};
