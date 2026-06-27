# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> Smoke Tests, Network, and Accessibility >> Route / loads successfully with no errors
- Location: e2e-tests\smoke.spec.ts:8:9

# Error details

```
Error: expect(received).toHaveLength(expected)

Expected length: 0
Received length: 2
Received array:  ["Failed to load resource: Could not connect to server", "TypeError: Load failed"]
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - heading "Fusion Cinemas" [level=2] [ref=e6]
        - generic [ref=e7]: 📍 Valid at Fusion Cinemas
      - generic [ref=e9]:
        - generic [ref=e10]:
          - heading "Unlimited Cinema. One Monthly Pass." [level=1] [ref=e11]:
            - text: Unlimited Cinema.
            - text: One Monthly Pass.
          - paragraph [ref=e12]: Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
          - list [ref=e13]:
            - listitem [ref=e14]:
              - generic [ref=e15]: ✓
              - generic [ref=e16]: Watch up to 4 premium movies a month
            - listitem [ref=e17]:
              - generic [ref=e18]: ✓
              - generic [ref=e19]: Instant Digital QR Code access
            - listitem [ref=e20]:
              - generic [ref=e21]: ✓
              - generic [ref=e22]: Exclusive premiere invites
        - generic [ref=e24]:
          - heading "Get Your Pass" [level=2] [ref=e25]
          - paragraph [ref=e26]: Create your account to continue
          - generic [ref=e27]:
            - generic [ref=e28]: Full Name
            - textbox "Full Name" [ref=e29]:
              - /placeholder: John Doe
          - generic [ref=e30]:
            - generic [ref=e31]: Date of Birth
            - textbox "Date of Birth" [ref=e32]
          - generic [ref=e33]:
            - generic [ref=e34]: Phone Number
            - textbox "Phone Number" [ref=e35]:
              - /placeholder: +1 234 567 8900
          - generic [ref=e36]:
            - generic [ref=e37]: Email Address
            - textbox "Email Address" [ref=e38]:
              - /placeholder: john@example.com
          - button "Continue to Checkout" [ref=e39] [cursor=pointer]
      - generic [ref=e40]:
        - generic [ref=e41]:
          - link "Terms & Conditions" [ref=e42]:
            - /url: /terms
          - link "Privacy Policy" [ref=e43]:
            - /url: /privacy
          - link "Cancellation & Refund Policy" [ref=e44]:
            - /url: /refund
        - paragraph [ref=e45]: © 2026 Fusion Cinemas. All rights reserved.
  - alert [ref=e46]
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
  26 |       const response = await page.goto(route, { waitUntil: 'networkidle' });
  27 |       
  28 |       // 1. HTTP ok
  29 |       expect(response?.ok()).toBeTruthy();
  30 | 
  31 |       // 2. No Console Errors
  32 |       await page.waitForTimeout(1000);
> 33 |       expect(consoleErrors).toHaveLength(0);
     |                             ^ Error: expect(received).toHaveLength(expected)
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