import { test, expect } from '@playwright/test';

test.describe('Visual Regression', () => {
  test('Homepage renders correctly across viewports', async ({ page }) => {
    await page.goto('/');
    
    // Wait for the animations to settle
    await page.waitForTimeout(2000);
    
    // Mask dynamic elements if any (like the date if it's rendered, but we don't have dynamic dates on home page right now)
    await expect(page).toHaveScreenshot('home-page.png', { fullPage: true });
  });

  test('Digital Pass renders correctly across viewports', async ({ page }) => {
    // For this, we would ideally mock a pass or use a known pass ID.
    // For now, we just skip it or leave it as a placeholder until we seed data.
  });
});
