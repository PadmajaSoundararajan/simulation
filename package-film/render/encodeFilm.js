/**
 * Encode a single film from frames
 * Run after renderFilms.js with FFmpeg installed
 * Usage: node render/encodeFilm.js [filmId]
 */

import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  width: 360,
  height: 640,
  fps: 15,
  framesDir: path.join(__dirname, 'frames'),
  outputDir: path.join(__dirname, '..', 'public', 'videos', 'drafts'),
  crf: 28
};

async function encodeVideo(filmId) {
  const outputPath = path.join(CONFIG.outputDir, `${filmId.toLowerCase()}_draft.mp4`);
  const inputPattern = path.join(CONFIG.framesDir, 'frame_%05d.png');

  console.log(`\nEncoding ${filmId}...`);
  console.log(`Input: ${inputPattern}`);
  console.log(`Output: ${outputPath}`);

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

    console.log(`Running: ffmpeg ${args.join(' ')}`);

    const ffmpeg = spawn('ffmpeg', args, { stdio: 'inherit' });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`\nSuccess: ${outputPath}`);
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    ffmpeg.on('error', (err) => {
      reject(new Error(`FFmpeg not found: ${err.message}`));
    });
  });
}

// Get film ID from command line
const filmId = process.argv[2] || 'FULL';
encodeVideo(filmId).catch(console.error);
