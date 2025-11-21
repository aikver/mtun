const prisma = require('../config/db');

exports.mtunOverview = async (req, res, next) => {
  try {
    // KPIs
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59));

    const [universitiesCount, activeUsersCount, openIssuesCount, meetingsThisMonthCount] = await Promise.all([
      prisma.university.count(),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.issue.count({ where: { status: 'OPEN' } }),
      prisma.meeting.count({ where: { date: { gte: monthStart, lte: monthEnd } } }),
    ]);

    res.json({ universitiesCount, activeUsersCount, openIssuesCount, meetingsThisMonthCount });
  } catch (e) { next(e); }
};

