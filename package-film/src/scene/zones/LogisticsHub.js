import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS } from '../Materials.js';

export class LogisticsHub {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'logisticsHub';
    this.vans = [];

    this.createHub();
    this.createSorting01();
    this.createVans();
    this.createBeltConnection();

    scene.add(this.group);
  }

  createHub() {
    const h = layout.logisticsHub;

    const hubGroup = new THREE.Group();
    hubGroup.name = 'hub';

    // Main building
    const buildingGeom = new THREE.BoxGeometry(h.width, h.height, h.depth);
    const buildingMat = new THREE.MeshStandardMaterial({
      color: COLORS.upsBrown,
      roughness: 0.6
    });
    const building = new THREE.Mesh(buildingGeom, buildingMat);
    building.position.y = h.height / 2;
    building.castShadow = true;
    building.receiveShadow = true;
    hubGroup.add(building);

    // Roof
    const roofGeom = new THREE.BoxGeometry(h.width + 0.1, 0.03, h.depth + 0.1);
    const roof = new THREE.Mesh(roofGeom, materials.roof);
    roof.position.y = h.height + 0.015;
    roof.castShadow = true;
    hubGroup.add(roof);

    // UPS text placeholder (gold bar)
    const signGeom = new THREE.BoxGeometry(0.6, 0.1, 0.02);
    const signMat = new THREE.MeshBasicMaterial({ color: COLORS.upsGold });
    const sign = new THREE.Mesh(signGeom, signMat);
    sign.position.set(0, h.height * 0.7, h.depth / 2 + 0.02);
    hubGroup.add(sign);

    // Loading dock doors
    const doorGeom = new THREE.PlaneGeometry(0.3, 0.25);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x404040 });

    for (let i = 0; i < 4; i++) {
      const door = new THREE.Mesh(doorGeom, doorMat);
      door.position.set(-h.width / 2 + 0.3 + i * 0.4, 0.15, h.depth / 2 + 0.01);
      hubGroup.add(door);
    }

    // Interior lights (visible through doors)
    const lightGeom = new THREE.PlaneGeometry(0.25, 0.2);
    const lightMat = new THREE.MeshBasicMaterial({
      color: 0xffffcc,
      transparent: true,
      opacity: 0.3
    });

    for (let i = 0; i < 4; i++) {
      const light = new THREE.Mesh(lightGeom, lightMat);
      light.position.set(-h.width / 2 + 0.3 + i * 0.4, 0.15, h.depth / 2 + 0.005);
      hubGroup.add(light);
    }

    hubGroup.position.set(h.x + h.width / 2, 0, h.z + h.depth / 2);
    this.group.add(hubGroup);
  }

  createSorting01() {
    const s = layout.sorting01;

    const sortingGroup = new THREE.Group();
    sortingGroup.name = 'sorting01';

    // Central sorting platform
    const platformGeom = new THREE.BoxGeometry(s.width, 0.05, s.depth);
    const platformMat = new THREE.MeshStandardMaterial({ color: 0x3a3a4a });
    const platform = new THREE.Mesh(platformGeom, platformMat);
    platform.position.y = 0.025;
    platform.receiveShadow = true;
    sortingGroup.add(platform);

    // Sorting tables (3 rows)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const tableGroup = new THREE.Group();

        // Table top
        const tableGeom = new THREE.BoxGeometry(s.tableWidth, 0.03, s.tableDepth);
        const table = new THREE.Mesh(tableGeom, materials.belt);
        table.position.y = 0.4;
        table.receiveShadow = true;
        table.castShadow = true;
        tableGroup.add(table);

        // Legs
        const legGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x444444 });

        [
          [-s.tableWidth / 2 + 0.05, s.tableDepth / 2 - 0.03],
          [-s.tableWidth / 2 + 0.05, -s.tableDepth / 2 + 0.03],
          [s.tableWidth / 2 - 0.05, s.tableDepth / 2 - 0.03],
          [s.tableWidth / 2 - 0.05, -s.tableDepth / 2 + 0.03]
        ].forEach(([x, z]) => {
          const leg = new THREE.Mesh(legGeom, legMat);
          leg.position.set(x, 0.2, z);
          tableGroup.add(leg);
        });

        tableGroup.position.set(
          -s.width / 2 + 0.5 + col * 0.6,
          0,
          -s.depth / 2 + 1 + row * 1.5
        );
        sortingGroup.add(tableGroup);
      }
    }

    // Central conveyor (connecting to hub)
    const conveyorGeom = new THREE.BoxGeometry(0.2, 0.08, s.depth * 0.6);
    const conveyor = new THREE.Mesh(conveyorGeom, materials.belt);
    conveyor.position.set(0, 0.04, -s.depth * 0.15);
    conveyor.receiveShadow = true;
    sortingGroup.add(conveyor);

    // Overhead signage
    const signGeom = new THREE.BoxGeometry(0.6, 0.08, 0.02);
    const signMat = new THREE.MeshBasicMaterial({ color: 0x0066cc });
    const sign = new THREE.Mesh(signGeom, signMat);
    sign.position.set(0, 0.8, -s.depth / 2 + 0.5);
    sortingGroup.add(sign);

    sortingGroup.position.set(s.x + s.width / 2, 0, s.z + s.depth / 2);
    this.group.add(sortingGroup);
  }

  createVans() {
    const v = layout.vehicles.van;
    const s = layout.sorting01;

    // 3 delivery vans positioned at sorting output
    for (let i = 0; i < 3; i++) {
      const vanGroup = new THREE.Group();
      vanGroup.name = `van_${i}`;

      // Van body
      const bodyGeom = new THREE.BoxGeometry(v.length, v.height, v.width);
      const body = new THREE.Mesh(bodyGeom, materials.van);
      body.position.y = v.height / 2 + 0.02;
      body.castShadow = true;
      vanGroup.add(body);

      // Cab (front section)
      const cabGeom = new THREE.BoxGeometry(v.length * 0.3, v.height * 0.8, v.width * 0.9);
      const cab = new THREE.Mesh(cabGeom, materials.van);
      cab.position.set(v.length * 0.35, v.height * 0.4 + 0.02, 0);
      cab.castShadow = true;
      vanGroup.add(cab);

      // Windshield
      const windshieldGeom = new THREE.PlaneGeometry(v.width * 0.7, v.height * 0.4);
      const windshieldMat = new THREE.MeshStandardMaterial({
        color: 0x87ceeb,
        transparent: true,
        opacity: 0.7
      });
      const windshield = new THREE.Mesh(windshieldGeom, windshieldMat);
      windshield.position.set(v.length * 0.5 + 0.01, v.height * 0.6 + 0.02, 0);
      windshield.rotation.y = Math.PI / 2;
      vanGroup.add(windshield);

      // Wheels
      const wheelGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.02, 8);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

      [
        [v.length * 0.3, v.width / 2 + 0.01],
        [v.length * 0.3, -v.width / 2 - 0.01],
        [-v.length * 0.3, v.width / 2 + 0.01],
        [-v.length * 0.3, -v.width / 2 - 0.01]
      ].forEach(([x, z]) => {
        const wheel = new THREE.Mesh(wheelGeom, wheelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.025, z);
        vanGroup.add(wheel);
      });

      // Headlights
      const lightGeom = new THREE.SphereGeometry(0.01, 6, 6);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffcc });

      [-0.05, 0.05].forEach(zOff => {
        const headlight = new THREE.Mesh(lightGeom, lightMat);
        headlight.position.set(v.length * 0.5 + 0.01, v.height * 0.3 + 0.02, zOff);
        vanGroup.add(headlight);
      });

      // Position vans
      vanGroup.position.set(
        s.x - 0.5,
        0,
        s.z + s.depth / 2 - 1 + i * 1.5
      );
      vanGroup.rotation.y = Math.PI; // Face left

      this.group.add(vanGroup);
      this.vans.push(vanGroup);
    }
  }

  createBeltConnection() {
    // Belt connecting scan belt to sorting lanes
    const beltGeom = new THREE.BoxGeometry(2.0, 0.03, 0.15);
    const belt = new THREE.Mesh(beltGeom, materials.belt);
    belt.position.set(9.0, 0.08, 4.0);
    belt.receiveShadow = true;
    this.group.add(belt);

    // Connection to hub
    const hubBeltGeom = new THREE.BoxGeometry(1.5, 0.03, 0.15);
    const hubBelt = new THREE.Mesh(hubBeltGeom, materials.belt);
    hubBelt.position.set(5.5, 0.08, 1.0);
    hubBelt.rotation.y = Math.PI / 4;
    hubBelt.receiveShadow = true;
    this.group.add(hubBelt);
  }

  getVans() {
    return this.vans;
  }
}
