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
  - link "Forgot Password?":
    - /url: /forgot-password
  - textbox "Password":
    - /placeholder: ••••••••
    - text: admin123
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
  15  |     await page.fill('input[type="password"]', 'admin123');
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
  46  |     await page.fill('input[placeholder="Email (for password reset)"]', `owner_${cinemaId}@test.com`);
  47  |     await page.selectOption('select:has(option[value="OWNER"])', 'OWNER');
  48  |     await page.selectOption('select:has-text("E2E Cinema")', cinemaId);
  49  |     
  50  |     await page.click('button:has-text("Create Staff Account")');
  51  |     await expect(page.locator(`text=owner_${cinemaId}`).first()).toBeVisible();
  52  | 
  53  |     await adminContext.close();
  54  |   });
  55  | 
  56  |   test('Owner Role Flow: Update Settings and Create Cashier', async ({ browser }) => {
  57  |     test.skip(!cinemaId, 'Requires cinemaId from previous step');
  58  |     
  59  |     const ownerContext = await browser.newContext();
  60  |     const page = await ownerContext.newPage();
  61  | 
  62  |     // 1. Owner Login
  63  |     await page.goto('/login');
  64  |     await page.fill('input[type="text"]', `owner_${cinemaId}`);
  65  |     await page.fill('input[type="password"]', 'password123');
  66  |     await page.click('button[type="submit"]');
  67  | 
  68  |     await expect(page).toHaveURL('/cashier');
  69  |     await expect(page.locator('text=👑 Owner Portal')).toBeVisible();
  70  | 
  71  |     // 2. Owner should NOT see the Add Branch form
  72  |     await page.click('button:has-text("Admin Dashboard")');
  73  |     await expect(page).toHaveURL('/admin');
  74  |     
  75  |     // Wait for the stats API to load and the role to update to OWNER
  76  |     await expect(page.locator('text=🎬 CINEMA HQ')).toBeVisible({ timeout: 15000 });
  77  |     
  78  |     // Navigate to Locations tab
  79  |     await page.click('button:has-text("Locations & Staff")');
  80  |     await expect(page.locator('text=Locations & Staff Management')).toBeVisible();
  81  | 
  82  |     await expect(page.locator('input[placeholder="Add New Cinema Branch..."]')).not.toBeVisible();
  83  |     
  84  |     // 3. Create Cashier using the new Staff Management UI
  85  |     try {
  86  |       await page.waitForSelector('text=Staff Directory', { timeout: 10000 });
  87  |       await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
  88  |     } catch (e) {
  89  |       const html = await page.content();
  90  |       require('fs').writeFileSync('failed_page_content.html', html);
  91  |       throw e;
  92  |     }
  93  |     await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
  94  |     await page.fill('input[placeholder="Password"]', 'password123');
  95  |     await page.fill('input[placeholder="Email (for password reset)"]', `cashier_${cinemaId}@test.com`);
  96  |     
  97  |     await page.click('button:has-text("Create Staff Account")');
  98  |     await expect(page.locator(`text=cashier_${cinemaId}`).first()).toBeVisible();
  99  | 
  100 |     await ownerContext.close();
  101 |   });
  102 | 
  103 |   test('Customer Role Flow: Buy a Pass', async ({ browser }) => {
  104 |     test.skip(!cinemaId, 'Requires cinemaId from previous step');
  105 |     
  106 |     const userContext = await browser.newContext();
  107 |     const page = await userContext.newPage();
  108 | 
  109 |     // 1. User visits checkout link
  110 |     await page.goto(`/?cinemaId=${cinemaId}`);
  111 | 
  112 |     // 2. Fill checkout form
  113 |     const e2eEmail = `e2e_${Date.now()}@example.com`;
  114 |     await page.fill('input[name="name"]', 'E2E Customer');
  115 |     await page.fill('input[name="dob"]', '2000-01-01');
  116 |     await page.fill('input[name="phone"]', '9999999999');
  117 |     await page.fill('input[name="email"]', e2eEmail);
  118 |     await page.click('button:has-text("Continue")');
```