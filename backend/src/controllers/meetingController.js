const prisma = require('../config/db');
const { assertBusinessWriteAccess } = require('../utils/rbac');

const parseList = (input) => {
  if (!input) return [];
  if (Array.isArray(input)) return input.map((item) => String(item).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(input);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
  } catch {
    // ignore
  }
  return String(input)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

exports.list = async (req, res, next) => {
  try {
    const whereBase = req.user?.role === 'SUPER_ADMIN' ? {} : { universityId: req.user.universityId };
    const where = req.user?.role === 'VIEWER'
      ? { ...whereBase, published: true, visibility: { in: ['UNIVERSITY','MTUN'] } }
      : whereBase;
    const data = await prisma.meeting.findMany({ where, orderBy: { date: 'desc' }, include: { industry: true, company: true } });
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
    const { title, date, notes, industryId, companyId, visibility, agenda, minutes, invitees, confidential } = req.body;
    if (!title) return res.status(400).json({ message: 'title required' });
    const data = await prisma.meeting.create({
      data: {
        title,
        date: date ? new Date(date) : null,
        notes: notes ?? null,
        industryId: industryId ?? null,
        companyId: companyId ?? null,
        agenda: parseList(agenda),
        minutes: minutes || null,
        invitees: parseList(invitees),
        confidential: Boolean(confidential),
        visibility: visibility ?? undefined,
        universityId: req.user.universityId,
      },
    });
    res.status(201).json(data);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await prisma.meeting.findUnique({ where: { id: req.params.id }, include: { industry: true, company: true } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    if (req.user?.role !== 'SUPER_ADMIN' && item.universityId !== req.user.universityId) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.user?.role === 'VIEWER' && !item.published) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(item);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const item = await prisma.meeting.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    const { title, date, notes, industryId, companyId, published, visibility, agenda, minutes, invitees, confidential } = req.body;
    const data = {};
    if (title !== undefined) data.title = title;
    if (date !== undefined) data.date = date ? new Date(date) : null;
    if (notes !== undefined) data.notes = notes;
    if (industryId !== undefined) data.industryId = industryId || null;
    if (companyId !== undefined) data.companyId = companyId || null;
    if (agenda !== undefined) data.agenda = parseList(agenda);
    if (minutes !== undefined) data.minutes = minutes || null;
    if (invitees !== undefined) data.invitees = parseList(invitees);
    if (confidential !== undefined) data.confidential = Boolean(confidential);
    if (typeof published === 'boolean') data.published = published;
    if (visibility !== undefined) data.visibility = visibility;
    if (Object.keys(data).length === 0) {
      return res.json(item);
    }
    const updated = await prisma.meeting.update({ where: { id: item.id }, data });
    res.json(updated);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await prisma.meeting.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: 'Not found' });
    try {
      assertBusinessWriteAccess(req, item.universityId);
    } catch (err) {
      return res.status(err.status || 403).json({ message: err.message });
    }
    await prisma.meeting.delete({ where: { id: item.id } });
    res.status(204).end();
  } catch (err) { next(err); }
};
