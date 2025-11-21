const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') {
      return res.json([]);
    }
    const where = req.user?.role === 'SUPER_ADMIN' ? {} : { universityId: req.user.universityId };
    const data = await prisma.issue.findMany({ where, orderBy: { createdAt: 'desc' } });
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
    const { title, description, status, severity, assigneeId } = req.body;
    if (!title) return res.status(400).json({ message: 'title required' });
    const data = await prisma.issue.create({
      data: {
        title,
        description: description ?? null,
        status: status ?? 'OPEN',
        severity: severity ?? 'MEDIUM',
        assigneeId: assigneeId || null,
        universityId: req.user.universityId,
      },
    });
    res.status(201).json(data);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.status(403).json({ message: 'Forbidden' });
    const item = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    res.json(item);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const item = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { title, description, status, severity, assigneeId } = req.body;
    const data = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (status !== undefined) data.status = status;
    if (severity !== undefined) data.severity = severity;
    if (assigneeId !== undefined) data.assigneeId = assigneeId || null;
    const updated = await prisma.issue.update({ where: { id: item.id }, data });
    res.json(updated);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    if (req.user?.role !== 'SUPER_ADMIN' && item.universityId !== req.user.universityId) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await prisma.issue.delete({ where: { id: item.id } });
    res.status(204).end();
  } catch (err) { next(err); }
};
