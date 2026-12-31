import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Expose THREE globally for render scripts
window.THREE = THREE;
import layout from './scene/layout.json';
import { World } from './scene/World.js';
import { Airport } from './scene/zones/Airport.js';
import { UldDock } from './scene/zones/UldDock.js';
import { ScanBelt } from './scene/zones/ScanBelt.js';
import { CityLanes } from './scene/zones/CityLanes.js';
import { LogisticsHub } from './scene/zones/LogisticsHub.js';
import { CityLeft } from './scene/zones/CityLeft.js';
import { Props } from './scene/props/Props.js';
import { HeroParcel } from './scene/HeroParcel.js';
import { ParcelBeacon } from './scene/ParcelBeacon.js';
import { CutawayManager } from './scene/CutawayManager.js';
import { DayNightCycle } from './scene/DayNightCycle.js';
import { DynamicLights } from './scene/DynamicLights.js';
import { FilmOverlay } from './ui/FilmOverlay.js';

// Animation imports
import { Timeline, STAGE_CONFIG, FULL_TOTAL_DURATION as TOTAL_DURATION, getStageAtTime } from './animation/Timeline.js';
import { getParcelPosition, verifyContinuity } from './animation/ParcelPath.js';
import { getJetState, getTugState, getMAATruckState, getVanState } from './animation/VehicleAnimator.js';
import { CameraDirector } from './animation/CameraDirector.js';

class PackageFilm {
  constructor() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isTopView = false;
    this.lastTime = performance.now();

    this.init();
    this.createScene();
    this.setupTimeline();
    this.setupCameraDirector();
    this.setupControls();
    this.setupUI();
    this.animate();

    // Verify continuity on startup
    this.verifyStageContinuity();
  }

  init() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(this.renderer.domElement);

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
    this.camera.position.set(5.5, 8, -3);
    this.camera.lookAt(5.5, 0, 4.5);

    // Store for top view
    this.topViewCamera = {
      position: new THREE.Vector3(5.5, 15, 4.5),
      target: new THREE.Vector3(5.5, 0, 4.5)
    };

    this.orbitViewCamera = {
      position: new THREE.Vector3(5.5, 8, -3),
      target: new THREE.Vector3(5.5, 0, 4.5)
    };

    // Handle resize
    window.addEventListener('resize', () => this.onResize());
  }

  createScene() {
    // World (ground, lighting)
    this.world = new World();
    this.scene = this.world.getScene();

    // Zones
    this.airport = new Airport(this.scene);
    this.uldDock = new UldDock(this.scene);
    this.scanBelt = new ScanBelt(this.scene);
    this.cityLanes = new CityLanes(this.scene);
    this.logisticsHub = new LogisticsHub(this.scene);
    this.cityLeft = new CityLeft(this.scene);

    // Props
    this.props = new Props(this.scene);

    // Hero parcel
    this.heroParcel = new HeroParcel(this.scene);

    // Parcel beacon for wide shots
    this.parcelBeacon = new ParcelBeacon(this.scene);

    // Cutaway manager for vehicles
    this.cutawayManager = new CutawayManager(this.scene);
    this.cutawayManager.registerSceneObjects(
      this.airport,
      this.uldDock,
      this.cityLanes,
      this.logisticsHub
    );

    // Day/night cycle
    this.dayNightCycle = new DayNightCycle(this.scene);

    // Dynamic lights (streetlamps, runway, etc.)
    this.dynamicLights = new DynamicLights(this.scene);

    // Film overlay for rendering
    this.filmOverlay = new FilmOverlay();
    this.overlayCanvas = this.filmOverlay.init(720, 1280);

    // Add boundary outline for reference
    this.addBoundary();
  }

  setupTimeline() {
    this.timeline = new Timeline();

    // Listen for time changes
    this.timeline.addListener((t, stageInfo) => {
      this.updateAnimation(t, stageInfo);
      this.updateTimelineUI(t, stageInfo);
    });
  }

  setupCameraDirector() {
    this.cameraDirector = new CameraDirector(this.camera);
    this.useCinematicCamera = false; // Toggle for preview vs cinematic mode
    this.currentFilmType = 'full';
    this.currentStageId = 'S01';
  }

  updateAnimation(t, stageInfo) {
    // Update parcel position
    const parcelPos = getParcelPosition(t);
    this.heroParcel.setPosition(parcelPos.x, parcelPos.y, parcelPos.z);

    // Update jet
    const jetState = getJetState(t);
    const jet = this.airport.getJet();
    if (jet) {
      jet.position.copy(jetState.position);
      jet.rotation.y = jetState.rotation;
    }

    // Update tug
    const tugState = getTugState(t);
    const tug = this.uldDock.getTug();
    if (tug) {
      tug.position.copy(tugState.position);
      tug.rotation.y = tugState.rotation;
    }

    // Update MAA truck
    const truckState = getMAATruckState(t);
    const trucks = this.cityLanes.getTrucks();
    if (trucks && trucks.length > 0) {
      trucks[0].position.copy(truckState.position);
      trucks[0].rotation.y = truckState.rotation;
    }

    // Update delivery van
    const vanState = getVanState(t, 0);
    const vans = this.logisticsHub.getVans();
    if (vans && vans.length > 0) {
      vans[0].position.copy(vanState.position);
      vans[0].rotation.y = vanState.rotation;
    }

    // Pulse parcel halo during key moments
    const pulseIntensity = this.getPulseIntensity(stageInfo);
    this.heroParcel.pulseHalo(pulseIntensity);

    // Update beacon (shows in wide shots when in cinematic mode)
    if (this.useCinematicCamera && this.cameraDirector) {
      const shotInfo = this.cameraDirector.getCurrentShotTypeInfo();
      this.parcelBeacon.update(parcelPos, t, shotInfo.isWide);

      // Update cutaway transparency
      this.cutawayManager.update(parcelPos, this.camera, t);
    } else {
      this.parcelBeacon.hide();
    }

    // Update day/night cycle (normalized time 0-1 over film duration)
    if (this.dayNightCycle) {
      const normalizedTime = t / TOTAL_DURATION;
      const cycleState = this.dayNightCycle.update(normalizedTime);

      // Update dynamic lights based on time of day
      if (this.dynamicLights) {
        this.dynamicLights.update(cycleState.lightsOn ? this.dayNightCycle.getArtificialLightIntensity() : 0, t);
      }
    }

    // Update film overlay
    if (this.filmOverlay && this.useCinematicCamera) {
      this.filmOverlay.update(t, TOTAL_DURATION);
    }
  }

  getPulseIntensity(stageInfo) {
    // Pulse at key moments (scan, sort, delivery)
    const keyMoments = {
      'S04': 0.5, // QR scan
      'S05': 0.3, // Sorting
      'S06': 0.5, // Truck loading
      'S10': 0.8  // Delivery
    };

    if (keyMoments[stageInfo.stageId]) {
      const intensity = keyMoments[stageInfo.stageId];
      // Pulse based on normalized time within stage
      return 1 + intensity * Math.sin(stageInfo.normalizedT * Math.PI * 2);
    }

    return 1;
  }

  verifyStageContinuity() {
    console.log('🔗 Verifying stage continuity...');
    const results = verifyContinuity();
    let allContinuous = true;

    results.forEach(r => {
      if (!r.continuous) {
        console.warn(`⚠️ Discontinuity: ${r.from} → ${r.to}, distance: ${r.distance}`);
        allContinuous = false;
      } else {
        console.log(`✅ ${r.from} → ${r.to}: continuous`);
      }
    });

    if (allContinuous) {
      console.log('✅ All stages are continuous!');
    }

    return allContinuous;
  }

  addBoundary() {
    // Visual boundary matching floorplan dimensions
    const points = [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(layout.meta.overallWidth, 0.02, 0),
      new THREE.Vector3(layout.meta.overallWidth, 0.02, layout.meta.overallDepth),
      new THREE.Vector3(0, 0.02, layout.meta.overallDepth),
      new THREE.Vector3(0, 0.02, 0)
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0x00ff00 });
    const boundary = new THREE.Line(geometry, material);
    boundary.name = 'boundary';
    this.scene.add(boundary);
  }

  setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(5.5, 0, 4.5);
    this.controls.update();
  }

  setupUI() {
    // Create UI container
    const ui = document.createElement('div');
    ui.id = 'preview-ui';
    ui.innerHTML = `
      <div class="controls-panel">
        <h2>UPS Airport Logistics & Smart City</h2>
        <p>11 x 9 ft Digital Twin Preview</p>
        <hr>

        <!-- Timeline controls -->
        <div class="timeline-section">
          <div class="stage-display">
            <span id="stage-label">S01</span>
            <span id="stage-name">Cargo jet lands</span>
          </div>
          <div class="time-display">
            <span id="current-time">0.0s</span> / <span id="total-time">${TOTAL_DURATION.toFixed(1)}s</span>
          </div>
          <div class="scrub-container">
            <input type="range" id="scrub-bar" min="0" max="${TOTAL_DURATION}" step="0.1" value="0">
          </div>
          <div class="playback-controls">
            <button id="btn-play">▶ Play</button>
            <button id="btn-pause">⏸ Pause</button>
            <button id="btn-reset-time">⏮ Reset</button>
          </div>
          <div class="stage-buttons">
            ${Object.entries(STAGE_CONFIG).map(([id, config]) =>
              `<button class="stage-btn" data-stage="${id}">${id}</button>`
            ).join('')}
          </div>
        </div>

        <hr>
        <button id="btn-top-view">Toggle Top View</button>
        <button id="btn-grid">Toggle Grid</button>
        <button id="btn-reset">Reset Camera</button>
      </div>
    `;
    document.body.appendChild(ui);

    // Style
    const style = document.createElement('style');
    style.textContent = `
      #preview-ui {
        position: fixed;
        top: 10px;
        left: 10px;
        z-index: 100;
      }
      .controls-panel {
        background: rgba(26, 26, 46, 0.95);
        color: #fff;
        padding: 15px;
        border-radius: 8px;
        font-family: system-ui, sans-serif;
        font-size: 12px;
        max-width: 320px;
        border: 1px solid #333;
      }
      .controls-panel h2 {
        margin: 0 0 5px 0;
        font-size: 14px;
        color: #ffb500;
      }
      .controls-panel p {
        margin: 5px 0;
        color: #aaa;
      }
      .controls-panel hr {
        border: none;
        border-top: 1px solid #333;
        margin: 10px 0;
      }
      .controls-panel button {
        background: #351c15;
        color: #fff;
        border: 1px solid #ffb500;
        padding: 8px 12px;
        margin: 3px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
      }
      .controls-panel button:hover {
        background: #ffb500;
        color: #351c15;
      }

      /* Timeline styles */
      .timeline-section {
        margin: 10px 0;
      }
      .stage-display {
        display: flex;
        gap: 10px;
        margin-bottom: 5px;
      }
      #stage-label {
        background: #ffb500;
        color: #351c15;
        padding: 2px 8px;
        border-radius: 3px;
        font-weight: bold;
      }
      #stage-name {
        color: #fff;
        font-size: 12px;
      }
      .time-display {
        color: #aaa;
        font-size: 11px;
        margin-bottom: 5px;
      }
      #current-time {
        color: #ffb500;
        font-weight: bold;
      }
      .scrub-container {
        margin: 10px 0;
      }
      #scrub-bar {
        width: 100%;
        height: 8px;
        -webkit-appearance: none;
        appearance: none;
        background: #333;
        border-radius: 4px;
        cursor: pointer;
      }
      #scrub-bar::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 16px;
        height: 16px;
        background: #ffb500;
        border-radius: 50%;
        cursor: grab;
      }
      #scrub-bar::-moz-range-thumb {
        width: 16px;
        height: 16px;
        background: #ffb500;
        border-radius: 50%;
        cursor: grab;
        border: none;
      }
      .playback-controls {
        display: flex;
        gap: 5px;
        margin: 10px 0;
      }
      .playback-controls button {
        flex: 1;
        padding: 6px 8px;
        font-size: 10px;
      }
      .stage-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
        margin-top: 10px;
      }
      .stage-btn {
        padding: 4px 8px !important;
        font-size: 10px !important;
        margin: 1px !important;
      }
      .stage-btn.active {
        background: #ffb500 !important;
        color: #351c15 !important;
      }
    `;
    document.head.appendChild(style);

    // Event listeners
    document.getElementById('btn-top-view').addEventListener('click', () => this.toggleTopView());
    document.getElementById('btn-grid').addEventListener('click', () => this.toggleGrid());
    document.getElementById('btn-reset').addEventListener('click', () => this.resetCamera());

    // Timeline controls
    document.getElementById('btn-play').addEventListener('click', () => this.timeline.play());
    document.getElementById('btn-pause').addEventListener('click', () => this.timeline.pause());
    document.getElementById('btn-reset-time').addEventListener('click', () => {
      this.timeline.reset();
      this.timeline.pause();
    });

    // Scrub bar
    const scrubBar = document.getElementById('scrub-bar');
    scrubBar.addEventListener('input', (e) => {
      this.timeline.pause();
      this.timeline.setTime(parseFloat(e.target.value));
    });

    // Stage buttons
    document.querySelectorAll('.stage-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const stageId = btn.dataset.stage;
        this.timeline.goToStage(stageId);
        this.timeline.pause();
      });
    });

    // Initial update
    this.updateTimelineUI(0, getStageAtTime(0));
  }

  updateTimelineUI(t, stageInfo) {
    // Update displays
    document.getElementById('stage-label').textContent = stageInfo.stageId;
    document.getElementById('stage-name').textContent = stageInfo.stageName;
    document.getElementById('current-time').textContent = t.toFixed(1) + 's';
    document.getElementById('scrub-bar').value = t;

    // Update active stage button
    document.querySelectorAll('.stage-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stage === stageInfo.stageId);
    });
  }

  toggleTopView() {
    this.isTopView = !this.isTopView;

    if (this.isTopView) {
      this.camera.position.copy(this.topViewCamera.position);
      this.controls.target.copy(this.topViewCamera.target);
      this.camera.up.set(0, 0, -1);
    } else {
      this.camera.position.copy(this.orbitViewCamera.position);
      this.controls.target.copy(this.orbitViewCamera.target);
      this.camera.up.set(0, 1, 0);
    }

    this.controls.update();
  }

  toggleGrid() {
    this.world.toggleGrid(!this.world.gridHelper.visible);
  }

  resetCamera() {
    this.isTopView = false;
    this.camera.position.copy(this.orbitViewCamera.position);
    this.controls.target.copy(this.orbitViewCamera.target);
    this.camera.up.set(0, 1, 0);
    this.controls.update();
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(this.width, this.height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Calculate delta time
    const currentTime = performance.now();
    const deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    // Advance timeline
    this.timeline.advance(deltaTime);

    // Update cinematic camera if enabled
    if (this.useCinematicCamera && this.cameraDirector) {
      const t = this.timeline.getTime();
      this.cameraDirector.update(t);
    } else {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
  }

  // Enable/disable cinematic camera
  setCinematicMode(enabled, filmType = 'full', stageId = 'S01') {
    this.useCinematicCamera = enabled;
    this.currentFilmType = filmType;
    this.currentStageId = stageId;

    if (enabled) {
      this.controls.enabled = false;
      this.cameraDirector.setFilmMode(filmType === 'full' ? 'full' : 'station', stageId);
      this.cameraDirector.configureForPortrait();
    } else {
      this.controls.enabled = true;
    }
  }

  // Export for headless capture
  getRenderer() { return this.renderer; }
  getScene() { return this.scene; }
  getCamera() { return this.camera; }
  getTimeline() { return this.timeline; }
  getDayNightCycle() { return this.dayNightCycle; }
  getDynamicLights() { return this.dynamicLights; }
  getFilmOverlay() { return this.filmOverlay; }
  getOverlayCanvas() { return this.overlayCanvas; }

  // Set time directly (for capture)
  setTime(t) {
    this.timeline.setTime(t);

    // Also update camera director if in cinematic mode
    if (this.useCinematicCamera && this.cameraDirector) {
      this.cameraDirector.update(t);
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.app = new PackageFilm();
  });
} else {
  window.app = new PackageFilm();
}

export { PackageFilm };
