# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: otp.spec.ts >> OTP Verification Flow
- Location: tests\otp.spec.ts:6:5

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
    - text: Please fill all fields Full Name
    - textbox "Full Name":
      - /placeholder: John Doe
    - text: Date of Birth
    - textbox "Date of Birth": 1990-01-01
    - text: Phone Number
    - textbox "Phone Number":
      - /placeholder: +1 234 567 8900
      - text: "9876543210"
    - text: Email Address
    - textbox "Email Address":
      - /placeholder: john@example.com
      - text: test_1784638528362@example.com
    - button "Continue"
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
  2  | import { PrismaClient } from '@prisma/client';
  3  | 
  4  | const prisma = new PrismaClient();
  5  | 
  6  | test('OTP Verification Flow', async ({ page }) => {
  7  |   const testEmail = `test_${Date.now()}@example.com`;
  8  | 
  9  |   // 1. Navigate to the home page
  10 |   await page.goto('/');
  11 | 
  12 |   // 2. Fill the customer details form
  13 |   await page.fill('input[name="name"]', 'Playwright User');
  14 |   await page.fill('input[name="dob"]', '1990-01-01');
  15 |   await page.fill('input[name="phone"]', '9876543210');
  16 |   await page.fill('input[name="email"]', testEmail);
  17 | 
  18 |   // 3. Click "Continue" (Triggers send-otp)
  19 |   await page.click('button:has-text("Continue")');
  20 | 
  21 |   // 4. Wait for the OTP screen to appear
> 22 |   await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
     |                                                                  ^ Error: expect(locator).toBeVisible() failed
  23 | 
  24 |   // 5. Retrieve the generated OTP from the database
  25 |   // We add a slight delay to ensure the API route finishes writing to the DB
  26 |   await page.waitForTimeout(1000);
  27 |   
  28 |   const otpRecord = await prisma.otpVerification.findUnique({
  29 |     where: { email: testEmail }
  30 |   });
  31 | 
  32 |   expect(otpRecord).not.toBeNull();
  33 |   expect(otpRecord?.otp).toBeDefined();
  34 | 
  35 |   // 6. Enter the OTP in the UI
  36 |   await page.fill('input#otp', otpRecord!.otp);
  37 | 
  38 |   // 7. Click "Verify Code"
  39 |   await page.click('button:has-text("Verify Code")');
  40 | 
  41 |   // 8. Wait for the payment screen to appear (Step 2)
  42 |   await expect(page.locator('h2:has-text("Secure Checkout")')).toBeVisible({ timeout: 10000 });
  43 |   
  44 |   // Clean up the DB
  45 |   await prisma.otpVerification.deleteMany({
  46 |     where: { email: testEmail }
  47 |   });
  48 | });
  49 | 
```