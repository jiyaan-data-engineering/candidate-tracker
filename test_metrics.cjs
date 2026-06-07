const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  
  const text = await page.evaluate(() => document.body.innerText);
  console.log("=== SCREEN TEXT ===");
  console.log(text.substring(0, 500));
  
  if (text.includes('Sign in')) {
    await page.fill('[placeholder="Enter username"]', 'admin');
    await page.fill('[placeholder="Enter password"]', 'admin123');
    await page.click('button:has-text("Sign In")');
    await page.waitForSelector('text="Analytics"', { timeout: 8000 });
  }
  
  console.log("=== Dashboard View ===");
  const dashText = await page.evaluate(() => document.body.innerText);
  console.log(dashText.substring(0, 800));
  
  // Click on Analytics in sidebar
  const analyticsBtn = await page.$('text="Analytics"');
  if (analyticsBtn) {
    await analyticsBtn.click();
    await page.waitForTimeout(1000);
    const analyticsText = await page.evaluate(() => document.body.innerText);
    console.log("=== Analytics View ===");
    console.log(analyticsText.indexOf('NaN') !== -1 ? 'WARNING: NaN found in Analytics' : 'SUCCESS: No NaN found in Analytics');
    const lines = analyticsText.split('\n');
    const bxt = lines.slice(Math.max(lines.findIndex(l => l.includes('Analytics')), 0)).slice(0, 30).join('\n');
    console.log(bxt);
  } else {
    console.log("Could not find Analytics button.");
  }
  
  await browser.close();
})();
