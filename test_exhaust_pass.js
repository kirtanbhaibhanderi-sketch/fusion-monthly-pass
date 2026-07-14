const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createExhaustedPass() {
  console.log('--- Creating Test Pass (1 Use Left) ---');
  
  const pass = await prisma.pass.create({
    data: {
      name: 'Renewal Tester',
      dob: new Date('1990-01-01'),
      phone: '9999999999',
      email: 'test@example.com',
      isPaid: true,
      pricePaid: 449,
      totalLimit: 4,
      usesLeft: 1, // Only 1 use left!
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    }
  });
  
  console.log(`\n✅ Created Pass: ${pass.id}`);
  console.log(`\nTo test the automated email trigger and renewal flow:`);
  console.log(`1. Ensure your local server is running (npm run dev)`);
  console.log(`2. Go to http://localhost:3000/cashier (Login if needed)`);
  console.log(`3. Scan or enter this Pass ID: ${pass.id}`);
  console.log(`4. Mark it as 'Used'.`);
  console.log(`\nSince it was the last ticket, check your terminal! The Renewal Email will be printed with a direct link to the new checkout page.`);
}

createExhaustedPass()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
