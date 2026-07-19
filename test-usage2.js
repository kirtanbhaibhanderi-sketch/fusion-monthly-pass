const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.usageLog.findMany({ where: { passId: '3a534afb-948c-48dc-9d32-89e1fd3a6206' }, orderBy: { usedAt: 'desc' } })
.then(logs => {
  console.log(JSON.stringify(logs, null, 2));
  // If the first log is from today, delete it so they can test again!
  const todayIST = new Date().toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' });
  const logDateIST = new Date(logs[0].usedAt).toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' });
  if (todayIST === logDateIST) {
     console.log('Deleting today log:', logs[0].id);
     return prisma.usageLog.delete({ where: { id: logs[0].id } });
  }
})
.then(() => console.log('Done'))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
