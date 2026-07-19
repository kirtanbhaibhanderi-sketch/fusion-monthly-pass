const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.pass.findMany({ where: { email: 'kirtanbhaibhanderi@gmail.com' } })
.then(p => console.log(JSON.stringify(p, null, 2)))
.catch(e => console.error(e))
.finally(() => prisma.$disconnect());
