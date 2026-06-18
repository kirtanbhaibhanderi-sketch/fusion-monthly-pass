import { test, expect } from '@playwright/test';

test.describe('Monthly Pass System', () => {
  test('Smoke Test: Customer Landing Page Loads', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Cinema Monthly Pass');
    await expect(page.locator('text=Proceed to Payment')).toBeVisible();
  });

  test('Critical Journey: Complete Customer Flow', async ({ page }) => {
    await page.goto('/');
    
    // Step 1: Fill Form
    await page.fill('input[name="name"]', 'Playwright Test User');
    await page.fill('input[name="dob"]', '1990-01-01');
    await page.fill('input[name="phone"]', '+15550000000');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.click('text=Proceed to Payment');

    // Step 2: Payment
    await expect(page.locator('h2')).toHaveText('Complete Payment');
    await page.click('text=Pay & Generate Pass');

    // Step 3: Success
    await expect(page.locator('text=Payment Successful!')).toBeVisible();
    await expect(page.locator('text=Playwright Test User')).toBeVisible();
    
    // Get Pass ID from UI to test Scanner
    const passIdText = await page.locator('p:has-text("ID:")').textContent();
    const passId = passIdText?.replace('ID: ', '').trim();
    expect(passId).toBeTruthy();

    // Step 4: Scan Portal
    await page.goto(`/scan?id=${passId}`);
    await expect(page.locator('text=Playwright Test User')).toBeVisible();
    
    // Mark Used
    await page.click('text=Mark as Used');
    await expect(page.locator('text=Successfully Marked as Used!')).toBeVisible();
  });

  test('Critical Journey: Cashier Portal Flow', async ({ page }) => {
    await page.goto('/cashier');
    await expect(page.locator('h1')).toHaveText('Cashier Portal');

    await page.fill('input[name="name"]', 'Cashier Generated User');
    await page.fill('input[name="dob"]', '1995-05-05');
    await page.fill('input[name="phone"]', '+15559999999');
    await page.fill('input[name="email"]', 'cashier@example.com');

    // Must verify payment first
    await page.click('text=Click to Verify Payment');
    await expect(page.locator('text=✓ Payment Verified')).toBeVisible();

    await page.click('text=Generate Pass');
    await expect(page.locator('text=Pass Generated Successfully')).toBeVisible();
  });
});
