const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const prisma = new PrismaClient();

async function ensureUniversity(name) {
  const found = await prisma.university.findFirst({ where: { name } });
  if (found) return found;
  return prisma.university.create({ data: { name } });
}

async function upsertUser({ email, password, role, universityId }) {
  const hashed = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: { password: hashed, role, universityId },
    create: { email, password: hashed, role, universityId },
  });
}

async function main() {
  const uni = await ensureUniversity('MTUN');
  await ensureUniversity('Tech University');

  await upsertUser({
    email: 'super@mtun.local',
    password: 'password123',
    role: Role.SUPER_ADMIN,
    universityId: uni.id,
  });

  await upsertUser({
    email: 'dean@mtun.local',
    password: 'password123',
    role: Role.DEAN,
    universityId: uni.id,
  });

  await upsertUser({
    email: 'data@mtun.local',
    password: 'password123',
    role: Role.DATA_ENTRY,
    universityId: uni.id,
  });

  await upsertUser({
    email: 'viewer@mtun.local',
    password: 'password123',
    role: Role.VIEWER,
    universityId: uni.id,
  });

  // Sample Industries
  const indA = await prisma.industry.upsert({
    where: { id: 'seed-ind-a' },
    update: {},
    create: { id: 'seed-ind-a', name: 'Acme Industry', universityId: uni.id },
  });
  const indB = await prisma.industry.upsert({
    where: { id: 'seed-ind-b' },
    update: {},
    create: { id: 'seed-ind-b', name: 'Globex Corp', universityId: uni.id },
  });

  // Sample Meetings
  await prisma.meeting.createMany({
    data: [
      { title: 'Kickoff with Acme', date: new Date(), notes: 'Initial discussion', universityId: uni.id, industryId: indA.id, published: true },
      { title: 'Quarterly Review', date: new Date(), notes: 'Q1 review', universityId: uni.id, industryId: indB.id, published: true },
    ],
    skipDuplicates: true,
  });

  // Sample Issues
  await prisma.issue.createMany({
    data: [
      { title: 'Budget Approval Pending', description: 'Awaiting finance sign-off', universityId: uni.id, status: 'OPEN' },
      { title: 'Lab Equipment Delay', description: 'Vendor shipping delay', universityId: uni.id, status: 'IN_PROGRESS' },
    ],
    skipDuplicates: true,
  });

  console.log('Seed completed. Created/updated sample universities and users.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
