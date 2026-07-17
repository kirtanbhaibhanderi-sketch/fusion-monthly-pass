const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  await prisma.user.updateMany({
    where: { role: 'ADMIN' },
    data: { passwordHash: hashPassword('admin123') }
  });
  console.log('Reset admin password to admin123');
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
