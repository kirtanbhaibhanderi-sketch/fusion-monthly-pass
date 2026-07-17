# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: roles\integration.spec.ts >> E2E Role-Based Functional Testing >> Customer Role Flow: Buy a Pass
- Location: tests\roles\integration.spec.ts:103:7

# Error details

```
TimeoutError: apiRequestContext.post: Timeout 5000ms exceeded.
Call log:
  - → POST http://localhost:3000/api/razorpay/verify
    - user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.7827.55 Safari/537.36
    - accept: */*
    - accept-encoding: gzip,deflate,br
    - content-type: application/json
    - content-length: 284
    - cookie: rzp_unified_session_id=TEbFQjbBIGCkpo

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - main [ref=e3]:
      - generic [ref=e5]:
        - img "Logo" [ref=e6]
        - heading "E2E Cinema 1784297814554" [level=2] [ref=e7]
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
          - heading "Secure Checkout" [level=2] [ref=e25]
          - paragraph [ref=e26]: Complete your purchase to get your VIP Pass
          - generic [ref=e27]: ₹449 / month
          - generic [ref=e28]:
            - generic [ref=e29]:
              - generic [ref=e30]: Plan
              - generic [ref=e31]: VIP Unlimited
            - generic [ref=e32]:
              - generic [ref=e33]: Valid At
              - generic [ref=e34]: E2E Cinema 1784297814554
            - generic [ref=e35]:
              - generic [ref=e36]: Total
              - generic [ref=e37]: ₹449
          - generic [ref=e38]:
            - button "Back" [ref=e39] [cursor=pointer]
            - button "Proceed to Payment" [ref=e40] [cursor=pointer]
      - generic [ref=e41]:
        - generic [ref=e42]:
          - link "Terms & Conditions" [ref=e43] [cursor=pointer]:
            - /url: /terms
          - link "Privacy Policy" [ref=e44] [cursor=pointer]:
            - /url: /privacy
          - link "Cancellation & Refund Policy" [ref=e45] [cursor=pointer]:
            - /url: /refund
          - link "Shipping & Delivery Policy" [ref=e46] [cursor=pointer]:
            - /url: /shipping
          - link "Contact Us" [ref=e47] [cursor=pointer]:
            - /url: /contact
        - paragraph [ref=e48]: © 2026 E2E Cinema 1784297814554. All rights reserved.
  - button "Open Next.js Dev Tools" [ref=e54] [cursor=pointer]:
    - img [ref=e55]
  - alert [ref=e58]
```

# Test source

```ts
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
  119 | 
  120 |     // Wait for OTP screen
  121 |     await expect(page.locator('h2:has-text("Verify Your Email")')).toBeVisible({ timeout: 10000 });
  122 |     await page.waitForTimeout(1000);
  123 | 
  124 |     const { PrismaClient } = require('@prisma/client');
  125 |     const prisma = new PrismaClient();
  126 |     const otpRecord = await prisma.otpVerification.findUnique({
  127 |       where: { email: e2eEmail }
  128 |     });
  129 | 
  130 |     await page.fill('input#otp', otpRecord!.otp);
  131 |     await page.click('button:has-text("Verify Code")');
  132 | 
  133 |     await expect(page.locator('text=Secure Checkout')).toBeVisible({ timeout: 10000 });
  134 | 
  135 |     // 3. Instead of interacting with Razorpay popup, we simulate a mock payment success
> 136 |     const verifyRes = await page.request.post('/api/razorpay/verify', {
      |                                          ^ TimeoutError: apiRequestContext.post: Timeout 5000ms exceeded.
  137 |       data: {
  138 |         razorpay_payment_id: 'pay_mock_123',
  139 |         razorpay_order_id: 'order_mock_123',
  140 |         razorpay_signature: 'mock',
  141 |         passData: {
  142 |           name: 'E2E Customer',
  143 |           dob: '2000-01-01',
  144 |           phone: '9999999999',
  145 |           email: e2eEmail,
  146 |           cinemaId: cinemaId,
  147 |           pricePaid: 449
  148 |         }
  149 |       }
  150 |     });
  151 | 
  152 |     const verifyData = await verifyRes.json();
  153 |     expect(verifyData.success).toBe(true);
  154 |     passId = verifyData.pass.id;
  155 | 
  156 |     // 4. Go to Pass Dashboard
  157 |     await page.goto(`/p/${passId}`);
  158 |     await expect(page.locator('text=E2E Customer').first()).toBeVisible();
  159 |     
  160 |     // Check if the "4 / 4" remaining indicator exists (it might require a card flip, but it's in the DOM)
  161 |     await expect(page.locator('text=4 / 4')).toBeVisible();
  162 | 
  163 |     await userContext.close();
  164 |   });
  165 | 
  166 |   test('Cashier Role Flow: Approve Pass Usage', async ({ browser }) => {
  167 |     test.skip(!cinemaId || !passId, 'Requires previous steps');
  168 | 
  169 |     const cashierContext = await browser.newContext();
  170 |     const page = await cashierContext.newPage();
  171 | 
  172 |     // 1. Cashier Login
  173 |     await page.goto('/login');
  174 |     await page.fill('input[type="text"]', `cashier_${cinemaId}`);
  175 |     await page.fill('input[type="password"]', 'password123');
  176 |     await page.click('button[type="submit"]');
  177 | 
  178 |     await expect(page).toHaveURL('/cashier');
  179 | 
  180 |     // 2. Scan the Customer's Pass
  181 |     await page.goto(`/scan?id=${passId}`);
  182 |     
  183 |     // 3. Mark as Used
  184 |     await expect(page.locator('text=Pass Valid!')).toBeVisible();
  185 |     const movieSelect = page.locator('select').first();
  186 |     if (await movieSelect.isVisible()) {
  187 |       // Just accept the default selected option or select the first one
  188 |       const options = await movieSelect.locator('option').allInnerTexts();
  189 |       if (options.length > 0) {
  190 |         await movieSelect.selectOption(options[0]);
  191 |       }
  192 |     } else {
  193 |       await page.fill('input[placeholder="e.g. Avengers: Endgame"]', 'Deadpool & Wolverine');
  194 |     }
  195 |     await page.fill('input[type="time"]', '19:30');
  196 |     await page.click('button:has-text("Deduct 1 Use")');
  197 | 
  198 |     // 4. Verify Success
  199 |     await expect(page.locator('text=Successfully Marked as Used!')).toBeVisible();
  200 |     
  201 |     // The pass should now have 3 uses left if we check it
  202 |     await page.goto(`/p/${passId}`);
  203 |     await expect(page.locator('text=3 / 4')).toBeVisible();
  204 | 
  205 |     await cashierContext.close();
  206 |   });
  207 | 
  208 | });
  209 | 
```