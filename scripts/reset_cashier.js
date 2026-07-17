const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  await prisma.user.updateMany({
    where: { role: 'CASHIER' },
    data: { passwordHash: hashPassword('cashier123') }
  });
  console.log('Reset cashier passwords to cashier123');
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
