const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const unassignedStaff = await prisma.user.findMany({
    where: { cinemaId: null }
  });

  console.log(`Unassigned Staff Count: ${unassignedStaff.length}`);
  unassignedStaff.forEach(s => console.log(`- ${s.username} (${s.role})`));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
