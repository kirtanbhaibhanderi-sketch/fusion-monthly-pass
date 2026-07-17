import { test, expect } from '@playwright/test';

test('debug add branch', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="text"]', 'admin');
  await page.fill('input[type="password"]', 'admin123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/admin');
  await page.click('button:has-text("Locations & Staff")');
  await page.fill('input[placeholder="Add New Cinema Branch..."]', 'Test1234');
  await page.click('button:has-text("Add Branch")');
  await page.waitForTimeout(2000); // Wait for API
  
  // Try to find the alert toast
  const alertCount = await page.locator('div:has-text("❌")').count();
  if (alertCount > 0) {
    const text = await page.locator('div:has-text("❌")').first().innerText();
    console.log('ALERT TEXT:', text);
  } else {
    console.log('NO ERROR ALERT FOUND. Success?');
  }
});
