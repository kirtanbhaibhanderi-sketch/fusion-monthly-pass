const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const fusionCinema = await prisma.cinema.findUnique({
    where: { name: 'Fusion Cinemas' }
  });

  if (!fusionCinema) {
    console.log("Fusion Cinemas not found!");
    return;
  }

  console.log(`Keeping Fusion Cinemas ID: ${fusionCinema.id}`);

  // 1. Delete UsageLogs belonging to passes that are NOT Fusion Cinemas
  const deletedLogs = await prisma.usageLog.deleteMany({
    where: {
      pass: {
        cinemaId: {
          not: fusionCinema.id
        }
      }
    }
  });
  console.log(`Deleted ${deletedLogs.count} fake UsageLogs.`);

  // 2. Delete Passes that are NOT Fusion Cinemas
  const deletedPasses = await prisma.pass.deleteMany({
    where: {
      cinemaId: {
        not: fusionCinema.id
      }
    }
  });
  console.log(`Deleted ${deletedPasses.count} fake Passes.`);

  // 3. Delete Users that are NOT Fusion Cinemas AND NOT ADMIN
  const deletedUsers = await prisma.user.deleteMany({
    where: {
      AND: [
        {
          cinemaId: {
            not: fusionCinema.id
          }
        },
        {
          role: {
            not: 'ADMIN'
          }
        }
      ]
    }
  });
  console.log(`Deleted ${deletedUsers.count} fake Users.`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
