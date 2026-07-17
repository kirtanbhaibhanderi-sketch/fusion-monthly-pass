# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: critical\critical.spec.ts >> Critical Journey & Accessibility >> Checkout flow works and triggers payment popup
- Location: tests\critical\critical.spec.ts:8:7

# Error details

```
PrismaClientInitializationError: 
Invalid `prisma.otpVerification.findUnique()` invocation in
C:\Users\Kirtan\.gemini\antigravity\scratch\monthly-pass\tests\critical\critical.spec.ts:25:52

  22 await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
  23 await page.waitForTimeout(1000);
  24 
→ 25 const otpRecord = await prisma.otpVerification.findUnique(
Can't reach database server at `aws-1-ap-southeast-2.pooler.supabase.com`:`6543`

Please make sure your database server is running at `aws-1-ap-southeast-2.pooler.supabase.com`:`6543`.
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - main [ref=e3]:
      - generic [ref=e5]:
        - img "Logo" [ref=e6]
        - heading "E2E Cinema 1784297100671" [level=2] [ref=e7]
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
          - heading "Verify Your Email" [level=2] [ref=e25]
          - paragraph [ref=e26]: We sent a 6-digit code to test_1784297896140@example.com
          - generic [ref=e27]:
            - generic [ref=e28]: Verification Code
            - textbox "Verification Code" [ref=e29]:
              - /placeholder: "123456"
          - generic [ref=e30]:
            - button "Back" [ref=e31] [cursor=pointer]
            - button "Verify Code" [ref=e32] [cursor=pointer]
          - button "Didn't receive it? Resend Code" [ref=e34] [cursor=pointer]
      - generic [ref=e35]:
        - generic [ref=e36]:
          - link "Terms & Conditions" [ref=e37]:
            - /url: /terms
          - link "Privacy Policy" [ref=e38]:
            - /url: /privacy
          - link "Cancellation & Refund Policy" [ref=e39]:
            - /url: /refund
          - link "Shipping & Delivery Policy" [ref=e40]:
            - /url: /shipping
          - link "Contact Us" [ref=e41]:
            - /url: /contact
        - paragraph [ref=e42]: © 2026 E2E Cinema 1784297100671. All rights reserved.
  - button "Open Next.js Dev Tools" [ref=e48] [cursor=pointer]:
    - img [ref=e49]
  - alert [ref=e54]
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
  22 |     await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
  23 |     await page.waitForTimeout(1000);
  24 | 
> 25 |     const otpRecord = await prisma.otpVerification.findUnique({
     |                                                    ^ PrismaClientInitializationError: 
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