/**
 * Render all 11 films (S01-S10 + FULL) as low-res drafts
 * Uses CameraDirector for cinematic shots
 * Integrates duration and visibility tests
 */

import puppeteer from 'puppeteer';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Low-res draft config
const CONFIG = {
  serverUrl: 'http://localhost:3003',
  width: 360,
  height: 640,
  fps: 15,
  framesDir: path.join(__dirname, 'frames'),
  outputDir: path.join(__dirname, '..', 'public', 'videos', 'drafts'),
  crf: 28
};

// Film definitions based on new timing
// FULL: 48s total
// Stations: 35s each (4s recap + 27s main + 4s preview), except S01 (31s) and S10 (31s)
const FILMS = {
  S01: { duration: 31, hasRecap: false, hasPreview: true },   // 27s main + 4s preview
  S02: { duration: 35, hasRecap: true, hasPreview: true },
  S03: { duration: 35, hasRecap: true, hasPreview: true },
  S04: { duration: 35, hasRecap: true, hasPreview: true },
  S05: { duration: 35, hasRecap: true, hasPreview: true },
  S06: { duration: 35, hasRecap: true, hasPreview: true },
  S07: { duration: 35, hasRecap: true, hasPreview: true },
  S08: { duration: 35, hasRecap: true, hasPreview: true },
  S09: { duration: 35, hasRecap: true, hasPreview: true },
  S10: { duration: 31, hasRecap: true, hasPreview: false },   // 4s recap + 27s main
  FULL: { duration: 48, hasRecap: false, hasPreview: false }
};

// Duration limits for validation
const DURATION_LIMITS = {
  FULL: { min: 45, max: 50 },
  STATION: { min: 30, max: 50 }
};

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

async function clearFrames() {
  const files = await fs.readdir(CONFIG.framesDir).catch(() => []);
  for (const file of files) {
    if (file.endsWith('.png')) {
      await fs.unlink(path.join(CONFIG.framesDir, file));
    }
  }
}

async function encodeVideo(filmId, frameCount) {
  const outputPath = path.join(CONFIG.outputDir, `${filmId.toLowerCase()}_draft.mp4`);
  const inputPattern = path.join(CONFIG.framesDir, 'frame_%05d.png');

  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-framerate', String(CONFIG.fps),
      '-i', inputPattern,
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', String(CONFIG.crf),
      '-pix_fmt', 'yuv420p',
      '-vf', `scale=${CONFIG.width}:${CONFIG.height}`,
      '-movflags', '+faststart',
      outputPath
    ];

    const ffmpeg = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    let stderr = '';
    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg failed: ${stderr.slice(-200)}`));
      }
    });

    ffmpeg.on('error', (err) => {
      reject(new Error(`FFmpeg not found: ${err.message}`));
    });
  });
}

async function verifyVideo(videoPath) {
  return new Promise((resolve) => {
    const ffprobe = spawn('ffprobe', [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      videoPath
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    let stdout = '';
    ffprobe.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    ffprobe.on('close', (code) => {
      if (code === 0) {
        try {
          const info = JSON.parse(stdout);
          const duration = parseFloat(info.format?.duration || 0);
          resolve({ valid: duration > 0, duration });
        } catch {
          resolve({ valid: false, duration: 0 });
        }
      } else {
        resolve({ valid: false, duration: 0 });
      }
    });

    ffprobe.on('error', () => {
      resolve({ valid: false, duration: 0 });
    });
  });
}

async function captureFilm(page, filmId, filmConfig) {
  const totalDuration = filmConfig.duration;
  const frameCount = Math.ceil(totalDuration * CONFIG.fps);
  const isFullFilm = filmId === 'FULL';
  const filmMode = isFullFilm ? 'full' : 'station';

  console.log(`\n   \u{1F3AC}  ${filmId}: ${totalDuration}s (${frameCount} frames)`);

  await clearFrames();

  // Set up cinematic mode
  await page.evaluate((fId, fMode, duration) => {
    if (window.app && window.app.cameraDirector) {
      window.app.cameraDirector.setFilmMode(fMode, fId);
      window.app.cameraDirector.configureForPortrait();

      // Set film overlay mode
      if (window.app.filmOverlay) {
        window.app.filmOverlay.setMode(fMode, fId);
      }

      // Initialize camera position using the global THREE from the page
      const THREE = window.THREE;
      const initialPos = window.app.cameraDirector.getParcelPositionForFilm(0);
      if (initialPos && THREE) {
        window.app.cameraDirector.setImmediate(
          new THREE.Vector3(initialPos.x + 3, initialPos.y + 2, initialPos.z + 3),
          initialPos
        );
      }

      // Initialize day/night cycle to start
      if (window.app.dayNightCycle) {
        window.app.dayNightCycle.update(0);
      }
    }
  }, filmId, filmMode, totalDuration);

  const visibilityIssues = [];

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;

    // Update camera, scene, day/night cycle, and overlay
    const result = await page.evaluate((t, duration) => {
      if (window.app && window.app.cameraDirector) {
        // Update camera (returns shot info)
        const updateResult = window.app.cameraDirector.update(t);

        // Get parcel position and visibility
        const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);
        const visInfo = window.app.cameraDirector.getVisibilityInfo(parcelPos);

        // Update beacon for wide shots
        const isWide = updateResult && updateResult.isWideShot;
        if (window.app.parcelBeacon) {
          window.app.parcelBeacon.update(parcelPos, t, isWide);
        }

        // Update cutaway transparency
        if (window.app.cutawayManager) {
          window.app.cutawayManager.update(parcelPos, window.app.camera, t);
        }

        // Update day/night cycle
        if (window.app.dayNightCycle) {
          const normalizedTime = t / duration;
          const cycleState = window.app.dayNightCycle.update(normalizedTime);

          // Update dynamic lights
          if (window.app.dynamicLights) {
            const lightIntensity = cycleState.lightsOn ? window.app.dayNightCycle.getArtificialLightIntensity() : 0;
            window.app.dynamicLights.update(lightIntensity, t);
          }
        }

        // Update film overlay
        if (window.app.filmOverlay) {
          window.app.filmOverlay.update(t, duration);
        }

        // For wide shots, check beacon visibility too
        let beaconVisible = true;
        if (isWide && window.app.parcelBeacon && window.app.parcelBeacon.getVisible()) {
          const beaconPos = window.app.parcelBeacon.getPosition();
          const beaconProj = beaconPos.clone().project(window.app.camera);
          beaconVisible = Math.abs(beaconProj.x) <= 0.9 &&
                          Math.abs(beaconProj.y) <= 0.9 &&
                          beaconProj.z > 0 && beaconProj.z < 1;
        }

        // Render 3D scene
        window.app.renderer.render(window.app.scene, window.app.camera);

        // Get overlay as data URL for compositing
        let overlayData = null;
        if (window.app.filmOverlay && window.app.filmOverlay.getCanvas()) {
          overlayData = window.app.filmOverlay.toDataURL();
        }

        return {
          visibility: visInfo,
          time: t,
          isWideShot: isWide,
          beaconVisible,
          overlayData
        };
      }
      return { visibility: null, time: t };
    }, filmTime, totalDuration);

    // Track visibility issues
    // For wide shots: parcel OR beacon must be visible
    // For tracking/closeUp: parcel itself must be visible
    if (result.visibility) {
      const parcelInFrame = result.visibility.inFrame;
      const isWide = result.isWideShot;
      const beaconOk = result.beaconVisible;

      // Visibility passes if:
      // - Wide shot: parcel OR beacon visible
      // - Non-wide shot: parcel visible
      const passes = isWide ? (parcelInFrame || beaconOk) : parcelInFrame;

      if (!passes) {
        visibilityIssues.push({
          frame,
          time: filmTime,
          screenX: result.visibility.screenX,
          screenY: result.visibility.screenY,
          isWide,
          beaconVisible: beaconOk
        });
      }
    }

    // Capture frame with overlay composited
    const paddedFrame = String(frame).padStart(5, '0');
    const framePath = path.join(CONFIG.framesDir, `frame_${paddedFrame}.png`);

    // Take screenshot of 3D scene
    const sceneBuffer = await page.screenshot({ type: 'png' });

    // If overlay data exists, composite it
    if (result.overlayData) {
      // Composite in browser since we have canvas support
      const composited = await page.evaluate(async (sceneDataUrl, overlayDataUrl, w, h) => {
        return new Promise((resolve) => {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');

          const sceneImg = new Image();
          sceneImg.onload = () => {
            // Draw scene
            ctx.drawImage(sceneImg, 0, 0, w, h);

            // Draw overlay on top
            const overlayImg = new Image();
            overlayImg.onload = () => {
              ctx.drawImage(overlayImg, 0, 0, w, h);
              resolve(canvas.toDataURL('image/png'));
            };
            overlayImg.onerror = () => resolve(null);
            overlayImg.src = overlayDataUrl;
          };
          sceneImg.onerror = () => resolve(null);
          sceneImg.src = sceneDataUrl;
        });
      }, `data:image/png;base64,${sceneBuffer.toString('base64')}`, result.overlayData, CONFIG.width, CONFIG.height);

      if (composited) {
        // Write composited frame
        const base64Data = composited.replace(/^data:image\/png;base64,/, '');
        await fs.writeFile(framePath, Buffer.from(base64Data, 'base64'));
      } else {
        // Fallback to scene only
        await fs.writeFile(framePath, sceneBuffer);
      }
    } else {
      // No overlay, just save scene
      await fs.writeFile(framePath, sceneBuffer);
    }

    // Progress
    if ((frame + 1) % Math.ceil(frameCount / 10) === 0 || frame === frameCount - 1) {
      const progress = ((frame + 1) / frameCount * 100).toFixed(0);
      process.stdout.write(`\r      Capturing: ${progress}%`);
    }
  }

  console.log('');

  // Report visibility
  if (visibilityIssues.length > 0) {
    console.log(`      \u26A0\uFE0F  ${visibilityIssues.length} frames with parcel visibility issues`);
  } else {
    console.log(`      \u2705 Parcel visible in all frames`);
  }

  return { frameCount, visibilityIssues };
}

function runDurationTests() {
  console.log('\n' + '\u2501'.repeat(50));
  console.log('\n\u{1F4CF} Duration Tests (Before Render)\n');

  let allPassed = true;

  for (const [filmId, config] of Object.entries(FILMS)) {
    const limits = filmId === 'FULL' ? DURATION_LIMITS.FULL : DURATION_LIMITS.STATION;
    const passed = config.duration >= limits.min && config.duration <= limits.max;

    const status = passed ? 'PASS' : 'FAIL';
    const icon = passed ? '\u2705' : '\u274C';

    console.log(`   ${icon} ${filmId}: ${config.duration}s (expected: ${limits.min}-${limits.max}s) [${status}]`);

    if (!passed) allPassed = false;
  }

  console.log('');
  return allPassed;
}

function runVisibilityTests(visibilityResults) {
  console.log('\n\u{1F4F7} Visibility Tests (After Render)\n');

  let allPassed = true;
  const MAX_ISSUES = 0;

  for (const [filmId, issues] of Object.entries(visibilityResults)) {
    const passed = issues <= MAX_ISSUES;
    const status = passed ? 'PASS' : 'FAIL';
    const icon = passed ? '\u2705' : '\u274C';

    console.log(`   ${icon} ${filmId}: ${issues} visibility issues (max: ${MAX_ISSUES}) [${status}]`);

    if (!passed) allPassed = false;
  }

  console.log('');
  return allPassed;
}

async function renderAllFilms() {
  console.log('\n\u{1F3AC} Rendering Draft Films (Low Resolution)\n');
  console.log(`   Resolution: ${CONFIG.width}x${CONFIG.height}`);
  console.log(`   FPS: ${CONFIG.fps}`);
  console.log(`   Output: ${CONFIG.outputDir}\n`);

  // Run duration tests first
  const durationsPassed = runDurationTests();
  if (!durationsPassed) {
    console.log('\u274C Duration tests failed! Aborting render.\n');
    process.exit(1);
  }

  await ensureDir(CONFIG.framesDir);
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
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });

  // Wait for app and camera director
  await page.waitForFunction(() => window.app && window.app.cameraDirector, {
    timeout: 15000
  });

  // Configure for portrait rendering
  await page.evaluate((w, h) => {
    if (window.app) {
      window.app.renderer.setSize(w, h);
      window.app.camera.aspect = w / h;
      window.app.camera.updateProjectionMatrix();
    }
  }, CONFIG.width, CONFIG.height);

  console.log('   Scene loaded');

  const results = [];
  const visibilityResults = {};
  const filmIds = Object.keys(FILMS);

  for (const filmId of filmIds) {
    const filmConfig = FILMS[filmId];

    try {
      // Capture frames
      const captureResult = await captureFilm(page, filmId, filmConfig);
      visibilityResults[filmId] = captureResult.visibilityIssues.length;

      // Encode video
      console.log(`      Encoding...`);
      const videoPath = await encodeVideo(filmId, captureResult.frameCount);

      // Verify video plays
      const verification = await verifyVideo(videoPath);
      if (!verification.valid) {
        throw new Error('Video verification failed');
      }

      const stats = await fs.stat(videoPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      console.log(`      \u2705 ${path.basename(videoPath)} (${sizeMB} MB, ${verification.duration.toFixed(1)}s)`);

      results.push({
        filmId,
        success: true,
        videoPath,
        sizeMB: parseFloat(sizeMB),
        actualDuration: verification.duration,
        visibilityIssues: captureResult.visibilityIssues.length
      });
    } catch (error) {
      console.log(`      \u274C Error: ${error.message}`);
      visibilityResults[filmId] = -1;
      results.push({
        filmId,
        success: false,
        error: error.message
      });
    }
  }

  await browser.close();

  // Run visibility tests
  const visibilityPassed = runVisibilityTests(visibilityResults);

  // Summary
  console.log('\u2501'.repeat(50));
  console.log('\n\u{1F4CA} Summary\n');

  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  const totalSize = successful.reduce((sum, r) => sum + r.sizeMB, 0);
  const totalVisibilityIssues = successful.reduce((sum, r) => sum + r.visibilityIssues, 0);

  console.log(`   Films rendered: ${successful.length}/${filmIds.length}`);
  console.log(`   Total size: ${totalSize.toFixed(2)} MB`);
  console.log(`   Total visibility issues: ${totalVisibilityIssues} frames`);

  if (failed.length > 0) {
    console.log(`\n   Failed films:`);
    failed.forEach(r => console.log(`      - ${r.filmId}: ${r.error}`));
  }

  console.log(`\n   \u{1F4C1} Draft videos saved to: ${CONFIG.outputDir}`);

  // Final test status
  console.log('\n' + '\u2501'.repeat(50));
  if (durationsPassed && visibilityPassed) {
    console.log('\n\u2705 ALL TESTS PASSED\n');
  } else {
    console.log('\n\u274C SOME TESTS FAILED\n');
    if (!durationsPassed) console.log('   - Duration tests failed');
    if (!visibilityPassed) console.log('   - Visibility tests failed');
    console.log('');
    process.exit(1);
  }

  return results;
}

// Run
renderAllFilms().catch((err) => {
  console.error('\nFatal error:', err.message);
  process.exit(1);
});
