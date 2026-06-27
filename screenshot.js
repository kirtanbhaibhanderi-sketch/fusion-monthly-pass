const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Navigate to local dev server running on port 3001
  await page.goto('http://localhost:3001/p/5b6b4c37-422b-4915-9dc0-ecc72cdf4a75', { waitUntil: 'networkidle' });
  
  // Wait for the new CSS card to fully render
  await page.waitForTimeout(2000); 
  
  // Take front screenshot
  const frontPath = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\brain\\3ab81fd6-04c6-4514-a9ec-6026be60f9d6\\kirtan_css_pass.png';
  await page.screenshot({ path: frontPath, fullPage: true });
  console.log('Front screenshot saved to ' + frontPath);

  // Click the card to flip it
  await page.click('.pass-card-inner');
  
  // Wait for the CSS 3D transform animation to finish (0.8s)
  await page.waitForTimeout(1500);

  // Take back screenshot
  const backPath = 'C:\\Users\\Kirtan\\.gemini\\antigravity\\brain\\3ab81fd6-04c6-4514-a9ec-6026be60f9d6\\kirtan_css_pass_back.png';
  await page.screenshot({ path: backPath, fullPage: true });
  console.log('Back screenshot saved to ' + backPath);
  
  await browser.close();
}

main().catch(console.error);
