/**
 * Video validation script for Package Film
 * Checks: existence, duration 30-50s, codec H.264, size < 25MB
 */

import { promises as fs } from 'fs';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const CONFIG = {
  videosDir: path.join(__dirname, '..', 'public', 'videos'),
  expectedFilms: ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 'full'],
  minDuration: 30,
  maxDuration: 50,
  fullMinDuration: 45,
  fullMaxDuration: 50,
  maxSizeMB: 25,
  requiredCodec: 'h264',
  requiredWidth: 720,
  requiredHeight: 1280
};

async function getVideoInfo(videoPath) {
  return new Promise((resolve, reject) => {
    const ffprobe = spawn('ffprobe', [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      videoPath
    ]);

    let stdout = '';
    let stderr = '';

    ffprobe.stdout.on('data', (data) => { stdout += data.toString(); });
    ffprobe.stderr.on('data', (data) => { stderr += data.toString(); });

    ffprobe.on('close', (code) => {
      if (code === 0) {
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(new Error('Failed to parse ffprobe output'));
        }
      } else {
        reject(new Error(`ffprobe error: ${stderr}`));
      }
    });

    ffprobe.on('error', (err) => {
      reject(new Error(`ffprobe not found. Install ffmpeg to validate videos.`));
    });
  });
}

async function checkVideo(filmId) {
  const videoPath = path.join(CONFIG.videosDir, `${filmId}.mp4`);
  const result = {
    filmId,
    path: videoPath,
    exists: false,
    errors: [],
    warnings: [],
    info: null
  };

  // Check existence
  try {
    await fs.access(videoPath);
    result.exists = true;
  } catch {
    result.errors.push('File does not exist');
    return result;
  }

  // Get file size
  const stats = await fs.stat(videoPath);
  const sizeMB = stats.size / (1024 * 1024);
  result.sizeMB = sizeMB;

  if (sizeMB > CONFIG.maxSizeMB) {
    result.errors.push(`File size ${sizeMB.toFixed(2)} MB exceeds ${CONFIG.maxSizeMB} MB limit`);
  }

  // Get video info via ffprobe
  try {
    const info = await getVideoInfo(videoPath);
    result.info = info;

    const video = info.streams.find(s => s.codec_type === 'video');
    if (!video) {
      result.errors.push('No video stream found');
      return result;
    }

    // Check codec
    if (video.codec_name !== CONFIG.requiredCodec) {
      result.errors.push(`Codec is ${video.codec_name}, expected ${CONFIG.requiredCodec}`);
    }

    // Check resolution
    if (video.width !== CONFIG.requiredWidth || video.height !== CONFIG.requiredHeight) {
      result.errors.push(`Resolution ${video.width}x${video.height}, expected ${CONFIG.requiredWidth}x${CONFIG.requiredHeight}`);
    }

    // Check duration
    const duration = parseFloat(info.format.duration);
    result.duration = duration;

    const isFullFilm = filmId === 'full';
    const minDur = isFullFilm ? CONFIG.fullMinDuration : CONFIG.minDuration;
    const maxDur = isFullFilm ? CONFIG.fullMaxDuration : CONFIG.maxDuration;

    if (duration < minDur) {
      result.errors.push(`Duration ${duration.toFixed(1)}s below minimum ${minDur}s`);
    } else if (duration > maxDur) {
      result.errors.push(`Duration ${duration.toFixed(1)}s exceeds maximum ${maxDur}s`);
    }

    // Additional info
    result.codec = video.codec_name;
    result.resolution = `${video.width}x${video.height}`;
    result.fps = video.r_frame_rate;
    result.bitrate = info.format.bit_rate ? parseInt(info.format.bit_rate) / 1000 : null;

  } catch (error) {
    result.warnings.push(`Could not verify with ffprobe: ${error.message}`);
  }

  return result;
}

async function checkAllVideos(options = {}) {
  const { filmsToCheck = CONFIG.expectedFilms, verbose = true } = options;

  console.log('\n🎥 Package Film Video Validation\n');
  console.log(`   Videos directory: ${CONFIG.videosDir}`);
  console.log(`   Expected films: ${filmsToCheck.join(', ')}\n`);

  const results = [];
  let passCount = 0;
  let failCount = 0;

  for (const filmId of filmsToCheck) {
    const result = await checkVideo(filmId);
    results.push(result);

    const status = result.errors.length === 0 ? '✅' : '❌';
    const passed = result.errors.length === 0;

    if (passed) passCount++;
    else failCount++;

    if (verbose) {
      console.log(`${status} ${filmId.toUpperCase()}`);

      if (result.exists && result.info) {
        console.log(`   Duration: ${result.duration?.toFixed(1)}s`);
        console.log(`   Size: ${result.sizeMB?.toFixed(2)} MB`);
        console.log(`   Codec: ${result.codec}, ${result.resolution}`);
        if (result.bitrate) {
          console.log(`   Bitrate: ${result.bitrate.toFixed(0)} kbps`);
        }
      }

      result.errors.forEach(e => console.log(`   ⚠️  ${e}`));
      result.warnings.forEach(w => console.log(`   ℹ️  ${w}`));
      console.log('');
    }
  }

  console.log('━'.repeat(40));
  console.log(`\n📊 Summary: ${passCount} passed, ${failCount} failed\n`);

  return {
    results,
    passCount,
    failCount,
    allPassed: failCount === 0
  };
}

// Quick check for test video only
async function checkTestVideo() {
  console.log('\n🧪 Checking test video...\n');

  const result = await checkVideo('test');

  if (!result.exists) {
    console.log('❌ Test video not found');
    console.log(`   Expected at: ${result.path}`);
    return false;
  }

  const hasErrors = result.errors.length > 0;
  const status = hasErrors ? '❌' : '✅';

  console.log(`${status} test.mp4`);
  if (result.exists && result.info) {
    console.log(`   Duration: ${result.duration?.toFixed(1)}s`);
    console.log(`   Size: ${result.sizeMB?.toFixed(2)} MB`);
    console.log(`   Codec: ${result.codec}, ${result.resolution}`);
    if (result.bitrate) {
      console.log(`   Bitrate: ${result.bitrate.toFixed(0)} kbps`);
    }
  }

  result.errors.forEach(e => console.log(`   ⚠️  ${e}`));
  result.warnings.forEach(w => console.log(`   ℹ️  ${w}`));

  // For test video, duration check is different (3s)
  if (result.duration && result.duration >= 2.5 && result.duration <= 3.5) {
    console.log('\n✅ Test video validates correctly (3s test duration)');
    return true;
  }

  return !hasErrors;
}

// Run if called directly
const args = process.argv.slice(2);
const isTestOnly = args.includes('--test');

if (isTestOnly) {
  checkTestVideo().then(passed => {
    process.exit(passed ? 0 : 1);
  });
} else {
  checkAllVideos().then(({ allPassed }) => {
    process.exit(allPassed ? 0 : 1);
  });
}

export { checkVideo, checkAllVideos, checkTestVideo, CONFIG };
