# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: critical\critical.spec.ts >> Critical Journey & Accessibility >> Checkout flow works and triggers payment popup
- Location: tests\critical\critical.spec.ts:8:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h2:has-text("Verify Your Email")')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('h2:has-text("Verify Your Email")')

```

```yaml
- main:
  - main:
    - img "Logo"
    - heading "Fusion Cinemas" [level=2]
    - heading "Unlimited Cinema. Premium Movie Experience." [level=1]
    - paragraph: Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
    - list:
      - listitem: ✓ Watch up to 4 premium movies a month
      - listitem: ✓ Instant Digital QR Code access
      - listitem: ✓ Exclusive premiere invites
    - paragraph: Already have a pass?
    - link "Find My Digital Card":
      - /url: /renewal
      - img
      - text: Find My Digital Card
      - img
    - heading "Get Your Pass" [level=2]
    - paragraph: Create your account to continue
    - text: Full Name
    - textbox "Full Name":
      - /placeholder: John Doe
      - text: Test User
    - text: Date of Birth
    - textbox "Date of Birth": 1990-01-01
    - text: Phone Number
    - textbox "Phone Number":
      - /placeholder: +1 234 567 8900
      - text: "+911234567890"
    - text: Email Address
    - textbox "Email Address":
      - /placeholder: john@example.com
      - text: test_1784638462279@example.com
    - button "Sending Code..." [disabled]
    - link "Terms & Conditions":
      - /url: /terms
    - link "Privacy Policy":
      - /url: /privacy
    - link "Cancellation & Refund Policy":
      - /url: /refund
    - link "Shipping & Delivery Policy":
      - /url: /shipping
    - link "Contact Us":
      - /url: /contact
    - paragraph: © 2026 Fusion Cinemas. All rights reserved.
- alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import AxeBuilder from '@axe-core/playwright';
  3  | import { PrismaClient } from '@prisma/client';
  4  | 
  5  | const prisma = new PrismaClient();
  6  | 
  7  | test.describe('Critical Journey & Accessibility', () => {
  8  |   test('Checkout flow works and triggers payment popup', async ({ page }) => {
  9  |     const testEmail = `test_${Date.now()}@example.com`;
  10 |     await page.goto('/');
  11 | 
  12 |     // Fill form
  13 |     await page.fill('input[name="name"]', 'Test User');
  14 |     await page.fill('input[name="dob"]', '1990-01-01');
  15 |     await page.fill('input[name="phone"]', '1234567890');
  16 |     await page.fill('input[name="email"]', testEmail);
  17 | 
  18 |     // Click continue
  19 |     await page.click('button:has-text("Continue")');
  20 | 
  21 |     // Wait for OTP screen
> 22 |     await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
     |                                                                    ^ Error: expect(locator).toBeVisible() failed
  23 |     await page.waitForTimeout(1000);
  24 | 
  25 |     const otpRecord = await prisma.otpVerification.findUnique({
  26 |       where: { email: testEmail }
  27 |     });
  28 | 
  29 |     await page.fill('input#otp', otpRecord!.otp);
  30 |     await page.click('button:has-text("Verify Code")');
  31 | 
  32 |     // Assert step 2 appears
  33 |     await expect(page.locator('text=Secure Checkout')).toBeVisible({ timeout: 10000 });
  34 | 
  35 |     // The payment button
  36 |     const payBtn = page.locator('button', { hasText: 'Proceed to Payment' });
  37 |     await expect(payBtn).toBeVisible();
  38 |     
  39 |     // We can't easily mock razorpay in an end-to-end test without intercepting the network, 
  40 |     // but we can assert the button is there.
  41 |   });
  42 | 
  43 |   test('Homepage has no serious accessibility violations', async ({ page }) => {
  44 |     await page.goto('/');
  45 |     
  46 |     const accessibilityScanResults = await new AxeBuilder({ page })
  47 |       .include('main')
  48 |       .analyze();
  49 |       
  50 |     const violations = accessibilityScanResults.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
  51 |     expect(violations.length).toBe(0);
  52 |   });
  53 | });
  54 | 
```