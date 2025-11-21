const prisma = require('../config/db');

const DOCUMENT_LIBRARY_FILTER = { linkedEntity: null, NOT: { type: 'IMAGE' } };

async function hydrateStaffPhotos(rows) {
  const missingIds = rows.filter((row) => !row.photoUrl).map((row) => row.id);
  if (missingIds.length === 0) return rows;
  const documents = await prisma.document.findMany({
    where: { linkedEntity: 'Staff', entityId: { in: missingIds }, type: 'IMAGE' },
    orderBy: { createdAt: 'desc' },
    select: { entityId: true, url: true, fileName: true },
  });
  const docMap = new Map();
  documents.forEach((doc) => {
    if (!doc.entityId || docMap.has(doc.entityId)) return;
    docMap.set(doc.entityId, doc.url || (doc.fileName ? `/uploads/${doc.fileName}` : null));
  });
  return rows.map((row) => (row.photoUrl ? row : { ...row, photoUrl: docMap.get(row.id) || row.photoUrl || null }));
}

exports.summary = async (req, res, next) => {
  try {
    const { universityId: qUni, start, end } = req.query;
    const scopeUni = req.user?.role === 'SUPER_ADMIN' ? qUni || req.user?.universityId : req.user.universityId;

    const scoped = req.user?.role === 'SUPER_ADMIN' && !scopeUni ? {} : { universityId: scopeUni };

    // Optional date range
    const startDate = start ? new Date(start) : null;
    const endDate = end ? new Date(end) : null;
    const inRange = (field) => (
      startDate || endDate ? { [field]: { gte: startDate || undefined, lte: endDate || undefined } } : {}
    );

    const isViewer = req.user?.role === 'VIEWER';

    const [industriesCountRaw, meetingsCount, issuesCountRaw, issuesStatusRaw, recentMeetings] = await Promise.all([
      prisma.industry.count({ where: { ...(scoped.universityId ? { universityId: scoped.universityId } : {}), ...inRange('createdAt') } }),
      prisma.meeting.count({ where: { ...scoped, ...inRange('date'), ...(isViewer ? { published: true } : {}) } }),
      prisma.issue.count({ where: { ...scoped, ...inRange('createdAt') } }),
      prisma.issue.groupBy({ by: ['status'], _count: { _all: true }, where: { ...scoped, ...inRange('createdAt') } }),
      prisma.meeting.findMany({ where: { ...scoped, ...inRange('date'), ...(isViewer ? { published: true } : {}) }, orderBy: { date: 'desc' }, take: 5, include: { industry: true } }),
    ]);

    const byStatusComputed = issuesStatusRaw.reduce((acc, row) => {
      acc[row.status] = row._count._all;
      return acc;
    }, { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 });

    const issuesByStatus = isViewer ? { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 } : byStatusComputed;
    const industriesCount = isViewer ? 0 : industriesCountRaw;
    const issuesCount = isViewer ? 0 : issuesCountRaw;

    res.json({
      scopeUniversityId: scopeUni || null,
      totals: { industriesCount, meetingsCount, issuesCount },
      issuesByStatus,
      recentMeetings: recentMeetings.map((m) => ({ id: m.id, title: m.title, date: m.date, industry: m.industry ? { id: m.industry.id, name: m.industry.name } : null })),
    });
  } catch (err) {
    next(err);
  }
};

exports.deanOverview = async (req, res, next) => {
  try {
    const uniId = req.user.role === 'SUPER_ADMIN' ? (req.query.universityId || req.user.universityId) : req.user.universityId;
    if (!uniId) return res.status(400).json({ message: 'universityId required' });
    const now = new Date();
    const soon = new Date(now.getTime() + 1000*60*60*24*30);
    const [staffCount, industriesCount, openIssues, upcomingMeetings] = await Promise.all([
      prisma.staff.count({ where: { universityId: uniId, status: 'ACTIVE' } }),
      prisma.industry.count({ where: { universityId: uniId } }),
      prisma.issue.count({ where: { universityId: uniId, status: 'OPEN' } }),
      prisma.meeting.count({ where: { universityId: uniId, date: { gte: now, lte: soon } } }),
    ]);
    // Issues by severity widget
    const bySeverity = await prisma.issue.groupBy({ by: ['severity'], _count: { _all: true }, where: { universityId: uniId } });
    res.json({ staffCount, industriesCount, openIssues, upcomingMeetings, issuesBySeverity: bySeverity });
  } catch (e) { next(e); }
};

exports.meetingsByMonth = async (req, res, next) => {
  try {
    const { universityId: qUni, start, end } = req.query;
    const scopeUni = req.user?.role === 'SUPER_ADMIN' ? qUni || req.user?.universityId : req.user.universityId;
    // Default range: last 6 full months
    const now = new Date();
    const defaultEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    const defaultStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
    const startDate = start ? new Date(start) : defaultStart;
    const endDate = end ? new Date(end) : defaultEnd;

    const where = {
      ...(req.user?.role === 'SUPER_ADMIN' && !scopeUni ? {} : { universityId: scopeUni }),
      date: { gte: startDate, lte: endDate },
      ...(req.user?.role === 'VIEWER' ? { published: true } : {}),
      ...(req.query.publishedOnly === 'true' ? { published: true } : {}),
    };
    const meetings = await prisma.meeting.findMany({ where, select: { date: true } });
    // Aggregate to YYYY-MM
    const counts = new Map();
    const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
    const endMonth = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));
    while (cursor <= endMonth) {
      const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`;
      counts.set(key, 0);
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    for (const m of meetings) {
      if (!m.date) continue;
      const d = new Date(m.date);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      if (counts.has(key)) counts.set(key, (counts.get(key) || 0) + 1);
    }
    res.json(Array.from(counts.entries()).map(([month, count]) => ({ month, count })));
  } catch (err) {
    next(err);
  }
};

exports.tenantHome = async (req, res, next) => {
  try {
    const isViewer = req.user?.role === 'VIEWER';
    const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';
    const { tenantCode } = req.query;
    let scopeUni = isSuperAdmin ? (req.query.universityId || req.user?.universityId) : req.user?.universityId;

    if (!scopeUni && tenantCode && isSuperAdmin) {
      const target = await prisma.university.findFirst({
        where: {
          OR: [
            { id: tenantCode },
            { shortCode: tenantCode },
            { name: { equals: tenantCode, mode: 'insensitive' } },
          ],
        },
        select: { id: true },
      });
      scopeUni = target?.id || null;
    }

    if (!scopeUni) {
      const message = isSuperAdmin ? 'TENANT_SCOPE_MISSING' : 'universityId required';
      return res.status(400).json({ message });
    }

    const now = new Date();
    const soon = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30);

    const staffPromise = isViewer
      ? Promise.resolve([])
      : prisma.staff.findMany({
          where: { universityId: scopeUni },
          orderBy: { updatedAt: 'desc' },
          take: 4,
          select: { id: true, name: true, titlePrefix: true, position: true, department: true, email: true, photoUrl: true, category: true },
        });

    const industriesPromise = isViewer
      ? Promise.resolve([])
      : prisma.industry.findMany({
          where: { universityId: scopeUni },
          orderBy: { updatedAt: 'desc' },
          take: 4,
          select: { id: true, name: true },
        });

    const issuesPromise = isViewer
      ? Promise.resolve([])
      : prisma.issue.findMany({
          where: { universityId: scopeUni },
          orderBy: { updatedAt: 'desc' },
          take: 4,
          select: { id: true, title: true, status: true, severity: true, updatedAt: true },
        });

    const meetingsPromise = prisma.meeting.findMany({
      where: { universityId: scopeUni, ...(isViewer ? { published: true } : {}) },
      orderBy: [{ date: 'asc' }],
      take: 4,
      select: { id: true, title: true, date: true, published: true, industry: { select: { name: true } } },
    });

    const documentsPromise = isViewer
      ? Promise.resolve([])
      : prisma.document.findMany({
          where: { universityId: scopeUni, ...DOCUMENT_LIBRARY_FILTER },
          orderBy: { createdAt: 'desc' },
          take: 4,
          select: { id: true, originalName: true, type: true, createdAt: true, url: true },
        });

    const activitiesPromise = isViewer
      ? Promise.resolve([])
      : prisma.activity.findMany({
          where: { universityId: scopeUni },
          orderBy: { date: 'desc' },
          take: 4,
          select: { id: true, type: true, date: true, company: { select: { name: true } } },
        });

    const universityPromise = prisma.university.findUnique({
      where: { id: scopeUni },
      select: { id: true, name: true, shortCode: true, logoUrl: true, deanName: true, deanEmail: true, phone: true, address: true },
    });

    const staffCountPromise = isViewer ? Promise.resolve(0) : prisma.staff.count({ where: { universityId: scopeUni } });
    const industriesCountPromise = isViewer ? Promise.resolve(0) : prisma.industry.count({ where: { universityId: scopeUni } });
    const openIssuesPromise = isViewer ? Promise.resolve(0) : prisma.issue.count({ where: { universityId: scopeUni, status: 'OPEN' } });
    const documentsCountPromise = isViewer
      ? Promise.resolve(0)
      : prisma.document.count({ where: { universityId: scopeUni, ...DOCUMENT_LIBRARY_FILTER } });
    const activitiesCountPromise = isViewer ? Promise.resolve(0) : prisma.activity.count({ where: { universityId: scopeUni } });
    const meetingsUpcomingPromise = prisma.meeting.count({
      where: { universityId: scopeUni, date: { gte: now, lte: soon }, ...(isViewer ? { published: true } : {}) },
    });

    const tenantUsersPromise = isViewer
      ? Promise.resolve([])
      : prisma.user.findMany({ where: { universityId: scopeUni }, select: { id: true } });

    const [
      university,
      staffRaw,
      industries,
      issues,
      meetings,
      documents,
      activities,
      staffCount,
      industriesCount,
      openIssues,
      documentsCount,
      activitiesCount,
      meetingsUpcoming,
      tenantUsers,
    ] = await Promise.all([
      universityPromise,
      staffPromise,
      industriesPromise,
      issuesPromise,
      meetingsPromise,
      documentsPromise,
      activitiesPromise,
      staffCountPromise,
      industriesCountPromise,
      openIssuesPromise,
      documentsCountPromise,
      activitiesCountPromise,
      meetingsUpcomingPromise,
      tenantUsersPromise,
    ]);

    if (!university) return res.status(404).json({ message: 'University not found' });

    let audit = [];
    if (!isViewer && tenantUsers.length) {
      const ids = tenantUsers.map((u) => u.id);
      audit = await prisma.auditLog.findMany({
        where: { actorId: { in: ids } },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { id: true, actorRole: true, action: true, entity: true, entityId: true, createdAt: true },
      });
    }

    const staff = await hydrateStaffPhotos(staffRaw);

    res.json({
      university,
      kpis: {
        staffCount,
        industriesCount,
        openIssues,
        meetingsUpcoming,
        documentsCount,
        activitiesCount,
      },
      staff,
      industries: industries.map((ind) => ({ ...ind, sector: null, website: null })),
      meetings,
      issues,
      documents,
      activities,
      audit,
    });
  } catch (err) {
    next(err);
  }
};

exports.mtunOverviewPublic = async (req, res, next) => {
  try {
    const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';
    const requestedUniversity = req.query.universityId;
    const scopeUni = isSuperAdmin && requestedUniversity ? requestedUniversity : null;

    const baseWhere = scopeUni ? { universityId: scopeUni } : {};
    const restrictToPublished = !scopeUni && !isSuperAdmin;
    const publishedFilter = restrictToPublished ? { published: true, visibility: 'MTUN' } : {};

    const limit = scopeUni ? 10 : 6;

    const [
      universitiesCount,
      staffCount,
      industriesCount,
      meetingsCount,
      issuesCount,
      meetingsByUniversityRaw,
      universities,
      staffHighlights,
      industryHighlights,
      meetingsHighlights,
      issueHighlights,
      documentHighlights,
      activityHighlights
    ] = await Promise.all([
      scopeUni ? prisma.university.count({ where: { id: scopeUni, status: 'ACTIVE' } }) : prisma.university.count({ where: { status: 'ACTIVE' } }),
      prisma.staff.count({ where: { ...baseWhere, status: 'ACTIVE' } }),
      prisma.industry.count({ where: baseWhere }),
      prisma.meeting.count({ where: { ...baseWhere, ...publishedFilter } }),
      prisma.issue.count({ where: { ...baseWhere } }),
      prisma.meeting.groupBy({
        by: ['universityId'],
        _count: { _all: true },
        where: { ...baseWhere, ...publishedFilter },
      }),
      prisma.university.findMany({ select: { id: true, shortCode: true, name: true } }),
      prisma.staff.findMany({
        where: { ...baseWhere, status: 'ACTIVE' },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        select: {
          id: true,
          name: true,
          titlePrefix: true,
          position: true,
          department: true,
          email: true,
          phone: true,
          photoUrl: true,
          category: true,
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
      prisma.industry.findMany({
        where: baseWhere,
        orderBy: { updatedAt: 'desc' },
        take: limit,
        select: {
          id: true,
          name: true,
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
      prisma.meeting.findMany({
        where: { ...baseWhere, ...publishedFilter },
        orderBy: { date: 'desc' },
        take: limit,
        select: {
          id: true,
          title: true,
          date: true,
          notes: true,
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
      prisma.issue.findMany({
        where: { ...baseWhere },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        select: {
          id: true,
          title: true,
          status: true,
          severity: true,
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
      prisma.document.findMany({
        where: { ...baseWhere, ...DOCUMENT_LIBRARY_FILTER },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          id: true,
          originalName: true,
          type: true,
          createdAt: true,
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
      prisma.activity.findMany({
        where: { ...baseWhere },
        orderBy: { date: 'desc' },
        take: limit,
        select: {
          id: true,
          type: true,
          date: true,
          company: { select: { id: true, name: true } },
          university: { select: { id: true, name: true, shortCode: true } },
        },
      }),
    ]);

    const staffHighlightsHydrated = await hydrateStaffPhotos(staffHighlights);
    const uniMap = Object.fromEntries(universities.map(u => [u.id, u.shortCode || u.name]));
    const meetingsByUniversity = meetingsByUniversityRaw.map(row => ({
      universityId: row.universityId,
      label: uniMap[row.universityId] || row.universityId,
      count: row._count._all,
    }));

    const scopeLabel = scopeUni ? (uniMap[scopeUni] || scopeUni) : 'MTUN';

    res.json({
      scope: scopeUni || 'MTUN',
      scopeLabel,
      universitiesCount,
      staffCount,
      industriesCount,
      meetingsCount,
      issuesCount,
      meetingsByUniversity,
      canSelectUniversity: isSuperAdmin,
      modules: {
        staff: staffHighlightsHydrated.map((item) => ({
          id: item.id,
          name: item.name,
          titlePrefix: item.titlePrefix,
          position: item.position,
          department: item.department,
          email: item.email,
          phone: item.phone,
          photoUrl: item.photoUrl,
          category: item.category,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
        industries: industryHighlights.map((item) => ({
          id: item.id,
          name: item.name,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
        meetings: meetingsHighlights.map((item) => ({
          id: item.id,
          title: item.title,
          date: item.date,
          notes: item.notes,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
        issues: issueHighlights.map((item) => ({
          id: item.id,
          title: item.title,
          status: item.status,
          severity: item.severity,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
        documents: documentHighlights.map((item) => ({
          id: item.id,
          title: item.originalName,
          type: item.type,
          createdAt: item.createdAt,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
        activities: activityHighlights.map((item) => ({
          id: item.id,
          type: item.type,
          date: item.date,
          company: item.company ? { id: item.company.id, name: item.company.name } : null,
          university: item.university ? { id: item.university.id, name: item.university.name, shortCode: item.university.shortCode } : null,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.issuesByUniversity = async (req, res, next) => {
  try {
    // Counts of issues per university (viewer gets zeros)
    const isViewer = req.user?.role === 'VIEWER';
    const rows = await prisma.issue.groupBy({ by: ['universityId'], _count: { _all: true } });
    const universities = await prisma.university.findMany({ select: { id: true, name: true, shortCode: true } });
    const nameMap = Object.fromEntries(universities.map(u => [u.id, u.shortCode || u.name]));
    const data = rows.map(r => ({ universityId: r.universityId, label: nameMap[r.universityId] || r.universityId, count: isViewer ? 0 : r._count._all }));
    res.json(data);
  } catch (err) { next(err); }
};

exports.usersByRole = async (req, res, next) => {
  try {
    const rows = await prisma.user.groupBy({ by: ['role'], _count: { _all: true }, where: { status: 'ACTIVE' } });
    const data = rows.map(r => ({ role: r.role, count: r._count._all }));
    res.json(data);
  } catch (err) { next(err); }
};

// Simple CSV export for preset report types
exports.exportData = async (req, res, next) => {
  try {
    const { type = 'meetings', format = 'csv', start, end } = req.query;
    if (format !== 'csv') return res.status(400).json({ message: 'Only CSV supported for now' });
    let rows = [];
    const uniScope = req.user?.role === 'SUPER_ADMIN' ? (req.query.universityId || undefined) : req.user.universityId;
    const startDate = start ? new Date(start) : undefined;
    const endDate = end ? new Date(end) : undefined;
    const range = (field) => ({ [field]: { gte: startDate, lte: endDate } });

    if (type === 'meetings') {
      rows = await prisma.meeting.findMany({ where: { ...(uniScope ? { universityId: uniScope } : {}), ...(start || end ? range('date') : {}) }, orderBy: { date: 'desc' } });
      const header = ['id','title','date','published','universityId'];
      const csv = [header.join(',')].concat(rows.map(r => [r.id, wrap(r.title), r.date ? new Date(r.date).toISOString() : '', r.published ? '1' : '0', r.universityId].join(','))).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="meetings.csv"');
      return res.send(csv);
    }
    if (type === 'issues') {
      rows = await prisma.issue.findMany({ where: { ...(uniScope ? { universityId: uniScope } : {}), ...(start || end ? range('createdAt') : {}) }, orderBy: { createdAt: 'desc' } });
      const header = ['id','title','status','severity','assigneeId','createdAt','universityId'];
      const csv = [header.join(',')].concat(rows.map(r => [r.id, wrap(r.title), r.status, r.severity, r.assigneeId || '', r.createdAt.toISOString(), r.universityId].join(','))).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="issues.csv"');
      return res.send(csv);
    }
    if (type === 'activities') {
      rows = await prisma.activity.findMany({ where: { ...(uniScope ? { universityId: uniScope } : {}), ...(start || end ? range('date') : {}) }, orderBy: { date: 'desc' } });
      const header = ['id','companyId','date','type','participants','notes','universityId'];
      const csv = [header.join(',')].concat(rows.map(r => [r.id, r.companyId, r.date.toISOString(), wrap(r.type), wrap(r.participants || ''), wrap(r.notes || ''), r.universityId].join(','))).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="activities.csv"');
      return res.send(csv);
    }
    if (type === 'problems') {
      rows = await prisma.problem.findMany({ where: { ...(uniScope ? { universityId: uniScope } : {}), ...(start || end ? range('createdAt') : {}) }, orderBy: { createdAt: 'desc' } });
      const header = ['id','companyId','description','severity','owner','dueDate','status','universityId'];
      const csv = [header.join(',')].concat(rows.map(r => [r.id, r.companyId, wrap(r.description), r.severity, wrap(r.owner || ''), r.dueDate ? r.dueDate.toISOString() : '', r.status, r.universityId].join(','))).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="problems.csv"');
      return res.send(csv);
    }
    return res.status(400).json({ message: 'Unknown export type' });
  } catch (err) { next(err); }
};

function wrap(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
