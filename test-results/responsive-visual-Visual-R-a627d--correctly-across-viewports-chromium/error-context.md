# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: responsive\visual.spec.ts >> Visual Regression >> Homepage renders correctly across viewports
- Location: tests\responsive\visual.spec.ts:4:7

# Error details

```
Error: expect(page).toHaveScreenshot(expected) failed

  671 pixels (ratio 0.01 of all image pixels) are different.

  Snapshot: home-page.png

Call log:
  - Expect "toHaveScreenshot(home-page.png)" with timeout 15000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 671 pixels (ratio 0.01 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 671 pixels (ratio 0.01 of all image pixels) are different.

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - main [ref=e3]:
      - generic [ref=e4]:
        - heading "Fusion Cinemas" [level=2] [ref=e6]
        - generic [ref=e7]: 📍 Valid at Fusion Cinemas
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
          - heading "Get Your Pass" [level=2] [ref=e25]
          - paragraph [ref=e26]: Create your account to continue
          - generic [ref=e27]:
            - generic [ref=e28]: Full Name
            - textbox "Full Name" [ref=e29]:
              - /placeholder: John Doe
          - generic [ref=e30]:
            - generic [ref=e31]: Date of Birth
            - textbox "Date of Birth" [ref=e32]
          - generic [ref=e33]:
            - generic [ref=e34]: Phone Number
            - textbox "Phone Number" [ref=e35]:
              - /placeholder: +1 234 567 8900
          - generic [ref=e36]:
            - generic [ref=e37]: Email Address
            - textbox "Email Address" [ref=e38]:
              - /placeholder: john@example.com
          - button "Continue" [ref=e39] [cursor=pointer]
      - generic [ref=e40]:
        - generic [ref=e41]:
          - link "Terms & Conditions" [ref=e42] [cursor=pointer]:
            - /url: /terms
          - link "Privacy Policy" [ref=e43] [cursor=pointer]:
            - /url: /privacy
          - link "Cancellation & Refund Policy" [ref=e44] [cursor=pointer]:
            - /url: /refund
          - link "Shipping & Delivery Policy" [ref=e45] [cursor=pointer]:
            - /url: /shipping
          - link "Contact Us" [ref=e46] [cursor=pointer]:
            - /url: /contact
        - paragraph [ref=e47]: © 2026 Fusion Cinemas. All rights reserved.
  - button "Open Next.js Dev Tools" [ref=e53] [cursor=pointer]:
    - img [ref=e54]
  - alert [ref=e57]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Visual Regression', () => {
  4  |   test('Homepage renders correctly across viewports', async ({ page }) => {
  5  |     await page.goto('/');
  6  |     
  7  |     // Wait for the animations to settle
  8  |     await page.waitForTimeout(2000);
  9  |     
  10 |     // Mask dynamic elements if any (like the date if it's rendered, but we don't have dynamic dates on home page right now)
> 11 |     await expect(page).toHaveScreenshot('home-page.png', { fullPage: true });
     |                        ^ Error: expect(page).toHaveScreenshot(expected) failed
  12 |   });
  13 | 
  14 |   test('Digital Pass renders correctly across viewports', async ({ page }) => {
  15 |     // For this, we would ideally mock a pass or use a known pass ID.
  16 |     // For now, we just skip it or leave it as a placeholder until we seed data.
  17 |   });
  18 | });
  19 | 
```