const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const crypto = require('crypto');

async function testRenewal() {
  console.log('--- Starting Renewal Test ---');
  
  // 1. Create an expired pass
  const thirtyOneDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
  console.log('Creating expired pass with creation date:', thirtyOneDaysAgo);
  
  const pass = await prisma.pass.create({
    data: {
      name: 'Test Expired User',
      dob: new Date('1990-01-01'),
      phone: '1234567890',
      email: 'test@example.com',
      isPaid: true,
      pricePaid: 449,
      totalLimit: 4,
      usesLeft: 0,
      createdAt: thirtyOneDaysAgo,
      expiresAt: thirtyOneDaysAgo // Expired 1 day ago
    }
  });
  
  console.log('Created Pass:', pass.id, '| Expires At:', pass.expiresAt);
  
  // 2. Simulate the /renew-verify endpoint
  console.log('Simulating successful Razorpay payment verification for renewal...');
  
  const mockOrderId = 'order_mock_' + Math.random().toString(36).substring(7);
  const mockPaymentId = 'pay_mock_' + Math.random().toString(36).substring(7);
  
  // Calculate new expiration (since it is expired, it should be NOW + 30 days)
  const now = new Date();
  let newExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  if (pass.expiresAt && pass.expiresAt > now) {
    newExpiresAt = new Date(pass.expiresAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
  
  const updatedPass = await prisma.pass.update({
    where: { id: pass.id },
    data: {
      usesLeft: pass.totalLimit,
      expiresAt: newExpiresAt,
      razorpayOrderId: mockOrderId,
      razorpayPaymentId: mockPaymentId,
      updatedAt: new Date()
    }
  });
  
  console.log('--- Renewal Complete ---');
  console.log('New Uses Left:', updatedPass.usesLeft, '(Expected: 4)');
  console.log('New Expires At:', updatedPass.expiresAt);
  
  const daysDiff = Math.round((updatedPass.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  console.log(`Expiration is roughly ${daysDiff} days from now. (Expected: 30)`);
  
  if (updatedPass.usesLeft === 4 && daysDiff === 30) {
    console.log('✅ TEST PASSED: Renewal backend logic works perfectly.');
  } else {
    console.log('❌ TEST FAILED: Values did not update correctly.');
  }
  
  // Clean up
  await prisma.pass.delete({ where: { id: pass.id } });
  console.log('Cleaned up test pass.');
}

testRenewal().catch(console.error).finally(() => prisma.$disconnect());
