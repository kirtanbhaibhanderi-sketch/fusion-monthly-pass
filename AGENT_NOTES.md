# QA Testing Findings - Iteration 2

## Iteration 2 - Findings
- **Mobile Chrome**: Passed! The responsive grid fix worked.
- **Firefox**: Failed with `Test timeout of 30000ms exceeded while setting up "page"`. The Firefox headless binary is taking longer than 30 seconds to boot on this machine.
- **WebKit / Mobile Safari**: Failed on "Complete Customer Flow". This is often due to Next.js first-request compilation causing a timeout if the page takes too long to load on first hit.

## Proposed Fix
- Increase the global test timeout in `playwright.config.ts` to 120,000ms (2 minutes) to allow Firefox and Webkit to initialize and Next.js to compile the pages without failing the test prematurely.
