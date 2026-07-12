import { test, expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

test('OTP Verification Flow', async ({ page }) => {
  const testEmail = `test_${Date.now()}@example.com`;

  // 1. Navigate to the home page
  await page.goto('/');

  // 2. Fill the customer details form
  await page.fill('input[name="name"]', 'Playwright User');
  await page.fill('input[name="dob"]', '1990-01-01');
  await page.fill('input[name="phone"]', '9876543210');
  await page.fill('input[name="email"]', testEmail);

  // 3. Click "Continue" (Triggers send-otp)
  await page.click('button:has-text("Continue")');

  // 4. Wait for the OTP screen to appear
  await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });

  // 5. Retrieve the generated OTP from the database
  // We add a slight delay to ensure the API route finishes writing to the DB
  await page.waitForTimeout(1000);
  
  const otpRecord = await prisma.otpVerification.findUnique({
    where: { email: testEmail }
  });

  expect(otpRecord).not.toBeNull();
  expect(otpRecord?.otp).toBeDefined();

  // 6. Enter the OTP in the UI
  await page.fill('input#otp', otpRecord!.otp);

  // 7. Click "Verify Code"
  await page.click('button:has-text("Verify Code")');

  // 8. Wait for the payment screen to appear (Step 2)
  await expect(page.locator('h2:has-text("Secure Checkout")')).toBeVisible({ timeout: 10000 });
  
  // Clean up the DB
  await prisma.otpVerification.deleteMany({
    where: { email: testEmail }
  });
});
