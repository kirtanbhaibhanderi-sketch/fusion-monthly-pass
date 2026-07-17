import { test, expect } from '@playwright/test';

test.describe.serial('E2E Role-Based Functional Testing', () => {

  let cinemaId = '';
  let passId = '';

  test('Admin Role Flow: Create Cinema and Owner', async ({ browser }) => {
    const adminContext = await browser.newContext();
    const page = await adminContext.newPage();

    // 1. Admin Login
    await page.goto('/login');
    await page.fill('input[type="text"]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/admin');
    await expect(page.locator('text=FUSION ADMIN')).toBeVisible();

    // 2. Navigate to Locations
    await page.click('button:has-text("Locations & Staff")');
    await expect(page.locator('text=Cinema Locations')).toBeVisible();

    // 3. Create Cinema
    const cinemaName = `E2E Cinema ${Date.now()}`;
    await page.fill('input[placeholder="Add New Cinema Branch..."]', cinemaName);
    await page.click('button:has-text("Add Branch")');
    await expect(page.locator(`text=${cinemaName}`).first()).toBeVisible();

    // Extract Cinema ID from the print desk QR code link
    const cinemaContainer = page.locator('div').filter({ hasText: cinemaName, has: page.locator('a:has-text("Print Desk QR Code")') }).first();
    const qrLink = await cinemaContainer.locator('a:has-text("Print Desk QR Code")').getAttribute('href');
    expect(qrLink).toBeTruthy();
    
    const decodedQrLink = decodeURIComponent(qrLink || '');
    const match = decodedQrLink.match(/cinemaId=([a-zA-Z0-9_-]+)/);
    expect(match).toBeTruthy();
    if (match) {
      cinemaId = match[1];
    }

    // 4. Create Owner for this Cinema
    await page.fill('input[placeholder="Username"]', `owner_${cinemaId}`);
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.fill('input[placeholder="Email (for password reset)"]', `owner_${cinemaId}@test.com`);
    await page.selectOption('select:has(option[value="OWNER"])', 'OWNER');
    await page.selectOption('select:has-text("E2E Cinema")', cinemaId);
    
    await page.click('button:has-text("Create Staff Account")');
    await expect(page.locator(`text=owner_${cinemaId}`).first()).toBeVisible();

    await adminContext.close();
  });

  test('Owner Role Flow: Update Settings and Create Cashier', async ({ browser }) => {
    test.skip(!cinemaId, 'Requires cinemaId from previous step');
    
    const ownerContext = await browser.newContext();
    const page = await ownerContext.newPage();

    // 1. Owner Login
    await page.goto('/login');
    await page.fill('input[type="text"]', `owner_${cinemaId}`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/cashier');
    await expect(page.locator('text=👑 Owner Portal')).toBeVisible();

    // 2. Owner should NOT see the Add Branch form
    await page.click('button:has-text("Admin Dashboard")');
    await expect(page).toHaveURL('/admin');
    
    // Wait for the stats API to load and the role to update to OWNER
    await expect(page.locator('text=🎬 CINEMA HQ')).toBeVisible({ timeout: 15000 });
    
    // Navigate to Locations tab
    await page.click('button:has-text("Locations & Staff")');
    await expect(page.locator('text=Locations & Staff Management')).toBeVisible();

    await expect(page.locator('input[placeholder="Add New Cinema Branch..."]')).not.toBeVisible();
    
    // 3. Create Cashier using the new Staff Management UI
    try {
      await page.waitForSelector('text=Staff Directory', { timeout: 10000 });
      await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
    } catch (e) {
      const html = await page.content();
      require('fs').writeFileSync('failed_page_content.html', html);
      throw e;
    }
    await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.fill('input[placeholder="Email (for password reset)"]', `cashier_${cinemaId}@test.com`);
    
    await page.click('button:has-text("Create Staff Account")');
    await expect(page.locator(`text=cashier_${cinemaId}`).first()).toBeVisible();

    await ownerContext.close();
  });

  test('Customer Role Flow: Buy a Pass', async ({ browser }) => {
    test.skip(!cinemaId, 'Requires cinemaId from previous step');
    
    const userContext = await browser.newContext();
    const page = await userContext.newPage();

    // 1. User visits checkout link
    await page.goto(`/?cinemaId=${cinemaId}`);

    // 2. Fill checkout form
    const e2eEmail = `e2e_${Date.now()}@example.com`;
    await page.fill('input[name="name"]', 'E2E Customer');
    await page.fill('input[name="dob"]', '2000-01-01');
    await page.fill('input[name="phone"]', '9999999999');
    await page.fill('input[name="email"]', e2eEmail);
    await page.click('button:has-text("Continue")');

    // Wait for OTP screen
    await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    const otpRecord = await prisma.otpVerification.findUnique({
      where: { email: e2eEmail }
    });

    await page.fill('input#otp', otpRecord!.otp);
    await page.click('button:has-text("Verify Code")');

    await expect(page.locator('text=Secure Checkout')).toBeVisible({ timeout: 10000 });

    // 3. Instead of interacting with Razorpay popup, we simulate a mock payment success
    const verifyRes = await page.request.post('/api/razorpay/verify', {
      data: {
        razorpay_payment_id: 'pay_mock_123',
        razorpay_order_id: 'order_mock_123',
        razorpay_signature: 'mock',
        passData: {
          name: 'E2E Customer',
          dob: '2000-01-01',
          phone: '9999999999',
          email: e2eEmail,
          cinemaId: cinemaId,
          pricePaid: 449
        }
      }
    });

    const verifyData = await verifyRes.json();
    expect(verifyData.success).toBe(true);
    passId = verifyData.pass.id;

    // 4. Go to Pass Dashboard
    await page.goto(`/p/${passId}`);
    await expect(page.locator('text=E2E Customer').first()).toBeVisible();
    
    // Check if the "4 / 4" remaining indicator exists (it might require a card flip, but it's in the DOM)
    await expect(page.locator('text=4 / 4')).toBeVisible();

    await userContext.close();
  });

  test('Cashier Role Flow: Approve Pass Usage', async ({ browser }) => {
    test.skip(!cinemaId || !passId, 'Requires previous steps');

    const cashierContext = await browser.newContext();
    const page = await cashierContext.newPage();

    // 1. Cashier Login
    await page.goto('/login');
    await page.fill('input[type="text"]', `cashier_${cinemaId}`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/cashier');

    // 2. Scan the Customer's Pass
    await page.goto(`/scan?id=${passId}`);
    
    // 3. Mark as Used
    await expect(page.locator('text=Pass Valid!')).toBeVisible();
    const movieSelect = page.locator('select').first();
    if (await movieSelect.isVisible()) {
      // Just accept the default selected option or select the first one
      const options = await movieSelect.locator('option').allInnerTexts();
      if (options.length > 0) {
        await movieSelect.selectOption(options[0]);
      }
    } else {
      await page.fill('input[placeholder="e.g. Avengers: Endgame"]', 'Deadpool & Wolverine');
    }
    await page.fill('input[type="time"]', '19:30');
    await page.click('button:has-text("Deduct 1 Use")');

    // 4. Verify Success
    await expect(page.locator('text=Successfully Marked as Used!')).toBeVisible();
    
    // The pass should now have 3 uses left if we check it
    await page.goto(`/p/${passId}`);
    await expect(page.locator('text=3 / 4')).toBeVisible();

    await cashierContext.close();
  });

});
