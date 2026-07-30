/**
 * Delete a VIP Pass from the database while PERMANENTLY PRESERVING financial transaction records for audit & accounting
 * Usage:
 *   node delete-user.js email=CKULTHE56@GMAIL.COM
 *   node delete-user.js phone=9876543210
 *   node delete-user.js id=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const arg = process.argv[2];

  if (!arg || !arg.includes('=')) {
    console.error('❌ Usage: node delete-user.js email=USER@EMAIL.COM');
    console.error('          node delete-user.js phone=9876543210');
    console.error('          node delete-user.js id=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx');
    process.exit(1);
  }

  const [key, ...rest] = arg.split('=');
  const value = rest.join('=').trim();

  // Find the pass first so we can show what we're deleting
  let where = {};
  if (key === 'email')      where = { email: { equals: value, mode: 'insensitive' } };
  else if (key === 'phone') where = { phone: { contains: value } };
  else if (key === 'id')    where = { id: value };
  else {
    console.error(`❌ Unknown key "${key}". Use email, phone, or id.`);
    process.exit(1);
  }

  const pass = await prisma.pass.findFirst({ where });

  if (!pass) {
    console.error(`❌ No pass found with ${key}="${value}"`);
    process.exit(1);
  }

  console.log('\n🔍 Found pass:');
  console.log(`   Name  : ${pass.name}`);
  console.log(`   Email : ${pass.email}`);
  console.log(`   Phone : ${pass.phone}`);
  console.log(`   ID    : ${pass.id}`);
  console.log(`   Uses  : ${pass.usesLeft} / ${pass.totalLimit}`);
  console.log('');

  // Step 1: PERMANENTLY PRESERVE all financial payment records for audit history before deleting pass
  const updatedTxns = await prisma.transactionHistory.updateMany({
    where: { passId: pass.id },
    data: {
      customerName: pass.name,
      customerPhone: pass.phone,
      customerEmail: pass.email,
      passId: null
    }
  });

  // Step 2: Delete scan/usage logs
  const deletedLogs = await prisma.usageLog.deleteMany({ where: { passId: pass.id } });

  // Step 3: Delete the pass record
  const deletedPass = await prisma.pass.delete({ where: { id: pass.id } });

  console.log(`✅ Pass deleted successfully!`);
  console.log(`   Usage logs deleted          : ${deletedLogs.count}`);
  console.log(`   Payment records PRESERVED    : ${updatedTxns.count} transaction(s) kept for accounting`);
  console.log(`   Pass removed                : ${deletedPass.name} (${deletedPass.email})`);
}

main()
  .catch(e => {
    console.error('❌ Error:', e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
