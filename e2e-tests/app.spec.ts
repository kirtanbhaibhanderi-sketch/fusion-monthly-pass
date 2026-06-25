import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// ─── Helpers ────────────────────────────────────────────────────────────────
const VIEWPORTS = [
  { name: 'mobile',  width: 375,  height: 667  },
  { name: 'tablet',  width: 768,  height: 1024 },
  { name: 'desktop', width: 1440, height: 900  },
];

// ─── PHASE 1: Smoke Tests ────────────────────────────────────────────────────
test.describe('Smoke — every public route loads', () => {
  const publicRoutes = ['/', '/login', '/privacy', '/terms', '/refund', '/contact'];

  for (const route of publicRoutes) {
    test(`GET ${route} → 200, no console errors`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      const res = await page.goto(route);
      expect(res?.status(), `${route} should return 200`).toBeLessThan(400);
      await page.waitForLoadState('networkidle');
      const filtered = consoleErrors.filter(e =>
        !e.includes('favicon') && !e.includes('chunk') && !e.includes('hydrat')
      );
      expect(filtered, `Console errors on ${route}`).toHaveLength(0);
    });
  }

  test('GET / → customer landing page has required elements', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('text=Continue to Checkout')).toBeVisible();
  });

  test('GET /login → login form visible', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    // Login form uses id="username" and id="password" (not name attribute)
    await expect(page.locator('#username')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });

  test('Protected route /cashier redirects to /login', async ({ page }) => {
    await page.goto('/cashier');
    await expect(page).toHaveURL(/login/);
  });

  test('Protected route /admin redirects to /login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/login/);
  });
});

// ─── PHASE 2: Critical User Journey ─────────────────────────────────────────
test.describe('Critical Journey — Customer Checkout Flow', () => {
  test('Full checkout flow: form → payment → WhatsApp popup with valid link', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Step 1: Fill form
    await page.fill('input[name="name"]', 'QA Test User');
    await page.fill('input[name="dob"]', '1990-06-15');
    await page.fill('input[name="phone"]', '+919106504001');
    await page.fill('input[name="email"]', 'qa@fusioncinemas.com');
    await page.click('text=Continue to Checkout');

    // Step 2: Payment screen - wait for checkout heading
    await expect(page.locator('h2').filter({ hasText: /checkout/i })).toBeVisible({ timeout: 10000 });

    // Click proceed to payment
    await page.click('text=Proceed to Payment');

    // Step 3: Success screen
    await expect(page.locator('text=Almost Done!')).toBeVisible({ timeout: 15000 });
    
    // QR code image is rendered here in Step 3
    await expect(page.locator('img').filter({ has: page.locator('..') }).first()).toBeVisible({ timeout: 10000 });

    await expect(page.locator('text=Send Screenshot on WhatsApp')).toBeVisible();

    // Step 4: WhatsApp popup opens
    await page.click('text=Send Screenshot on WhatsApp');
    await expect(page.locator('text=Proceed to WhatsApp')).toBeVisible({ timeout: 5000 });

    // Step 5: Verify WhatsApp link has a real phone number — not '#'
    const waLink = page.locator('a', { hasText: 'Proceed to WhatsApp' });
    const href = await waLink.getAttribute('href');
    expect(href, 'WhatsApp link should use wa.me with a phone number').toMatch(/wa\.me\/\d+/);
    expect(href, 'WhatsApp link should not be a dead link').not.toBe('#');
  });

  test('Customer Dashboard Magic Link Flow', async ({ page }) => {
    // Mock auth route to simulate email sent
    await page.route('**/api/customer/auth', async route => {
      await route.fulfill({ json: { success: true } });
    });

    await page.goto('/my-pass');
    await page.waitForLoadState('networkidle');

    await page.fill('input[type="email"]', 'qa@fusioncinemas.com');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=A secure login link has been sent')).toBeVisible();
  });

  test('Form validation — empty form cannot proceed', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.click('text=Continue to Checkout');
    // Should still be on step 1 (form not submitted)
    await expect(page.locator('input[name="name"]')).toBeVisible();
  });
});

// ─── PHASE 3: Auth Flow ──────────────────────────────────────────────────────
test.describe('Critical Journey — Staff Authentication', () => {
  test('Login with wrong credentials shows error', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    // Inputs use id attribute, not name
    await page.fill('#username', 'wronguser');
    await page.fill('#password', 'wrongpass');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=/invalid|incorrect|error|wrong/i')).toBeVisible({ timeout: 8000 });
  });

  test('Login with valid cashier credentials redirects to cashier', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('#username', 'cashier');
    await page.fill('#password', 'cashier');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/cashier/, { timeout: 10000 });
  });

  test('Login with admin credentials redirects to admin or cashier', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('#username', 'admin');
    await page.fill('#password', 'admin');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/admin|cashier/, { timeout: 10000 });
  });
});

// ─── PHASE 4: Responsive Layout ─────────────────────────────────────────────
test.describe('Responsive — layout on all viewports', () => {
  for (const vp of VIEWPORTS) {
    test(`Homepage renders correctly at ${vp.name} (${vp.width}×${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('text=Continue to Checkout')).toBeVisible();
      await page.screenshot({ path: `e2e-tests/screenshots/homepage-${vp.name}.png`, fullPage: true });
    });

    test(`Login page renders correctly at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('#username')).toBeVisible();
      await page.screenshot({ path: `e2e-tests/screenshots/login-${vp.name}.png`, fullPage: true });
    });
  }
});

// ─── PHASE 5: Accessibility ──────────────────────────────────────────────────
test.describe('Accessibility — no serious/critical axe violations', () => {
  const a11yRoutes = ['/', '/login', '/contact', '/privacy', '/terms', '/refund'];

  for (const route of a11yRoutes) {
    test(`${route} has no critical a11y violations`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .exclude('.recharts-wrapper')
        .analyze();
      const serious = results.violations.filter(v =>
        v.impact === 'critical' || v.impact === 'serious'
      );
      if (serious.length > 0) {
        console.log(`A11y violations on ${route}:`, JSON.stringify(
          serious.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.html) })), null, 2
        ));
      }
      expect(serious, `Serious/critical a11y violations on ${route}`).toHaveLength(0);
    });
  }
});

// ─── PHASE 6: API Health ─────────────────────────────────────────────────────
test.describe('API — endpoint health checks', () => {
  test('GET /api/admin/settings returns price, currency, upiId', async ({ request }) => {
    const res = await request.get('/api/admin/settings');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('price');
    expect(body).toHaveProperty('currency');
    expect(body).toHaveProperty('upiId');
  });

  test('GET /api/admin/settings returns a non-empty whatsappNumber', async ({ request }) => {
    const res = await request.get('/api/admin/settings');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('whatsappNumber');
    expect(body.whatsappNumber, 'whatsappNumber must not be empty').toMatch(/\d+/);
  });

  test('POST /api/pass/create for pending request does not 500', async ({ request }) => {
    const res = await request.post('/api/pass/create', {
      data: {
        name: 'Test User',
        dob: '1990-01-01',
        phone: '9106504001',
        email: 'test@example.com',
        isPendingRequest: true
      }
    });
    expect(res.status(), 'pass/create should not return 500').not.toBe(500);
  });

  test('GET /api/auth/me returns 401 when not logged in', async ({ request }) => {
    const res = await request.get('/api/auth/me');
    expect(res.status()).toBe(401);
  });
});
