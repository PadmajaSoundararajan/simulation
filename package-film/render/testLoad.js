/**
 * Test page load and check for errors
 */

import puppeteer from 'puppeteer';

async function testLoad() {
  console.log('🧪 Testing page load...\n');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1200, height: 800 }
  });

  const page = await browser.newPage();

  // Collect console messages
  const logs = [];
  page.on('console', msg => {
    logs.push({ type: msg.type(), text: msg.text() });
  });

  page.on('pageerror', error => {
    logs.push({ type: 'error', text: error.message });
  });

  console.log('   Loading http://localhost:3001/');

  try {
    await page.goto('http://localhost:3001/', { waitUntil: 'networkidle0', timeout: 30000 });
    console.log('   Page loaded\n');

    // Wait a bit for JS to execute
    await new Promise(r => setTimeout(r, 2000));

    // Check if app exists
    const appExists = await page.evaluate(() => {
      return {
        appExists: !!window.app,
        hasTimeline: !!(window.app && window.app.timeline),
        hasScene: !!(window.app && window.app.scene),
        hasRenderer: !!(window.app && window.app.renderer)
      };
    });

    console.log('   App state:', appExists);
    console.log('\n   Console logs:');
    logs.forEach(log => {
      const prefix = log.type === 'error' ? '❌' : log.type === 'warning' ? '⚠️' : 'ℹ️';
      console.log(`   ${prefix} [${log.type}] ${log.text}`);
    });

  } catch (error) {
    console.error('   Error:', error.message);
  }

  await browser.close();
}

testLoad();
