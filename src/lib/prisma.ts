import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

const dbUrl = "postgresql://postgres.tiesdldnempfwmeiwtno:32v2a%25kz%40bf%25LUM@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true";
export const prisma = globalForPrisma.prisma || new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL?.includes('6543') ? process.env.DATABASE_URL : dbUrl } },
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
