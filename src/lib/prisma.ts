import { PrismaClient } from '@prisma/client';

const dbUrl = "postgresql://postgres.tiesdldnempfwmeiwtno:32v2a%25kz%40bf%25LUM@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres?pgbouncer=true";
const directUrl = "postgresql://postgres.tiesdldnempfwmeiwtno:32v2a%25kz%40bf%25LUM@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres";

// Force inject the environment variables if Vercel is failing to provide them
process.env.DATABASE_URL = process.env.DATABASE_URL || dbUrl;
process.env.DIRECT_URL = process.env.DIRECT_URL || directUrl;

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
