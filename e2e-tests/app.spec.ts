import { test, expect } from '@playwright/test';

test.describe('Monthly Pass System', () => {
  test('Smoke Test: Customer Landing Page Loads', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('text=Continue to Checkout')).toBeVisible();
  });

  test('Critical Journey: Complete Customer Flow', async ({ page }) => {
    await page.goto('/');
    
    // Step 1: Fill Form
    await page.fill('input[name="name"]', 'Playwright Test User');
    await page.fill('input[name="dob"]', '1990-01-01');
    await page.fill('input[name="phone"]', '+15550000000');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.click('text=Continue to Checkout');

    // Step 2: Payment
    await expect(page.locator('h2', { hasText: 'Secure Checkout' })).toBeVisible();
    await page.click('text=Proceed to Payment');

    // Step 3: Success
    await expect(page.locator('text=Almost Done!')).toBeVisible();
    await expect(page.locator('text=Send Screenshot on WhatsApp')).toBeVisible();
  });

  test('Critical Journey: Cashier Portal Flow requires login', async ({ page }) => {
    await page.goto('/cashier');
    await expect(page.url()).toContain('/login');
  });
});
