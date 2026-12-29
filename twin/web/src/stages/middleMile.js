/**
 * middleMile.js - M5, M6, M7 Stage Animations
 * Deterministic, smooth animations synced to demo (1x) and slow (0.5x) speed
 */

import * as THREE from '../../vendor/three.module.js';
import {
  createAircraft,
  createULD,
  createDockBay,
  createConveyor,
  createScanArch,
  createATLAS,
  createStatusLED,
  setLEDColor,
  LED_GREEN,
  LED_AMBER
} from '../assets.js';
import { getScene, getHeroPackage, addToScene, removeFromScene } from '../scene.js';

// Active stage objects (cleaned up between stages)
let stageObjects = [];

// Animation state
let animationState = {
  active: false,
  startTime: 0,
  duration: 0,
  speed: 1,
  onComplete: null
};

/**
 * Clean up previous stage objects
 */
function cleanupStage() {
  stageObjects.forEach(obj => {
    removeFromScene(obj);
    if (obj.traverse) {
      obj.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
  });
  stageObjects = [];
}

/**
 * M5: Plane Arrival & ULD Dock
 * Plane glides in -> ULD rolls onto dock -> LED AMBER -> GREEN -> bay door opens
 */
export function animateM5(speed = 1, onComplete) {
  cleanupStage();

  const scene = getScene();
  const heroPackage = getHeroPackage();

  // Create stage assets
  const aircraft = createAircraft();
  aircraft.position.set(-15, 2, 0);
  aircraft.scale.set(0.6, 0.6, 0.6);
  addToScene(aircraft);
  stageObjects.push(aircraft);

  const uld = createULD();
  uld.position.set(-3, 0.65, 2);
  addToScene(uld);
  stageObjects.push(uld);

  const dockBay = createDockBay();
  dockBay.position.set(3, 0, 0);
  addToScene(dockBay);
  stageObjects.push(dockBay);

  // Position hero package in ULD
  if (heroPackage) {
    heroPackage.position.set(-2.8, 0.9, 2);
  }

  // Animation phases
  const totalDuration = 8000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Phase 1: Plane glides in (0-30%)
    if (progress < 0.3) {
      const t = progress / 0.3;
      aircraft.position.x = -15 + t * 12; // -15 to -3
      aircraft.position.y = 2 - t * 0.5; // descend slightly
    }

    // Phase 2: ULD rolls to dock (30-60%)
    if (progress >= 0.3 && progress < 0.6) {
      const t = (progress - 0.3) / 0.3;
      uld.position.x = -3 + t * 5; // -3 to 2
      uld.position.z = 2 - t * 2; // 2 to 0
      if (heroPackage) {
        heroPackage.position.x = -2.8 + t * 5;
        heroPackage.position.z = 2 - t * 2;
      }
    }

    // Phase 3: LED AMBER -> GREEN (60-80%)
    if (progress >= 0.6 && progress < 0.8) {
      const t = (progress - 0.6) / 0.2;
      const led = dockBay.getObjectByName('dock_led');
      if (led && t < 0.5) {
        setLEDColor(led, LED_AMBER);
      } else if (led) {
        setLEDColor(led, LED_GREEN);
      }
    }

    // Phase 4: Bay door opens (80-100%)
    if (progress >= 0.8) {
      const t = (progress - 0.8) / 0.2;
      const door = dockBay.getObjectByName('bay_door');
      if (door) {
        door.position.y = 1.25 + t * 2; // slide up
      }
    }

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      if (onComplete) onComplete();
    }
  }

  requestAnimationFrame(animate);
}

/**
 * M6: Unload, Scan, RFID & Screening
 * Hero package rides rollers -> scan arch laser & RFID pulse -> LED GREEN (CLEARED)
 */
export function animateM6(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create stage assets
  const conveyor = createConveyor(6);
  conveyor.position.set(0, 0, 0);
  addToScene(conveyor);
  stageObjects.push(conveyor);

  const scanArch = createScanArch();
  scanArch.position.set(1, 0, 0);
  addToScene(scanArch);
  stageObjects.push(scanArch);

  // Position hero package at start of conveyor
  if (heroPackage) {
    heroPackage.position.set(-2.5, 0.65, 0);
  }

  const totalDuration = 6000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Animate rollers
    conveyor.children.forEach(child => {
      if (child.name && child.name.startsWith('roller_')) {
        child.rotation.z += 0.1 * speed;
      }
    });

    // Phase 1: Package moves along conveyor (0-50%)
    if (progress < 0.5 && heroPackage) {
      const t = progress / 0.5;
      heroPackage.position.x = -2.5 + t * 4; // -2.5 to 1.5
    }

    // Phase 2: Scan (50-70%)
    if (progress >= 0.5 && progress < 0.7) {
      const t = (progress - 0.5) / 0.2;
      const laser = scanArch.getObjectByName('laser_beam');
      const rfid = scanArch.getObjectByName('rfid_ring');

      if (laser) {
        laser.scale.x = 1 + Math.sin(t * Math.PI * 4) * 0.5;
        laser.material.opacity = 0.5 + Math.sin(t * Math.PI * 2) * 0.4;
      }
      if (rfid) {
        rfid.scale.set(1 + t * 0.3, 1 + t * 0.3, 1 + t * 0.3);
        rfid.material.opacity = 0.3 + Math.sin(t * Math.PI * 3) * 0.4;
      }
    }

    // Phase 3: CLEARED display (70-100%)
    if (progress >= 0.7) {
      const display = scanArch.getObjectByName('scan_display');
      if (display) {
        display.material.color.setHex(LED_GREEN);
      }

      // Package continues to exit
      if (heroPackage && progress < 1) {
        const t = (progress - 0.7) / 0.3;
        heroPackage.position.x = 1.5 + t * 1.5;
      }
    }

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      if (onComplete) onComplete();
    }
  }

  requestAnimationFrame(animate);
}

/**
 * M7: ATLAS Ground Move
 * Tractor-trailer advances along glowing guide strip with live telematics panel
 */
export function animateM7(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create ATLAS
  const atlas = createATLAS();
  atlas.position.set(-6, 0, 0);
  addToScene(atlas);
  stageObjects.push(atlas);

  // Create guide strip
  const guideGeo = new THREE.BoxGeometry(12, 0.02, 0.3);
  const guideMat = new THREE.MeshBasicMaterial({
    color: LED_GREEN,
    transparent: true,
    opacity: 0.6
  });
  const guide = new THREE.Mesh(guideGeo, guideMat);
  guide.position.set(0, 0.01, 0);
  guide.name = 'guide_strip';
  addToScene(guide);
  stageObjects.push(guide);

  // Position hero package in trailer
  if (heroPackage) {
    heroPackage.position.set(-6.8, 1.3, 0);
  }

  const totalDuration = 7000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Move ATLAS along guide
    const targetX = -6 + progress * 10; // -6 to 4
    atlas.position.x = targetX;

    // Move hero package with ATLAS
    if (heroPackage) {
      heroPackage.position.x = targetX - 0.8;
    }

    // Animate guide strip glow
    guide.material.opacity = 0.4 + Math.sin(Date.now() * 0.005) * 0.3;

    // Animate telematics panel
    const panel = atlas.getObjectByName('telematics_panel');
    if (panel) {
      // Pulse effect
      const pulseColor = new THREE.Color(0x001100);
      pulseColor.lerp(new THREE.Color(0x00ff00), Math.sin(Date.now() * 0.003) * 0.5 + 0.5);
      panel.material.color = pulseColor;
    }

    // Animate LED
    const led = atlas.getObjectByName('atlas_led');
    if (led) {
      const glow = led.getObjectByName('led_glow');
      if (glow) {
        glow.material.opacity = 0.2 + Math.sin(Date.now() * 0.004) * 0.2;
      }
    }

    // Spin wheels
    atlas.children.forEach(child => {
      if (child.geometry && child.geometry.type === 'CylinderGeometry' && child.position.y < 0.3) {
        child.rotation.x += 0.15 * speed;
      }
    });

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      if (onComplete) onComplete();
    }
  }

  requestAnimationFrame(animate);
}

/**
 * Stop current animation
 */
export function stopMiddleMileAnimation() {
  animationState.active = false;
}

/**
 * Cleanup all middle mile assets
 */
export function cleanupMiddleMile() {
  cleanupStage();
}
