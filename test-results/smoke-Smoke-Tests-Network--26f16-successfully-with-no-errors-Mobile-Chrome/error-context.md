# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> Smoke Tests, Network, and Accessibility >> Route /login loads successfully with no errors
- Location: e2e-tests\smoke.spec.ts:8:9

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/login
Call log:
  - navigating to "http://localhost:3000/login", waiting until "networkidle"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import AxeBuilder from '@axe-core/playwright';
  3  | 
  4  | const publicRoutes = ['/', '/login'];
  5  | 
  6  | test.describe('Smoke Tests, Network, and Accessibility', () => {
  7  |   for (const route of publicRoutes) {
  8  |     test(`Route ${route} loads successfully with no errors`, async ({ page }) => {
  9  |       const consoleErrors: string[] = [];
  10 |       const networkErrors: string[] = [];
  11 | 
  12 |       // Capture console errors
  13 |       page.on('console', msg => {
  14 |         if (msg.type() === 'error') {
  15 |           consoleErrors.push(msg.text());
  16 |         }
  17 |       });
  18 | 
  19 |       // Capture network errors
  20 |       page.on('response', response => {
  21 |         if (response.status() >= 500) {
  22 |           networkErrors.push(`Network Error: ${response.url()} - ${response.status()}`);
  23 |         }
  24 |       });
  25 | 
> 26 |       const response = await page.goto(route, { waitUntil: 'networkidle' });
     |                                   ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/login
  27 |       
  28 |       // 1. HTTP ok
  29 |       expect(response?.ok()).toBeTruthy();
  30 | 
  31 |       // 2. No Console Errors
  32 |       await page.waitForTimeout(1000);
  33 |       expect(consoleErrors).toHaveLength(0);
  34 | 
  35 |       // 3. No Network 5xx Errors
  36 |       expect(networkErrors).toHaveLength(0);
  37 | 
  38 |       // 4. Accessibility
  39 |       const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
  40 |       const severeViolations = accessibilityScanResults.violations.filter(
  41 |         v => v.impact === 'serious' || v.impact === 'critical'
  42 |       );
  43 |       expect(severeViolations).toHaveLength(0);
  44 | 
  45 |       // 5. Visual Regression
  46 |       await page.screenshot({ path: `test-results/screenshots/smoke-${route.replace(/\//g, '') || 'home'}.png`, fullPage: true });
  47 |     });
  48 |   }
  49 | });
  50 | 
```