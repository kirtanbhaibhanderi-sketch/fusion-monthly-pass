import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.update({
      where: { username: 'kirtan' },
      data: { email: 'kirtanbhaibhanderi@gmail.com' },
    });
    console.log('Successfully updated user kirtan with email:', user.email);
  } catch (error) {
    console.error('Failed to update user kirtan:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
