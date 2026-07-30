import { test, expect } from '@playwright/test';

test('click movies tab and catch crash', async ({ page }) => {
  // Listen for all console errors and uncaught exceptions
  page.on('pageerror', exception => {
    console.error(`Uncaught exception: "${exception}"`);
  });
  page.on('console', msg => {
    if (msg.type() === 'error')
      console.log(`Console error: "${msg.text()}"`);
  });

  // 1. Login as Admin
  await page.goto('http://localhost:3000/login');
  await page.fill('input[placeholder="admin or cashier"]', 'admin');
  await page.fill('input[type="password"]', 'admin123');
  await page.click('button:has-text("Sign In")');

  // 2. Wait for admin dashboard
  await page.waitForURL('http://localhost:3000/admin');
  console.log('Logged into admin dashboard.');

  // 3. Wait a moment for data to fetch
  await page.waitForTimeout(3000);

  // 4. Click the Movies tab
  console.log('Clicking Movies & Greetings tab...');
  await page.click('button:has-text("Movies & Greetings")');

  // 5. Wait a moment to capture any crash
  await page.waitForTimeout(3000);
  
  // 6. See if the Movies tab content is visible
  const headerVisible = await page.isVisible('h2:has-text("Movies Playing Now")');
  console.log(`Is Movies Playing Now visible? ${headerVisible}`);
});
