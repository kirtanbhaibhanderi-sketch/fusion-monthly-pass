const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.cinema.deleteMany({
    where: {
      name: 'Flamingo'
    }
  });
  console.log('Deleted Flamingo');
}

main().finally(() => prisma.$disconnect());
