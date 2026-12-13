import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Returns true when DATABASE_URL targets PostgreSQL so queries can enable Postgres-specific options.
 */
export function isPostgresDatabaseUrl(databaseUrl = process.env.DATABASE_URL ?? ''): boolean {
  return /^postgres(ql)?:\/\//i.test(databaseUrl);
}

/**
 * Extracts a Prisma known-request error code (e.g. P2002, P2034) when present.
 */
export function prismaErrorCode(error: unknown): string | undefined {
  return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined;
}

/**
 * Retries transient Prisma transaction serialization/deadlock conflicts (P2034) in PostgreSQL.
 */
export async function runWithConflictRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (prismaErrorCode(error) === 'P2034' && attempt < maxAttempts) {
        continue;
      }

      throw error;
    }
  }
}
