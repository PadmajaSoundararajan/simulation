/**
 * Render S10 and FULL films only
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
  S10: { duration: 31, hasRecap: true, hasPreview: false },
  FULL: { duration: 48, hasRecap: false, hasPreview: false }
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

async function captureFilm(page, filmId, filmConfig) {
  const totalDuration = filmConfig.duration;
  const frameCount = Math.ceil(totalDuration * CONFIG.fps);
  const isFullFilm = filmId === 'FULL';
  const filmMode = isFullFilm ? 'full' : 'station';

  console.log(`\n   🎬  ${filmId}: ${totalDuration}s (${frameCount} frames)`);

  await clearFrames();

  await page.evaluate((fId, fMode) => {
    if (window.app && window.app.cameraDirector) {
      window.app.cameraDirector.setFilmMode(fMode, fId);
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
  }, filmId, filmMode);

  const visibilityIssues = [];

  for (let frame = 0; frame < frameCount; frame++) {
    const filmTime = frame / CONFIG.fps;

    const result = await page.evaluate((t) => {
      if (window.app && window.app.cameraDirector) {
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

        let beaconVisible = true;
        if (isWide && window.app.parcelBeacon && window.app.parcelBeacon.getVisible()) {
          const beaconPos = window.app.parcelBeacon.getPosition();
          const beaconProj = beaconPos.clone().project(window.app.camera);
          beaconVisible = Math.abs(beaconProj.x) <= 0.9 &&
                          Math.abs(beaconProj.y) <= 0.9 &&
                          beaconProj.z > 0 && beaconProj.z < 1;
        }

        window.app.renderer.render(window.app.scene, window.app.camera);

        return {
          visibility: visInfo,
          time: t,
          isWideShot: isWide,
          beaconVisible
        };
      }
      return { visibility: null, time: t };
    }, filmTime);

    if (result.visibility) {
      const parcelInFrame = result.visibility.inFrame;
      const isWide = result.isWideShot;
      const beaconOk = result.beaconVisible;
      const passes = isWide ? (parcelInFrame || beaconOk) : parcelInFrame;

      if (!passes) {
        visibilityIssues.push({
          frame,
          time: filmTime,
          screenX: result.visibility.screenX,
          screenY: result.visibility.screenY
        });
      }
    }

    const paddedFrame = String(frame).padStart(5, '0');
    const framePath = path.join(CONFIG.framesDir, `frame_${paddedFrame}.png`);
    await page.screenshot({ path: framePath, type: 'png' });

    if ((frame + 1) % Math.ceil(frameCount / 10) === 0 || frame === frameCount - 1) {
      const progress = ((frame + 1) / frameCount * 100).toFixed(0);
      process.stdout.write(`\r      Capturing: ${progress}%`);
    }
  }

  console.log('');

  if (visibilityIssues.length > 0) {
    console.log(`      ⚠️  ${visibilityIssues.length} frames with visibility issues`);
  } else {
    console.log(`      ✅ Parcel visible in all frames`);
  }

  return { frameCount, visibilityIssues };
}

async function renderRemaining() {
  console.log('\n🎬 Rendering Remaining Films\n');

  await ensureDir(CONFIG.framesDir);
  await ensureDir(CONFIG.outputDir);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      `--window-size=${CONFIG.width},${CONFIG.height}`,
      '--no-sandbox',
      '--disable-setuid-sandbox'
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

  await page.waitForFunction(() => window.app && window.app.cameraDirector, {
    timeout: 15000
  });

  await page.evaluate((w, h) => {
    if (window.app) {
      window.app.renderer.setSize(w, h);
      window.app.camera.aspect = w / h;
      window.app.camera.updateProjectionMatrix();
    }
  }, CONFIG.width, CONFIG.height);

  console.log('   Scene loaded');

  for (const [filmId, filmConfig] of Object.entries(FILMS)) {
    try {
      const captureResult = await captureFilm(page, filmId, filmConfig);

      console.log(`      Encoding...`);
      const videoPath = await encodeVideo(filmId, captureResult.frameCount);

      const stats = await fs.stat(videoPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      console.log(`      ✅ ${path.basename(videoPath)} (${sizeMB} MB)`);
    } catch (error) {
      console.log(`      ❌ Error: ${error.message}`);
    }
  }

  await browser.close();
  console.log('\n✅ Done\n');
}

renderRemaining().catch((err) => {
  console.error('\nFatal error:', err.message);
  process.exit(1);
});
