/**
 * scene.js - Warm Architectural Studio Diorama
 * Full-bleed 3D canvas with studio lighting and camera choreography
 */

import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createHeroPackage, UPS_BROWN, UPS_GOLD } from './assets.js';

// Scene state
let scene, camera, renderer, controls;
let heroPackage = null;
let animationId = null;
let currentCameraPreset = 'cinematic';

// Camera presets for different views
const CAMERA_PRESETS = {
  cinematic: { position: [8, 6, 8], target: [0, 0, 0] },
  follow_hero: { position: [2, 2, 3], target: [0, 0.5, 0] },
  overview: { position: [0, 12, 0.1], target: [0, 0, 0] },
  airfield: { position: [10, 4, 0], target: [0, 1, 0] },
  sort: { position: [3, 5, 6], target: [0, 0, 0] },
  final_mile: { position: [-2, 3, 8], target: [0, 0.5, 0] }
};

// Stage-specific camera positions
const STAGE_CAMERAS = {
  m5: { position: [8, 4, 5], target: [0, 1, 0] },
  m6: { position: [4, 3, 4], target: [0, 0.5, 0] },
  m7: { position: [5, 3, 5], target: [0, 0.5, 0] },
  f1: { position: [4, 4, 5], target: [0, 0.5, 0] },
  f2: { position: [0, 8, 6], target: [0, 0, 0] },
  f3: { position: [3, 4, 4], target: [0, 0, 0] },
  f4: { position: [3, 2, 4], target: [0, 0.8, 0] },
  f5: { position: [3, 2, 3], target: [0, 0.8, 0] },
  f6: { position: [4, 2, 4], target: [0, 0.5, 0] },
  f7: { position: [2, 2, 4], target: [0, 0.5, 0] },
  f8: { position: [2, 2, 3], target: [0, 0.5, 0] }
};

// Lerp state for smooth camera transitions
let cameraLerp = {
  active: false,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  progress: 0,
  duration: 1.5
};

/**
 * Initialize the 3D scene
 */
export function initScene(container) {
  // Create scene with warm studio background
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9dfd0); // Warm beige
  scene.fog = new THREE.Fog(0xe9dfd0, 15, 40);

  // Create camera
  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(8, 6, 8);
  camera.lookAt(0, 0, 0);

  // Create renderer with proper settings
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap at 2 for mobile
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Style canvas for full-bleed
  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.top = '0';
  renderer.domElement.style.left = '0';
  renderer.domElement.style.width = '100vw';
  renderer.domElement.style.height = '100vh';
  renderer.domElement.style.zIndex = '0';

  container.appendChild(renderer.domElement);

  // Create OrbitControls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 2;
  controls.maxDistance = 25;
  controls.maxPolarAngle = Math.PI / 2.1; // Prevent going below ground
  controls.target.set(0, 0, 0);

  // Setup lighting
  setupLighting();

  // Create diorama plinth
  createDioramaPlinth();

  // Create persistent hero package
  heroPackage = createHeroPackage();
  heroPackage.position.set(0, 0.5, 0);
  scene.add(heroPackage);

  // Handle resize
  window.addEventListener('resize', onWindowResize);

  // Start render loop
  animate();

  console.log('[Scene] Initialized');
}

/**
 * Setup warm studio lighting
 */
function setupLighting() {
  // Hemisphere light (warm fill from above, cool bounce from below)
  const hemi = new THREE.HemisphereLight(0xfff5e6, 0x8b7355, 0.6);
  scene.add(hemi);

  // Key light (main directional light with shadows)
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(8, 12, 6);
  key.castShadow = true;
  key.shadow.mapSize.width = 2048;
  key.shadow.mapSize.height = 2048;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 40;
  key.shadow.camera.left = -15;
  key.shadow.camera.right = 15;
  key.shadow.camera.top = 15;
  key.shadow.camera.bottom = -15;
  key.shadow.bias = -0.0001;
  scene.add(key);

  // Fill light (softer, opposite side)
  const fill = new THREE.DirectionalLight(0xffe4c4, 0.4);
  fill.position.set(-6, 8, -4);
  scene.add(fill);

  // Rim light (subtle back light for depth)
  const rim = new THREE.DirectionalLight(0xffffff, 0.3);
  rim.position.set(0, 4, -10);
  scene.add(rim);
}

/**
 * Create the diorama plinth base
 */
function createDioramaPlinth() {
  // Main plinth top (floor)
  const floorGeo = new THREE.BoxGeometry(16, 0.3, 12);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xd4c4b0,
    roughness: 0.8
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.15;
  floor.receiveShadow = true;
  scene.add(floor);

  // UPS Brown fascia (sides)
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: UPS_BROWN,
    roughness: 0.7
  });

  // Front fascia
  const frontGeo = new THREE.BoxGeometry(16, 0.8, 0.1);
  const front = new THREE.Mesh(frontGeo, fasciaMat);
  front.position.set(0, -0.4, 6.05);
  scene.add(front);

  // Back fascia
  const back = new THREE.Mesh(frontGeo, fasciaMat);
  back.position.set(0, -0.4, -6.05);
  scene.add(back);

  // Side fascias
  const sideGeo = new THREE.BoxGeometry(0.1, 0.8, 12.2);
  const left = new THREE.Mesh(sideGeo, fasciaMat);
  left.position.set(-8.05, -0.4, 0);
  scene.add(left);

  const right = new THREE.Mesh(sideGeo, fasciaMat);
  right.position.set(8.05, -0.4, 0);
  scene.add(right);

  // Gold trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: UPS_GOLD,
    metalness: 0.6,
    roughness: 0.3
  });

  const trimGeo = new THREE.BoxGeometry(16.2, 0.05, 0.08);
  const frontTrim = new THREE.Mesh(trimGeo, trimMat);
  frontTrim.position.set(0, 0.025, 6.1);
  scene.add(frontTrim);

  const backTrim = new THREE.Mesh(trimGeo, trimMat);
  backTrim.position.set(0, 0.025, -6.1);
  scene.add(backTrim);

  const sideTrimGeo = new THREE.BoxGeometry(0.08, 0.05, 12.2);
  const leftTrim = new THREE.Mesh(sideTrimGeo, trimMat);
  leftTrim.position.set(-8.1, 0.025, 0);
  scene.add(leftTrim);

  const rightTrim = new THREE.Mesh(sideTrimGeo, trimMat);
  rightTrim.position.set(8.1, 0.025, 0);
  scene.add(rightTrim);

  // Floor grid lines
  const gridMat = new THREE.MeshBasicMaterial({ color: 0xc0b0a0 });
  for (let i = -7; i <= 7; i += 2) {
    const lineGeo = new THREE.BoxGeometry(0.02, 0.01, 11.8);
    const line = new THREE.Mesh(lineGeo, gridMat);
    line.position.set(i, 0.01, 0);
    scene.add(line);
  }
  for (let i = -5; i <= 5; i += 2) {
    const lineGeo = new THREE.BoxGeometry(15.8, 0.01, 0.02);
    const line = new THREE.Mesh(lineGeo, gridMat);
    line.position.set(0, 0.01, i);
    scene.add(line);
  }
}

/**
 * Animation loop
 */
function animate() {
  animationId = requestAnimationFrame(animate);

  // Update camera lerp
  if (cameraLerp.active) {
    cameraLerp.progress += 0.016 / cameraLerp.duration;
    if (cameraLerp.progress >= 1) {
      cameraLerp.progress = 1;
      cameraLerp.active = false;
    }

    const t = easeInOutCubic(cameraLerp.progress);
    camera.position.lerpVectors(cameraLerp.startPos, cameraLerp.endPos, t);
    controls.target.lerpVectors(cameraLerp.startTarget, cameraLerp.endTarget, t);
  }

  // Update hero package tracking ring animation
  if (heroPackage) {
    const ring = heroPackage.getObjectByName('tracking_ring');
    if (ring) {
      ring.rotation.z += 0.02;
      ring.material.emissiveIntensity = 0.3 + Math.sin(Date.now() * 0.003) * 0.2;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

/**
 * Easing function for smooth camera transitions
 */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Handle window resize
 */
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/**
 * Set camera to a preset view
 */
export function setCameraPreset(presetName) {
  const preset = CAMERA_PRESETS[presetName];
  if (!preset) return;

  currentCameraPreset = presetName;
  animateCameraTo(preset.position, preset.target);
}

/**
 * Set camera for a specific stage
 */
export function setCameraForStage(stageId) {
  const preset = STAGE_CAMERAS[stageId];
  if (!preset) return;

  animateCameraTo(preset.position, preset.target);
}

/**
 * Animate camera to new position/target
 */
function animateCameraTo(position, target) {
  cameraLerp.startPos.copy(camera.position);
  cameraLerp.endPos.set(...position);
  cameraLerp.startTarget.copy(controls.target);
  cameraLerp.endTarget.set(...target);
  cameraLerp.progress = 0;
  cameraLerp.active = true;
}

/**
 * Zoom camera in/out
 */
export function zoomCamera(direction) {
  const factor = direction === 'in' ? 0.8 : 1.25;
  const newPos = camera.position.clone().multiplyScalar(factor);

  // Clamp distance
  const dist = newPos.length();
  if (dist < 2 || dist > 25) return;

  animateCameraTo([newPos.x, newPos.y, newPos.z], [controls.target.x, controls.target.y, controls.target.z]);
}

/**
 * Get the scene instance
 */
export function getScene() {
  return scene;
}

/**
 * Get the camera instance
 */
export function getCamera() {
  return camera;
}

/**
 * Get the hero package
 */
export function getHeroPackage() {
  return heroPackage;
}

/**
 * Get the renderer
 */
export function getRenderer() {
  return renderer;
}

/**
 * Add object to scene
 */
export function addToScene(object) {
  scene.add(object);
}

/**
 * Remove object from scene
 */
export function removeFromScene(object) {
  scene.remove(object);
}

/**
 * Dispose and cleanup
 */
export function disposeScene() {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  window.removeEventListener('resize', onWindowResize);
  if (renderer) {
    renderer.dispose();
  }
  if (controls) {
    controls.dispose();
  }
}
