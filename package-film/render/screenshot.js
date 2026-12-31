/**
 * Screenshot capture for Package Film
 * Captures top-view and perspective screenshots
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3000',
  outputDir: path.join(__dirname, '..', 'reference')
};

async function captureScreenshots() {
  console.log('📸 Capturing screenshots...\n');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--window-size=1200,900',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--enable-gpu-rasterization'
    ],
    defaultViewport: {
      width: 1200,
      height: 900,
      deviceScaleFactor: 1
    }
  });

  const page = await browser.newPage();

  console.log(`   Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0' });

  // Wait for Three.js to initialize
  await page.waitForFunction(() => window.app && window.app.renderer, {
    timeout: 10000
  });

  console.log('   Scene loaded\n');

  // 1. Perspective view (default)
  console.log('   Capturing perspective view...');
  await page.screenshot({
    path: path.join(CONFIG.outputDir, 'screenshot_perspective.png'),
    type: 'png'
  });

  // 2. Top view (matching floorplan orientation)
  console.log('   Capturing top view...');
  await page.evaluate(() => {
    if (window.app && window.app.camera) {
      // Position camera directly above, looking down
      window.app.camera.position.set(5.5, 15, 4.5);
      window.app.camera.up.set(0, 0, -1);
      window.app.camera.lookAt(5.5, 0, 4.5);
      window.app.controls.target.set(5.5, 0, 4.5);
      window.app.controls.update();
      window.app.renderer.render(window.app.scene, window.app.camera);
    }
  });

  // Wait for render
  await new Promise(r => setTimeout(r, 500));

  await page.screenshot({
    path: path.join(CONFIG.outputDir, 'screenshot_topview.png'),
    type: 'png'
  });

  // 3. Portrait view (720x1280) - like the final video
  console.log('   Capturing portrait view...');
  await page.setViewport({ width: 720, height: 1280 });

  await page.evaluate(() => {
    if (window.app) {
      window.app.camera.aspect = 720 / 1280;
      window.app.camera.updateProjectionMatrix();
      window.app.camera.position.set(5.5, 8, -2);
      window.app.camera.up.set(0, 1, 0);
      window.app.camera.lookAt(5.5, 0, 4.5);
      window.app.renderer.setSize(720, 1280);
      window.app.renderer.render(window.app.scene, window.app.camera);
    }
  });

  await new Promise(r => setTimeout(r, 500));

  await page.screenshot({
    path: path.join(CONFIG.outputDir, 'screenshot_portrait.png'),
    type: 'png'
  });

  await browser.close();

  console.log('\n   ✅ Screenshots saved to reference/');
  console.log('   - screenshot_perspective.png');
  console.log('   - screenshot_topview.png');
  console.log('   - screenshot_portrait.png\n');
}

captureScreenshots().catch(console.error);
