const express = require('express');
const router = express.Router();
const prisma = require('../config/db');

const baseSelectUniversity = {
  id: true,
  name: true,
  shortCode: true,
  address: true,
  logoUrl: true,
  domain: true,
};

router.get('/universities', async (req, res, next) => {
  try {
    const universities = await prisma.university.findMany({
      orderBy: { name: 'asc' },
      select: baseSelectUniversity,
    });
    res.json(universities);
  } catch (err) {
    next(err);
  }
});

router.get('/snapshot', async (req, res, next) => {
  try {
    const [universities, companies, activities, meetings] = await Promise.all([
      prisma.university.count(),
      prisma.company.count(),
      prisma.activity.count(),
      prisma.meeting.count({ where: { visibility: 'MTUN' } }),
    ]);
    res.json({ universities, companies, activities, meetings });
  } catch (err) {
    next(err);
  }
});

router.get('/featured', async (req, res, next) => {
  try {
    const rows = await prisma.activity.findMany({
      take: 4,
      orderBy: { date: 'desc' },
      include: {
        company: { select: { id: true, name: true, sector: true } },
        university: { select: baseSelectUniversity },
      },
    });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/resources', async (req, res, next) => {
  try {
    const [meetings, documents] = await Promise.all([
      prisma.meeting.findMany({
        where: { visibility: 'MTUN', published: true },
        orderBy: { date: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          date: true,
          minutes: true,
          university: { select: baseSelectUniversity },
        },
      }),
      prisma.document.findMany({
        where: { tags: { has: 'public' } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          originalName: true,
          createdAt: true,
          type: true,
          url: true,
          fileName: true,
        },
      }),
    ]);
    res.json({ meetings, documents });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
