const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  // Create a mock pass
  const pass = await prisma.pass.create({
    data: {
      name: 'John Doe Testing',
      email: 'johndoe@example.com',
      phone: '1234567890',
      totalLimit: 5,
      usesLeft: 5,
      pricePaid: 29.99,
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=test',
      isPaid: true,
      razorpayPaymentId: 'pay_test',
      dob: new Date('1990-01-01')
    }
  });

  const browser = await chromium.launch();
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  console.log(`Navigating to http://localhost:3000/p/${pass.id}`);
  await page.goto(`http://localhost:3000/p/${pass.id}`);
  
  await page.waitForLoadState('networkidle');

  const downloadPromise = page.waitForEvent('download');
  
  // Click the download button
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => b.textContent.includes('Save Pass to Phone'));
    if (btn) btn.click();
  });

  try {
    const download = await downloadPromise;
    const downloadPath = path.join('C:\\Users\\Kirtan\\.gemini\\antigravity\\brain\\3ab81fd6-04c6-4514-a9ec-6026be60f9d6', 'new_download_design.png');
    await download.saveAs(downloadPath);
    console.log('Successfully saved to artifacts:', downloadPath);
  } catch (e) {
    console.error('Download failed', e);
  }

  await browser.close();
  process.exit(0);
})();
