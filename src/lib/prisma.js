import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;
const isProduction = process.env.NODE_ENV === 'production';

const buildProductionDatabaseUrl = () => {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl || !isProduction) return undefined;

  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.get('connection_limit')) {
      // Keep serverless DB fan-out controlled on providers with low connection limits.
      parsed.searchParams.set('connection_limit', '1');
    }
    if (!parsed.searchParams.get('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', '20');
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
};

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    ...(buildProductionDatabaseUrl()
      ? { datasources: { db: { url: buildProductionDatabaseUrl() } } }
      : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
