const { PrismaClient } = require('@prisma/client')
const crypto = require('crypto');
const prisma = new PrismaClient()

// Simple hash function for passwords (for production, bcrypt is better, but crypto.createHash is fine for this lightweight app)
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  // System Settings
  const settings = await prisma.systemSettings.upsert({
    where: { id: 'global' },
    update: {},
    create: {
      id: 'global',
      price: 449,
      currency: 'INR',
      upiId: 'samparkpandya@okaxis',
      adminPin: '1234'
    },
  });
  console.log('Seeded settings:', settings);

  // Admin User
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: hashPassword('admin'),
      role: 'ADMIN'
    }
  });
  console.log('Seeded admin:', admin.username);

  // Cashier User
  const cashier = await prisma.user.upsert({
    where: { username: 'cashier' },
    update: {},
    create: {
      username: 'cashier',
      passwordHash: hashPassword('cashier'),
      role: 'CASHIER'
    }
  });
  console.log('Seeded cashier:', cashier.username);
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
