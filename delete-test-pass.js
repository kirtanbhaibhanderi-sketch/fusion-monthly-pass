const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const passes = await prisma.pass.findMany({
    where: { phone: '9999999999', email: 'fusioncinemas4@gmail.com' }
  });

  for (const pass of passes) {
    await prisma.usageLog.deleteMany({ where: { passId: pass.id } });
    await prisma.pass.delete({ where: { id: pass.id } });
  }
  
  console.log(`Deleted ${passes.length} test passes and their logs.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
