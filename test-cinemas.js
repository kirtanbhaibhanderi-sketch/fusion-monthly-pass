const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const cinemas = await prisma.cinema.findMany();
  console.log('Cinemas in DB:', cinemas);
}
check();
