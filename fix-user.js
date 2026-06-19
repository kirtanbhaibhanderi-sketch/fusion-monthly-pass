const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fix() {
  const users = await prisma.user.findMany();
  for (const user of users) {
    if (user.username !== user.username.trim()) {
      await prisma.user.update({
        where: { id: user.id },
        data: { username: user.username.trim() }
      });
      console.log(`Fixed username: '${user.username}' -> '${user.username.trim()}'`);
    }
  }
}
fix();
