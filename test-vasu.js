const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.usageLog.findMany({ where: { passId: '0263aa43-660f-454a-bbba-2fa1598e5776' }, orderBy: { usedAt: 'desc' } })
.then(logs => console.log(JSON.stringify(logs, null, 2)))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
