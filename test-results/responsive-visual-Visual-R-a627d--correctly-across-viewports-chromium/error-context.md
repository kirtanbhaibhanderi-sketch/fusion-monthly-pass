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

  40912 pixels (ratio 0.04 of all image pixels) are different.

  Snapshot: home-page.png

Call log:
  - Expect "toHaveScreenshot(home-page.png)" with timeout 15000ms
    - verifying given screenshot expectation
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - 40912 pixels (ratio 0.04 of all image pixels) are different.
  - waiting 100ms before taking screenshot
  - taking page screenshot
    - disabled all CSS animations
  - waiting for fonts to load...
  - fonts loaded
  - captured a stable screenshot
  - 40912 pixels (ratio 0.04 of all image pixels) are different.

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - main [ref=e3]:
      - generic [ref=e5]:
        - img "Logo" [ref=e6]
        - heading "Fusion Cinemas" [level=2] [ref=e8]
      - generic [ref=e10]:
        - generic [ref=e11]:
          - heading "Unlimited Cinema. Premium Movie Experience." [level=1] [ref=e12]:
            - text: Unlimited Cinema.
            - text: Premium Movie Experience.
          - paragraph [ref=e13]: Experience the magic of the movies without limits. Secure your digital pass today and skip the ticket lines forever.
          - list [ref=e14]:
            - listitem [ref=e15]:
              - generic [ref=e16]: ✓
              - generic [ref=e17]: Watch up to 4 premium movies a month
            - listitem [ref=e18]:
              - generic [ref=e19]: ✓
              - generic [ref=e20]: Instant Digital QR Code access
            - listitem [ref=e21]:
              - generic [ref=e22]: ✓
              - generic [ref=e23]: Exclusive premiere invites
          - generic [ref=e24]:
            - paragraph [ref=e25]: Already have a pass?
            - link "Find My Digital Card" [ref=e26] [cursor=pointer]:
              - /url: /renewal
              - img [ref=e27]
              - text: Find My Digital Card
              - img [ref=e31]
        - generic [ref=e34]:
          - heading "Get Your Pass" [level=2] [ref=e35]
          - paragraph [ref=e36]: Create your account to continue
          - generic [ref=e37]:
            - generic [ref=e38]: Full Name
            - textbox "Full Name" [ref=e39]:
              - /placeholder: John Doe
          - generic [ref=e40]:
            - generic [ref=e41]: Date of Birth
            - textbox "Date of Birth" [ref=e42]
          - generic [ref=e43]:
            - generic [ref=e44]: Phone Number
            - textbox "Phone Number" [ref=e45]:
              - /placeholder: +1 234 567 8900
          - generic [ref=e46]:
            - generic [ref=e47]: Email Address
            - textbox "Email Address" [ref=e48]:
              - /placeholder: john@example.com
          - button "Continue" [ref=e49] [cursor=pointer]
      - generic [ref=e50]:
        - generic [ref=e51]:
          - link "Terms & Conditions" [ref=e52] [cursor=pointer]:
            - /url: /terms
          - link "Privacy Policy" [ref=e53] [cursor=pointer]:
            - /url: /privacy
          - link "Cancellation & Refund Policy" [ref=e54] [cursor=pointer]:
            - /url: /refund
          - link "Shipping & Delivery Policy" [ref=e55] [cursor=pointer]:
            - /url: /shipping
          - link "Contact Us" [ref=e56] [cursor=pointer]:
            - /url: /contact
        - paragraph [ref=e57]: © 2026 Fusion Cinemas. All rights reserved.
  - button "Open Next.js Dev Tools" [ref=e63] [cursor=pointer]:
    - img [ref=e64]
  - alert [ref=e67]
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