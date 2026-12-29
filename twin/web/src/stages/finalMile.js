/**
 * finalMile.js - F1-F8 Stage Animations
 * Final mile delivery stages with F7 ACKNOWLEDGE gate
 */

import * as THREE from '../../vendor/three.module.js';
import {
  createSortConveyor,
  createCityBlock,
  createRouteDisplay,
  createTimeWindowStop,
  createPackageCar,
  createGate,
  createDeliveryPorch,
  createStatusLED,
  setLEDColor,
  LED_GREEN,
  LED_AMBER,
  LED_RED
} from '../assets.js';
import { getScene, getHeroPackage, addToScene, removeFromScene } from '../scene.js';

// Active stage objects
let stageObjects = [];

// F7 acknowledge state
let f7AckState = {
  waiting: false,
  acknowledged: false,
  onAckRequired: null,
  continueAnimation: null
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
 * F1: Destination Sort
 * Multi-lane sort -> diverter arm pushes parcel into assigned chute
 */
export function animateF1(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create sort conveyor
  const sortConveyor = createSortConveyor();
  sortConveyor.position.set(-2, 0, 0);
  addToScene(sortConveyor);
  stageObjects.push(sortConveyor);

  // Position hero package
  if (heroPackage) {
    heroPackage.position.set(-4, 0.65, 0);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Animate conveyor rollers
    sortConveyor.children.forEach(child => {
      if (child.name && child.name.startsWith('roller_')) {
        child.rotation.z += 0.1 * speed;
      }
    });

    // Phase 1: Package moves to diverter (0-40%)
    if (progress < 0.4 && heroPackage) {
      const t = progress / 0.4;
      heroPackage.position.x = -4 + t * 2.5; // -4 to -1.5
    }

    // Phase 2: Diverter arm activates (40-60%)
    if (progress >= 0.4 && progress < 0.6) {
      const t = (progress - 0.4) / 0.2;
      const arm = sortConveyor.getObjectByName('diverter_arm');
      if (arm) {
        arm.rotation.y = t * Math.PI / 4; // rotate 45 degrees
      }
    }

    // Phase 3: Package diverted to chute B (60-100%)
    if (progress >= 0.6 && heroPackage) {
      const t = (progress - 0.6) / 0.4;
      heroPackage.position.x = -1.5 + t * 1.5;
      heroPackage.position.z = t * 0.6; // slight offset for chute B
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
 * F2: Territory A/B/C
 * Camera pull-back over territories -> assigned territory highlights
 */
export function animateF2(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create city block
  const cityBlock = createCityBlock();
  cityBlock.position.set(0, 0, 0);
  addToScene(cityBlock);
  stageObjects.push(cityBlock);

  // Position hero package at edge
  if (heroPackage) {
    heroPackage.position.set(-3, 0.3, 2);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Phase 1: Highlight zones sequentially (0-60%)
    if (progress < 0.6) {
      const t = progress / 0.6;
      ['A', 'B', 'C'].forEach((zone, i) => {
        const zoneMesh = cityBlock.getObjectByName(`zone_${zone}`);
        if (zoneMesh) {
          const zoneProgress = Math.max(0, Math.min(1, (t - i * 0.25) / 0.25));
          zoneMesh.material.opacity = 0.3 + zoneProgress * 0.4;
        }
      });
    }

    // Phase 2: Zone B selected (60-100%)
    if (progress >= 0.6) {
      ['A', 'B', 'C'].forEach(zone => {
        const zoneMesh = cityBlock.getObjectByName(`zone_${zone}`);
        if (zoneMesh) {
          if (zone === 'B') {
            zoneMesh.material.opacity = 0.7 + Math.sin(Date.now() * 0.005) * 0.2;
          } else {
            zoneMesh.material.opacity = 0.2;
          }
        }
      });

      // Move hero package toward zone B
      if (heroPackage) {
        const t = (progress - 0.6) / 0.4;
        heroPackage.position.x = -3 + t * 3;
        heroPackage.position.z = 2 - t * 3;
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
 * F3: Route Optimization
 * Optimal route lights up; blocked alternate stays dimmed/amber
 */
export function animateF3(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create route display
  const routeDisplay = createRouteDisplay();
  routeDisplay.position.set(0, 0, 0);
  addToScene(routeDisplay);
  stageObjects.push(routeDisplay);

  // Position hero package
  if (heroPackage) {
    heroPackage.position.set(-2, 0.3, 0);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Animate optimal route glow
    const optimalRoute = routeDisplay.getObjectByName('optimal_route');
    if (optimalRoute) {
      optimalRoute.material.opacity = 0.6 + Math.sin(Date.now() * 0.004) * 0.3;
    }

    // Keep blocked route dim
    const blockedRoute = routeDisplay.getObjectByName('blocked_route');
    if (blockedRoute) {
      blockedRoute.material.opacity = 0.3;
    }

    // Move hero package along optimal route
    if (heroPackage) {
      heroPackage.position.x = -2 + progress * 4;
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
 * F4: Time Window / Known Closed
 * Stop with time window display -> LED AMBER with CLOSED sign animation
 */
export function animateF4(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create time window stop
  const timeStop = createTimeWindowStop();
  timeStop.position.set(1, 0, 0);
  addToScene(timeStop);
  stageObjects.push(timeStop);

  // Position hero package approaching
  if (heroPackage) {
    heroPackage.position.set(-2, 0.3, 1);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Phase 1: Approach (0-40%)
    if (progress < 0.4 && heroPackage) {
      const t = progress / 0.4;
      heroPackage.position.x = -2 + t * 2;
    }

    // Phase 2: CLOSED sign appears (40-60%)
    if (progress >= 0.4 && progress < 0.6) {
      const t = (progress - 0.4) / 0.2;
      const sign = timeStop.getObjectByName('closed_sign');
      const label = timeStop.getObjectByName('closed_label');
      if (sign) {
        sign.position.y = 0.5 + Math.sin(t * Math.PI) * 0.1;
        sign.material.opacity = t;
      }
    }

    // Phase 3: Wait/LED pulse (60-100%)
    if (progress >= 0.6) {
      const led = timeStop.getObjectByName('stop_led');
      if (led) {
        const glow = led.getObjectByName('led_glow');
        if (glow) {
          glow.material.opacity = 0.3 + Math.sin(Date.now() * 0.005) * 0.3;
        }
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
 * F5: Package-Car Load
 * Cutaway package car -> parcel loads into highlighted shelf slot
 */
export function animateF5(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create package car
  const packageCar = createPackageCar();
  packageCar.position.set(1, 0, 0);
  packageCar.rotation.y = Math.PI / 4;
  addToScene(packageCar);
  stageObjects.push(packageCar);

  // Position hero package outside car
  if (heroPackage) {
    heroPackage.position.set(-1, 0.3, 1);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Show target slot
    const targetSlot = packageCar.getObjectByName('target_slot');
    if (targetSlot) {
      targetSlot.visible = true;
      targetSlot.material.opacity = 0.3 + Math.sin(Date.now() * 0.005) * 0.2;
    }

    // Move hero package into car
    if (heroPackage) {
      if (progress < 0.6) {
        const t = progress / 0.6;
        heroPackage.position.x = -1 + t * 1.5;
        heroPackage.position.z = 1 - t * 0.6;
        heroPackage.position.y = 0.3 + t * 0.5;
      } else {
        // Package in slot
        heroPackage.position.set(0.5, 0.8, 0.4);
      }
    }

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      if (targetSlot) targetSlot.visible = false;
      if (onComplete) onComplete();
    }
  }

  requestAnimationFrame(animate);
}

/**
 * F6: Dispatch
 * Exit gate lifts -> headlights on -> package car dispatches
 */
export function animateF6(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create gate
  const gate = createGate();
  gate.position.set(2, 0, 0);
  addToScene(gate);
  stageObjects.push(gate);

  // Create package car
  const packageCar = createPackageCar();
  packageCar.position.set(-2, 0, 0);
  addToScene(packageCar);
  stageObjects.push(packageCar);

  // Position hero package in car
  if (heroPackage) {
    heroPackage.position.set(-2.65, 0.8, 0.4);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Phase 1: Headlights on (0-20%)
    if (progress >= 0.2) {
      packageCar.children.forEach(child => {
        if (child.name === 'headlight') {
          child.visible = true;
        }
      });
    }

    // Phase 2: Gate lifts (20-50%)
    if (progress >= 0.2 && progress < 0.5) {
      const t = (progress - 0.2) / 0.3;
      const arm = gate.getObjectByName('gate_arm');
      if (arm) {
        arm.rotation.z = t * Math.PI / 2; // rotate up
      }
      const led = gate.getObjectByName('gate_led');
      if (led) {
        setLEDColor(led, LED_GREEN);
      }
    }

    // Phase 3: Car dispatches (50-100%)
    if (progress >= 0.5) {
      const t = (progress - 0.5) / 0.5;
      packageCar.position.x = -2 + t * 6;
      if (heroPackage) {
        heroPackage.position.x = -2.65 + t * 6;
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
 * F7: Delivery Instruction (ACKNOWLEDGE GATE)
 * Stop at residential gate -> LED pulses AMBER -> PAUSE until ACKNOWLEDGE -> gate opens
 */
export function animateF7(speed = 1, onComplete, onAckRequired) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create residential gate
  const gate = createGate();
  gate.position.set(2, 0, 0);
  addToScene(gate);
  stageObjects.push(gate);

  // Create package car
  const packageCar = createPackageCar();
  packageCar.position.set(-3, 0, 0);
  addToScene(packageCar);
  stageObjects.push(packageCar);

  // Position hero package in car
  if (heroPackage) {
    heroPackage.position.set(-3.65, 0.8, 0.4);
  }

  const totalDuration = 4000 / speed;
  const startTime = Date.now();

  // Store for acknowledge callback
  f7AckState.waiting = false;
  f7AckState.acknowledged = false;
  f7AckState.onAckRequired = onAckRequired;

  function animatePhase1() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Turn on headlights
    packageCar.children.forEach(child => {
      if (child.name === 'headlight') {
        child.visible = true;
      }
    });

    // Move car to gate
    if (progress < 1) {
      const t = progress;
      packageCar.position.x = -3 + t * 4; // -3 to 1
      if (heroPackage) {
        heroPackage.position.x = -3.65 + t * 4;
      }
    }

    // Pulse LED amber
    const led = gate.getObjectByName('gate_led');
    if (led) {
      setLEDColor(led, LED_AMBER);
      const glow = led.getObjectByName('led_glow');
      if (glow) {
        glow.material.opacity = 0.3 + Math.sin(Date.now() * 0.006) * 0.4;
      }
    }

    if (progress < 1) {
      requestAnimationFrame(animatePhase1);
    } else {
      // PAUSE - require ACKNOWLEDGE
      f7AckState.waiting = true;
      f7AckState.continueAnimation = animatePhase2;

      if (onAckRequired) {
        onAckRequired();
      }

      // Keep LED pulsing while waiting
      function pulseWhileWaiting() {
        if (!f7AckState.waiting) return;

        const led = gate.getObjectByName('gate_led');
        if (led) {
          const glow = led.getObjectByName('led_glow');
          if (glow) {
            glow.material.opacity = 0.3 + Math.sin(Date.now() * 0.006) * 0.4;
          }
        }

        requestAnimationFrame(pulseWhileWaiting);
      }
      pulseWhileWaiting();
    }
  }

  function animatePhase2() {
    const phase2Duration = 2000 / speed;
    const phase2Start = Date.now();

    function animate() {
      const elapsed = Date.now() - phase2Start;
      const progress = Math.min(elapsed / phase2Duration, 1);

      // Gate opens
      const arm = gate.getObjectByName('gate_arm');
      if (arm) {
        arm.rotation.z = progress * Math.PI / 2;
      }

      // LED goes green
      const led = gate.getObjectByName('gate_led');
      if (led) {
        setLEDColor(led, LED_GREEN);
      }

      // Car proceeds
      if (progress >= 0.3) {
        const t = (progress - 0.3) / 0.7;
        packageCar.position.x = 1 + t * 3;
        if (heroPackage) {
          heroPackage.position.x = 0.35 + t * 3;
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

  requestAnimationFrame(animatePhase1);
}

/**
 * Trigger F7 acknowledge - call this when user clicks ACKNOWLEDGE
 */
export function triggerF7Acknowledge() {
  if (f7AckState.waiting) {
    f7AckState.waiting = false;
    f7AckState.acknowledged = true;
    if (f7AckState.continueAnimation) {
      f7AckState.continueAnimation();
    }
  }
}

/**
 * Check if F7 is waiting for acknowledge
 */
export function isF7Waiting() {
  return f7AckState.waiting;
}

/**
 * F8: Delivery Completion
 * Parcel moves to porch -> GREEN DELIVERED beacon illuminates
 */
export function animateF8(speed = 1, onComplete) {
  cleanupStage();

  const heroPackage = getHeroPackage();

  // Create delivery porch
  const porch = createDeliveryPorch();
  porch.position.set(0, 0, 0);
  addToScene(porch);
  stageObjects.push(porch);

  // Position hero package approaching
  if (heroPackage) {
    heroPackage.position.set(-2, 0.3, 1.5);
  }

  const totalDuration = 5000 / speed;
  const startTime = Date.now();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / totalDuration, 1);

    // Phase 1: Package approaches (0-50%)
    if (progress < 0.5 && heroPackage) {
      const t = progress / 0.5;
      heroPackage.position.x = -2 + t * 1.5;
      heroPackage.position.z = 1.5 - t * 1;
    }

    // Phase 2: Package on porch (50-70%)
    if (progress >= 0.5 && progress < 0.7 && heroPackage) {
      const t = (progress - 0.5) / 0.2;
      heroPackage.position.set(-0.5, 0.25 + t * 0.1, 0.5);
    }

    // Phase 3: DELIVERED beacon (70-100%)
    if (progress >= 0.7) {
      const beacon = porch.getObjectByName('delivered_beacon');
      if (beacon) {
        beacon.visible = true;
        const glow = beacon.getObjectByName('led_glow');
        if (glow) {
          glow.material.opacity = 0.4 + Math.sin(Date.now() * 0.004) * 0.3;
        }
      }

      // Pulse delivery spot
      const spot = porch.getObjectByName('delivery_spot');
      if (spot) {
        spot.material.opacity = 0.5 + Math.sin(Date.now() * 0.003) * 0.3;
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
 * Cleanup all final mile assets
 */
export function cleanupFinalMile() {
  cleanupStage();
  f7AckState.waiting = false;
  f7AckState.acknowledged = false;
}
