const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

async function hydrateStaffPhotos(rows) {
  const missing = rows.filter((row) => !row.photoUrl).map((row) => row.id);
  if (!missing.length) return rows;
  const docs = await prisma.document.findMany({
    where: { linkedEntity: 'Staff', entityId: { in: missing }, type: 'IMAGE' },
    orderBy: { createdAt: 'desc' },
    select: { entityId: true, url: true, fileName: true },
  });
  const docMap = new Map();
  docs.forEach((doc) => {
    if (!doc.entityId || docMap.has(doc.entityId)) return;
    docMap.set(doc.entityId, doc.url || (doc.fileName ? `/uploads/${doc.fileName}` : null));
  });
  return rows.map((row) => (row.photoUrl ? row : { ...row, photoUrl: docMap.get(row.id) || row.photoUrl || null }));
}

exports.list = async (req, res, next) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { universityId: req.user.universityId };
    const { department, status } = req.query;
    if (department) where.department = department;
    if (status) where.status = status;
    const rows = await prisma.staff.findMany({ where, orderBy: { createdAt: 'desc' } });
    const hydrated = await hydrateStaffPhotos(rows);
    res.json(hydrated);
  } catch (e) { next(e); }
};

const normalizeCategory = (value) => (value === 'EXECUTIVE' ? 'EXECUTIVE' : 'STAFF');

exports.create = async (req, res, next) => {
  try {
    assertBusinessWriteAccess(req);
    const {
      name,
      position,
      department,
      email,
      phone,
      expertiseTags,
      notes,
      photoUrl,
      category,
      titlePrefix,
      faculty,
      researchField,
      project,
      collaborationCompany,
      description,
    } = req.body;
    if (!name || !position || !department || !email) return res.status(400).json({ message: 'missing required fields' });
    const uniId = req.user.universityId;
    const row = await prisma.staff.create({
      data: {
        name,
        titlePrefix: titlePrefix?.trim() || null,
        position,
        department,
        email,
        phone,
        expertiseTags,
        notes,
        faculty: faculty || null,
        researchField: researchField || null,
        project: project || null,
        collaborationCompany: collaborationCompany || null,
        description: description || null,
        photoUrl: photoUrl || null,
        category: normalizeCategory(category),
        universityId: uniId,
      },
    });
    res.status(201).json(row);
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const before = await prisma.staff.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, before.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const {
      name,
      position,
      department,
      email,
      phone,
      expertiseTags,
      notes,
      status,
      photoUrl,
      category,
      titlePrefix,
      faculty,
      researchField,
      project,
      collaborationCompany,
      description,
    } = req.body;
    const data = { name, position, department, email, phone, expertiseTags, notes, status, faculty, researchField, project, collaborationCompany, description };
    if (category) data.category = normalizeCategory(category);
    if (titlePrefix !== undefined) data.titlePrefix = titlePrefix?.trim() || null;
    if (photoUrl !== undefined) data.photoUrl = photoUrl || null;
    const row = await prisma.staff.update({ where: { id: before.id }, data });
    res.json(row);
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const before = await prisma.staff.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, before.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.staff.delete({ where: { id: before.id } });
    res.status(204).end();
  } catch (e) { next(e); }
};

exports.bulkImport = async (req, res, next) => {
  try {
    assertBusinessWriteAccess(req);
    const { csv } = req.body;
    if (!csv) return res.status(400).json({ message: 'csv required' });
    const uniId = req.user.universityId;
    const lines = csv.split(/\r?\n/).filter(Boolean);
    const created = [];
    for (const line of lines) {
      const [name, position, department, email, phone] = line.split(',').map(s=>s.trim());
      if (!name || !position || !department || !email) continue;
      const row = await prisma.staff.create({ data: { name, position, department, email, phone, universityId: uniId } });
      created.push(row.id);
    }
    res.json({ created: created.length });
  } catch (e) { next(e); }
};
