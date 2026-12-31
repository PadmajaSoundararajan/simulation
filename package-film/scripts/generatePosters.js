/**
 * Generate poster images for each video
 * Captures frame at 2 seconds (after establishing shot starts)
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3003',
  width: 720,
  height: 1280,
  outputDir: path.join(__dirname, '..', 'public', 'videos', 'posters'),
  captureTime: 2 // Capture at 2 seconds
};

const FILMS = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 'full'];

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

async function generatePosters() {
  console.log('\nGenerating Poster Images\n');

  await ensureDir(CONFIG.outputDir);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      `--window-size=${CONFIG.width},${CONFIG.height}`,
      '--no-sandbox'
    ],
    defaultViewport: {
      width: CONFIG.width,
      height: CONFIG.height,
      deviceScaleFactor: 1
    }
  });

  const page = await browser.newPage();

  console.log(`Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });

  await page.waitForFunction(() => window.app && window.app.cameraDirector, {
    timeout: 15000
  });

  // Configure for portrait
  await page.evaluate((w, h) => {
    if (window.app) {
      window.app.renderer.setSize(w, h);
      window.app.camera.aspect = w / h;
      window.app.camera.updateProjectionMatrix();
    }
  }, CONFIG.width, CONFIG.height);

  console.log('Scene loaded\n');

  for (const filmId of FILMS) {
    const isFullFilm = filmId === 'full';
    const filmMode = isFullFilm ? 'full' : 'station';
    const stageId = isFullFilm ? 'S01' : filmId.toUpperCase();

    console.log(`  Capturing ${filmId}...`);

    // Set up the scene at capture time
    await page.evaluate((fId, fMode, t) => {
      if (window.app && window.app.cameraDirector) {
        window.app.cameraDirector.setFilmMode(fMode, fId);
        window.app.cameraDirector.configureForPortrait();

        // Initialize camera
        const THREE = window.THREE;
        const initialPos = window.app.cameraDirector.getParcelPositionForFilm(t);
        if (initialPos && THREE) {
          window.app.cameraDirector.setImmediate(
            new THREE.Vector3(initialPos.x + 3, initialPos.y + 2, initialPos.z + 3),
            initialPos
          );
        }

        // Update to capture time
        window.app.cameraDirector.update(t);

        // Update parcel position
        const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);

        // Update beacon
        if (window.app.parcelBeacon) {
          window.app.parcelBeacon.update(parcelPos, t, true);
        }

        // Update day/night (early in film = daytime)
        if (window.app.dayNightCycle) {
          window.app.dayNightCycle.update(0.1); // Morning light
        }

        // Render
        window.app.renderer.render(window.app.scene, window.app.camera);
      }
    }, stageId, filmMode, CONFIG.captureTime);

    // Capture
    const posterPath = path.join(CONFIG.outputDir, `${filmId}_poster.jpg`);
    await page.screenshot({
      path: posterPath,
      type: 'jpeg',
      quality: 85
    });

    console.log(`    Saved: ${filmId}_poster.jpg`);
  }

  await browser.close();
  console.log(`\nPosters saved to: ${CONFIG.outputDir}\n`);
}

generatePosters().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
