# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke\smoke.spec.ts >> Smoke Tests: Public Routes & Console Errors >> Route /my-pass should return 200 and have no console errors
- Location: tests\smoke\smoke.spec.ts:18:9

# Error details

```
Error: Route /my-pass returned status 404

expect(received).toBeLessThan(expected)

Expected: < 400
Received:   404
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e4]:
      - heading "404" [level=1] [ref=e5]
      - heading "This page could not be found." [level=2] [ref=e7]
  - button "Open Next.js Dev Tools" [ref=e13] [cursor=pointer]:
    - img [ref=e14]
  - alert [ref=e17]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | const publicRoutes = [
  4  |   '/',
  5  |   '/admin',
  6  |   '/cashier',
  7  |   '/login',
  8  |   '/contact',
  9  |   '/terms',
  10 |   '/privacy',
  11 |   '/refund',
  12 |   '/shipping',
  13 |   '/my-pass',
  14 | ];
  15 | 
  16 | test.describe('Smoke Tests: Public Routes & Console Errors', () => {
  17 |   for (const route of publicRoutes) {
  18 |     test(`Route ${route} should return 200 and have no console errors`, async ({ page }) => {
  19 |       const consoleErrors: string[] = [];
  20 |       
  21 |       page.on('console', msg => {
  22 |         if (msg.type() === 'error') {
  23 |           // ignore third party errors if any, but catch ours
  24 |           consoleErrors.push(msg.text());
  25 |         }
  26 |       });
  27 | 
  28 |       page.on('pageerror', err => {
  29 |         consoleErrors.push(err.message);
  30 |       });
  31 | 
  32 |       const response = await page.goto(route);
  33 |       
  34 |       // Some routes might redirect (e.g. /admin -> /login), which is fine, 
  35 |       // but the final response should be ok
> 36 |       expect(response?.status(), `Route ${route} returned status ${response?.status()}`).toBeLessThan(400);
     |                                                                                          ^ Error: Route /my-pass returned status 404
  37 | 
  38 |       // Wait a moment for dynamic hydration
  39 |       await page.waitForTimeout(1000);
  40 | 
  41 |       // Assert no unhandled console errors
  42 |       // Wait, there could be 404s for favicon, let's filter those
  43 |       const criticalErrors = consoleErrors.filter(e => !e.includes('favicon'));
  44 |       expect(criticalErrors, `Console errors found on ${route}`).toEqual([]);
  45 |     });
  46 |   }
  47 | });
  48 | 
```