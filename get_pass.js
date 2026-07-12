const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const pass = await prisma.pass.findFirst({
    include: { cinema: true }
  });
  console.log(pass ? pass.id : 'No passes found');
}

main().catch(console.error).finally(() => prisma.$disconnect());
