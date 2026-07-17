import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Restoring Fusion Cinemas and removing other branches...');
  
  // 1. Find the cinema currently named 'Nagabandhanam' (since it was mistakenly created as a branch instead of a movie)
  let mainCinema = await prisma.cinema.findUnique({ where: { name: 'Nagabandhanam' } });
  
  if (mainCinema) {
    console.log('Renaming Nagabandhanam to Fusion Cinemas...');
    mainCinema = await prisma.cinema.update({
      where: { id: mainCinema.id },
      data: { name: 'Fusion Cinemas' }
    });
  } else {
    // Check if Fusion Cinemas already exists
    mainCinema = await prisma.cinema.findFirst({ where: { name: 'Fusion Cinemas' } });
    if (!mainCinema) {
      // If it somehow doesn't exist, create it
      mainCinema = await prisma.cinema.create({ data: { name: 'Fusion Cinemas' } });
    }
  }

  // 2. Find all cinemas that are NOT 'Fusion Cinemas'
  const otherCinemas = await prisma.cinema.findMany({
    where: {
      name: {
        not: 'Fusion Cinemas'
      }
    }
  });

  // 3. Delete the other cinemas and their relations
  for (const cinema of otherCinemas) {
    console.log(`Deleting incorrect cinema: ${cinema.name}`);
    
    // Move any existing users/staff to the main cinema instead of deleting them!
    await prisma.user.updateMany({
      where: { cinemaId: cinema.id },
      data: { cinemaId: mainCinema.id }
    });
    
    // Move any passes to the main cinema
    await prisma.pass.updateMany({
      where: { cinemaId: cinema.id },
      data: { cinemaId: mainCinema.id }
    });

    // Now delete the empty cinema
    await prisma.cinema.delete({
      where: { id: cinema.id }
    });
  }

  console.log('Database successfully cleaned! Only Fusion Cinemas remains.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
