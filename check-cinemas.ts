import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const cinemas = await prisma.cinema.findMany({
    orderBy: { createdAt: 'asc' }
  });
  console.log('Cinemas in database:');
  console.dir(cinemas);
}

main().finally(() => prisma.$disconnect());
