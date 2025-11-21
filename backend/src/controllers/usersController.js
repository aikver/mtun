const prisma = require('../config/db');
const { logAudit } = require('../utils/audit');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const canDeanManageRole = (role) => ['DATA_ENTRY', 'VIEWER'].includes(role);

exports.list = async (req, res, next) => {
  try {
    const { universityId } = req.query;
    if (req.user.role === 'SUPER_ADMIN') {
      const where = universityId ? { universityId } : {};
      const users = await prisma.user.findMany({ where, select: { id: true, email: true, role: true, universityId: true, status: true } });
      return res.json(users);
    }
    if (req.user.role === 'DEAN') {
      const users = await prisma.user.findMany({ where: { universityId: req.user.universityId }, select: { id: true, email: true, role: true, universityId: true, status: true } });
      return res.json(users);
    }
    return res.status(403).json({ message: 'Forbidden' });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { email, password, role = 'DATA_ENTRY', universityId } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password required' });
    const targetUni = req.user.role === 'SUPER_ADMIN' ? (universityId || req.user.universityId) : req.user.universityId;
    if (req.user.role === 'DEAN' && !canDeanManageRole(role)) return res.status(403).json({ message: 'Dean can create only DATA_ENTRY or VIEWER' });
    const bcrypt = require('bcryptjs');
    const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email, password: hashed, role, universityId: targetUni } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'create', entity: 'User', entityId: user.id, before: null, after: { id: user.id, email: user.email, role: user.role, universityId: user.universityId } });
    res.status(201).json({ id: user.id, email: user.email, role: user.role, universityId: user.universityId });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { role, password, status } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ message: 'Not found' });
    if (req.user.role === 'DEAN') {
      if (user.universityId !== req.user.universityId) return res.status(403).json({ message: 'Forbidden' });
      if (role && !canDeanManageRole(role)) return res.status(403).json({ message: 'Dean can set only DATA_ENTRY or VIEWER' });
    }
    const data = {};
    if (role) data.role = role;
    if (status) data.status = status;
    if (password) {
      const bcrypt = require('bcryptjs');
      data.password = await bcrypt.hash(password, 10);
    }
    const updated = await prisma.user.update({ where: { id: user.id }, data, select: { id: true, email: true, role: true, universityId: true } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'update', entity: 'User', entityId: user.id, before: { id: user.id, email: user.email, role: user.role, universityId: user.universityId }, after: updated });
    res.json(updated);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ message: 'Not found' });
    if (req.user.role === 'DEAN') {
      if (user.universityId !== req.user.universityId) return res.status(403).json({ message: 'Forbidden' });
      if (!canDeanManageRole(user.role)) return res.status(403).json({ message: 'Dean can remove only DATA_ENTRY or VIEWER' });
    }
    await prisma.user.delete({ where: { id: user.id } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'delete', entity: 'User', entityId: user.id, before: { id: user.id, email: user.email, role: user.role, universityId: user.universityId }, after: null });
    res.status(204).end();
  } catch (err) { next(err); }
};

exports.invite = async (req, res, next) => {
  try {
    const { email, role = 'DATA_ENTRY', universityId, message } = req.body;
    if (!email) return res.status(400).json({ message: 'email required' });
    const targetUni = req.user.role === 'SUPER_ADMIN' ? (universityId || req.user.universityId) : req.user.universityId;
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await prisma.invite.create({ data: { email, role, universityId: targetUni, token, expiresAt } });
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'invite', entity: 'User', entityId: null, before: null, after: { email, role, universityId: targetUni } });

    // Send email via SMTP if configured
    const host = process.env.SMTP_HOST, user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
    if (host && user && pass) {
      const transporter = nodemailer.createTransport({ host, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_PORT === '465', auth: { user, pass } });
      const from = process.env.SMTP_FROM || user;
      const to = email;
      const webBase = process.env.WEB_BASE_URL || 'http://localhost:3000';
      const link = `${webBase}/accept-invite?token=${token}`;
      await transporter.sendMail({ from, to, subject: 'MTUN Invite', text: `You were invited to MTUN. Link: ${link}\n${message || ''}`, html: `<p>You were invited to MTUN.</p><p><a href="${link}">Accept Invite</a></p><p>${message || ''}</p>` });
    }
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
};

exports.bulkImport = async (req, res, next) => {
  try {
    const { csv, universityId, role: defaultRole = 'DATA_ENTRY' } = req.body;
    if (!csv) return res.status(400).json({ message: 'csv required' });
    const lines = csv.split(/\r?\n/).filter(Boolean);
    const created = [];
    for (const line of lines) {
      const [email, role] = line.split(',').map(s => s.trim());
      if (!email) continue;
      const targetUni = req.user.role === 'SUPER_ADMIN' ? (universityId || req.user.universityId) : req.user.universityId;
      const bcrypt = require('bcryptjs');
      const hashed = await bcrypt.hash(Math.random().toString(36).slice(2, 10) + 'A1!', 10);
      const user = await prisma.user.create({ data: { email, password: hashed, role: (role || defaultRole), universityId: targetUni } });
      created.push({ id: user.id, email: user.email });
    }
    await logAudit({ actorId: req.user?.id, actorRole: req.user?.role, action: 'bulkImport', entity: 'User', entityId: null, before: null, after: { count: created.length } });
    res.json({ created });
  } catch (err) { next(err); }
};

// Testing/automation helper: fetch latest valid invite token by email
// Restricted at route level to SUPER_ADMIN only
exports.getInviteToken = async (req, res, next) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: 'email required' });
    const now = new Date();
    const invite = await prisma.invite.findFirst({
      where: { email, used: false, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
      select: { token: true, expiresAt: true },
    });
    if (!invite) return res.status(404).json({ message: 'No active invite' });
    res.json(invite);
  } catch (err) { next(err); }
};
