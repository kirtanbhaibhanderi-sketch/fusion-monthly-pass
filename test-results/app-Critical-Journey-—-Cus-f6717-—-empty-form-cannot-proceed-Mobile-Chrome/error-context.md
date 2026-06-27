# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Critical Journey — Customer Checkout Flow >> Form validation — empty form cannot proceed
- Location: e2e-tests\app.spec.ts:110:7

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/
Call log:
  - navigating to "http://localhost:3000/", waiting until "load"

```

# Test source

```ts
  11  | // ─── PHASE 1: Smoke Tests ────────────────────────────────────────────────────
  12  | test.describe('Smoke — every public route loads', () => {
  13  |   const publicRoutes = ['/', '/login', '/privacy', '/terms', '/refund', '/contact'];
  14  | 
  15  |   for (const route of publicRoutes) {
  16  |     test(`GET ${route} → 200, no console errors`, async ({ page }) => {
  17  |       const consoleErrors: string[] = [];
  18  |       page.on('console', msg => {
  19  |         if (msg.type() === 'error') consoleErrors.push(msg.text());
  20  |       });
  21  |       const res = await page.goto(route);
  22  |       expect(res?.status(), `${route} should return 200`).toBeLessThan(400);
  23  |       await page.waitForLoadState('networkidle');
  24  |       const filtered = consoleErrors.filter(e =>
  25  |         !e.includes('favicon') && !e.includes('chunk') && !e.includes('hydrat')
  26  |       );
  27  |       expect(filtered, `Console errors on ${route}`).toHaveLength(0);
  28  |     });
  29  |   }
  30  | 
  31  |   test('GET / → customer landing page has required elements', async ({ page }) => {
  32  |     await page.goto('/');
  33  |     await page.waitForLoadState('networkidle');
  34  |     await expect(page.locator('h1').first()).toBeVisible();
  35  |     await expect(page.locator('text=Continue to Checkout')).toBeVisible();
  36  |   });
  37  | 
  38  |   test('GET /login → login form visible', async ({ page }) => {
  39  |     await page.goto('/login');
  40  |     await page.waitForLoadState('networkidle');
  41  |     // Login form uses id="username" and id="password" (not name attribute)
  42  |     await expect(page.locator('#username')).toBeVisible();
  43  |     await expect(page.locator('#password')).toBeVisible();
  44  |   });
  45  | 
  46  |   test('Protected route /cashier redirects to /login', async ({ page }) => {
  47  |     await page.goto('/cashier');
  48  |     await expect(page).toHaveURL(/login/);
  49  |   });
  50  | 
  51  |   test('Protected route /admin redirects to /login', async ({ page }) => {
  52  |     await page.goto('/admin');
  53  |     await expect(page).toHaveURL(/login/);
  54  |   });
  55  | });
  56  | 
  57  | // ─── PHASE 2: Critical User Journey ─────────────────────────────────────────
  58  | test.describe('Critical Journey — Customer Checkout Flow', () => {
  59  |   test('Full checkout flow: form → payment → WhatsApp popup with valid link', async ({ page }) => {
  60  |     await page.goto('/');
  61  |     await page.waitForLoadState('networkidle');
  62  | 
  63  |     // Step 1: Fill form
  64  |     await page.fill('input[name="name"]', 'QA Test User');
  65  |     await page.fill('input[name="dob"]', '1990-06-15');
  66  |     await page.fill('input[name="phone"]', '+919106504001');
  67  |     await page.fill('input[name="email"]', 'qa@fusioncinemas.com');
  68  |     await page.click('text=Continue to Checkout');
  69  | 
  70  |     // Step 2: Payment screen - wait for checkout heading
  71  |     await expect(page.locator('h2').filter({ hasText: /checkout/i })).toBeVisible({ timeout: 10000 });
  72  | 
  73  |     // Click proceed to payment
  74  |     await page.click('text=Proceed to Payment');
  75  | 
  76  |     // Step 3: Success screen
  77  |     await expect(page.locator('text=Almost Done!')).toBeVisible({ timeout: 15000 });
  78  |     
  79  |     // QR code image is rendered here in Step 3
  80  |     await expect(page.locator('img').filter({ has: page.locator('..') }).first()).toBeVisible({ timeout: 10000 });
  81  | 
  82  |     await expect(page.locator('text=Send Screenshot on WhatsApp')).toBeVisible();
  83  | 
  84  |     // Step 4: WhatsApp popup opens
  85  |     await page.click('text=Send Screenshot on WhatsApp');
  86  |     await expect(page.locator('text=Proceed to WhatsApp')).toBeVisible({ timeout: 5000 });
  87  | 
  88  |     // Step 5: Verify WhatsApp link has a real phone number — not '#'
  89  |     const waLink = page.locator('a', { hasText: 'Proceed to WhatsApp' });
  90  |     const href = await waLink.getAttribute('href');
  91  |     expect(href, 'WhatsApp link should use wa.me with a phone number').toMatch(/wa\.me\/\d+/);
  92  |     expect(href, 'WhatsApp link should not be a dead link').not.toBe('#');
  93  |   });
  94  | 
  95  |   test('Customer Dashboard Magic Link Flow', async ({ page }) => {
  96  |     // Mock auth route to simulate email sent
  97  |     await page.route('**/api/customer/auth', async route => {
  98  |       await route.fulfill({ json: { success: true } });
  99  |     });
  100 | 
  101 |     await page.goto('/my-pass');
  102 |     await page.waitForLoadState('networkidle');
  103 | 
  104 |     await page.fill('input[type="email"]', 'qa@fusioncinemas.com');
  105 |     await page.click('button[type="submit"]');
  106 | 
  107 |     await expect(page.locator('text=A secure login link has been sent')).toBeVisible();
  108 |   });
  109 | 
  110 |   test('Form validation — empty form cannot proceed', async ({ page }) => {
> 111 |     await page.goto('/');
      |                ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/
  112 |     await page.waitForLoadState('networkidle');
  113 |     await page.click('text=Continue to Checkout');
  114 |     // Should still be on step 1 (form not submitted)
  115 |     await expect(page.locator('input[name="name"]')).toBeVisible();
  116 |   });
  117 | });
  118 | 
  119 | // ─── PHASE 3: Auth Flow ──────────────────────────────────────────────────────
  120 | test.describe('Critical Journey — Staff Authentication', () => {
  121 |   test('Login with wrong credentials shows error', async ({ page }) => {
  122 |     await page.goto('/login');
  123 |     await page.waitForLoadState('networkidle');
  124 |     // Inputs use id attribute, not name
  125 |     await page.fill('#username', 'wronguser');
  126 |     await page.fill('#password', 'wrongpass');
  127 |     await page.click('button[type="submit"]');
  128 |     await expect(page.locator('text=/invalid|incorrect|error|wrong/i')).toBeVisible({ timeout: 8000 });
  129 |   });
  130 | 
  131 |   test('Login with valid cashier credentials redirects to cashier', async ({ page }) => {
  132 |     await page.goto('/login');
  133 |     await page.waitForLoadState('networkidle');
  134 |     await page.fill('#username', 'cashier');
  135 |     await page.fill('#password', 'cashier');
  136 |     await page.click('button[type="submit"]');
  137 |     await expect(page).toHaveURL(/cashier/, { timeout: 10000 });
  138 |   });
  139 | 
  140 |   test('Login with admin credentials redirects to admin or cashier', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     await page.waitForLoadState('networkidle');
  143 |     await page.fill('#username', 'admin');
  144 |     await page.fill('#password', 'admin');
  145 |     await page.click('button[type="submit"]');
  146 |     await expect(page).toHaveURL(/admin|cashier/, { timeout: 10000 });
  147 |   });
  148 | });
  149 | 
  150 | // ─── PHASE 4: Responsive Layout ─────────────────────────────────────────────
  151 | test.describe('Responsive — layout on all viewports', () => {
  152 |   for (const vp of VIEWPORTS) {
  153 |     test(`Homepage renders correctly at ${vp.name} (${vp.width}×${vp.height})`, async ({ page }) => {
  154 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  155 |       await page.goto('/');
  156 |       await page.waitForLoadState('networkidle');
  157 |       await expect(page.locator('h1').first()).toBeVisible();
  158 |       await expect(page.locator('text=Continue to Checkout')).toBeVisible();
  159 |       await page.screenshot({ path: `e2e-tests/screenshots/homepage-${vp.name}.png`, fullPage: true });
  160 |     });
  161 | 
  162 |     test(`Login page renders correctly at ${vp.name}`, async ({ page }) => {
  163 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  164 |       await page.goto('/login');
  165 |       await page.waitForLoadState('networkidle');
  166 |       await expect(page.locator('#username')).toBeVisible();
  167 |       await page.screenshot({ path: `e2e-tests/screenshots/login-${vp.name}.png`, fullPage: true });
  168 |     });
  169 |   }
  170 | });
  171 | 
  172 | // ─── PHASE 5: Accessibility ──────────────────────────────────────────────────
  173 | test.describe('Accessibility — no serious/critical axe violations', () => {
  174 |   const a11yRoutes = ['/', '/login', '/contact', '/privacy', '/terms', '/refund'];
  175 | 
  176 |   for (const route of a11yRoutes) {
  177 |     test(`${route} has no critical a11y violations`, async ({ page }) => {
  178 |       await page.goto(route);
  179 |       await page.waitForLoadState('networkidle');
  180 |       const results = await new AxeBuilder({ page })
  181 |         .withTags(['wcag2a', 'wcag2aa'])
  182 |         .exclude('.recharts-wrapper')
  183 |         .analyze();
  184 |       const serious = results.violations.filter(v =>
  185 |         v.impact === 'critical' || v.impact === 'serious'
  186 |       );
  187 |       if (serious.length > 0) {
  188 |         console.log(`A11y violations on ${route}:`, JSON.stringify(
  189 |           serious.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.html) })), null, 2
  190 |         ));
  191 |       }
  192 |       expect(serious, `Serious/critical a11y violations on ${route}`).toHaveLength(0);
  193 |     });
  194 |   }
  195 | });
  196 | 
  197 | // ─── PHASE 6: API Health ─────────────────────────────────────────────────────
  198 | test.describe('API — endpoint health checks', () => {
  199 |   test('GET /api/admin/settings returns price, currency, upiId', async ({ request }) => {
  200 |     const res = await request.get('/api/admin/settings');
  201 |     expect(res.status()).toBe(200);
  202 |     const body = await res.json();
  203 |     expect(body).toHaveProperty('price');
  204 |     expect(body).toHaveProperty('currency');
  205 |     expect(body).toHaveProperty('upiId');
  206 |   });
  207 | 
  208 |   test('GET /api/admin/settings returns a non-empty whatsappNumber', async ({ request }) => {
  209 |     const res = await request.get('/api/admin/settings');
  210 |     expect(res.status()).toBe(200);
  211 |     const body = await res.json();
```