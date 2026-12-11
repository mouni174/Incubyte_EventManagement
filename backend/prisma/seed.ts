import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../src/config/prisma';

const adminSeedSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).max(100),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .max(254)
    .email()
    .transform((email) => email.toLowerCase()),
  ADMIN_PASSWORD: z
    .string()
    .min(8)
    .refine((password) => Buffer.byteLength(password, 'utf8') <= 72),
});

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function seedAdmin(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Admin seeding is disabled in production.');
  }

  const parsed = adminSeedSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid admin seed environment: ${details}`);
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;
  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);

  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    create: {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password,
      role: 'ADMIN',
    },
    update: {
      name: ADMIN_NAME,
      password,
      role: 'ADMIN',
    },
  });
}

async function run(): Promise<void> {
  let failed = false;

  try {
    await seedAdmin();
    console.log('Development admin account seeded successfully.');
  } catch (error) {
    console.error(`Admin seeding failed: ${formatError(error)}`);
    failed = true;
  } finally {
    try {
      await prisma.$disconnect();
    } catch (error) {
      console.error(`Prisma disconnect failed: ${formatError(error)}`);
      failed = true;
    }
  }

  if (failed) {
    process.exitCode = 1;
  }
}

void run();
