const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cinemas = await prisma.cinema.findMany();
  console.log(cinemas);
}

main().finally(() => prisma.$disconnect());
