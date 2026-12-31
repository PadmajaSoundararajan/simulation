/**
 * DayNightCycle - Manages day-to-night transitions for cinematic films
 * Sun angle, sky color, shadow direction, ambient light
 *
 * Timeline: 0.0 = morning, 0.4 = midday, 0.7 = golden hour, 1.0 = night
 */

import * as THREE from 'three';

// Color presets for different times of day
const SKY_COLORS = {
  morning: new THREE.Color(0x87ceeb),    // Light blue
  midday: new THREE.Color(0x6bb3d9),     // Bright blue
  goldenHour: new THREE.Color(0xff8c42), // Orange
  sunset: new THREE.Color(0x4a1942),     // Purple
  night: new THREE.Color(0x0a0a1a)       // Deep navy
};

const SUN_COLORS = {
  morning: new THREE.Color(0xfff4e6),    // Warm white
  midday: new THREE.Color(0xffffff),     // Pure white
  goldenHour: new THREE.Color(0xff9500), // Golden
  sunset: new THREE.Color(0xff4500),     // Orange-red
  night: new THREE.Color(0x4466aa)       // Moon blue
};

const AMBIENT_COLORS = {
  morning: new THREE.Color(0xc9d6e3),
  midday: new THREE.Color(0xffffff),
  goldenHour: new THREE.Color(0xffcc88),
  sunset: new THREE.Color(0x9966aa),
  night: new THREE.Color(0x2233aa)
};

// Time markers (normalized 0-1)
const TIME_POINTS = {
  morning: 0.0,
  midday: 0.35,
  goldenHour: 0.65,
  sunset: 0.8,
  night: 1.0
};

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;

    // Create sun/moon light
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 50;
    this.sunLight.shadow.camera.left = -15;
    this.sunLight.shadow.camera.right = 15;
    this.sunLight.shadow.camera.top = 15;
    this.sunLight.shadow.camera.bottom = -15;
    this.sunLight.shadow.bias = -0.0001;
    scene.add(this.sunLight);

    // Create ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(this.ambientLight);

    // Hemisphere light for natural sky bounce
    this.hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x2d4a22, 0.3);
    scene.add(this.hemiLight);

    // Store original background
    this.currentTimeOfDay = 0;

    // Center of scene for sun orbit
    this.sceneCenter = new THREE.Vector3(5.5, 0, 4.5);
    this.sunRadius = 15;
    this.sunHeight = 12;
  }

  /**
   * Interpolate between colors based on time
   */
  lerpColors(colors, t) {
    const times = Object.values(TIME_POINTS);
    const names = Object.keys(TIME_POINTS);

    // Find surrounding time points
    let lowerIdx = 0;
    for (let i = 0; i < times.length - 1; i++) {
      if (t >= times[i] && t <= times[i + 1]) {
        lowerIdx = i;
        break;
      }
    }

    const lowerTime = times[lowerIdx];
    const upperTime = times[lowerIdx + 1] || times[times.length - 1];
    const lowerName = names[lowerIdx];
    const upperName = names[lowerIdx + 1] || names[names.length - 1];

    const localT = upperTime > lowerTime
      ? (t - lowerTime) / (upperTime - lowerTime)
      : 0;

    const color1 = colors[lowerName];
    const color2 = colors[upperName];

    return new THREE.Color().lerpColors(color1, color2, localT);
  }

  /**
   * Update cycle based on normalized time (0-1)
   * @param {number} normalizedTime - 0 = start of film, 1 = end of film
   */
  update(normalizedTime) {
    this.currentTimeOfDay = Math.max(0, Math.min(1, normalizedTime));
    const t = this.currentTimeOfDay;

    // Update sky color
    const skyColor = this.lerpColors(SKY_COLORS, t);
    this.scene.background = skyColor;

    // Update sun position (arc from east to west)
    const sunAngle = -Math.PI * 0.3 + t * Math.PI * 0.6; // -54 to +54 degrees
    const sunElevation = Math.sin((1 - t) * Math.PI) * this.sunHeight; // Higher at midday

    this.sunLight.position.set(
      this.sceneCenter.x + Math.cos(sunAngle) * this.sunRadius,
      Math.max(2, sunElevation), // Keep minimum height
      this.sceneCenter.z + Math.sin(sunAngle) * this.sunRadius * 0.5
    );
    this.sunLight.target.position.copy(this.sceneCenter);
    this.sunLight.target.updateMatrixWorld();

    // Update sun color and intensity
    const sunColor = this.lerpColors(SUN_COLORS, t);
    this.sunLight.color.copy(sunColor);

    // Sun intensity: bright during day, dim at night
    const dayIntensity = Math.sin((1 - t * 0.8) * Math.PI);
    this.sunLight.intensity = Math.max(0.2, dayIntensity * 1.2);

    // Update ambient
    const ambientColor = this.lerpColors(AMBIENT_COLORS, t);
    this.ambientLight.color.copy(ambientColor);
    this.ambientLight.intensity = 0.3 + (1 - t) * 0.3; // Dimmer at night

    // Update hemisphere light
    this.hemiLight.color.copy(skyColor);
    this.hemiLight.intensity = 0.2 + (1 - t) * 0.2;

    return {
      isNight: t > 0.75,
      isGoldenHour: t > 0.55 && t < 0.75,
      isDaytime: t < 0.55,
      lightsOn: t > 0.6 // Turn on artificial lights
    };
  }

  /**
   * Get current state for lights control
   */
  shouldLightsBeOn() {
    return this.currentTimeOfDay > 0.6;
  }

  /**
   * Get intensity multiplier for artificial lights (brighter at night)
   */
  getArtificialLightIntensity() {
    if (this.currentTimeOfDay < 0.5) return 0;
    return Math.min(1, (this.currentTimeOfDay - 0.5) * 2);
  }
}
