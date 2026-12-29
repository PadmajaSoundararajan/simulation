/**
 * Loader Module - Asset Loading (GLB + Draco support ready for Phase 2)
 * Placeholder proxy loader for Phase 1
 */

// Asset registry
const loadedAssets = new Map();
const loadingPromises = new Map();

// Loader configuration
const CONFIG = {
  basePath: '/assets/',
  dracoDecoderPath: '/draco/',
  supportedFormats: ['.glb', '.gltf'],
  maxConcurrentLoads: 3
};

// Loading queue
let activeLoads = 0;
const loadQueue = [];

/**
 * Initialize the loader system
 * @param {object} options - Loader options
 */
export function initLoader(options = {}) {
  Object.assign(CONFIG, options);
  console.log('[Loader] Initialized with config:', CONFIG);
}

/**
 * Load a GLB/GLTF asset
 * Phase 1: Returns placeholder; Phase 2: Actual GLTFLoader with Draco
 * @param {string} assetPath - Path to the asset
 * @returns {Promise<object>} Loaded asset or placeholder
 */
export async function loadAsset(assetPath) {
  // Check cache first
  if (loadedAssets.has(assetPath)) {
    return loadedAssets.get(assetPath);
  }

  // Check if already loading
  if (loadingPromises.has(assetPath)) {
    return loadingPromises.get(assetPath);
  }

  // Create loading promise
  const loadPromise = new Promise((resolve, reject) => {
    // Queue the load
    loadQueue.push({
      path: assetPath,
      resolve,
      reject
    });
    processQueue();
  });

  loadingPromises.set(assetPath, loadPromise);
  return loadPromise;
}

/**
 * Process the loading queue
 */
function processQueue() {
  while (activeLoads < CONFIG.maxConcurrentLoads && loadQueue.length > 0) {
    const { path, resolve, reject } = loadQueue.shift();
    activeLoads++;

    loadAssetInternal(path)
      .then(asset => {
        loadedAssets.set(path, asset);
        loadingPromises.delete(path);
        resolve(asset);
      })
      .catch(err => {
        loadingPromises.delete(path);
        reject(err);
      })
      .finally(() => {
        activeLoads--;
        processQueue();
      });
  }
}

/**
 * Internal asset loading - Phase 1 placeholder implementation
 * @param {string} assetPath - Path to asset
 * @returns {Promise<object>} Loaded asset
 */
async function loadAssetInternal(assetPath) {
  console.log(`[Loader] Loading asset: ${assetPath}`);

  // Phase 1: Check if Three.js and GLTFLoader are available
  if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader !== 'undefined') {
    return loadGLTF(assetPath);
  }

  // Phase 1 placeholder: Return mock asset
  console.log(`[Loader] GLTFLoader not available. Returning placeholder for: ${assetPath}`);
  return createPlaceholderAsset(assetPath);
}

/**
 * Load GLTF/GLB using Three.js GLTFLoader
 * @param {string} assetPath - Path to asset
 * @returns {Promise<object>} GLTF scene
 */
function loadGLTF(assetPath) {
  return new Promise((resolve, reject) => {
    const loader = new THREE.GLTFLoader();

    // Setup Draco decoder if available
    if (typeof THREE.DRACOLoader !== 'undefined') {
      const dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath(CONFIG.dracoDecoderPath);
      loader.setDRACOLoader(dracoLoader);
    }

    const fullPath = CONFIG.basePath + assetPath;

    loader.load(
      fullPath,
      (gltf) => {
        console.log(`[Loader] Successfully loaded: ${assetPath}`);
        resolve(gltf);
      },
      (progress) => {
        const percent = (progress.loaded / progress.total * 100).toFixed(1);
        console.log(`[Loader] Loading ${assetPath}: ${percent}%`);
      },
      (error) => {
        console.error(`[Loader] Failed to load ${assetPath}:`, error);
        reject(error);
      }
    );
  });
}

/**
 * Create a placeholder asset for Phase 1
 * @param {string} assetPath - Original asset path
 * @returns {object} Placeholder asset object
 */
function createPlaceholderAsset(assetPath) {
  const assetName = assetPath.split('/').pop().replace(/\.[^.]+$/, '');

  return {
    scene: null,
    animations: [],
    isPlaceholder: true,
    originalPath: assetPath,
    name: assetName,
    metadata: {
      loadedAt: new Date().toISOString(),
      phase: 1
    }
  };
}

/**
 * Preload multiple assets
 * @param {string[]} assetPaths - Array of asset paths
 * @returns {Promise<Map>} Map of loaded assets
 */
export async function preloadAssets(assetPaths) {
  const results = new Map();

  await Promise.all(
    assetPaths.map(async (path) => {
      try {
        const asset = await loadAsset(path);
        results.set(path, { success: true, asset });
      } catch (error) {
        results.set(path, { success: false, error });
      }
    })
  );

  return results;
}

/**
 * Get a cached asset
 * @param {string} assetPath - Path to asset
 * @returns {object|undefined} Cached asset or undefined
 */
export function getCachedAsset(assetPath) {
  return loadedAssets.get(assetPath);
}

/**
 * Clear asset cache
 * @param {string} assetPath - Specific path to clear, or undefined to clear all
 */
export function clearCache(assetPath) {
  if (assetPath) {
    const asset = loadedAssets.get(assetPath);
    if (asset && asset.scene) {
      disposeAsset(asset);
    }
    loadedAssets.delete(assetPath);
  } else {
    loadedAssets.forEach(asset => {
      if (asset.scene) disposeAsset(asset);
    });
    loadedAssets.clear();
  }
}

/**
 * Dispose of asset resources
 * @param {object} asset - Asset to dispose
 */
function disposeAsset(asset) {
  if (!asset.scene) return;

  asset.scene.traverse((object) => {
    if (object.geometry) object.geometry.dispose();
    if (object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach(m => m.dispose());
      } else {
        object.material.dispose();
      }
    }
  });
}

/**
 * Get loader statistics
 * @returns {object} Loader stats
 */
export function getLoaderStats() {
  return {
    cachedAssets: loadedAssets.size,
    activeLoads,
    queuedLoads: loadQueue.length,
    config: { ...CONFIG }
  };
}

export default {
  initLoader,
  loadAsset,
  preloadAssets,
  getCachedAsset,
  clearCache,
  getLoaderStats
};
