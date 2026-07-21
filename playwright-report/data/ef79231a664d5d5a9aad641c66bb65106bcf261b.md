# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: roles\debug.spec.ts >> debug add branch
- Location: tests\roles\debug.spec.ts:3:5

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
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test('debug add branch', async ({ page }) => {
  4  |   await page.goto('/login');
  5  |   await page.fill('input[type="text"]', 'admin');
  6  |   await page.fill('input[type="password"]', 'admin123');
  7  |   await page.click('button[type="submit"]');
> 8  |   await expect(page).toHaveURL('/admin');
     |                      ^ Error: expect(page).toHaveURL(expected) failed
  9  |   await page.click('button:has-text("Locations & Staff")');
  10 |   await page.fill('input[placeholder="Add New Cinema Branch..."]', 'Test1234');
  11 |   await page.click('button:has-text("Add Branch")');
  12 |   await page.waitForTimeout(2000); // Wait for API
  13 |   
  14 |   // Try to find the alert toast
  15 |   const alertCount = await page.locator('div:has-text("❌")').count();
  16 |   if (alertCount > 0) {
  17 |     const text = await page.locator('div:has-text("❌")').first().innerText();
  18 |     console.log('ALERT TEXT:', text);
  19 |   } else {
  20 |     console.log('NO ERROR ALERT FOUND. Success?');
  21 |   }
  22 | });
  23 | 
```