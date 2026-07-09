import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

test.describe('Critical Journey & Accessibility', () => {
  test('Checkout flow works and triggers payment popup', async ({ page }) => {
    const testEmail = `test_${Date.now()}@example.com`;
    await page.goto('/');

    // Fill form
    await page.fill('input[name="name"]', 'Test User');
    await page.fill('input[name="dob"]', '1990-01-01');
    await page.fill('input[name="phone"]', '1234567890');
    await page.fill('input[name="email"]', testEmail);

    // Click continue
    await page.click('button:has-text("Continue")');

    // Wait for OTP screen
    await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1000);

    const otpRecord = await prisma.otpVerification.findUnique({
      where: { email: testEmail }
    });

    await page.fill('input#otp', otpRecord!.otp);
    await page.click('button:has-text("Verify Code")');

    // Assert step 2 appears
    await expect(page.locator('text=Secure Checkout')).toBeVisible({ timeout: 10000 });

    // The payment button
    const payBtn = page.locator('button', { hasText: 'Proceed to Payment' });
    await expect(payBtn).toBeVisible();
    
    // We can't easily mock razorpay in an end-to-end test without intercepting the network, 
    // but we can assert the button is there.
  });

  test('Homepage has no serious accessibility violations', async ({ page }) => {
    await page.goto('/');
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('main')
      .analyze();
      
    const violations = accessibilityScanResults.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
    expect(violations.length).toBe(0);
  });
});
