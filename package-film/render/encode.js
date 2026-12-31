/**
 * FFmpeg video encoder for Package Film
 * Encodes PNG frames to MP4 H.264, yuv420p, 720x1280 portrait
 */

import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const CONFIG = {
  fps: 30,
  codec: 'libx264',
  preset: 'medium',
  crf: 23, // Quality (lower = better, 18-28 typical)
  pixelFormat: 'yuv420p',
  maxSizeMB: 25,
  framesDir: path.join(__dirname, 'frames'),
  outputDir: path.join(__dirname, '..', 'public', 'videos')
};

async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

async function countFrames() {
  const files = await fs.readdir(CONFIG.framesDir);
  return files.filter(f => f.endsWith('.png')).length;
}

async function getFileSize(filePath) {
  const stats = await fs.stat(filePath);
  return stats.size / (1024 * 1024); // MB
}

function runFFmpeg(args) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    let stderr = '';
    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();
      // Extract progress info
      const timeMatch = stderr.match(/time=(\d+:\d+:\d+\.\d+)/);
      if (timeMatch) {
        process.stdout.write(`\r   Encoding: ${timeMatch[1]}`);
      }
    });

    ffmpeg.on('close', (code) => {
      console.log(''); // New line after progress
      if (code === 0) {
        resolve(stderr);
      } else {
        reject(new Error(`FFmpeg exited with code ${code}\n${stderr}`));
      }
    });

    ffmpeg.on('error', reject);
  });
}

async function encodeVideo(options = {}) {
  const {
    filmId = 'test',
    framePattern = 'frame_%05d.png'
  } = options;

  console.log(`\n🎬 Starting video encode for: ${filmId}`);

  await ensureDir(CONFIG.outputDir);

  const frameCount = await countFrames();
  if (frameCount === 0) {
    throw new Error('No frames found in ' + CONFIG.framesDir);
  }

  const duration = frameCount / CONFIG.fps;
  console.log(`   Input: ${frameCount} frames (${duration.toFixed(2)}s)`);

  const inputPath = path.join(CONFIG.framesDir, framePattern);
  const outputPath = path.join(CONFIG.outputDir, `${filmId}.mp4`);

  // FFmpeg arguments for high-quality H.264 MP4
  const ffmpegArgs = [
    '-y', // Overwrite output
    '-framerate', String(CONFIG.fps),
    '-i', inputPath,
    '-c:v', CONFIG.codec,
    '-preset', CONFIG.preset,
    '-crf', String(CONFIG.crf),
    '-pix_fmt', CONFIG.pixelFormat,
    '-movflags', '+faststart', // Enable streaming
    '-vf', 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2',
    outputPath
  ];

  console.log(`   Output: ${outputPath}`);
  console.log(`   Codec: ${CONFIG.codec}, CRF: ${CONFIG.crf}, Preset: ${CONFIG.preset}`);

  const startTime = Date.now();

  try {
    await runFFmpeg(ffmpegArgs);
  } catch (error) {
    console.error('   ❌ Encoding failed:', error.message);
    throw error;
  }

  const encodeTime = (Date.now() - startTime) / 1000;
  const fileSize = await getFileSize(outputPath);

  console.log('   ✅ Encoding complete!');
  console.log(`   Encode time: ${encodeTime.toFixed(2)}s`);
  console.log(`   File size: ${fileSize.toFixed(2)} MB`);

  if (fileSize > CONFIG.maxSizeMB) {
    console.log(`   ⚠️  Warning: File exceeds ${CONFIG.maxSizeMB} MB limit`);
    console.log(`   Consider increasing CRF value or reducing duration`);
  }

  return {
    outputPath,
    fileSize,
    duration,
    encodeTime
  };
}

// Verify video with ffprobe
async function verifyVideo(videoPath) {
  return new Promise((resolve, reject) => {
    const ffprobe = spawn('ffprobe', [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      videoPath
    ]);

    let stdout = '';
    ffprobe.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    ffprobe.on('close', (code) => {
      if (code === 0) {
        try {
          const info = JSON.parse(stdout);
          resolve(info);
        } catch (e) {
          reject(new Error('Failed to parse ffprobe output'));
        }
      } else {
        reject(new Error(`ffprobe exited with code ${code}`));
      }
    });

    ffprobe.on('error', reject);
  });
}

// Run if called directly
const args = process.argv.slice(2);
const filmId = args[0] || 'test';

encodeVideo({ filmId })
  .then(async (result) => {
    console.log('\n📊 Video verification:');
    try {
      const info = await verifyVideo(result.outputPath);
      const video = info.streams.find(s => s.codec_type === 'video');
      if (video) {
        console.log(`   Resolution: ${video.width}x${video.height}`);
        console.log(`   Codec: ${video.codec_name}`);
        console.log(`   FPS: ${video.r_frame_rate}`);
        console.log(`   Duration: ${parseFloat(info.format.duration).toFixed(2)}s`);
        console.log(`   Bitrate: ${(parseInt(info.format.bit_rate) / 1000).toFixed(0)} kbps`);
      }
    } catch (e) {
      console.log('   (ffprobe not available for verification)');
    }
  })
  .catch(console.error);

export { encodeVideo, verifyVideo, CONFIG };
