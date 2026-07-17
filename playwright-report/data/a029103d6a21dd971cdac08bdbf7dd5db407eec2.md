# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: roles\integration.spec.ts >> E2E Role-Based Functional Testing >> Cashier Role Flow: Approve Pass Usage
- Location: tests\roles\integration.spec.ts:166:7

# Error details

```
Error: page.goto: Navigation to "http://localhost:3000/p/a783b25c-b686-4d61-aef8-61768cd1758b" is interrupted by another navigation to "http://localhost:3000/cashier"
Call log:
  - navigating to "http://localhost:3000/p/a783b25c-b686-4d61-aef8-61768cd1758b", waiting until "load"

```

# Page snapshot

```yaml
- main [ref=e2]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - heading "🧑‍💼 Cashier Portal" [level=1] [ref=e5]
      - generic [ref=e6]:
        - button "📷 Scan VIP Card" [ref=e7] [cursor=pointer]
        - button "Logout" [ref=e8] [cursor=pointer]
    - generic [ref=e10]:
      - generic [ref=e11]:
        - heading "Customer Details" [level=2] [ref=e12]
        - generic [ref=e13]:
          - generic [ref=e14]:
            - generic [ref=e15]: Full Name
            - textbox [ref=e16]
          - generic [ref=e17]:
            - generic [ref=e18]: Date of Birth
            - textbox [ref=e19]
          - generic [ref=e20]:
            - generic [ref=e21]: Phone Number
            - textbox [ref=e22]
          - generic [ref=e23]:
            - generic [ref=e24]: Email Address
            - textbox [ref=e25]
      - generic [ref=e26]:
        - heading "Manual Generation" [level=2] [ref=e27]
        - paragraph [ref=e28]: Verify Soundbox payment, OR mark as Complimentary.
        - generic [ref=e29]:
          - generic [ref=e31] [cursor=pointer]: 💵 Verify Soundbox Payment
          - generic [ref=e33] [cursor=pointer]: 🎁 Mark as Complimentary
        - button "Generate Pass (Send OTP)" [ref=e34] [cursor=pointer]
```

# Test source

```ts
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
  136 |     const verifyRes = await page.request.post('/api/razorpay/verify', {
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
> 202 |     await page.goto(`/p/${passId}`);
      |                ^ Error: page.goto: Navigation to "http://localhost:3000/p/a783b25c-b686-4d61-aef8-61768cd1758b" is interrupted by another navigation to "http://localhost:3000/cashier"
  203 |     await expect(page.locator('text=3 / 4')).toBeVisible();
  204 | 
  205 |     await cashierContext.close();
  206 |   });
  207 | 
  208 | });
  209 | 
```