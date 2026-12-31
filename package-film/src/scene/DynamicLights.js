/**
 * DynamicLights - Manages artificial lights that turn on at night
 * Streetlamps, runway lights, building windows, vehicle headlights
 */

import * as THREE from 'three';

// Light configurations
const STREETLAMP_COLOR = 0xffcc66;
const RUNWAY_COLOR = 0x44ff44;
const WINDOW_COLOR = 0xffeeaa;
const HEADLIGHT_COLOR = 0xffffff;

export class DynamicLights {
  constructor(scene) {
    this.scene = scene;
    this.lights = [];
    this.windowMeshes = [];
    this.headlightMeshes = [];
    this.intensity = 0;

    this.createStreetlamps();
    this.createRunwayLights();
  }

  /**
   * Create streetlamp lights along roads
   */
  createStreetlamps() {
    // Streetlamp positions along roads (left side city area)
    const lampPositions = [
      // Main vertical road
      { x: 1.5, z: 2 },
      { x: 1.5, z: 4 },
      { x: 1.5, z: 6 },
      // Horizontal roads
      { x: 0.5, z: 3 },
      { x: 0.5, z: 5 },
      // Near logistics hub
      { x: 3, z: 1 },
      { x: 5, z: 1 },
      { x: 7, z: 1 },
      // City lanes area
      { x: 9, z: 3 },
      { x: 9, z: 5 }
    ];

    lampPositions.forEach((pos, i) => {
      // Light source
      const light = new THREE.PointLight(STREETLAMP_COLOR, 0, 3);
      light.position.set(pos.x, 0.8, pos.z);
      this.scene.add(light);

      // Lamp glow mesh
      const glowGeom = new THREE.SphereGeometry(0.05, 8, 8);
      const glowMat = new THREE.MeshBasicMaterial({
        color: STREETLAMP_COLOR,
        transparent: true,
        opacity: 0
      });
      const glow = new THREE.Mesh(glowGeom, glowMat);
      glow.position.copy(light.position);
      this.scene.add(glow);

      this.lights.push({
        type: 'streetlamp',
        light,
        glow,
        baseIntensity: 0.4,
        delay: i * 0.05 // Stagger turn-on
      });
    });
  }

  /**
   * Create runway edge lights
   */
  createRunwayLights() {
    // Runway is at top-left, 5.50 x 1.38
    const runwayStart = { x: 0, z: 7.63 };
    const runwayEnd = { x: 5.5, z: 7.63 };
    const runwayWidth = 1.38;

    // Edge lights along runway
    const numLights = 8;
    for (let i = 0; i < numLights; i++) {
      const t = i / (numLights - 1);
      const x = runwayStart.x + t * (runwayEnd.x - runwayStart.x);

      // Both edges
      [runwayStart.z, runwayStart.z + runwayWidth].forEach((z, side) => {
        const light = new THREE.PointLight(RUNWAY_COLOR, 0, 1.5);
        light.position.set(x, 0.05, z);
        this.scene.add(light);

        const glowGeom = new THREE.SphereGeometry(0.03, 6, 6);
        const glowMat = new THREE.MeshBasicMaterial({
          color: RUNWAY_COLOR,
          transparent: true,
          opacity: 0
        });
        const glow = new THREE.Mesh(glowGeom, glowMat);
        glow.position.copy(light.position);
        this.scene.add(glow);

        this.lights.push({
          type: 'runway',
          light,
          glow,
          baseIntensity: 0.3,
          delay: i * 0.02,
          blink: side === 0 // One side blinks
        });
      });
    }

    // Threshold lights (brighter at ends)
    const thresholdPositions = [
      { x: 0.1, z: runwayStart.z + runwayWidth / 2 },
      { x: 5.4, z: runwayStart.z + runwayWidth / 2 }
    ];

    thresholdPositions.forEach((pos, i) => {
      const light = new THREE.PointLight(0xff4444, 0, 2);
      light.position.set(pos.x, 0.1, pos.z);
      this.scene.add(light);

      const glowGeom = new THREE.SphereGeometry(0.05, 8, 8);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xff4444,
        transparent: true,
        opacity: 0
      });
      const glow = new THREE.Mesh(glowGeom, glowMat);
      glow.position.copy(light.position);
      this.scene.add(glow);

      this.lights.push({
        type: 'threshold',
        light,
        glow,
        baseIntensity: 0.5,
        delay: 0
      });
    });
  }

  /**
   * Register a window for lighting effects
   * @param {THREE.Mesh} mesh - Window mesh
   * @param {THREE.Color} originalColor - Original emissive color
   */
  registerWindow(mesh, originalColor = null) {
    this.windowMeshes.push({
      mesh,
      originalEmissive: originalColor || new THREE.Color(0x000000),
      litEmissive: new THREE.Color(WINDOW_COLOR),
      litIntensity: 0.5
    });
  }

  /**
   * Register a vehicle for headlight effects
   * @param {THREE.Object3D} vehicle - Vehicle object
   * @param {Array} headlightPositions - Local positions of headlights
   */
  registerVehicle(vehicle, headlightPositions = []) {
    const lights = [];

    headlightPositions.forEach(localPos => {
      const light = new THREE.SpotLight(HEADLIGHT_COLOR, 0, 5, Math.PI / 6, 0.5);
      light.position.copy(localPos);
      vehicle.add(light);

      // Target in front of vehicle
      const target = new THREE.Object3D();
      target.position.set(localPos.x, localPos.y, localPos.z + 2);
      vehicle.add(target);
      light.target = target;

      lights.push({ light, baseIntensity: 1.0 });
    });

    this.headlightMeshes.push({ vehicle, lights });
  }

  /**
   * Update all dynamic lights based on intensity (0-1)
   * @param {number} intensity - 0 = off, 1 = full brightness
   * @param {number} time - Animation time for effects
   */
  update(intensity, time) {
    this.intensity = Math.max(0, Math.min(1, intensity));

    // Update point lights
    this.lights.forEach(item => {
      let targetIntensity = this.intensity * item.baseIntensity;

      // Apply turn-on delay
      const delayedIntensity = Math.max(0, (this.intensity - item.delay) / (1 - item.delay));
      targetIntensity = delayedIntensity * item.baseIntensity;

      // Blinking effect for some lights
      if (item.blink && this.intensity > 0.5) {
        targetIntensity *= 0.7 + 0.3 * Math.sin(time * 3);
      }

      // Smooth transition
      item.light.intensity += (targetIntensity - item.light.intensity) * 0.1;

      // Update glow mesh
      if (item.glow) {
        const opacity = Math.min(1, item.light.intensity * 2);
        item.glow.material.opacity = opacity;
      }
    });

    // Update windows
    this.windowMeshes.forEach(item => {
      if (item.mesh.material && item.mesh.material.emissive) {
        const targetEmissive = this.intensity > 0.3
          ? item.litEmissive.clone().multiplyScalar(this.intensity * item.litIntensity)
          : item.originalEmissive;

        item.mesh.material.emissive.lerp(targetEmissive, 0.1);
        item.mesh.material.emissiveIntensity = this.intensity * 0.5;
      }
    });

    // Update headlights
    this.headlightMeshes.forEach(item => {
      item.lights.forEach(lightData => {
        lightData.light.intensity += (this.intensity * lightData.baseIntensity - lightData.light.intensity) * 0.1;
      });
    });
  }

  /**
   * Force all lights to a specific state
   */
  setImmediate(intensity) {
    this.intensity = intensity;

    this.lights.forEach(item => {
      item.light.intensity = intensity * item.baseIntensity;
      if (item.glow) {
        item.glow.material.opacity = Math.min(1, item.light.intensity * 2);
      }
    });
  }
}
