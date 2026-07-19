const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const prisma = new PrismaClient();
const hash = crypto.createHash('sha256').update('admin').digest('hex');
prisma.user.update({
  where: { username: 'admin' },
  data: { passwordHash: hash }
}).then(u => console.log('Password reset to admin')).finally(() => prisma.$disconnect());
