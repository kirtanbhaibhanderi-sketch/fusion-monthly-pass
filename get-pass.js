const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const pass = await prisma.pass.findFirst();
  console.log("PASS ID:", pass ? pass.id : 'NO_PASS_FOUND');
}

main().catch(console.error).finally(() => prisma.$disconnect());
