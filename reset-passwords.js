const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  const newPassword = 'password123';
  const hashedPassword = hashPassword(newPassword);

  await prisma.user.updateMany({
    where: { username: { in: ['admin', 'kirtan'] } },
    data: { passwordHash: hashedPassword }
  });

  console.log("Passwords for admin and kirtan updated to:", newPassword);
}

main().catch(console.error).finally(() => prisma.$disconnect());
