/**
 * Analyze visibility issues by cause and shot type
 * Captures screenshots for each cause category
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3002',
  width: 360,
  height: 640,
  fps: 15,
  screenshotDir: path.join(__dirname, 'visibility_analysis'),
  margin: 0.10 // 10% margin from edge
};

// Film definitions
const FILMS = {
  S01: { duration: 31, hasRecap: false, hasPreview: true },
  S02: { duration: 35, hasRecap: true, hasPreview: true },
  S03: { duration: 35, hasRecap: true, hasPreview: true },
  S04: { duration: 35, hasRecap: true, hasPreview: true },
  S05: { duration: 35, hasRecap: true, hasPreview: true },
  S06: { duration: 35, hasRecap: true, hasPreview: true },
  S07: { duration: 35, hasRecap: true, hasPreview: true },
  S08: { duration: 35, hasRecap: true, hasPreview: true },
  S09: { duration: 35, hasRecap: true, hasPreview: true },
  S10: { duration: 31, hasRecap: true, hasPreview: false },
  FULL: { duration: 48, hasRecap: false, hasPreview: false }
};

// Visibility issue causes
const CAUSES = {
  OFF_SCREEN_LEFT: 'off-screen-left',
  OFF_SCREEN_RIGHT: 'off-screen-right',
  OFF_SCREEN_TOP: 'off-screen-top',
  OFF_SCREEN_BOTTOM: 'off-screen-bottom',
  BEHIND_CAMERA: 'behind-camera',
  TOO_SMALL: 'too-small',
  MARGIN_VIOLATION: 'margin-violation'
};

// Shot type timing
const SHOT_TIMING = {
  recap: { start: 0, end: 4/35 },        // 0-4s of 35s
  establishing: { start: 4/35, end: 7.24/35 },
  tracking: { start: 7.24/35, end: 18.85/35 },
  closeUp: { start: 18.85/35, end: 26.14/35 },
  pullBack: { start: 26.14/35, end: 31/35 },
  preview: { start: 31/35, end: 1 }
};

function getShotType(filmTime, filmConfig) {
  const { duration, hasRecap, hasPreview } = filmConfig;
  const normalizedT = filmTime / duration;

  const recapEnd = hasRecap ? 4 / duration : 0;
  const previewStart = hasPreview ? (duration - 4) / duration : 1;
  const mainDuration = previewStart - recapEnd;

  if (normalizedT < recapEnd) return 'recap';
  if (normalizedT >= previewStart && hasPreview) return 'preview';

  // Within main action
  const mainT = (normalizedT - recapEnd) / mainDuration;

  if (mainT < 0.12) return 'establishing';
  if (mainT < 0.55) return 'tracking';
  if (mainT < 0.82) return 'closeUp';
  return 'pullBack';
}

function classifyVisibilityIssue(visInfo, margin = 0.10) {
  const { screenX, screenY, depth, screenSize } = visInfo;

  // Behind camera
  if (depth < 0 || depth > 1) {
    return CAUSES.BEHIND_CAMERA;
  }

  // Off-screen checks (before margin)
  if (screenX < -1) return CAUSES.OFF_SCREEN_LEFT;
  if (screenX > 1) return CAUSES.OFF_SCREEN_RIGHT;
  if (screenY < -1) return CAUSES.OFF_SCREEN_BOTTOM;
  if (screenY > 1) return CAUSES.OFF_SCREEN_TOP;

  // Margin violation (within screen but too close to edge)
  const marginLimit = 1 - margin;
  if (Math.abs(screenX) > marginLimit || Math.abs(screenY) > marginLimit) {
    return CAUSES.MARGIN_VIOLATION;
  }

  // Too small (less than 1% of screen)
  if (screenSize && screenSize < 0.01) {
    return CAUSES.TOO_SMALL;
  }

  return null; // No issue
}

async function analyzeFilm(page, filmId, filmConfig) {
  const totalDuration = filmConfig.duration;
  const frameCount = Math.ceil(totalDuration * CONFIG.fps);
  const isFullFilm = filmId === 'FULL';
  const filmMode = isFullFilm ? 'full' : 'station';

  console.log(`\n   Analyzing ${filmId}: ${totalDuration}s (${frameCount} frames)`);

  // Set up cinematic mode
  await page.evaluate((fId, fMode) => {
    if (window.app && window.app.cameraDirector) {
      window.app.cameraDirector.setFilmMode(fMode, fId);
      window.app.cameraDirector.configureForPortrait();
    }
  }, filmId, filmMode);

  const issues = {
    byCause: {},
    byShotType: {},
    frames: []
  };

  // Initialize counters
  Object.values(CAUSES).forEach(cause => { issues.byCause[cause] = 0; });
  ['recap', 'establishing', 'tracking', 'closeUp', 'pullBack', 'preview'].forEach(shot => {
    issues.byShotType[shot] = 0;
  });

  const screenshotsTaken = new Set();

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;
    const shotType = getShotType(filmTime, filmConfig);

    // Get visibility info
    const result = await page.evaluate((t) => {
      if (window.app && window.app.cameraDirector) {
        window.app.cameraDirector.update(t);

        const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);
        window.app.camera.updateMatrixWorld();

        const projected = parcelPos.clone().project(window.app.camera);

        // Calculate apparent size (rough estimate based on distance)
        const distance = window.app.camera.position.distanceTo(parcelPos);
        const screenSize = 0.1 / Math.max(distance, 0.1); // Rough size estimate

        window.app.renderer.render(window.app.scene, window.app.camera);

        return {
          screenX: projected.x,
          screenY: projected.y,
          depth: projected.z,
          screenSize,
          parcelPos: { x: parcelPos.x, y: parcelPos.y, z: parcelPos.z }
        };
      }
      return null;
    }, filmTime);

    if (result) {
      const cause = classifyVisibilityIssue(result, CONFIG.margin);

      if (cause) {
        issues.byCause[cause]++;
        issues.byShotType[shotType]++;
        issues.frames.push({
          frame,
          time: filmTime,
          shotType,
          cause,
          screenX: result.screenX.toFixed(3),
          screenY: result.screenY.toFixed(3),
          depth: result.depth.toFixed(3)
        });

        // Capture screenshot for first occurrence of each cause
        const key = `${filmId}_${cause}`;
        if (!screenshotsTaken.has(key)) {
          screenshotsTaken.add(key);
          const filename = `${filmId}_${cause}_frame${frame}.png`;
          await page.screenshot({
            path: path.join(CONFIG.screenshotDir, filename),
            type: 'png'
          });
          console.log(`      Screenshot: ${filename}`);
        }
      }
    }

    // Progress
    if ((frame + 1) % Math.ceil(frameCount / 5) === 0) {
      process.stdout.write(`\r      Progress: ${Math.round((frame + 1) / frameCount * 100)}%`);
    }
  }

  console.log('');

  return issues;
}

async function runAnalysis() {
  console.log('\n📊 Visibility Analysis\n');
  console.log(`   Margin requirement: ${CONFIG.margin * 100}%`);

  await fs.mkdir(CONFIG.screenshotDir, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: CONFIG.width, height: CONFIG.height }
  });

  const page = await browser.newPage();

  console.log(`\n   Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForFunction(() => window.app && window.app.cameraDirector, { timeout: 15000 });

  await page.evaluate((w, h) => {
    if (window.app) {
      window.app.renderer.setSize(w, h);
      window.app.camera.aspect = w / h;
      window.app.camera.updateProjectionMatrix();
    }
  }, CONFIG.width, CONFIG.height);

  console.log('   Scene loaded');

  const allResults = {};

  for (const [filmId, filmConfig] of Object.entries(FILMS)) {
    allResults[filmId] = await analyzeFilm(page, filmId, filmConfig);
  }

  await browser.close();

  // Print summary report
  console.log('\n' + '═'.repeat(60));
  console.log('\n📋 VISIBILITY REPORT\n');

  // By Film
  console.log('BY FILM:');
  console.log('─'.repeat(60));
  let totalIssues = 0;

  for (const [filmId, results] of Object.entries(allResults)) {
    const total = results.frames.length;
    totalIssues += total;
    if (total > 0) {
      console.log(`\n${filmId}: ${total} issues`);

      // By cause
      const causeCounts = Object.entries(results.byCause)
        .filter(([_, count]) => count > 0)
        .map(([cause, count]) => `${cause}: ${count}`)
        .join(', ');
      console.log(`   Causes: ${causeCounts}`);

      // By shot type
      const shotCounts = Object.entries(results.byShotType)
        .filter(([_, count]) => count > 0)
        .map(([shot, count]) => `${shot}: ${count}`)
        .join(', ');
      console.log(`   Shots: ${shotCounts}`);
    } else {
      console.log(`\n${filmId}: ✅ No issues`);
    }
  }

  // Summary by cause
  console.log('\n' + '─'.repeat(60));
  console.log('\nSUMMARY BY CAUSE:');
  const causeTotals = {};
  Object.values(CAUSES).forEach(cause => { causeTotals[cause] = 0; });

  for (const results of Object.values(allResults)) {
    for (const [cause, count] of Object.entries(results.byCause)) {
      causeTotals[cause] += count;
    }
  }

  for (const [cause, count] of Object.entries(causeTotals)) {
    if (count > 0) {
      console.log(`   ${cause}: ${count} frames`);
    }
  }

  // Summary by shot type
  console.log('\nSUMMARY BY SHOT TYPE:');
  const shotTotals = {};
  ['recap', 'establishing', 'tracking', 'closeUp', 'pullBack', 'preview'].forEach(shot => {
    shotTotals[shot] = 0;
  });

  for (const results of Object.values(allResults)) {
    for (const [shot, count] of Object.entries(results.byShotType)) {
      shotTotals[shot] += count;
    }
  }

  for (const [shot, count] of Object.entries(shotTotals)) {
    if (count > 0) {
      console.log(`   ${shot}: ${count} frames`);
    }
  }

  console.log('\n' + '═'.repeat(60));
  console.log(`\nTOTAL ISSUES: ${totalIssues} frames`);
  console.log(`Screenshots saved to: ${CONFIG.screenshotDir}\n`);

  // Save detailed JSON report
  const reportPath = path.join(CONFIG.screenshotDir, 'visibility_report.json');
  await fs.writeFile(reportPath, JSON.stringify(allResults, null, 2));
  console.log(`Detailed report: ${reportPath}\n`);

  return allResults;
}

runAnalysis().catch(console.error);
