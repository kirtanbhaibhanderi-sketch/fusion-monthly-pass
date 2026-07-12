const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const fusionCinema = await prisma.cinema.findUnique({
    where: { name: 'Fusion Cinemas' }
  });

  const staff = await prisma.user.findMany({
    where: { cinemaId: fusionCinema.id }
  });

  console.log(`Fusion Cinemas Staff Count: ${staff.length}`);
  staff.forEach(s => console.log(`- ${s.username} (${s.role})`));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
