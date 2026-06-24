const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function fixData() {
  console.log('Fixing test data...');
  
  // 1. Reset admin password to 'admin'
  const adminHash = hashPassword('admin');
  await prisma.user.updateMany({
    where: { username: 'admin' },
    data: { passwordHash: adminHash }
  });
  console.log('Admin password reset to "admin".');

  // 2. Make sure all cinemas have a whatsappNumber (or at least Flamingo and Fusion Cinemas)
  await prisma.cinema.updateMany({
    where: { whatsappNumber: null },
    data: { whatsappNumber: '9106504001' }
  });
  await prisma.cinema.updateMany({
    where: { whatsappNumber: '' },
    data: { whatsappNumber: '9106504001' }
  });
  
  // Force update Flamingo just in case
  await prisma.cinema.updateMany({
    where: { name: 'Flamingo' },
    data: { whatsappNumber: '9106504001' }
  });

  console.log('Cinemas updated with whatsappNumber.');
  
  await prisma.$disconnect();
}

fixData().catch(e => {
  console.error(e);
  process.exit(1);
});
