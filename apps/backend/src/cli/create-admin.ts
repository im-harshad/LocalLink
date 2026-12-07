import 'dotenv/config';
import argon2 from 'argon2';
import { prisma } from '../config/prisma.js';

/**
 * Secure Admin Provisioning CLI
 * Usage:
 *   ADMIN_SEED_EMAIL=admin@example.com ADMIN_SEED_PASSWORD=StrongPassword123 ADMIN_SEED_NAME="Platform Admin" npm run admin:create
 */
async function main() {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  const fullName = process.env.ADMIN_SEED_NAME?.trim() || 'LocalLink Administrator';
  const phone = process.env.ADMIN_SEED_PHONE?.trim() || '9999999999';

  if (!email || !password || password.length < 10) {
    console.error(
      'ERROR: Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD (min 10 chars) environment variables before running admin:create.',
    );
    process.exit(1);
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== 'ADMIN') {
      console.error(`ERROR: User ${email} exists with role ${existing.role}. Refusing overwrite.`);
      process.exit(1);
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash, fullName, accountStatus: 'ACTIVE', emailVerified: true },
    });
    console.info(`Updated existing ADMIN account: ${email}`);
  } else {
    await prisma.user.create({
      data: {
        email,
        phone,
        fullName,
        passwordHash,
        role: 'ADMIN',
        emailVerified: true,
        emailVerifiedAt: new Date(),
        accountStatus: 'ACTIVE',
      },
    });
    console.info(`Created new ADMIN account: ${email}`);
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
