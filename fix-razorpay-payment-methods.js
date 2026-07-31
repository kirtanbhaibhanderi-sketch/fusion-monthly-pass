const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Fixing existing Razorpay payment records in database...');

  const updatedPasses = await prisma.pass.updateMany({
    where: {
      NOT: { razorpayOrderId: null }
    },
    data: {
      paymentMethod: 'RAZORPAY'
    }
  });

  console.log(`✅ Updated ${updatedPasses.count} Pass rows to paymentMethod: 'RAZORPAY'`);

  const updatedTx = await prisma.transactionHistory.updateMany({
    where: {
      razorpayOrderId: { startsWith: 'order_' }
    },
    data: {
      paymentMethod: 'RAZORPAY'
    }
  });

  console.log(`✅ Updated ${updatedTx.count} TransactionHistory rows to paymentMethod: 'RAZORPAY'`);
}

main()
  .catch(e => {
    console.error('❌ Migration Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
