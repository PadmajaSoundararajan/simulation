import * as THREE from 'three';
import layout from './layout.json';
import { materials, COLORS } from './Materials.js';

export class HeroParcel {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'heroParcel';

    this.createParcel();
    this.createHalo();

    // Initial position (on the jet, in cargo hold)
    this.group.position.set(2.75, 0.2, 8.3);

    scene.add(this.group);
  }

  createParcel() {
    const p = layout.heroParcel;
    const scale = p.displayScale;

    // Main parcel box (2x size for visibility)
    const parcelGeom = new THREE.BoxGeometry(
      p.width * scale,
      p.height * scale,
      p.depth * scale
    );
    const parcel = new THREE.Mesh(parcelGeom, materials.parcel);
    parcel.position.y = (p.height * scale) / 2;
    parcel.castShadow = true;
    this.group.add(parcel);
    this.parcel = parcel;

    // Shipping label (white rectangle on top)
    const labelGeom = new THREE.PlaneGeometry(
      p.width * scale * 0.6,
      p.depth * scale * 0.4
    );
    const labelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const label = new THREE.Mesh(labelGeom, labelMat);
    label.rotation.x = -Math.PI / 2;
    label.position.y = p.height * scale + 0.001;
    this.group.add(label);

    // Barcode lines on label
    const barcodeGeom = new THREE.PlaneGeometry(
      p.width * scale * 0.4,
      0.005
    );
    const barcodeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

    for (let i = 0; i < 5; i++) {
      const line = new THREE.Mesh(barcodeGeom, barcodeMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(
        0,
        p.height * scale + 0.002,
        -p.depth * scale * 0.1 + i * 0.01
      );
      this.group.add(line);
    }

    // Tape strips
    const tapeGeom = new THREE.BoxGeometry(
      p.width * scale * 0.15,
      0.002,
      p.depth * scale + 0.01
    );
    const tapeMat = new THREE.MeshBasicMaterial({ color: 0xd4a574 });

    const tape = new THREE.Mesh(tapeGeom, tapeMat);
    tape.position.y = p.height * scale + 0.002;
    this.group.add(tape);
  }

  createHalo() {
    const p = layout.heroParcel;
    const scale = p.displayScale;

    // Soft amber halo around the parcel
    const haloSize = Math.max(p.width, p.depth) * scale * 2.5;

    // Ground halo (glow on floor)
    const groundHaloGeom = new THREE.CircleGeometry(haloSize, 32);
    const groundHaloMat = new THREE.MeshBasicMaterial({
      color: p.haloColor,
      transparent: true,
      opacity: p.haloIntensity * 0.3,
      side: THREE.DoubleSide
    });
    const groundHalo = new THREE.Mesh(groundHaloGeom, groundHaloMat);
    groundHalo.rotation.x = -Math.PI / 2;
    groundHalo.position.y = 0.005;
    this.group.add(groundHalo);
    this.groundHalo = groundHalo;

    // Surrounding glow (sphere)
    const glowGeom = new THREE.SphereGeometry(haloSize * 0.6, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color: p.haloColor,
      transparent: true,
      opacity: p.haloIntensity * 0.15,
      side: THREE.BackSide
    });
    const glow = new THREE.Mesh(glowGeom, glowMat);
    glow.position.y = p.height * scale / 2;
    this.group.add(glow);
    this.glow = glow;

    // Point light for ambient glow
    this.haloLight = new THREE.PointLight(
      parseInt(p.haloColor.replace('#', '0x')),
      0.5,
      0.5
    );
    this.haloLight.position.y = p.height * scale / 2;
    this.group.add(this.haloLight);
  }

  // Set parcel position (for animation)
  setPosition(x, y, z) {
    this.group.position.set(x, y, z);
  }

  // Get current position
  getPosition() {
    return this.group.position.clone();
  }

  // Set rotation (for conveyor belt, etc.)
  setRotation(y) {
    this.parcel.rotation.y = y;
  }

  // Pulse the halo (for emphasis during key moments)
  pulseHalo(intensity) {
    if (this.glow) {
      this.glow.material.opacity = layout.heroParcel.haloIntensity * intensity * 0.15;
    }
    if (this.groundHalo) {
      this.groundHalo.material.opacity = layout.heroParcel.haloIntensity * intensity * 0.3;
    }
    if (this.haloLight) {
      this.haloLight.intensity = 0.5 * intensity;
    }
  }

  getGroup() {
    return this.group;
  }
}
