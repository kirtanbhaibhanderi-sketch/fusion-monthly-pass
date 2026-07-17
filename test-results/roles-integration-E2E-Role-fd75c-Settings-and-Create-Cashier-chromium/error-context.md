# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: roles\integration.spec.ts >> E2E Role-Based Functional Testing >> Owner Role Flow: Update Settings and Create Cashier
- Location: tests\roles\integration.spec.ts:56:7

# Error details

```
TimeoutError: page.fill: Timeout 5000ms exceeded.
Call log:
  - waiting for locator('input[placeholder="Username"]')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - heading "👑 Owner Portal" [level=1] [ref=e5]
        - generic [ref=e6]:
          - button "🧑‍💼 Open Cashier Mode" [ref=e7] [cursor=pointer]
          - button "Logout" [ref=e8] [cursor=pointer]
      - generic [ref=e9]:
        - heading "My Cinema Settings" [level=2] [ref=e10]
        - paragraph [ref=e11]: Customize your specific cinema's details and pass price.
        - generic [ref=e12]:
          - generic [ref=e13]:
            - generic [ref=e14]: Custom Pass Price
            - generic [ref=e15]:
              - combobox [ref=e16]:
                - option "INR (₹)" [selected]
                - option "USD ($)"
                - option "EUR (€)"
              - spinbutton [ref=e17]: "449"
          - generic [ref=e18]:
            - generic [ref=e19]: Cinema Name
            - textbox "Fusion Cinemas" [ref=e20]: E2E Cinema 1784295551485
          - generic [ref=e21]:
            - generic [ref=e22]: Cinema Address
            - textbox "bs. tandoor restarunt, nr, parul university, waghodia-vadodara road, vadodara" [ref=e23]
          - generic [ref=e24]:
            - generic [ref=e25]: Google Maps Location Link
            - textbox "https://maps.app.goo.gl/..." [ref=e26]
          - generic [ref=e27]:
            - generic [ref=e28]: Support Email Address
            - textbox "help@fusioncinemas.com" [ref=e29]
          - generic [ref=e30]:
            - generic [ref=e31]: Payment UPI ID (To receive payments)
            - textbox "yourname@bank" [ref=e32]
          - generic [ref=e33]:
            - generic [ref=e34]: Cinema WhatsApp Number (For Payment Screenshots)
            - textbox "+919876543210" [ref=e35]
          - button "Save Settings" [ref=e36] [cursor=pointer]
      - generic [ref=e37]:
        - heading "Staff Directory" [level=2] [ref=e38]
        - paragraph [ref=e39]: Create and manage Cashier logins for your cinema.
        - generic [ref=e40]:
          - generic [ref=e41]:
            - generic [ref=e42]: Cashier Username
            - textbox "cashier_name" [ref=e43]
          - generic [ref=e44]:
            - generic [ref=e45]: Password
            - textbox "••••••••" [ref=e46]
          - button "Create Cashier Account" [ref=e47] [cursor=pointer]
        - generic [ref=e48]: No cashiers created yet.
  - button "Open Next.js Dev Tools" [ref=e54] [cursor=pointer]:
    - img [ref=e55]
  - alert [ref=e58]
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
  18  |     await expect(page).toHaveURL('/admin');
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
  72  |     await expect(page.locator('input[placeholder="Add New Cinema Branch..."]')).not.toBeVisible();
  73  |     
  74  |     // 3. Create Cashier using the new Staff Management UI
  75  |     try {
  76  |       await page.waitForSelector('text="Staff Directory"', { timeout: 10000 });
> 77  |       await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
      |                  ^ TimeoutError: page.fill: Timeout 5000ms exceeded.
  78  |     } catch (e) {
  79  |       const html = await page.content();
  80  |       require('fs').writeFileSync('failed_page_content.html', html);
  81  |       throw e;
  82  |     }
  83  |     await page.fill('input[placeholder="Username"]', `cashier_${cinemaId}`);
  84  |     await page.fill('input[placeholder="Password"]', 'password123');
  85  |     await page.fill('input[placeholder="Email (for password reset)"]', `test@test.com`);
  86  |     
  87  |     await page.click('button:has-text("Create Staff Account")');
  88  |     await expect(page.locator(`text=cashier_${cinemaId}`).first()).toBeVisible();
  89  | 
  90  |     await ownerContext.close();
  91  |   });
  92  | 
  93  |   test('Customer Role Flow: Buy a Pass', async ({ browser }) => {
  94  |     test.skip(!cinemaId, 'Requires cinemaId from previous step');
  95  |     
  96  |     const userContext = await browser.newContext();
  97  |     const page = await userContext.newPage();
  98  | 
  99  |     // 1. User visits checkout link
  100 |     await page.goto(`/?cinemaId=${cinemaId}`);
  101 | 
  102 |     // 2. Fill checkout form
  103 |     const e2eEmail = `e2e_${Date.now()}@example.com`;
  104 |     await page.fill('input[name="name"]', 'E2E Customer');
  105 |     await page.fill('input[name="dob"]', '2000-01-01');
  106 |     await page.fill('input[name="phone"]', '9999999999');
  107 |     await page.fill('input[name="email"]', e2eEmail);
  108 |     await page.click('button:has-text("Continue")');
  109 | 
  110 |     // Wait for OTP screen
  111 |     await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
  112 |     await page.waitForTimeout(1000);
  113 | 
  114 |     const { PrismaClient } = require('@prisma/client');
  115 |     const prisma = new PrismaClient();
  116 |     const otpRecord = await prisma.otpVerification.findUnique({
  117 |       where: { email: e2eEmail }
  118 |     });
  119 | 
  120 |     await page.fill('input#otp', otpRecord!.otp);
  121 |     await page.click('button:has-text("Verify Code")');
  122 | 
  123 |     await expect(page.locator('text=Secure Checkout')).toBeVisible({ timeout: 10000 });
  124 | 
  125 |     // 3. Instead of interacting with Razorpay popup, we simulate a mock payment success
  126 |     const verifyRes = await page.request.post('/api/razorpay/verify', {
  127 |       data: {
  128 |         razorpay_payment_id: 'pay_mock_123',
  129 |         razorpay_order_id: 'order_mock_123',
  130 |         razorpay_signature: 'mock',
  131 |         passData: {
  132 |           name: 'E2E Customer',
  133 |           dob: '2000-01-01',
  134 |           phone: '9999999999',
  135 |           email: e2eEmail,
  136 |           cinemaId: cinemaId,
  137 |           pricePaid: 449
  138 |         }
  139 |       }
  140 |     });
  141 | 
  142 |     const verifyData = await verifyRes.json();
  143 |     expect(verifyData.success).toBe(true);
  144 |     passId = verifyData.pass.id;
  145 | 
  146 |     // 4. Go to Pass Dashboard
  147 |     await page.goto(`/p/${passId}`);
  148 |     await expect(page.locator('text=E2E Customer').first()).toBeVisible();
  149 |     
  150 |     // Check if the "4 / 4" remaining indicator exists (it might require a card flip, but it's in the DOM)
  151 |     await expect(page.locator('text=4 / 4')).toBeVisible();
  152 | 
  153 |     await userContext.close();
  154 |   });
  155 | 
  156 |   test('Cashier Role Flow: Approve Pass Usage', async ({ browser }) => {
  157 |     test.skip(!cinemaId || !passId, 'Requires previous steps');
  158 | 
  159 |     const cashierContext = await browser.newContext();
  160 |     const page = await cashierContext.newPage();
  161 | 
  162 |     // 1. Cashier Login
  163 |     await page.goto('/login');
  164 |     await page.fill('input[type="text"]', `cashier_${cinemaId}`);
  165 |     await page.fill('input[type="password"]', 'password123');
  166 |     await page.click('button[type="submit"]');
  167 | 
  168 |     await expect(page).toHaveURL('/cashier');
  169 | 
  170 |     // 2. Scan the Customer's Pass
  171 |     await page.goto(`/scan?id=${passId}`);
  172 |     
  173 |     // 3. Mark as Used
  174 |     await expect(page.locator('text=Pass Valid!')).toBeVisible();
  175 |     await page.fill('input[placeholder="e.g. Avengers: Endgame"]', 'Deadpool & Wolverine');
  176 |     await page.fill('input[type="time"]', '19:30');
  177 |     await page.click('button:has-text("Deduct 1 Use")');
```