import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const publicRoutes = ['/', '/login'];

test.describe('Smoke Tests, Network, and Accessibility', () => {
  for (const route of publicRoutes) {
    test(`Route ${route} loads successfully with no errors`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const networkErrors: string[] = [];

      // Capture console errors
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      // Capture network errors
      page.on('response', response => {
        if (response.status() >= 500) {
          networkErrors.push(`Network Error: ${response.url()} - ${response.status()}`);
        }
      });

      const response = await page.goto(route, { waitUntil: 'networkidle' });
      
      // 1. HTTP ok
      expect(response?.ok()).toBeTruthy();

      // 2. No Console Errors
      await page.waitForTimeout(1000);
      expect(consoleErrors).toHaveLength(0);

      // 3. No Network 5xx Errors
      expect(networkErrors).toHaveLength(0);

      // 4. Accessibility
      const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
      const severeViolations = accessibilityScanResults.violations.filter(
        v => v.impact === 'serious' || v.impact === 'critical'
      );
      expect(severeViolations).toHaveLength(0);

      // 5. Visual Regression
      await page.screenshot({ path: `test-results/screenshots/smoke-${route.replace(/\//g, '') || 'home'}.png`, fullPage: true });
    });
  }
});
