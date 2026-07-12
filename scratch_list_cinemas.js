const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cinemas = await prisma.cinema.findMany();
  console.log(JSON.stringify(cinemas, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
