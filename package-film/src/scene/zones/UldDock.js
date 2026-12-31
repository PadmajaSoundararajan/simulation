import * as THREE from 'three';
import layout from '../layout.json';
import { materials } from '../Materials.js';

export class UldDock {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'uldDock';

    this.createUldArea();
    this.createTugRoute();
    this.createDockingArea();
    this.createTug();
    this.createULDs();

    scene.add(this.group);
  }

  createUldArea() {
    const u = layout.uldArea;

    // ULD staging platform
    const platformGeom = new THREE.BoxGeometry(1.5, 0.02, 0.8);
    const platform = new THREE.Mesh(platformGeom, materials.belt);
    platform.position.set(u.x + 0.75, 0.01, u.z + 0.4);
    platform.receiveShadow = true;
    this.group.add(platform);
  }

  createTugRoute() {
    const t = layout.tugRoute;

    // Route markings (yellow dashed line)
    const dashGeom = new THREE.PlaneGeometry(0.1, 0.03);
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });

    const numDashes = Math.floor(t.length / 0.2);
    for (let i = 0; i < numDashes; i++) {
      const dash = new THREE.Mesh(dashGeom, yellowMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(t.x + 0.1 + i * 0.2, 0.015, t.z);
      this.group.add(dash);
    }
  }

  createDockingArea() {
    const d = layout.dockingArea;

    // Dock platform
    const dockGeom = new THREE.BoxGeometry(d.width, 0.05, d.depth);
    const dock = new THREE.Mesh(dockGeom, materials.belt);
    dock.position.set(d.x + d.width / 2, 0.025, d.z + d.depth / 2);
    dock.receiveShadow = true;
    this.group.add(dock);

    // Dock shelter/canopy
    const canopyGeom = new THREE.BoxGeometry(d.width * 0.8, 0.02, 0.4);
    const canopy = new THREE.Mesh(canopyGeom, materials.metal);
    canopy.position.set(d.x + d.width / 2, 0.5, d.z + d.depth - 0.2);
    canopy.castShadow = true;
    this.group.add(canopy);

    // Support pillars
    const pillarGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6);
    const pillarPositions = [
      [d.x + 0.3, d.z + d.depth - 0.2],
      [d.x + d.width - 0.3, d.z + d.depth - 0.2]
    ];

    pillarPositions.forEach(([x, z]) => {
      const pillar = new THREE.Mesh(pillarGeom, materials.metal);
      pillar.position.set(x, 0.25, z);
      pillar.castShadow = true;
      this.group.add(pillar);
    });

    // Loading bay markings
    const lineGeom = new THREE.PlaneGeometry(0.02, d.depth * 0.6);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(lineGeom, whiteMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(d.x + 0.4 + i * 0.6, 0.03, d.z + d.depth / 2);
      this.group.add(line);
    }
  }

  createTug() {
    const v = layout.vehicles.tug;
    const t = layout.tugRoute;

    const tugGroup = new THREE.Group();
    tugGroup.name = 'tug';

    // Tug body
    const bodyGeom = new THREE.BoxGeometry(v.width, v.height, v.depth);
    const body = new THREE.Mesh(bodyGeom, materials.tug);
    body.position.y = v.height / 2 + 0.02;
    body.castShadow = true;
    tugGroup.add(body);

    // Cab
    const cabGeom = new THREE.BoxGeometry(v.width * 0.6, v.height * 0.6, v.depth * 0.5);
    const cab = new THREE.Mesh(cabGeom, materials.tug);
    cab.position.set(0, v.height + 0.02, v.depth * 0.1);
    cab.castShadow = true;
    tugGroup.add(cab);

    // Wheels
    const wheelGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

    [[-v.width/2 - 0.01, -v.depth/3], [-v.width/2 - 0.01, v.depth/3],
     [v.width/2 + 0.01, -v.depth/3], [v.width/2 + 0.01, v.depth/3]].forEach(([x, z]) => {
      const wheel = new THREE.Mesh(wheelGeom, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.03, z);
      tugGroup.add(wheel);
    });

    // Flashing light
    const lightGeom = new THREE.SphereGeometry(0.02, 6, 6);
    const orangeMat = new THREE.MeshBasicMaterial({ color: 0xff8800 });
    const flashLight = new THREE.Mesh(lightGeom, orangeMat);
    flashLight.position.set(0, v.height + v.height * 0.6 + 0.04, v.depth * 0.1);
    tugGroup.add(flashLight);

    tugGroup.position.set(t.x + 1.5, 0, t.z);
    this.group.add(tugGroup);
    this.tug = tugGroup;
  }

  createULDs() {
    const u = layout.props.uld;
    const area = layout.uldArea;

    // Create 3 ULDs in staging area
    for (let i = 0; i < 3; i++) {
      const uldGroup = new THREE.Group();
      uldGroup.name = `uld_${i}`;

      // Main container
      const containerGeom = new THREE.BoxGeometry(u.width, u.height, u.depth);
      const container = new THREE.Mesh(containerGeom, materials.uld);
      container.position.y = u.height / 2;
      container.castShadow = true;
      uldGroup.add(container);

      // Reinforcement bars
      const barGeom = new THREE.BoxGeometry(u.width + 0.02, 0.02, 0.02);
      const barMat = new THREE.MeshStandardMaterial({ color: 0x666666 });

      [0.1, u.height / 2, u.height - 0.1].forEach(y => {
        const bar = new THREE.Mesh(barGeom, barMat);
        bar.position.set(0, y, u.depth / 2);
        uldGroup.add(bar);
      });

      uldGroup.position.set(
        area.x + 0.4 + i * 0.7,
        0,
        area.z + 0.3
      );
      this.group.add(uldGroup);
    }
  }

  getTug() {
    return this.tug;
  }
}
