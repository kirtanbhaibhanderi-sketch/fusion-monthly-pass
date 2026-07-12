const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const deletedUsers = await prisma.user.deleteMany({
    where: {
      cinemaId: null,
      username: {
        not: 'admin'
      }
    }
  });

  console.log(`Deleted ${deletedUsers.count} unassigned/orphaned staff members.`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
