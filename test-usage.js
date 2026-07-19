const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.usageLog.findMany({ 
  orderBy: { usedAt: 'desc' }, 
  take: 5, 
  include: { pass: true } 
})
.then(logs => console.log(JSON.stringify(logs, null, 2)))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
