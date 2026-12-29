/**
 * Scene Module - WebGL Renderer, Camera, Lighting, Resize Handler
 * Offline-first: No external CDN dependencies
 */

let scene, camera, renderer, controls;
let animationId = null;

// Scene configuration
const CONFIG = {
  backgroundColor: 0x1a1a2e,
  cameraFov: 60,
  cameraNear: 0.1,
  cameraFar: 1000,
  cameraPosition: { x: 5, y: 5, z: 10 },
  ambientLightColor: 0xffffff,
  ambientLightIntensity: 0.4,
  directionalLightColor: 0xffffff,
  directionalLightIntensity: 0.8,
  directionalLightPosition: { x: 10, y: 20, z: 10 }
};

/**
 * Initialize the 3D scene
 * @param {HTMLElement} container - DOM element to mount renderer
 * @returns {object} Scene components
 */
export function initScene(container) {
  // Check for Three.js availability
  if (typeof THREE === 'undefined') {
    console.warn('Three.js not loaded. Scene will initialize in placeholder mode.');
    return createPlaceholderScene(container);
  }

  // Create scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(CONFIG.backgroundColor);

  // Create camera
  const aspect = container.clientWidth / container.clientHeight;
  camera = new THREE.PerspectiveCamera(
    CONFIG.cameraFov,
    aspect,
    CONFIG.cameraNear,
    CONFIG.cameraFar
  );
  camera.position.set(
    CONFIG.cameraPosition.x,
    CONFIG.cameraPosition.y,
    CONFIG.cameraPosition.z
  );
  camera.lookAt(0, 0, 0);

  // Create renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Add lighting
  setupLighting();

  // Add placeholder geometry (Phase 1)
  addPlaceholderGeometry();

  // Setup resize handler
  setupResizeHandler(container);

  // Start render loop
  startRenderLoop();

  return { scene, camera, renderer };
}

/**
 * Create placeholder scene when Three.js is not available
 */
function createPlaceholderScene(container) {
  const placeholder = document.createElement('div');
  placeholder.className = 'scene-placeholder';
  placeholder.innerHTML = `
    <div style="
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: #888;
      font-family: monospace;
    ">
      <div style="font-size: 48px; margin-bottom: 16px;">📦</div>
      <div>3D Scene Placeholder</div>
      <div style="font-size: 12px; margin-top: 8px;">Three.js will be loaded in Phase 2</div>
    </div>
  `;
  placeholder.style.cssText = `
    width: 100%;
    height: 100%;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  `;
  container.appendChild(placeholder);
  return { scene: null, camera: null, renderer: null };
}

/**
 * Setup scene lighting
 */
function setupLighting() {
  // Ambient light
  const ambientLight = new THREE.AmbientLight(
    CONFIG.ambientLightColor,
    CONFIG.ambientLightIntensity
  );
  scene.add(ambientLight);

  // Directional light (sun)
  const directionalLight = new THREE.DirectionalLight(
    CONFIG.directionalLightColor,
    CONFIG.directionalLightIntensity
  );
  directionalLight.position.set(
    CONFIG.directionalLightPosition.x,
    CONFIG.directionalLightPosition.y,
    CONFIG.directionalLightPosition.z
  );
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  scene.add(directionalLight);

  // Hemisphere light for ambient variation
  const hemiLight = new THREE.HemisphereLight(0xffeeb1, 0x080820, 0.3);
  scene.add(hemiLight);
}

/**
 * Add placeholder geometry for Phase 1 visualization
 */
function addPlaceholderGeometry() {
  // Ground plane
  const groundGeometry = new THREE.PlaneGeometry(50, 50);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d3436,
    roughness: 0.8
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Grid helper
  const gridHelper = new THREE.GridHelper(50, 50, 0x444444, 0x333333);
  scene.add(gridHelper);

  // Placeholder package box
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1.5);
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0x6c5ce7 });
  const packageBox = new THREE.Mesh(boxGeometry, boxMaterial);
  packageBox.position.set(0, 0.5, 0);
  packageBox.castShadow = true;
  packageBox.name = 'hero_package';
  scene.add(packageBox);
}

/**
 * Setup window resize handler
 */
function setupResizeHandler(container) {
  const onResize = () => {
    if (!camera || !renderer) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  };

  window.addEventListener('resize', onResize);

  // Also observe container size changes
  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
  }
}

/**
 * Start the render loop
 */
function startRenderLoop() {
  function animate() {
    animationId = requestAnimationFrame(animate);

    // Update controls if available
    if (controls && controls.update) {
      controls.update();
    }

    renderer.render(scene, camera);
  }
  animate();
}

/**
 * Stop the render loop
 */
export function stopRenderLoop() {
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
}

/**
 * Get scene components
 */
export function getScene() {
  return { scene, camera, renderer };
}

/**
 * Dispose of scene resources
 */
export function disposeScene() {
  stopRenderLoop();

  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
  }

  if (scene) {
    scene.traverse((object) => {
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

  scene = null;
  camera = null;
  renderer = null;
}

export default { initScene, getScene, disposeScene, stopRenderLoop };
