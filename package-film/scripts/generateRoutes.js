/**
 * Generate index.html for each route (/s/s01, /s/s02, ... /s/full)
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public', 's');

// Read the viewer template
const viewerPath = path.join(publicDir, 'viewer.html');

const stages = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 'full'];

async function generateRoutes() {
  console.log('Generating route index files...\n');

  const viewerContent = await fs.readFile(viewerPath, 'utf-8');

  for (const stage of stages) {
    const stageDir = path.join(publicDir, stage);

    // Ensure directory exists
    await fs.mkdir(stageDir, { recursive: true });

    // Modify viewer to default to this stage
    const modifiedContent = viewerContent.replace(
      "return params.get('stage') || 's01';",
      `return params.get('stage') || '${stage}';`
    );

    // Write index.html
    const indexPath = path.join(stageDir, 'index.html');
    await fs.writeFile(indexPath, modifiedContent, 'utf-8');

    console.log(`  Created: /s/${stage}/index.html`);
  }

  // Also copy viewer to /s/index.html for the base route
  const baseIndex = viewerContent.replace(
    "return params.get('stage') || 's01';",
    "return params.get('stage') || 'full';"
  );
  await fs.writeFile(path.join(publicDir, 'index.html'), baseIndex, 'utf-8');
  console.log(`  Created: /s/index.html (defaults to full journey)`);

  console.log('\nDone!');
}

generateRoutes().catch(console.error);
