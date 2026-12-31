/**
 * Render a single film with day/night cycle (no overlay compositing to reduce memory)
 * Usage: node renderSingle.js s01
 */

import puppeteer from 'puppeteer';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  serverUrl: 'http://localhost:3003',
  width: 360,
  height: 640,
  fps: 15,
  framesDir: path.join(__dirname, 'frames'),
  outputDir: path.join(__dirname, '..', 'public', 'videos', 'drafts'),
  crf: 28
};

const FILMS = {
  s01: { duration: 31 },
  s02: { duration: 35 },
  s03: { duration: 35 },
  s04: { duration: 35 },
  s05: { duration: 35 },
  s06: { duration: 35 },
  s07: { duration: 35 },
  s08: { duration: 35 },
  s09: { duration: 35 },
  s10: { duration: 31 },
  full: { duration: 48 }
};

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true }).catch(() => {});
}

async function clearFrames() {
  const files = await fs.readdir(CONFIG.framesDir).catch(() => []);
  for (const file of files) {
    if (file.endsWith('.png')) {
      await fs.unlink(path.join(CONFIG.framesDir, file)).catch(() => {});
    }
  }
}

async function encodeVideo(filmId) {
  const outputPath = path.join(CONFIG.outputDir, `${filmId}_draft.mp4`);
  const inputPattern = path.join(CONFIG.framesDir, 'frame_%05d.png');

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-y', '-framerate', String(CONFIG.fps),
      '-i', inputPattern,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', String(CONFIG.crf),
      '-pix_fmt', 'yuv420p',
      '-vf', `scale=${CONFIG.width}:${CONFIG.height}`,
      '-movflags', '+faststart',
      outputPath
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    let stderr = '';
    ffmpeg.stderr.on('data', d => stderr += d.toString());
    ffmpeg.on('close', code => code === 0 ? resolve(outputPath) : reject(new Error(stderr.slice(-200))));
    ffmpeg.on('error', reject);
  });
}

async function renderFilm(filmId) {
  const filmConfig = FILMS[filmId];
  if (!filmConfig) {
    console.error(`Unknown film: ${filmId}`);
    process.exit(1);
  }

  const totalDuration = filmConfig.duration;
  const frameCount = Math.ceil(totalDuration * CONFIG.fps);
  const isFullFilm = filmId === 'full';
  const filmMode = isFullFilm ? 'full' : 'station';
  const stageId = isFullFilm ? 'S01' : filmId.toUpperCase();

  console.log(`\nRendering ${filmId.toUpperCase()}: ${totalDuration}s (${frameCount} frames)\n`);

  await ensureDir(CONFIG.framesDir);
  await ensureDir(CONFIG.outputDir);
  await clearFrames();

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    defaultViewport: { width: CONFIG.width, height: CONFIG.height }
  });

  const page = await browser.newPage();

  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForFunction(() => window.app && window.app.cameraDirector, { timeout: 15000 });

  await page.evaluate((w, h) => {
    window.app.renderer.setSize(w, h);
    window.app.camera.aspect = w / h;
    window.app.camera.updateProjectionMatrix();
  }, CONFIG.width, CONFIG.height);

  // Set up film mode
  await page.evaluate((fMode, sId) => {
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

    if (window.app.dayNightCycle) {
      window.app.dayNightCycle.update(0);
    }
  }, filmMode, stageId);

  let visibilityIssues = 0;

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;

    const result = await page.evaluate((t, duration) => {
      const updateResult = window.app.cameraDirector.update(t);
      const parcelPos = window.app.cameraDirector.getParcelPositionForFilm(t);
      const visInfo = window.app.cameraDirector.getVisibilityInfo(parcelPos);

      const isWide = updateResult && updateResult.isWideShot;
      if (window.app.parcelBeacon) {
        window.app.parcelBeacon.update(parcelPos, t, isWide);
      }

      if (window.app.cutawayManager) {
        window.app.cutawayManager.update(parcelPos, window.app.camera, t);
      }

      // Day/night cycle
      if (window.app.dayNightCycle) {
        const normalizedTime = t / duration;
        const cycleState = window.app.dayNightCycle.update(normalizedTime);
        if (window.app.dynamicLights) {
          window.app.dynamicLights.update(cycleState.lightsOn ? window.app.dayNightCycle.getArtificialLightIntensity() : 0, t);
        }
      }

      window.app.renderer.render(window.app.scene, window.app.camera);

      let beaconVisible = true;
      if (isWide && window.app.parcelBeacon && window.app.parcelBeacon.getVisible()) {
        const beaconPos = window.app.parcelBeacon.getPosition();
        const beaconProj = beaconPos.clone().project(window.app.camera);
        beaconVisible = Math.abs(beaconProj.x) <= 0.9 && Math.abs(beaconProj.y) <= 0.9 && beaconProj.z > 0 && beaconProj.z < 1;
      }

      return { inFrame: visInfo.inFrame, isWide, beaconVisible };
    }, filmTime, totalDuration);

    const passes = result.isWide ? (result.inFrame || result.beaconVisible) : result.inFrame;
    if (!passes) visibilityIssues++;

    const paddedFrame = String(frame).padStart(5, '0');
    await page.screenshot({ path: path.join(CONFIG.framesDir, `frame_${paddedFrame}.png`), type: 'png' });

    if ((frame + 1) % Math.ceil(frameCount / 10) === 0 || frame === frameCount - 1) {
      process.stdout.write(`\r  Capturing: ${((frame + 1) / frameCount * 100).toFixed(0)}%`);
    }
  }

  console.log('');

  if (visibilityIssues > 0) {
    console.log(`  Warning: ${visibilityIssues} frames with visibility issues`);
  } else {
    console.log('  All frames have parcel visible');
  }

  await browser.close();

  console.log('  Encoding...');
  const videoPath = await encodeVideo(filmId);
  const stats = await fs.stat(videoPath);
  console.log(`  Done: ${path.basename(videoPath)} (${(stats.size / 1024 / 1024).toFixed(2)} MB)\n`);
}

// Get film ID from command line
const filmId = process.argv[2]?.toLowerCase();
if (!filmId) {
  console.log('Usage: node renderSingle.js <film_id>');
  console.log('Films:', Object.keys(FILMS).join(', '));
  process.exit(1);
}

renderFilm(filmId).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
