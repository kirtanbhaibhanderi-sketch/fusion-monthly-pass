const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.pass.update({ where: { id: '3a534afb-948c-48dc-9d32-89e1fd3a6206' }, data: { usesLeft: 2 } })
.then(() => console.log('Successfully recharged the pass!'))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
