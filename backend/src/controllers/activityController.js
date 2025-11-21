const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

async function ensureScope(req, companyId) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return { error: { status: 404, message: 'Company not found' } };
  try {
    assertBusinessWriteAccess(req, company.universityId);
  } catch (err) {
    return { error: { status: err.status || 403, message: err.message } };
  }
  return { company };
}

exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.json([]);
    const where = req.user?.role === 'SUPER_ADMIN'
      ? (req.query.universityId ? { universityId: req.query.universityId } : {})
      : { universityId: req.user.universityId };
    const rows = await prisma.activity.findMany({
      where,
      orderBy: { date: 'desc' },
      include: { company: { select: { id: true, name: true } } },
    });
    res.json(rows);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { companyId, date, type, activeProject, status, participants, picCompany, picUniversity, actionsTaken, notes } = req.body;
    if (!companyId || !date || !type) return res.status(400).json({ message: 'companyId, date, type required' });
    const { error, company } = await ensureScope(req, companyId);
    if (error) return res.status(error.status).json({ message: error.message });
    const row = await prisma.activity.create({
      data: {
        companyId,
        universityId: company.universityId,
        date: new Date(date),
        type,
        activeProject,
        status,
        participants,
        picCompany,
        picUniversity,
        actionsTaken,
        notes,
      },
    });
    res.status(201).json(row);
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const existing = await prisma.activity.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { date, type, activeProject, status, participants, picCompany, picUniversity, actionsTaken, notes } = req.body;
    const updated = await prisma.activity.update({
      where: { id: existing.id },
      data: {
        date: date ? new Date(date) : existing.date,
        type,
        activeProject,
        status,
        participants,
        picCompany,
        picUniversity,
        actionsTaken,
        notes,
      },
    });
    res.json(updated);
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const existing = await prisma.activity.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.activity.delete({ where: { id: existing.id } });
    res.status(204).end();
  } catch (e) { next(e); }
};
