/**
 * Quick check for browser console errors
 */

import puppeteer from 'puppeteer';

async function checkErrors() {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 360, height: 640 }
  });

  const page = await browser.newPage();

  // Collect console messages
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', err => {
    errors.push(err.message);
  });

  console.log('Loading page...');
  try {
    await page.goto('http://localhost:3003', {
      waitUntil: 'networkidle0',
      timeout: 30000
    });
    console.log('Page loaded');

    // Wait a bit for JS to execute
    await new Promise(r => setTimeout(r, 2000));

    // Check if app exists
    const hasApp = await page.evaluate(() => {
      return !!window.app;
    });
    console.log(`window.app exists: ${hasApp}`);

    if (hasApp) {
      const hasDirector = await page.evaluate(() => {
        return !!window.app.cameraDirector;
      });
      console.log(`cameraDirector exists: ${hasDirector}`);

      const hasBeacon = await page.evaluate(() => {
        return !!window.app.parcelBeacon;
      });
      console.log(`parcelBeacon exists: ${hasBeacon}`);

      const hasCutaway = await page.evaluate(() => {
        return !!window.app.cutawayManager;
      });
      console.log(`cutawayManager exists: ${hasCutaway}`);
    }
  } catch (err) {
    console.log('Error:', err.message);
  }

  if (errors.length > 0) {
    console.log('\nConsole errors:');
    errors.forEach(e => console.log('  -', e));
  } else {
    console.log('\nNo console errors');
  }

  await browser.close();
}

checkErrors().catch(console.error);
