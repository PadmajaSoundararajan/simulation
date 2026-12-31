/**
 * Visibility Test - Tests all 11 films for parcel visibility
 * Uses 10% margin rule: parcel must be within 90% of screen bounds
 *
 * Usage: node test/visibilityTest.js
 * Requires: Dev server running on localhost:3003
 */

import puppeteer from 'puppeteer';

const CONFIG = {
  serverUrl: process.env.SERVER_URL || 'http://localhost:3001',
  width: 360,
  height: 640,
  fps: 5, // Lower FPS for faster testing
  margin: 0.1 // 10% margin - parcel must be within 90% of screen
};

const FILMS = {
  S01: { duration: 31 },
  S02: { duration: 35 },
  S03: { duration: 35 },
  S04: { duration: 35 },
  S05: { duration: 35 },
  S06: { duration: 35 },
  S07: { duration: 35 },
  S08: { duration: 35 },
  S09: { duration: 35 },
  S10: { duration: 31 },
  FULL: { duration: 48 }
};

async function testFilmVisibility(page, filmId, filmConfig) {
  const totalDuration = filmConfig.duration;
  const frameCount = Math.ceil(totalDuration * CONFIG.fps);
  const isFullFilm = filmId === 'FULL';
  const filmMode = isFullFilm ? 'full' : 'station';

  // Set up film mode
  await page.evaluate((fMode, sId) => {
    if (window.app && window.app.cameraDirector) {
      window.app.cameraDirector.setFilmMode(fMode, sId);
      window.app.cameraDirector.configureForPortrait();

      const THREE = window.THREE;
      const initialPos = window.app.cameraDirector.getParcelPositionForFilm(0);
      if (initialPos && THREE) {
        window.app.cameraDirector.setImmediate(
          new THREE.Vector3(initialPos.x + 3, initialPos.y + 2, initialPos.z + 3),
          initialPos
        );
      }
    }
  }, filmMode, filmId);

  let badFrames = 0;
  const margin = CONFIG.margin;
  const bound = 1 - margin; // 0.9 for 10% margin

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;

    const result = await page.evaluate((t, boundLimit) => {
      if (!window.app || !window.app.cameraDirector) {
        return { visible: false, reason: 'no-app' };
      }

      const updateResult = window.app.cameraDirector.update(t);
      const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);

      if (!parcelPos) {
        return { visible: false, reason: 'no-parcel-pos' };
      }

      // Project parcel to screen space
      const projected = parcelPos.clone().project(window.app.camera);

      // Check if within bounds (with margin)
      const inFrame = Math.abs(projected.x) <= boundLimit &&
                      Math.abs(projected.y) <= boundLimit &&
                      projected.z > 0 && projected.z < 1;

      // For wide shots, also check beacon
      const isWide = updateResult && updateResult.isWideShot;
      let beaconVisible = false;

      if (isWide && window.app.parcelBeacon) {
        window.app.parcelBeacon.update(parcelPos, t, true);
        if (window.app.parcelBeacon.getVisible()) {
          const beaconPos = window.app.parcelBeacon.getPosition();
          const beaconProj = beaconPos.clone().project(window.app.camera);
          beaconVisible = Math.abs(beaconProj.x) <= boundLimit &&
                          Math.abs(beaconProj.y) <= boundLimit &&
                          beaconProj.z > 0 && beaconProj.z < 1;
        }
      }

      // Update cutaway
      if (window.app.cutawayManager) {
        window.app.cutawayManager.update(parcelPos, window.app.camera, t);
      }

      // Render
      window.app.renderer.render(window.app.scene, window.app.camera);

      // Pass if parcel in frame OR (wide shot AND beacon visible)
      const passes = inFrame || (isWide && beaconVisible);

      return {
        visible: passes,
        inFrame,
        isWide,
        beaconVisible,
        screenX: projected.x.toFixed(2),
        screenY: projected.y.toFixed(2)
      };
    }, filmTime, bound);

    if (!result.visible) {
      badFrames++;
    }
  }

  return {
    filmId,
    totalFrames: frameCount,
    badFrames,
    passed: badFrames === 0
  };
}

async function runVisibilityTests() {
  console.log('\n' + '='.repeat(60));
  console.log('  VISIBILITY TEST - 10% Margin Rule');
  console.log('  Parcel must be within 90% of screen bounds');
  console.log('='.repeat(60) + '\n');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    defaultViewport: { width: CONFIG.width, height: CONFIG.height }
  });

  const page = await browser.newPage();

  console.log(`Loading: ${CONFIG.serverUrl}`);

  try {
    await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });
  } catch (err) {
    console.error('\nERROR: Could not connect to dev server.');
    console.error('Make sure the server is running: npm run dev\n');
    await browser.close();
    process.exit(1);
  }

  await page.waitForFunction(() => window.app && window.app.cameraDirector, { timeout: 15000 });

  await page.evaluate((w, h) => {
    window.app.renderer.setSize(w, h);
    window.app.camera.aspect = w / h;
    window.app.camera.updateProjectionMatrix();
  }, CONFIG.width, CONFIG.height);

  console.log('Scene loaded\n');
  console.log('Film     | Frames | Bad | Status');
  console.log('-'.repeat(40));

  const results = [];
  let allPassed = true;

  for (const [filmId, filmConfig] of Object.entries(FILMS)) {
    const result = await testFilmVisibility(page, filmId, filmConfig);
    results.push(result);

    const status = result.passed ? 'PASS' : 'FAIL';
    const icon = result.passed ? '\u2705' : '\u274C';

    console.log(`${filmId.padEnd(8)} | ${String(result.totalFrames).padStart(6)} | ${String(result.badFrames).padStart(3)} | ${icon} ${status}`);

    if (!result.passed) allPassed = false;
  }

  await browser.close();

  console.log('-'.repeat(40));
  console.log('');

  if (allPassed) {
    console.log('\u2705 ALL FILMS PASSED - 100% parcel visibility\n');
  } else {
    console.log('\u274C SOME FILMS FAILED\n');
    const failed = results.filter(r => !r.passed);
    console.log('Failed films:');
    failed.forEach(r => {
      console.log(`  - ${r.filmId}: ${r.badFrames}/${r.totalFrames} bad frames`);
    });
    console.log('');
  }

  // Return results for programmatic use
  return { allPassed, results };
}

// Run tests
runVisibilityTests()
  .then(({ allPassed }) => {
    process.exit(allPassed ? 0 : 1);
  })
  .catch(err => {
    console.error('Test error:', err.message);
    process.exit(1);
  });
