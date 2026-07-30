import { test, expect } from '@playwright/test';

test('movies and greetings full CRUD test', async ({ page }) => {
  // Listen for console errors to catch hidden bugs
  page.on('pageerror', exception => {
    console.error(`Uncaught exception: "${exception}"`);
  });

  // Automatically accept any javascript confirm dialogs (like the delete confirmation)
  page.on('dialog', async dialog => {
    console.log(`Accepted dialog: ${dialog.message()}`);
    await dialog.accept();
  });

  // 1. Login
  await page.goto('http://localhost:3000/login');
  await page.fill('input[placeholder="admin or cashier"]', 'admin');
  await page.fill('input[type="password"]', 'admin123');
  await page.click('button:has-text("Sign In")');

  // 2. Wait for admin dashboard
  await page.waitForURL('http://localhost:3000/admin');
  console.log('Logged into admin dashboard.');

  // 3. Click the Movies tab
  await page.click('button:has-text("Movies & Greetings")');
  console.log('Clicked Movies & Greetings tab.');

  // 4. Verify tab loaded successfully without crashing
  await expect(page.locator('h2:has-text("Movies Playing Now")')).toBeVisible();
  
  // 5. Add a new movie
  const testMovieName = `Test Movie ${Date.now()}`;
  const testMovieMessage = 'Welcome to the test movie!';
  
  await page.fill('input[placeholder="e.g. Inception"]', testMovieName);
  await page.fill('input[placeholder="e.g. Enjoy the dream within a dream!"]', testMovieMessage);
  await page.click('button:has-text("Add Movie")');
  
  // 6. Verify movie is added and displayed
  await expect(page.locator(`h4:has-text("${testMovieName}")`)).toBeVisible();
  console.log('Movie added successfully.');

  // 7. Delete the newly created movie
  const deleteButton = page.locator(`div:has(h4:has-text("${testMovieName}"))`).locator('button:has-text("Delete")');
  await deleteButton.click();

  // 8. Verify movie is deleted
  await expect(page.locator(`h4:has-text("${testMovieName}")`)).not.toBeVisible();
  console.log('Movie deleted successfully.');
});
