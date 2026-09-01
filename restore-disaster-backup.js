const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

const backupFilePath = process.argv[2];

if (!backupFilePath) {
  console.log('💡 Disaster Recovery Restore Utility');
  console.log('Usage: node restore-disaster-backup.js <path-to-backup-file.json>');
  console.log('Example: node restore-disaster-backup.js fusion_disaster_backup_2026-09-01.json\n');
  process.exit(1);
}

async function restoreBackup() {
  console.log(`🚑 Reading disaster recovery backup file: ${backupFilePath}...`);

  let fileContent;
  try {
    fileContent = fs.readFileSync(backupFilePath, 'utf8');
  } catch (err) {
    console.error(`❌ Could not read file "${backupFilePath}":`, err.message);
    process.exit(1);
  }

  let backupData;
  try {
    backupData = JSON.parse(fileContent);
  } catch (err) {
    console.error('❌ Invalid JSON format in backup file:', err.message);
    process.exit(1);
  }

  const { meta, tables } = backupData;
  console.log('\n--------------------------------------------------');
  console.log(`📦 Backup Title: ${meta?.title || 'System Backup'}`);
  console.log(`📅 Generated At: ${meta?.generatedAt || meta?.backupDateIST || 'N/A'}`);
  console.log(`📊 Records Summary:`, meta?.counts || {});
  console.log('--------------------------------------------------\n');

  try {
    // 1. Restore Cinemas
    if (tables.cinemas && tables.cinemas.length > 0) {
      console.log(`1️⃣ Restoring ${tables.cinemas.length} Cinema branch(es)...`);
      for (const c of tables.cinemas) {
        await prisma.cinema.upsert({
          where: { id: c.id },
          update: { name: c.name, currency: c.currency, price: c.price, whatsappNumber: c.whatsappNumber, address: c.address, supportEmail: c.supportEmail, supportEmail2: c.supportEmail2, supportPhone2: c.supportPhone2, upiId: c.upiId, googleMapsUrl: c.googleMapsUrl, customBannerUrl: c.customBannerUrl, customLogoUrl: c.customLogoUrl },
          create: { id: c.id, name: c.name, currency: c.currency, price: c.price, whatsappNumber: c.whatsappNumber, address: c.address, supportEmail: c.supportEmail, supportEmail2: c.supportEmail2, supportPhone2: c.supportPhone2, upiId: c.upiId, googleMapsUrl: c.googleMapsUrl, customBannerUrl: c.customBannerUrl, customLogoUrl: c.customLogoUrl }
        });
      }
      console.log('✅ Cinemas restored.');
    }

    // 2. Restore SystemSettings
    if (tables.settings && tables.settings.length > 0) {
      console.log(`2️⃣ Restoring System Settings...`);
      for (const s of tables.settings) {
        await prisma.systemSettings.upsert({
          where: { id: s.id || 'global' },
          update: { price: s.price, currency: s.currency, upiId: s.upiId, adminPin: s.adminPin, passValidityDays: s.passValidityDays, supportMessage: s.supportMessage, supportEmail: s.supportEmail, supportEmail2: s.supportEmail2, supportPhone: s.supportPhone, supportPhone2: s.supportPhone2, supportAddress: s.supportAddress },
          create: { id: s.id || 'global', price: s.price, currency: s.currency, upiId: s.upiId, adminPin: s.adminPin, passValidityDays: s.passValidityDays, supportMessage: s.supportMessage, supportEmail: s.supportEmail, supportEmail2: s.supportEmail2, supportPhone: s.supportPhone, supportPhone2: s.supportPhone2, supportAddress: s.supportAddress }
        });
      }
      console.log('✅ System Settings restored.');
    }

    // 3. Restore Users (Staff/Admins)
    if (tables.users && tables.users.length > 0) {
      console.log(`3️⃣ Restoring ${tables.users.length} Staff/Admin User(s)...`);
      for (const u of tables.users) {
        await prisma.user.upsert({
          where: { id: u.id },
          update: { username: u.username, passwordHash: u.passwordHash, email: u.email, role: u.role, cinemaId: u.cinemaId },
          create: { id: u.id, username: u.username, passwordHash: u.passwordHash, email: u.email, role: u.role, cinemaId: u.cinemaId }
        });
      }
      console.log('✅ Users restored.');
    }

    // 4. Restore Passes
    if (tables.passes && tables.passes.length > 0) {
      console.log(`4️⃣ Restoring ${tables.passes.length} Customer VIP Pass(es)...`);
      for (const p of tables.passes) {
        await prisma.pass.upsert({
          where: { id: p.id },
          update: { name: p.name, dob: new Date(p.dob), phone: p.phone, email: p.email, qrCodeUrl: p.qrCodeUrl, totalLimit: p.totalLimit, usesLeft: p.usesLeft, isPaid: p.isPaid, pricePaid: p.pricePaid, paymentMethod: p.paymentMethod, cashierId: p.cashierId, cashierName: p.cashierName, cinemaId: p.cinemaId, expiresAt: p.expiresAt ? new Date(p.expiresAt) : null, razorpayOrderId: p.razorpayOrderId, razorpayPaymentId: p.razorpayPaymentId },
          create: { id: p.id, name: p.name, dob: new Date(p.dob), phone: p.phone, email: p.email, qrCodeUrl: p.qrCodeUrl, totalLimit: p.totalLimit, usesLeft: p.usesLeft, isPaid: p.isPaid, pricePaid: p.pricePaid, paymentMethod: p.paymentMethod, cashierId: p.cashierId, cashierName: p.cashierName, cinemaId: p.cinemaId, expiresAt: p.expiresAt ? new Date(p.expiresAt) : null, razorpayOrderId: p.razorpayOrderId, razorpayPaymentId: p.razorpayPaymentId }
        });
      }
      console.log('✅ Customer Passes restored.');
    }

    // 5. Restore UsageLogs (Scans)
    if (tables.usageLogs && tables.usageLogs.length > 0) {
      console.log(`5️⃣ Restoring ${tables.usageLogs.length} Usage Scan Log(s)...`);
      for (const log of tables.usageLogs) {
        await prisma.usageLog.upsert({
          where: { id: log.id },
          update: { passId: log.passId, usedAt: new Date(log.usedAt), movieName: log.movieName, showTime: log.showTime, seatNumber: log.seatNumber },
          create: { id: log.id, passId: log.passId, usedAt: new Date(log.usedAt), movieName: log.movieName, showTime: log.showTime, seatNumber: log.seatNumber }
        });
      }
      console.log('✅ Usage Scan Logs restored.');
    }

    // 6. Restore Transactions
    if (tables.transactions && tables.transactions.length > 0) {
      console.log(`6️⃣ Restoring ${tables.transactions.length} Transaction Record(s)...`);
      for (const tx of tables.transactions) {
        await prisma.transactionHistory.upsert({
          where: { id: tx.id },
          update: { passId: tx.passId, customerName: tx.customerName, customerPhone: tx.customerPhone, customerEmail: tx.customerEmail, type: tx.type, amount: tx.amount, paymentMethod: tx.paymentMethod, cashierId: tx.cashierId, cashierName: tx.cashierName, razorpayOrderId: tx.razorpayOrderId, razorpayPaymentId: tx.razorpayPaymentId, createdAt: new Date(tx.createdAt) },
          create: { id: tx.id, passId: tx.passId, customerName: tx.customerName, customerPhone: tx.customerPhone, customerEmail: tx.customerEmail, type: tx.type, amount: tx.amount, paymentMethod: tx.paymentMethod, cashierId: tx.cashierId, cashierName: tx.cashierName, razorpayOrderId: tx.razorpayOrderId, razorpayPaymentId: tx.razorpayPaymentId, createdAt: new Date(tx.createdAt) }
        });
      }
      console.log('✅ Transactions restored.');
    }

    console.log('\n🎉 DISASTER RECOVERY RESTORE COMPLETED 100% SUCCESSFULLY!');
  } catch (error) {
    console.error('❌ Error during disaster recovery restore:', error);
  } finally {
    await prisma.$disconnect();
  }
}

restoreBackup();
