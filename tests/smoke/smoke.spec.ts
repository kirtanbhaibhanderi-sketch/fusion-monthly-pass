import { test, expect } from '@playwright/test';

const publicRoutes = [
  '/',
  '/admin',
  '/cashier',
  '/login',
  '/contact',
  '/terms',
  '/privacy',
  '/refund',
  '/shipping',
  '/my-pass',
];

test.describe('Smoke Tests: Public Routes & Console Errors', () => {
  for (const route of publicRoutes) {
    test(`Route ${route} should return 200 and have no console errors`, async ({ page }) => {
      const consoleErrors: string[] = [];
      
      page.on('console', msg => {
        if (msg.type() === 'error') {
          // ignore third party errors if any, but catch ours
          consoleErrors.push(msg.text());
        }
      });

      page.on('pageerror', err => {
        consoleErrors.push(err.message);
      });

      const response = await page.goto(route);
      
      // Some routes might redirect (e.g. /admin -> /login), which is fine, 
      // but the final response should be ok
      expect(response?.status(), `Route ${route} returned status ${response?.status()}`).toBeLessThan(400);

      // Wait a moment for dynamic hydration
      await page.waitForTimeout(1000);

      // Assert no unhandled console errors
      // Wait, there could be 404s for favicon, let's filter those
      const criticalErrors = consoleErrors.filter(e => !e.includes('favicon'));
      expect(criticalErrors, `Console errors found on ${route}`).toEqual([]);
    });
  }
});
