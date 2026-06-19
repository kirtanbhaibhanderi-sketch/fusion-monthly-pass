const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  try {
    await prisma.cinema.create({ data: { name: 'Fusion Cinemas' } });
    console.log('Added Fusion Cinemas');
    await prisma.cinema.create({ data: { name: 'Flamingo' } });
    console.log('Added Flamingo');
  } catch (error) {
    console.error('Error adding cinemas:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}
seed();
