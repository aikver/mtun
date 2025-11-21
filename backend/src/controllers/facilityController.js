const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

function scopeWhere(req) {
  if (req.user?.role === 'SUPER_ADMIN') {
    const uni = req.query.universityId || req.body.universityId || req.user.universityId || undefined;
    return uni ? { universityId: uni } : {};
  }
  return { universityId: req.user.universityId };
}

function parseKeywords(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
  } catch {
    // fallthrough
  }
  return String(value)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.json([]);
    const where = scopeWhere(req);
    const rows = await prisma.facility.findMany({ where, orderBy: { name: 'asc' } });
    res.json(rows);
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.status(403).json({ message: 'Forbidden' });
    try {
      assertBusinessWriteAccess(req);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { name, location, contactPerson, contactPhone, contactEmail, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'name required' });
    const keywords = parseKeywords(req.body.keywords);
    const facility = await prisma.facility.create({
      data: {
        name: name.trim(),
        location: location || null,
        contactPerson: contactPerson || null,
        contactPhone: contactPhone || null,
        contactEmail: contactEmail || null,
        description: description || null,
        keywords,
        universityId: req.user.universityId,
      },
    });
    res.status(201).json(facility);
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (req.user?.role === 'VIEWER') return res.status(403).json({ message: 'Forbidden' });
    const existing = await prisma.facility.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { name, location, contactPerson, contactPhone, contactEmail, description } = req.body;
    const keywords = req.body.keywords !== undefined ? parseKeywords(req.body.keywords) : existing.keywords;
    const updated = await prisma.facility.update({
      where: { id: existing.id },
      data: {
        name: name?.trim() || existing.name,
        location,
        contactPerson,
        contactPhone,
        contactEmail,
        description,
        keywords,
      },
    });
    res.json(updated);
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const existing = await prisma.facility.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, existing.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.facility.delete({ where: { id: existing.id } });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
