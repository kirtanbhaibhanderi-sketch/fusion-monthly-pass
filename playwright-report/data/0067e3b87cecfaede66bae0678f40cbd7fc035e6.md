# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Monthly Pass System >> Critical Journey: Cashier Portal Flow
- Location: e2e-tests\app.spec.ts:42:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Pass Generated Successfully')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 15000ms
  - waiting for locator('text=Pass Generated Successfully')

```

```yaml
- main:
  - heading "Cashier Portal" [level=1]
  - heading "Customer Details" [level=2]
  - text: Full Name
  - textbox
  - text: Date of Birth
  - textbox: 1995-05-05
  - text: Phone Number
  - textbox: "+15559999999"
  - text: Email Address
  - textbox: cashier@example.com
  - heading "Manual Payment" [level=2]
  - paragraph: Verify payment via Soundbox, then toggle the switch below.
  - text: ✓ Payment Verified Please fill all customer details
  - button "Generate Pass"
- alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Monthly Pass System', () => {
  4  |   test('Smoke Test: Customer Landing Page Loads', async ({ page }) => {
  5  |     await page.goto('/');
  6  |     await expect(page.locator('h1')).toHaveText('Cinema Monthly Pass');
  7  |     await expect(page.locator('text=Proceed to Payment')).toBeVisible();
  8  |   });
  9  | 
  10 |   test('Critical Journey: Complete Customer Flow', async ({ page }) => {
  11 |     await page.goto('/');
  12 |     
  13 |     // Step 1: Fill Form
  14 |     await page.fill('input[name="name"]', 'Playwright Test User');
  15 |     await page.fill('input[name="dob"]', '1990-01-01');
  16 |     await page.fill('input[name="phone"]', '+15550000000');
  17 |     await page.fill('input[name="email"]', 'test@example.com');
  18 |     await page.click('text=Proceed to Payment');
  19 | 
  20 |     // Step 2: Payment
  21 |     await expect(page.locator('h2')).toHaveText('Complete Payment');
  22 |     await page.click('text=Pay & Generate Pass');
  23 | 
  24 |     // Step 3: Success
  25 |     await expect(page.locator('text=Payment Successful!')).toBeVisible();
  26 |     await expect(page.locator('text=Playwright Test User')).toBeVisible();
  27 |     
  28 |     // Get Pass ID from UI to test Scanner
  29 |     const passIdText = await page.locator('p:has-text("ID:")').textContent();
  30 |     const passId = passIdText?.replace('ID: ', '').trim();
  31 |     expect(passId).toBeTruthy();
  32 | 
  33 |     // Step 4: Scan Portal
  34 |     await page.goto(`/scan?id=${passId}`);
  35 |     await expect(page.locator('text=Playwright Test User')).toBeVisible();
  36 |     
  37 |     // Mark Used
  38 |     await page.click('text=Mark as Used');
  39 |     await expect(page.locator('text=Successfully Marked as Used!')).toBeVisible();
  40 |   });
  41 | 
  42 |   test('Critical Journey: Cashier Portal Flow', async ({ page }) => {
  43 |     await page.goto('/cashier');
  44 |     await expect(page.locator('h1')).toHaveText('Cashier Portal');
  45 | 
  46 |     await page.fill('input[name="name"]', 'Cashier Generated User');
  47 |     await page.fill('input[name="dob"]', '1995-05-05');
  48 |     await page.fill('input[name="phone"]', '+15559999999');
  49 |     await page.fill('input[name="email"]', 'cashier@example.com');
  50 | 
  51 |     // Must verify payment first
  52 |     await page.click('text=Click to Verify Payment');
  53 |     await expect(page.locator('text=✓ Payment Verified')).toBeVisible();
  54 | 
  55 |     await page.click('text=Generate Pass');
> 56 |     await expect(page.locator('text=Pass Generated Successfully')).toBeVisible();
     |                                                                    ^ Error: expect(locator).toBeVisible() failed
  57 |   });
  58 | });
  59 | 
```