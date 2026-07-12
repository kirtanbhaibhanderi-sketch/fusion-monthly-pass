# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: roles\integration.spec.ts >> E2E Role-Based Functional Testing >> Admin Role Flow: Create Cinema and Owner
- Location: tests\roles\integration.spec.ts:8:7

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected: "http://localhost:3000/admin"
Received: "http://localhost:3000/login"
Timeout:  15000ms

Call log:
  - Expect "toHaveURL" with timeout 15000ms
    33 × unexpected value "http://localhost:3000/login"

```

```yaml
- main:
  - heading "Staff Login" [level=2]
  - paragraph: Enter your credentials to continue
  - text: Invalid credentials Username
  - textbox "Username":
    - /placeholder: admin or cashier
    - text: admin
  - text: Password
  - textbox "Password":
    - /placeholder: ••••••••
    - text: admin
  - button "Sign In"
- alert
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | test.describe.serial('E2E Role-Based Functional Testing', () => {
  4   | 
  5   |   let cinemaId = '';
  6   |   let passId = '';
  7   | 
  8   |   test('Admin Role Flow: Create Cinema and Owner', async ({ browser }) => {
  9   |     const adminContext = await browser.newContext();
  10  |     const page = await adminContext.newPage();
  11  | 
  12  |     // 1. Admin Login
  13  |     await page.goto('/login');
  14  |     await page.fill('input[type="text"]', 'admin');
  15  |     await page.fill('input[type="password"]', 'admin');
  16  |     await page.click('button[type="submit"]');
  17  | 
> 18  |     await expect(page).toHaveURL('/admin');
      |                        ^ Error: expect(page).toHaveURL(expected) failed
  19  |     await expect(page.locator('text=FUSION ADMIN')).toBeVisible();
  20  | 
  21  |     // 2. Navigate to Locations
  22  |     await page.click('button:has-text("Locations & Staff")');
  23  |     await expect(page.locator('text=Cinema Locations')).toBeVisible();
  24  | 
  25  |     // 3. Create Cinema
  26  |     const cinemaName = `E2E Cinema ${Date.now()}`;
  27  |     await page.fill('input[placeholder="Add New Cinema Branch..."]', cinemaName);
  28  |     await page.click('button:has-text("Add Branch")');
  29  |     await expect(page.locator(`text=${cinemaName}`).first()).toBeVisible();
  30  | 
  31  |     // Extract Cinema ID from the print desk QR code link
  32  |     const cinemaContainer = page.locator('div').filter({ hasText: cinemaName, has: page.locator('a:has-text("Print Desk QR Code")') }).first();
  33  |     const qrLink = await cinemaContainer.locator('a:has-text("Print Desk QR Code")').getAttribute('href');
  34  |     expect(qrLink).toBeTruthy();
  35  |     
  36  |     const decodedQrLink = decodeURIComponent(qrLink || '');
  37  |     const match = decodedQrLink.match(/cinemaId=([a-zA-Z0-9_-]+)/);
  38  |     expect(match).toBeTruthy();
  39  |     if (match) {
  40  |       cinemaId = match[1];
  41  |     }
  42  | 
  43  |     // 4. Create Owner for this Cinema
  44  |     await page.fill('input[placeholder="Username"]', `owner_${cinemaId}`);
  45  |     await page.fill('input[placeholder="Password"]', 'password123');
  46  |     await page.selectOption('select:has(option[value="OWNER"])', 'OWNER');
  47  |     await page.selectOption('select:has-text("E2E Cinema")', cinemaId);
  48  |     
  49  |     await page.click('button:has-text("Create Staff Account")');
  50  |     await expect(page.locator(`text=owner_${cinemaId}`).first()).toBeVisible();
  51  | 
  52  |     await adminContext.close();
  53  |   });
  54  | 
  55  |   test('Owner Role Flow: Update Settings and Create Cashier', async ({ browser }) => {
  56  |     test.skip(!cinemaId, 'Requires cinemaId from previous step');
  57  |     
  58  |     const ownerContext = await browser.newContext();
  59  |     const page = await ownerContext.newPage();
  60  | 
  61  |     // 1. Owner Login
  62  |     await page.goto('/login');
  63  |     await page.fill('input[type="text"]', `owner_${cinemaId}`);
  64  |     await page.fill('input[type="password"]', 'password123');
  65  |     await page.click('button[type="submit"]');
  66  | 
  67  |     await expect(page).toHaveURL('/cashier');
  68  |     await expect(page.locator('text=👑 Owner Portal')).toBeVisible();
  69  | 
  70  |     // 2. Owner should NOT see the Add Branch form
  71  |     await expect(page.locator('input[placeholder="Add New Cinema Branch..."]')).not.toBeVisible();
  72  |     
  73  |     // 3. Create Cashier using the new Staff Management UI
  74  |     try {
  75  |       await page.waitForSelector('text="Staff Directory"', { timeout: 10000 });
  76  |       await page.fill('input[placeholder="cashier_name"]', `cashier_${cinemaId}`);
  77  |     } catch (e) {
  78  |       const html = await page.content();
  79  |       require('fs').writeFileSync('failed_page_content.html', html);
  80  |       throw e;
  81  |     }
  82  |     await page.fill('input[placeholder="cashier_name"]', `cashier_${cinemaId}`);
  83  |     await page.fill('input[placeholder="••••••••"]', 'password123');
  84  |     
  85  |     await page.click('button:has-text("Create Cashier Account")');
  86  |     await expect(page.locator(`text=cashier_${cinemaId}`).first()).toBeVisible();
  87  | 
  88  |     await ownerContext.close();
  89  |   });
  90  | 
  91  |   test('Customer Role Flow: Buy a Pass', async ({ browser }) => {
  92  |     test.skip(!cinemaId, 'Requires cinemaId from previous step');
  93  |     
  94  |     const userContext = await browser.newContext();
  95  |     const page = await userContext.newPage();
  96  | 
  97  |     // 1. User visits checkout link
  98  |     await page.goto(`/?cinemaId=${cinemaId}`);
  99  | 
  100 |     // 2. Fill checkout form
  101 |     const e2eEmail = `e2e_${Date.now()}@example.com`;
  102 |     await page.fill('input[name="name"]', 'E2E Customer');
  103 |     await page.fill('input[name="dob"]', '2000-01-01');
  104 |     await page.fill('input[name="phone"]', '9999999999');
  105 |     await page.fill('input[name="email"]', e2eEmail);
  106 |     await page.click('button:has-text("Continue")');
  107 | 
  108 |     // Wait for OTP screen
  109 |     await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
  110 |     await page.waitForTimeout(1000);
  111 | 
  112 |     const { PrismaClient } = require('@prisma/client');
  113 |     const prisma = new PrismaClient();
  114 |     const otpRecord = await prisma.otpVerification.findUnique({
  115 |       where: { email: e2eEmail }
  116 |     });
  117 | 
  118 |     await page.fill('input#otp', otpRecord!.otp);
```