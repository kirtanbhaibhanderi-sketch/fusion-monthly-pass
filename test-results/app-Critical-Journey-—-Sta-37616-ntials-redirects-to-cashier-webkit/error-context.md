# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Critical Journey — Staff Authentication >> Login with valid cashier credentials redirects to cashier
- Location: e2e-tests\app.spec.ts:116:7

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /cashier/
Received string:  "http://localhost:3000/login"
Timeout: 10000ms

Call log:
  - Expect "toHaveURL" with timeout 10000ms
    22 × unexpected value "http://localhost:3000/login"

```

```yaml
- main:
  - heading "Staff Login" [level=2]
  - paragraph: Enter your credentials to continue
  - text: Username
  - textbox "Username":
    - /placeholder: admin or cashier
  - text: Password
  - textbox "Password":
    - /placeholder: ••••••••
  - button "Sign In"
- alert
```

# Test source

```ts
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
  95  |   test('Form validation — empty form cannot proceed', async ({ page }) => {
  96  |     await page.goto('/');
  97  |     await page.waitForLoadState('networkidle');
  98  |     await page.click('text=Continue to Checkout');
  99  |     // Should still be on step 1 (form not submitted)
  100 |     await expect(page.locator('input[name="name"]')).toBeVisible();
  101 |   });
  102 | });
  103 | 
  104 | // ─── PHASE 3: Auth Flow ──────────────────────────────────────────────────────
  105 | test.describe('Critical Journey — Staff Authentication', () => {
  106 |   test('Login with wrong credentials shows error', async ({ page }) => {
  107 |     await page.goto('/login');
  108 |     await page.waitForLoadState('networkidle');
  109 |     // Inputs use id attribute, not name
  110 |     await page.fill('#username', 'wronguser');
  111 |     await page.fill('#password', 'wrongpass');
  112 |     await page.click('button[type="submit"]');
  113 |     await expect(page.locator('text=/invalid|incorrect|error|wrong/i')).toBeVisible({ timeout: 8000 });
  114 |   });
  115 | 
  116 |   test('Login with valid cashier credentials redirects to cashier', async ({ page }) => {
  117 |     await page.goto('/login');
  118 |     await page.waitForLoadState('networkidle');
  119 |     await page.fill('#username', 'cashier');
  120 |     await page.fill('#password', 'cashier');
  121 |     await page.click('button[type="submit"]');
> 122 |     await expect(page).toHaveURL(/cashier/, { timeout: 10000 });
      |                        ^ Error: expect(page).toHaveURL(expected) failed
  123 |   });
  124 | 
  125 |   test('Login with admin credentials redirects to admin or cashier', async ({ page }) => {
  126 |     await page.goto('/login');
  127 |     await page.waitForLoadState('networkidle');
  128 |     await page.fill('#username', 'admin');
  129 |     await page.fill('#password', 'admin');
  130 |     await page.click('button[type="submit"]');
  131 |     await expect(page).toHaveURL(/admin|cashier/, { timeout: 10000 });
  132 |   });
  133 | });
  134 | 
  135 | // ─── PHASE 4: Responsive Layout ─────────────────────────────────────────────
  136 | test.describe('Responsive — layout on all viewports', () => {
  137 |   for (const vp of VIEWPORTS) {
  138 |     test(`Homepage renders correctly at ${vp.name} (${vp.width}×${vp.height})`, async ({ page }) => {
  139 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  140 |       await page.goto('/');
  141 |       await page.waitForLoadState('networkidle');
  142 |       await expect(page.locator('h1').first()).toBeVisible();
  143 |       await expect(page.locator('text=Continue to Checkout')).toBeVisible();
  144 |       await page.screenshot({ path: `e2e-tests/screenshots/homepage-${vp.name}.png`, fullPage: true });
  145 |     });
  146 | 
  147 |     test(`Login page renders correctly at ${vp.name}`, async ({ page }) => {
  148 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  149 |       await page.goto('/login');
  150 |       await page.waitForLoadState('networkidle');
  151 |       await expect(page.locator('#username')).toBeVisible();
  152 |       await page.screenshot({ path: `e2e-tests/screenshots/login-${vp.name}.png`, fullPage: true });
  153 |     });
  154 |   }
  155 | });
  156 | 
  157 | // ─── PHASE 5: Accessibility ──────────────────────────────────────────────────
  158 | test.describe('Accessibility — no serious/critical axe violations', () => {
  159 |   const a11yRoutes = ['/', '/login', '/contact', '/privacy', '/terms', '/refund'];
  160 | 
  161 |   for (const route of a11yRoutes) {
  162 |     test(`${route} has no critical a11y violations`, async ({ page }) => {
  163 |       await page.goto(route);
  164 |       await page.waitForLoadState('networkidle');
  165 |       const results = await new AxeBuilder({ page })
  166 |         .withTags(['wcag2a', 'wcag2aa'])
  167 |         .exclude('.recharts-wrapper')
  168 |         .analyze();
  169 |       const serious = results.violations.filter(v =>
  170 |         v.impact === 'critical' || v.impact === 'serious'
  171 |       );
  172 |       if (serious.length > 0) {
  173 |         console.log(`A11y violations on ${route}:`, JSON.stringify(
  174 |           serious.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.html) })), null, 2
  175 |         ));
  176 |       }
  177 |       expect(serious, `Serious/critical a11y violations on ${route}`).toHaveLength(0);
  178 |     });
  179 |   }
  180 | });
  181 | 
  182 | // ─── PHASE 6: API Health ─────────────────────────────────────────────────────
  183 | test.describe('API — endpoint health checks', () => {
  184 |   test('GET /api/admin/settings returns price, currency, upiId', async ({ request }) => {
  185 |     const res = await request.get('/api/admin/settings');
  186 |     expect(res.status()).toBe(200);
  187 |     const body = await res.json();
  188 |     expect(body).toHaveProperty('price');
  189 |     expect(body).toHaveProperty('currency');
  190 |     expect(body).toHaveProperty('upiId');
  191 |   });
  192 | 
  193 |   test('GET /api/admin/settings returns a non-empty whatsappNumber', async ({ request }) => {
  194 |     const res = await request.get('/api/admin/settings');
  195 |     expect(res.status()).toBe(200);
  196 |     const body = await res.json();
  197 |     expect(body).toHaveProperty('whatsappNumber');
  198 |     expect(body.whatsappNumber, 'whatsappNumber must not be empty').toMatch(/\d+/);
  199 |   });
  200 | 
  201 |   test('POST /api/pass/create for pending request does not 500', async ({ request }) => {
  202 |     const res = await request.post('/api/pass/create', {
  203 |       data: {
  204 |         name: 'Test User',
  205 |         dob: '1990-01-01',
  206 |         phone: '9106504001',
  207 |         email: 'test@example.com',
  208 |         isPendingRequest: true
  209 |       }
  210 |     });
  211 |     expect(res.status(), 'pass/create should not return 500').not.toBe(500);
  212 |   });
  213 | 
  214 |   test('GET /api/auth/me returns 401 when not logged in', async ({ request }) => {
  215 |     const res = await request.get('/api/auth/me');
  216 |     expect(res.status()).toBe(401);
  217 |   });
  218 | });
  219 | 
```