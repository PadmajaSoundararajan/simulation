import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS } from '../Materials.js';

export class CityLanes {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'cityLanes';
    this.trucks = [];

    this.createLanes();
    this.createTrucks();
    this.createSortingTables();

    scene.add(this.group);
  }

  createLanes() {
    const c = layout.cityLanes;

    c.lanes.forEach((lane, index) => {
      const laneGroup = new THREE.Group();
      laneGroup.name = `lane_${lane.code}`;

      // Lane floor/road
      const laneGeom = new THREE.PlaneGeometry(c.laneWidth, c.laneDepth);
      const laneMat = new THREE.MeshStandardMaterial({
        color: 0x2a2a3a,
        roughness: 0.8
      });
      const laneFloor = new THREE.Mesh(laneGeom, laneMat);
      laneFloor.rotation.x = -Math.PI / 2;
      laneFloor.position.set(c.laneWidth / 2, 0.01, 0);
      laneFloor.receiveShadow = true;
      laneGroup.add(laneFloor);

      // Lane marking (arrow pointing left)
      const arrowGroup = this.createArrow();
      arrowGroup.position.set(c.laneWidth / 2, 0.02, 0);
      laneGroup.add(arrowGroup);

      // Lane label background
      const labelBgGeom = new THREE.PlaneGeometry(0.5, 0.15);
      const labelBgMat = new THREE.MeshBasicMaterial({
        color: this.getLaneColor(lane.code)
      });
      const labelBg = new THREE.Mesh(labelBgGeom, labelBgMat);
      labelBg.rotation.x = -Math.PI / 2;
      labelBg.position.set(c.laneWidth - 0.3, 0.02, 0);
      laneGroup.add(labelBg);

      // Side barriers
      const barrierGeom = new THREE.BoxGeometry(c.laneWidth, 0.03, 0.02);
      const barrierMat = new THREE.MeshStandardMaterial({ color: 0xffff00 });

      const topBarrier = new THREE.Mesh(barrierGeom, barrierMat);
      topBarrier.position.set(c.laneWidth / 2, 0.015, c.laneDepth / 2);
      laneGroup.add(topBarrier);

      const bottomBarrier = new THREE.Mesh(barrierGeom, barrierMat);
      bottomBarrier.position.set(c.laneWidth / 2, 0.015, -c.laneDepth / 2);
      laneGroup.add(bottomBarrier);

      laneGroup.position.set(c.x, 0, lane.z);
      this.group.add(laneGroup);
    });
  }

  createArrow() {
    const arrowGroup = new THREE.Group();

    // Arrow shaft
    const shaftGeom = new THREE.PlaneGeometry(0.3, 0.05);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const shaft = new THREE.Mesh(shaftGeom, arrowMat);
    shaft.rotation.x = -Math.PI / 2;
    arrowGroup.add(shaft);

    // Arrow head (triangle)
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 0.08);
    headShape.lineTo(0.1, 0);
    headShape.lineTo(0, -0.08);
    headShape.lineTo(0, 0.08);

    const headGeom = new THREE.ShapeGeometry(headShape);
    const head = new THREE.Mesh(headGeom, arrowMat);
    head.rotation.x = -Math.PI / 2;
    head.rotation.z = Math.PI; // Point left
    head.position.set(-0.2, 0, 0);
    arrowGroup.add(head);

    return arrowGroup;
  }

  getLaneColor(code) {
    const colors = {
      MAA: 0x0066cc, // Chennai - Blue
      BLR: 0x009933, // Bengaluru - Green
      BOM: 0xcc6600, // Mumbai - Orange
      HYD: 0x990099  // Hyderabad - Purple
    };
    return colors[code] || 0x666666;
  }

  createTrucks() {
    const c = layout.cityLanes;
    const t = layout.vehicles.truck;

    c.lanes.forEach((lane, index) => {
      const truckGroup = new THREE.Group();
      truckGroup.name = `truck_${lane.code}`;

      // Truck cab
      const cabGeom = new THREE.BoxGeometry(t.depth * 0.4, t.height, t.width * 0.8);
      const cab = new THREE.Mesh(cabGeom, materials.truck);
      cab.position.set(t.depth * 0.2, t.height / 2, 0);
      cab.castShadow = true;
      truckGroup.add(cab);

      // Truck body/container
      const bodyGeom = new THREE.BoxGeometry(t.depth * 0.6, t.height * 0.9, t.width);
      const body = new THREE.Mesh(bodyGeom, materials.truck);
      body.position.set(-t.depth * 0.15, t.height * 0.45, 0);
      body.castShadow = true;
      truckGroup.add(body);

      // Windshield
      const windshieldGeom = new THREE.PlaneGeometry(t.width * 0.6, t.height * 0.4);
      const windshieldMat = new THREE.MeshStandardMaterial({
        color: 0x87ceeb,
        transparent: true,
        opacity: 0.7
      });
      const windshield = new THREE.Mesh(windshieldGeom, windshieldMat);
      windshield.position.set(t.depth * 0.4 + 0.01, t.height * 0.7, 0);
      windshield.rotation.y = Math.PI / 2;
      truckGroup.add(windshield);

      // Wheels
      const wheelGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

      [
        [t.depth * 0.3, t.width / 2 + 0.015],
        [t.depth * 0.3, -t.width / 2 - 0.015],
        [-t.depth * 0.2, t.width / 2 + 0.015],
        [-t.depth * 0.2, -t.width / 2 - 0.015]
      ].forEach(([x, z]) => {
        const wheel = new THREE.Mesh(wheelGeom, wheelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.04, z);
        truckGroup.add(wheel);
      });

      // Headlights
      const lightGeom = new THREE.SphereGeometry(0.015, 6, 6);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffcc });

      [-0.08, 0.08].forEach(zOff => {
        const headlight = new THREE.Mesh(lightGeom, lightMat);
        headlight.position.set(t.depth * 0.4 + 0.01, t.height * 0.3, zOff);
        truckGroup.add(headlight);
      });

      // Position truck facing left at end of lane
      truckGroup.rotation.y = Math.PI; // Face left
      truckGroup.position.set(c.x - 0.3, 0, lane.z);

      this.group.add(truckGroup);
      this.trucks.push(truckGroup);
    });
  }

  createSortingTables() {
    const c = layout.cityLanes;

    // Create sorting tables between dock and lanes
    c.lanes.forEach((lane, index) => {
      const tableGroup = new THREE.Group();

      // Table surface
      const tableGeom = new THREE.BoxGeometry(0.8, 0.03, 0.4);
      const tableMat = new THREE.MeshStandardMaterial({ color: 0x505050 });
      const table = new THREE.Mesh(tableGeom, tableMat);
      table.position.y = 0.5;
      table.receiveShadow = true;
      table.castShadow = true;
      tableGroup.add(table);

      // Table legs
      const legGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x444444 });

      [[-0.35, 0.15], [-0.35, -0.15], [0.35, 0.15], [0.35, -0.15]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(legGeom, legMat);
        leg.position.set(x, 0.25, z);
        tableGroup.add(leg);
      });

      tableGroup.position.set(c.x + c.laneWidth + 0.5, 0, lane.z);
      this.group.add(tableGroup);
    });
  }

  getTrucks() {
    return this.trucks;
  }
}
