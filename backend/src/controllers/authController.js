const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const signToken = (user) => {
  const payload = { id: user.id, role: user.role, universityId: user.universityId };
  return jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
};

exports.register = async (req, res, next) => {
  try {
    const { email, password, role = 'DATA_ENTRY', universityId } = req.body;
    if (!email || !password || !universityId) {
      return res.status(400).json({ message: 'email, password, universityId required' });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ message: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, password: hashed, role, universityId } });
    const token = signToken(user);
    res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role, universityId: user.universityId } });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, tenant } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password required' });
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Email or password incorrect' });
    if (user.status === 'INACTIVE') return res.status(403).json({ message: 'Your account has been deactivated' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Email or password incorrect' });
    if (tenant && tenant !== 'MTUN') {
      // If a specific tenant was selected on login, ensure access to that university
      const uni = await prisma.university.findFirst({ where: { OR: [{ shortCode: tenant }, { name: tenant }] }, select: { id: true } });
      if (uni && uni.id !== user.universityId) {
        return res.status(403).json({ message: "You don’t have access to this tenant." });
      }
    }
    const token = signToken(user);
    res.json({ token, user: { id: user.id, email: user.email, role: user.role, universityId: user.universityId } });
  } catch (err) {
    next(err);
  }
};

function validPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return false;
  if (!/[A-Z]/.test(pw)) return false;
  if (!/[0-9]/.test(pw)) return false;
  if (!/[^A-Za-z0-9]/.test(pw)) return false;
  return true;
}

exports.acceptInvite = async (req, res, next) => {
  try {
    const { token, password, otp } = req.body;
    if (!token || !password) return res.status(400).json({ message: 'token and password required' });
    if (!validPassword(password)) return res.status(400).json({ message: 'Password does not meet requirements' });
    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite) return res.status(400).json({ message: 'Invite expired. Request a new invite.' });
    if (invite.used || invite.expiresAt < new Date()) return res.status(400).json({ message: 'Invite expired. Request a new invite.' });
    // MFA/TOTP optional placeholder – for now, do not enforce on backend
    const bcryptjs = require('bcryptjs');
    const hashed = await bcryptjs.hash(password, 10);
    // If user exists, update password/role (role update allowed for super-admin initiated invites)
    let user = await prisma.user.findUnique({ where: { email: invite.email } });
    if (user) {
      user = await prisma.user.update({ where: { id: user.id }, data: { password: hashed, role: invite.role, universityId: invite.universityId, status: 'ACTIVE' } });
    } else {
      user = await prisma.user.create({ data: { email: invite.email, password: hashed, role: invite.role, universityId: invite.universityId, status: 'ACTIVE' } });
    }
    await prisma.invite.update({ where: { id: invite.id }, data: { used: true } });
    const jwtToken = signToken(user);
    res.json({ token: jwtToken, user: { id: user.id, email: user.email, role: user.role, universityId: user.universityId } });
  } catch (err) { next(err); }
};
