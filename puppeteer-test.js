const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('requestfailed', request => {
    console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText);
  });
  page.on('dialog', async dialog => {
    console.log('DIALOG OPENED:', dialog.message());
    await dialog.accept();
  });

  await page.goto('https://fusion-monthly-pass.vercel.app');

  // Fill out the form
  await page.type('input[name="name"]', 'Test User');
  await page.type('input[name="dob"]', '01-01-2000');
  await page.type('input[name="phone"]', '9876543210');
  await page.type('input[name="email"]', 'test@example.com');
  
  // Click continue to checkout
  const buttons = await page.$$('button');
  for (const btn of buttons) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text.includes('Continue to Checkout')) {
      await btn.click();
      break;
    }
  }

  // Wait for step 2 to render
  await new Promise(r => setTimeout(r, 2000));

  // Click Pay with Razorpay
  const buttons2 = await page.$$('button');
  for (const btn of buttons2) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text.includes('Pay with Razorpay')) {
      await btn.click();
      break;
    }
  }

  // Wait for Razorpay modal
  await new Promise(r => setTimeout(r, 10000));
  
  console.log('Test completed.');
  await browser.close();
})();
