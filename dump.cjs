const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  
  const text = await page.evaluate(() => document.body.innerText);
  const html = await page.evaluate(() => document.body.innerHTML);
  console.log("=== INNER TEXT ===");
  console.log(text);
  console.log("=== INNER HTML LENGTH ===");
  console.log(html.length);
  
  await browser.close();
})();
