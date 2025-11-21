const path = require('path');
const fs = require('fs');
const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

exports.list = async (req, res, next) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { universityId: req.user.universityId };
    if (req.query.entity) where.linkedEntity = req.query.entity;
    if (req.query.entityId) where.entityId = req.query.entityId;
    const rows = await prisma.document.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(rows);
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const doc = await prisma.document.findUnique({ where: { id: req.params.id } });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, doc.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.document.delete({ where: { id: doc.id } });
    res.status(204).end();
  } catch (e) { next(e); }
};

exports.saveMeta = async ({ file, req }, res, next) => {
  try {
    try {
      assertBusinessWriteAccess(req);
    } catch (err) {
      if (file?.path) {
        try { fs.unlinkSync(file.path); } catch {}
      }
      return res.status(err.status || 403).json({ message: err.message });
    }
    const baseUrl = process.env.FILE_BASE_URL || (req.protocol + '://' + req.get('host'));
    const url = baseUrl.replace(/\/$/, '') + '/uploads/' + file.filename;
    const inferType = (mime) => {
      if (!mime) return 'OTHER';
      if (mime.startsWith('image/')) return 'IMAGE';
      if (mime === 'application/pdf') return 'PDF';
      if (mime.includes('msword') || mime.includes('officedocument')) return 'DOC';
      return 'OTHER';
    };
    let tags = [];
    if (req.body.tags) {
      try {
        const parsed = JSON.parse(req.body.tags);
        if (Array.isArray(parsed)) tags = parsed.map(String);
      } catch {
        tags = String(req.body.tags).split(',').map(s=>s.trim()).filter(Boolean);
      }
    }
    const row = await prisma.document.create({
      data: {
        originalName: file.originalname,
        fileName: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        url,
        type: (req.body.type || inferType(file.mimetype)),
        tags,
        ownerId: req.user?.id || null,
        universityId: req.user?.universityId,
        linkedEntity: req.body.linkedEntity || null,
        entityId: req.body.entityId || null,
      },
    });
    res.status(201).json(row);
  } catch (e) { next(e); }
};
