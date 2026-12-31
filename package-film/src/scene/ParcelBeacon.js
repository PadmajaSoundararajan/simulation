/**
 * ParcelBeacon - Glowing beacon above parcel for wide shots
 * Drawn on top of everything, always visible
 */

import * as THREE from 'three';

export class ParcelBeacon {
  constructor(scene) {
    this.scene = scene;
    this.beacon = this.createBeacon();
    this.isVisible = false;
    this.targetIntensity = 0;
    this.currentIntensity = 0;
  }

  createBeacon() {
    const group = new THREE.Group();
    group.name = 'parcelBeacon';

    // Main glow sphere
    const glowGeometry = new THREE.SphereGeometry(0.15, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffb500, // UPS amber
      transparent: true,
      opacity: 0.9,
      depthTest: false, // Always on top
      depthWrite: false
    });
    this.glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
    group.add(this.glowSphere);

    // Outer glow ring
    const ringGeometry = new THREE.RingGeometry(0.2, 0.35, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffb500,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false
    });
    this.glowRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.glowRing.rotation.x = -Math.PI / 2; // Horizontal
    group.add(this.glowRing);

    // Vertical beam (subtle)
    const beamGeometry = new THREE.CylinderGeometry(0.02, 0.08, 0.5, 8);
    const beamMaterial = new THREE.MeshBasicMaterial({
      color: 0xffb500,
      transparent: true,
      opacity: 0.3,
      depthTest: false,
      depthWrite: false
    });
    this.beam = new THREE.Mesh(beamGeometry, beamMaterial);
    this.beam.position.y = -0.25;
    group.add(this.beam);

    // Pulsing outer halo
    const haloGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const haloMaterial = new THREE.MeshBasicMaterial({
      color: 0xffb500,
      transparent: true,
      opacity: 0.2,
      depthTest: false,
      depthWrite: false
    });
    this.halo = new THREE.Mesh(haloGeometry, haloMaterial);
    group.add(this.halo);

    group.visible = false;
    group.renderOrder = 999; // Render last (on top)

    this.scene.add(group);
    return group;
  }

  /**
   * Update beacon position and visibility
   * @param {THREE.Vector3} parcelPos - Parcel world position
   * @param {number} t - Animation time for pulsing
   * @param {boolean} isWideShot - Whether this is a wide/establishing shot
   */
  update(parcelPos, t, isWideShot = false) {
    // Position above parcel
    this.beacon.position.copy(parcelPos);
    this.beacon.position.y += 0.8; // Float above parcel

    // Target intensity based on shot type
    this.targetIntensity = isWideShot ? 1.0 : 0.0;

    // Smooth intensity transition
    this.currentIntensity += (this.targetIntensity - this.currentIntensity) * 0.15;

    // Update visibility
    const shouldBeVisible = this.currentIntensity > 0.05;
    this.beacon.visible = shouldBeVisible;

    if (shouldBeVisible) {
      const intensity = this.currentIntensity;

      // Pulsing animation
      const pulse = 0.8 + 0.2 * Math.sin(t * 4);
      const fastPulse = 0.9 + 0.1 * Math.sin(t * 8);

      // Update materials
      this.glowSphere.material.opacity = 0.9 * intensity * pulse;
      this.glowRing.material.opacity = 0.5 * intensity * fastPulse;
      this.beam.material.opacity = 0.3 * intensity;
      this.halo.material.opacity = 0.2 * intensity * pulse;

      // Scale halo for pulse effect
      const haloScale = 1 + 0.3 * Math.sin(t * 3);
      this.halo.scale.setScalar(haloScale);

      // Rotate ring
      this.glowRing.rotation.z = t * 0.5;
    }
  }

  /**
   * Force show beacon (for visibility override)
   */
  show() {
    this.targetIntensity = 1.0;
  }

  /**
   * Force hide beacon
   */
  hide() {
    this.targetIntensity = 0.0;
  }

  /**
   * Check if beacon is currently visible
   */
  getVisible() {
    return this.beacon.visible;
  }

  /**
   * Get beacon position for visibility checking
   */
  getPosition() {
    return this.beacon.position.clone();
  }
}
