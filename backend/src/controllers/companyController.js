const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

function scopeWhere(req) {
  if (req.user?.role === 'SUPER_ADMIN') {
    const uni = req.query.universityId || req.body.universityId || req.user.universityId || undefined;
    return uni ? { universityId: uni } : {};
  }
  return { universityId: req.user.universityId };
}

exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.json([]);
    const where = scopeWhere(req);
    const rows = await prisma.company.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(rows);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.status(403).json({ message: 'Forbidden' });
    try {
      assertBusinessWriteAccess(req);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const {
      name,
      regNo,
      sector,
      address,
      state,
      website,
      contactPerson,
      contactEmail,
      contactPhone,
      activeProjects = 0,
      status,
    } = req.body;
    if (!name || !sector) return res.status(400).json({ message: 'name and sector required' });
    const data = await prisma.company.create({
      data: {
        name,
        regNo,
        sector,
        address,
        state,
        website,
        contactPerson,
        contactEmail,
        contactPhone,
        activeProjects: Number(activeProjects) || 0,
        status: status || 'ACTIVE',
        universityId: req.user.universityId,
      },
    });
    res.status(201).json(data);
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.status(403).json({ message: 'Forbidden' });
    const existing = await prisma.company.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const {
      name,
      regNo,
      sector,
      address,
      state,
      website,
      contactPerson,
      contactEmail,
      contactPhone,
      activeProjects,
      status,
    } = req.body;
    const updated = await prisma.company.update({
      where: { id: existing.id },
      data: {
        name,
        regNo,
        sector,
        address,
        state,
        website,
        contactPerson,
        contactEmail,
        contactPhone,
        activeProjects: activeProjects !== undefined ? Number(activeProjects) : existing.activeProjects,
        status,
      },
    });
    res.json(updated);
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const existing = await prisma.company.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.company.delete({ where: { id: existing.id } });
    res.status(204).end();
  } catch (e) { next(e); }
};
