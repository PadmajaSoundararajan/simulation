/**
 * Headless Chromium frame capture for Package Film
 * Captures frames at 720x1280 portrait, 30fps
 */

import puppeteer from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const CONFIG = {
  width: 720,
  height: 1280,
  fps: 30,
  serverUrl: 'http://localhost:3000',
  framesDir: path.join(__dirname, 'frames'),
  // Test capture: 3 seconds
  testDuration: 3,
  testFrames: 3 * 30 // 90 frames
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

async function captureFrames(options = {}) {
  const {
    filmId = 'test',
    frameCount = CONFIG.testFrames,
    dryRun = false
  } = options;

  console.log(`\n📽️  Starting frame capture for: ${filmId}`);
  console.log(`   Resolution: ${CONFIG.width}x${CONFIG.height}`);
  console.log(`   Frames: ${frameCount} (${(frameCount / CONFIG.fps).toFixed(1)}s)`);

  await ensureDir(CONFIG.framesDir);
  await clearFrames();

  // Launch browser with GPU if available
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      `--window-size=${CONFIG.width},${CONFIG.height}`,
      '--no-sandbox',
      '--disable-setuid-sandbox',
      // GPU acceleration (if available)
      '--enable-gpu-rasterization',
      '--enable-zero-copy',
      '--ignore-gpu-blocklist'
    ],
    defaultViewport: {
      width: CONFIG.width,
      height: CONFIG.height,
      deviceScaleFactor: 1
    }
  });

  const page = await browser.newPage();

  // Navigate to preview
  console.log(`   Loading: ${CONFIG.serverUrl}`);
  await page.goto(CONFIG.serverUrl, { waitUntil: 'networkidle0' });

  // Wait for Three.js to initialize
  await page.waitForFunction(() => window.app && window.app.renderer, {
    timeout: 10000
  });

  console.log('   Scene loaded, starting capture...\n');

  const startTime = Date.now();
  const frameTimes = [];

  for (let frame = 0; frame < frameCount; frame++) {
    const frameStart = Date.now();

    // Calculate film time for this frame
    const filmTime = frame / CONFIG.fps;

    // Set the scene state for this frame time
    // (In Phase 2, this will update animation state)
    await page.evaluate((t) => {
      // For now, just rotate camera slightly for visual movement
      if (window.app && window.app.camera) {
        const angle = t * 0.5; // Slow rotation
        const radius = 10;
        const centerX = 5.5;
        const centerZ = 4.5;
        window.app.camera.position.x = centerX + Math.cos(angle) * radius;
        window.app.camera.position.z = centerZ + Math.sin(angle) * radius;
        window.app.camera.position.y = 6 + Math.sin(t * 0.3) * 2;
        window.app.camera.lookAt(centerX, 0, centerZ);
        window.app.renderer.render(window.app.scene, window.app.camera);
      }
    }, filmTime);

    // Capture frame
    const paddedFrame = String(frame).padStart(5, '0');
    const framePath = path.join(CONFIG.framesDir, `frame_${paddedFrame}.png`);

    if (!dryRun) {
      await page.screenshot({
        path: framePath,
        type: 'png'
      });
    }

    const frameTime = Date.now() - frameStart;
    frameTimes.push(frameTime);

    // Progress update every 10 frames
    if ((frame + 1) % 10 === 0 || frame === frameCount - 1) {
      const progress = ((frame + 1) / frameCount * 100).toFixed(1);
      const avgTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
      process.stdout.write(`\r   Progress: ${progress}% | Frame ${frame + 1}/${frameCount} | Avg: ${avgTime.toFixed(0)}ms/frame`);
    }
  }

  const totalTime = (Date.now() - startTime) / 1000;
  const avgFrameTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;

  console.log('\n');
  console.log('   ✅ Capture complete!');
  console.log(`   Total time: ${totalTime.toFixed(2)}s`);
  console.log(`   Avg frame time: ${avgFrameTime.toFixed(1)}ms`);
  console.log(`   Frames saved to: ${CONFIG.framesDir}`);

  await browser.close();

  return {
    frameCount,
    totalTime,
    avgFrameTime,
    framesDir: CONFIG.framesDir
  };
}

// Run if called directly
const args = process.argv.slice(2);
const filmId = args[0] || 'test';
const frameCount = parseInt(args[1]) || CONFIG.testFrames;

captureFrames({ filmId, frameCount }).catch(console.error);

export { captureFrames, CONFIG };
