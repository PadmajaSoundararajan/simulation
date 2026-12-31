/**
 * Render all films sequentially (one browser per film to avoid memory issues)
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILMS = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 'full'];

async function renderFilm(filmId) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [path.join(__dirname, 'renderSingle.js'), filmId], {
      stdio: 'inherit'
    });

    child.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Film ${filmId} failed with code ${code}`));
    });

    child.on('error', reject);
  });
}

async function renderAll() {
  console.log('\n=== Rendering All Films ===\n');

  const results = { success: [], failed: [] };

  for (const filmId of FILMS) {
    try {
      await renderFilm(filmId);
      results.success.push(filmId);
    } catch (err) {
      console.error(`Failed: ${filmId} - ${err.message}`);
      results.failed.push(filmId);
    }
  }

  console.log('\n=== Summary ===\n');
  console.log(`Success: ${results.success.length}/${FILMS.length}`);
  if (results.failed.length > 0) {
    console.log(`Failed: ${results.failed.join(', ')}`);
  }
  console.log('');
}

renderAll().catch(console.error);
