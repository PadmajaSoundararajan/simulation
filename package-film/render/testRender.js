/**
 * Quick test render of S01 to verify day/night cycle and overlay work
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3003',
  width: 360,
  height: 640,
  fps: 5,
  outputDir: path.join(__dirname, 'test_frames')
};

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

async function testRender() {
  console.log('\nTest Render - S01 (5 fps, 10 seconds)\n');

  await ensureDir(CONFIG.outputDir);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: {
      width: CONFIG.width,
      height: CONFIG.height
    }
  });

  const page = await browser.newPage();

  console.log(`Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });

  await page.waitForFunction(() => window.app && window.app.cameraDirector, {
    timeout: 15000
  });

  // Configure
  await page.evaluate((w, h) => {
    if (window.app) {
      window.app.renderer.setSize(w, h);
      window.app.camera.aspect = w / h;
      window.app.camera.updateProjectionMatrix();
    }
  }, CONFIG.width, CONFIG.height);

  console.log('Scene loaded\n');

  // Set up film mode
  await page.evaluate(() => {
    if (window.app && window.app.cameraDirector) {
      window.app.cameraDirector.setFilmMode('station', 'S01');
      window.app.cameraDirector.configureForPortrait();

      if (window.app.filmOverlay) {
        window.app.filmOverlay.setMode('station', 'S01');
      }

      const THREE = window.THREE;
      const initialPos = window.app.cameraDirector.getParcelPositionForFilm(0);
      if (initialPos && THREE) {
        window.app.cameraDirector.setImmediate(
          new THREE.Vector3(initialPos.x + 3, initialPos.y + 2, initialPos.z + 3),
          initialPos
        );
      }
    }
  });

  const totalDuration = 31;
  const testDuration = 10;
  const frameCount = testDuration * CONFIG.fps;

  console.log(`Capturing ${frameCount} frames...\n`);

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;

    await page.evaluate((t, duration) => {
      if (window.app && window.app.cameraDirector) {
        window.app.cameraDirector.update(t);

        const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);

        if (window.app.parcelBeacon) {
          const shotInfo = window.app.cameraDirector.getCurrentShotTypeInfo();
          window.app.parcelBeacon.update(parcelPos, t, shotInfo.isWide);
        }

        if (window.app.cutawayManager) {
          window.app.cutawayManager.update(parcelPos, window.app.camera, t);
        }

        // Day/night cycle
        if (window.app.dayNightCycle) {
          const normalizedTime = t / duration;
          const cycleState = window.app.dayNightCycle.update(normalizedTime);

          if (window.app.dynamicLights) {
            const intensity = cycleState.lightsOn ? window.app.dayNightCycle.getArtificialLightIntensity() : 0;
            window.app.dynamicLights.update(intensity, t);
          }
        }

        // Overlay
        if (window.app.filmOverlay) {
          window.app.filmOverlay.update(t, duration);
        }

        window.app.renderer.render(window.app.scene, window.app.camera);
      }
    }, filmTime, totalDuration);

    // Take screenshot
    const paddedFrame = String(frame).padStart(3, '0');
    const framePath = path.join(CONFIG.outputDir, `frame_${paddedFrame}.png`);
    await page.screenshot({ path: framePath, type: 'png' });

    if ((frame + 1) % 10 === 0 || frame === frameCount - 1) {
      console.log(`  Frame ${frame + 1}/${frameCount} (t=${filmTime.toFixed(1)}s)`);
    }
  }

  await browser.close();

  console.log(`\nTest frames saved to: ${CONFIG.outputDir}`);
  console.log('Check frames to verify day/night cycle and overlay work!\n');
}

testRender().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
