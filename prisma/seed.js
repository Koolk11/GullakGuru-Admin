import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ADMIN_SEED_EMAIL = process.env.ADMIN_SEED_EMAIL || 'admin123@yopmail.com';
const ADMIN_SEED_PASSWORD = process.env.ADMIN_SEED_PASSWORD || 'Admin@123';
const ADMIN_SEED_NAME = process.env.ADMIN_SEED_NAME || 'Admin User';

async function main() {
  const passwordHash = await bcrypt.hash(String(ADMIN_SEED_PASSWORD), 10);

  await prisma.adminUser.upsert({
    where: { email: ADMIN_SEED_EMAIL.toLowerCase() },
    update: {
      fullName: ADMIN_SEED_NAME,
      passwordHash,
      isActive: true
    },
    create: {
      email: ADMIN_SEED_EMAIL.toLowerCase(),
      fullName: ADMIN_SEED_NAME,
      passwordHash,
      isActive: true
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log(`Prisma seed complete. Admin user: ${ADMIN_SEED_EMAIL}`);
  })
  .catch(async (error) => {
    console.error('Prisma seed failed', error);
    await prisma.$disconnect();
    process.exit(1);
  });
