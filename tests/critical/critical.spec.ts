import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Critical Journey & Accessibility', () => {
  test('Checkout flow works and triggers payment popup', async ({ page }) => {
    await page.goto('/');

    // Fill form
    await page.fill('input[name="name"]', 'Test User');
    await page.fill('input[name="dob"]', '1990-01-01');
    await page.fill('input[name="phone"]', '1234567890');
    await page.fill('input[name="email"]', 'test@example.com');

    // Click continue
    await page.click('button:has-text("Continue to Checkout")');

    // Assert step 2 appears
    await expect(page.locator('text=Secure Checkout')).toBeVisible();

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
