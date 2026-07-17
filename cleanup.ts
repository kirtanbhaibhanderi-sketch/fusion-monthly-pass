import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning up E2E test data...');
  
  // Find all test cinemas
  const testCinemas = await prisma.cinema.findMany({
    where: {
      name: {
        startsWith: 'E2E Cinema'
      }
    }
  });

  console.log(`Found ${testCinemas.length} test cinemas.`);

  for (const cinema of testCinemas) {
    console.log(`Deleting data for cinema: ${cinema.name}`);
    
    // 1. Delete associated usage logs
    await prisma.usageLog.deleteMany({
      where: {
        pass: {
          cinemaId: cinema.id
        }
      }
    });

    // 2. Delete passes
    await prisma.pass.deleteMany({
      where: {
        cinemaId: cinema.id
      }
    });

    // 3. Delete users/staff
    await prisma.user.deleteMany({
      where: {
        cinemaId: cinema.id
      }
    });

    // 4. Delete the cinema itself
    await prisma.cinema.delete({
      where: {
        id: cinema.id
      }
    });
  }

  // Also delete any users starting with E2E Owner
  await prisma.user.deleteMany({
    where: {
      username: {
        startsWith: 'e2e_owner_'
      }
    }
  });
  
  await prisma.user.deleteMany({
    where: {
      username: {
        startsWith: 'cashier_'
      }
    }
  });

  console.log('Cleanup complete!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
