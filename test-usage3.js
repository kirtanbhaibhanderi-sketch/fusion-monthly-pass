const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.usageLog.findMany({ where: { passId: '3a534afb-948c-48dc-9d32-89e1fd3a6206' }, orderBy: { usedAt: 'desc' } })
.then(logs => console.log(JSON.stringify(logs, null, 2)))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
