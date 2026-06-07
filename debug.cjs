const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log(`[Browser Console] ${msg.type()}: ${msg.text()}`));
  page.on('pageerror', error => console.log(`[Browser Exception] ${error.message}`));
  
  console.log("Navigating to localhost:5173...");
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  
  // Wait to see if any dynamic errors happen
  await page.waitForTimeout(2000);
  
  console.log("Typing login...");
  // Check if login fields exist
  if (await page.$('input[type="text"]')) {
      await page.fill('input[type="text"]', 'admin');
      await page.fill('input[type="password"]', 'admin123');
      await page.click('button');
      await page.waitForTimeout(2000);
      console.log("Logged in.");
  } else {
      console.log("No login fields found.");
  }

  await browser.close();
})();
