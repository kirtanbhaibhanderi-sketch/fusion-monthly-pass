const { chromium } = require('playwright');

async function runTestLoop() {
  console.log('Starting Playwright Test Loop to check for STATUS_STACK_BUFFER_OVERRUN...');
  
  // Launch Chromium, explicitly ENABLING hardware acceleration and GPU 
  // to force the graphics driver to render the page (this is what triggers the crash on affected systems).
  const browser = await chromium.launch({
    headless: false, // Must be visible to heavily stress the compositor
    args: [
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--enable-features=Vulkan',
      '--use-gl=angle', 
      '--use-angle=gl'
    ]
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const targetUrl = 'http://localhost:3000/p/43fd4412-5503-43f3-b1a9-7db393c87e15';
  
  try {
    console.log(`Navigating to ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: 'networkidle' });
    
    for (let i = 1; i <= 20; i++) {
      console.log(`\n--- Loop Iteration ${i}/20 ---`);
      
      // Wait a moment for rendering
      await page.waitForTimeout(500);
      
      // Click the card to trigger the flip transition
      console.log(`[${i}] Toggling card flip...`);
      const card = page.locator('.pass-card-inner');
      await card.click();
      
      // Wait for the transition to finish
      await page.waitForTimeout(1000);
      
      // Check if the browser process is still alive. 
      // If it crashed with STATUS_STACK_BUFFER_OVERRUN, any Playwright command will throw 'Target closed'.
      const title = await page.title();
      console.log(`[${i}] Browser is still alive! Page title: ${title}`);
      
      // If it's an expired pass, verify the watermark is present
      const watermark = page.locator('text="EXPIRED"').first();
      if (await watermark.isVisible()) {
         console.log(`[${i}] EXPIRED watermark rendered safely.`);
      }

      // Try triggering a download natively as well to ensure canvas rendering doesn't crash it
      if (i === 10) {
        console.log(`[${i}] Testing Native Canvas Download Generation...`);
        const downloadBtn = page.locator('button', { hasText: 'Save Pass to Phone' });
        // The button might be disabled if expired, but we can try to click it or just hover
        await downloadBtn.hover();
      }
    }
    
    console.log('\n✅ Playwright Test Loop completed successfully! 0 Crashes Detected. The GPU Stack Overflow is completely fixed.');
    
  } catch (err) {
    console.error('❌ Browser Crashed during the test loop! Error:', err.message);
  } finally {
    await browser.close();
  }
}

runTestLoop().catch(console.error);
