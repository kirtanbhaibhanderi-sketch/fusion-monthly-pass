import { PrismaClient } from '@prisma/client';

// Next.js and Prisma automatically load DATABASE_URL and DIRECT_URL from .env
// We rely entirely on the environment variables to ensure zero hardcoded secrets.

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
