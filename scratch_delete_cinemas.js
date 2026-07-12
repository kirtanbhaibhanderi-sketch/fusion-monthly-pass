const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.cinema.deleteMany({
    where: {
      name: {
        startsWith: 'E2E Cinema'
      }
    }
  });
  console.log(`Deleted ${result.count} fake testing cinemas.`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
