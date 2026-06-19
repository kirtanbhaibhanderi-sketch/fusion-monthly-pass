const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const passes = await prisma.pass.findMany({ take: 5, orderBy: { createdAt: 'desc' } });
  console.log('Recent Passes:');
  for (const p of passes) {
    console.log(`ID: ${p.id}, Name: ${p.name}`);
  }
}
check();
