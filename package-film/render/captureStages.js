/**
 * Capture 3 screenshots per stage (start, middle, end)
 * Total: 30 screenshots for S01-S10
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3001',
  outputDir: path.join(__dirname, '..', 'reference', 'stages'),
  width: 720,
  height: 1280
};

// Stage timing (must match Timeline.js)
const STAGE_CONFIG = {
  S01: { duration: 8, start: 0, name: 'Cargo jet lands' },
  S02: { duration: 6, start: 8, name: 'ULD unloaded, tug to dock' },
  S03: { duration: 5, start: 14, name: 'Dock unloading onto belt' },
  S04: { duration: 4, start: 19, name: 'QR/RFID scan' },
  S05: { duration: 5, start: 23, name: 'Sort to MAA lane' },
  S06: { duration: 4, start: 28, name: 'Truck loading' },
  S07: { duration: 6, start: 32, name: 'Truck to hub' },
  S08: { duration: 5, start: 38, name: 'Sorting 01' },
  S09: { duration: 6, start: 43, name: 'Van dispatch' },
  S10: { duration: 5, start: 49, name: 'Doorstep delivery' }
};

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

async function captureStageScreenshots() {
  console.log('📸 Capturing stage screenshots (3 per stage)...\n');

  await ensureDir(CONFIG.outputDir);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      `--window-size=${CONFIG.width},${CONFIG.height}`,
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--enable-gpu-rasterization'
    ],
    defaultViewport: {
      width: CONFIG.width,
      height: CONFIG.height,
      deviceScaleFactor: 1
    }
  });

  const page = await browser.newPage();

  console.log(`   Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0' });

  // Wait for Three.js and timeline to initialize
  await page.waitForFunction(() => window.app && window.app.timeline, {
    timeout: 15000
  });

  console.log('   Scene loaded\n');

  const results = [];

  for (const [stageId, config] of Object.entries(STAGE_CONFIG)) {
    console.log(`   ${stageId}: ${config.name}`);

    const times = [
      { label: 'start', t: config.start + 0.1 },
      { label: 'middle', t: config.start + config.duration / 2 },
      { label: 'end', t: config.start + config.duration - 0.1 }
    ];

    for (const { label, t } of times) {
      // Set timeline to this time
      await page.evaluate((time) => {
        window.app.setTime(time);
        window.app.renderer.render(window.app.scene, window.app.camera);
      }, t);

      // Small delay for render
      await new Promise(r => setTimeout(r, 100));

      const filename = `${stageId}_${label}.png`;
      const filepath = path.join(CONFIG.outputDir, filename);

      await page.screenshot({
        path: filepath,
        type: 'png'
      });

      results.push({ stageId, label, t, filename });
      process.stdout.write(`      ${label} (t=${t.toFixed(1)}s) `);
    }
    console.log('');
  }

  await browser.close();

  console.log(`\n   ✅ Captured ${results.length} screenshots`);
  console.log(`   Saved to: ${CONFIG.outputDir}\n`);

  // Also verify stage continuity
  console.log('   📊 Stage positions at boundaries:');
  await verifyPositions(results);

  return results;
}

async function verifyPositions(results) {
  // This would need the actual position data from the app
  // For now, just list the capture times
  const stages = Object.keys(STAGE_CONFIG);

  for (let i = 0; i < stages.length - 1; i++) {
    const current = stages[i];
    const next = stages[i + 1];
    const endTime = STAGE_CONFIG[current].start + STAGE_CONFIG[current].duration;
    const nextStartTime = STAGE_CONFIG[next].start;

    console.log(`   ${current} end (t=${endTime}s) → ${next} start (t=${nextStartTime}s)`);
  }
}

captureStageScreenshots().catch(console.error);
