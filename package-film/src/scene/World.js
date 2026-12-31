import * as THREE from 'three';
import layout from './layout.json';
import { materials, COLORS } from './Materials.js';

export class World {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.skyNight);

    this.setupLighting();
    this.createGround();
  }

  setupLighting() {
    // Ambient light for base illumination
    const ambient = new THREE.AmbientLight(COLORS.ambientLight, 0.4);
    this.scene.add(ambient);

    // Main directional light (moon/night)
    const moonLight = new THREE.DirectionalLight(0x8888ff, 0.3);
    moonLight.position.set(5, 10, 5);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    moonLight.shadow.camera.near = 0.5;
    moonLight.shadow.camera.far = 50;
    moonLight.shadow.camera.left = -15;
    moonLight.shadow.camera.right = 15;
    moonLight.shadow.camera.top = 15;
    moonLight.shadow.camera.bottom = -15;
    this.scene.add(moonLight);

    // Warm fill light from city
    const cityGlow = new THREE.PointLight(0xffaa44, 0.5, 20);
    cityGlow.position.set(5.5, 2, 4.5);
    this.scene.add(cityGlow);

    // Runway lights glow
    const runwayGlow = new THREE.PointLight(0x44ff44, 0.3, 10);
    runwayGlow.position.set(2.75, 0.5, 8);
    this.scene.add(runwayGlow);
  }

  createGround() {
    // Main ground plane
    const groundGeom = new THREE.PlaneGeometry(
      layout.meta.overallWidth,
      layout.meta.overallDepth
    );
    const ground = new THREE.Mesh(groundGeom, materials.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(
      layout.meta.overallWidth / 2,
      0,
      layout.meta.overallDepth / 2
    );
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Grid overlay for development reference
    this.gridHelper = new THREE.GridHelper(
      Math.max(layout.meta.overallWidth, layout.meta.overallDepth),
      Math.max(layout.meta.overallWidth, layout.meta.overallDepth),
      0x444444,
      0x222222
    );
    this.gridHelper.position.set(
      layout.meta.overallWidth / 2,
      0.001,
      layout.meta.overallDepth / 2
    );
    this.gridHelper.visible = false; // Toggle for debug
    this.scene.add(this.gridHelper);
  }

  toggleGrid(visible) {
    this.gridHelper.visible = visible;
  }

  getScene() {
    return this.scene;
  }
}
