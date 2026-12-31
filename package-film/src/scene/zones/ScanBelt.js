import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS } from '../Materials.js';

export class ScanBelt {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'scanBelt';

    this.createBelt();
    this.createQRArch();
    this.createManualScan();
    this.createRejectBin();

    scene.add(this.group);
  }

  createBelt() {
    const b = layout.scanBelt;

    // Main belt surface
    const beltGeom = new THREE.BoxGeometry(b.width, 0.03, b.length);
    const belt = new THREE.Mesh(beltGeom, materials.belt);
    belt.position.set(b.x, 0.08, b.z + b.length / 2);
    belt.receiveShadow = true;
    this.group.add(belt);

    // Belt supports (legs)
    const legGeom = new THREE.BoxGeometry(0.03, 0.08, 0.03);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x444444 });

    for (let i = 0; i < 8; i++) {
      const leftLeg = new THREE.Mesh(legGeom, legMat);
      leftLeg.position.set(b.x - b.width / 2 + 0.02, 0.04, b.z + 0.5 + i * 0.7);
      this.group.add(leftLeg);

      const rightLeg = new THREE.Mesh(legGeom, legMat);
      rightLeg.position.set(b.x + b.width / 2 - 0.02, 0.04, b.z + 0.5 + i * 0.7);
      this.group.add(rightLeg);
    }

    // Belt side rails
    const railGeom = new THREE.BoxGeometry(0.02, 0.04, b.length);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x555555 });

    const leftRail = new THREE.Mesh(railGeom, railMat);
    leftRail.position.set(b.x - b.width / 2 - 0.01, 0.1, b.z + b.length / 2);
    this.group.add(leftRail);

    const rightRail = new THREE.Mesh(railGeom, railMat);
    rightRail.position.set(b.x + b.width / 2 + 0.01, 0.1, b.z + b.length / 2);
    this.group.add(rightRail);
  }

  createQRArch() {
    const b = layout.scanBelt;
    const a = b.qrArch;

    const archGroup = new THREE.Group();
    archGroup.name = 'qrArch';

    // Arch posts
    const postGeom = new THREE.BoxGeometry(0.03, a.height, 0.03);
    const archMat = new THREE.MeshStandardMaterial({ color: 0x303030 });

    const leftPost = new THREE.Mesh(postGeom, archMat);
    leftPost.position.set(-b.width / 2 - 0.1, a.height / 2, 0);
    leftPost.castShadow = true;
    archGroup.add(leftPost);

    const rightPost = new THREE.Mesh(postGeom, archMat);
    rightPost.position.set(b.width / 2 + 0.1, a.height / 2, 0);
    rightPost.castShadow = true;
    archGroup.add(rightPost);

    // Top bar
    const topBarGeom = new THREE.BoxGeometry(a.width + 0.2, 0.04, 0.05);
    const topBar = new THREE.Mesh(topBarGeom, archMat);
    topBar.position.set(0, a.height, 0);
    topBar.castShadow = true;
    archGroup.add(topBar);

    // Scanner unit (red laser line representation)
    const scannerGeom = new THREE.BoxGeometry(a.width * 0.6, 0.03, 0.04);
    const scannerMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const scanner = new THREE.Mesh(scannerGeom, scannerMat);
    scanner.position.set(0, a.height - 0.05, 0);
    archGroup.add(scanner);

    // Laser beam (thin red plane)
    const laserGeom = new THREE.PlaneGeometry(a.width * 0.5, a.height * 0.8);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide
    });
    const laser = new THREE.Mesh(laserGeom, laserMat);
    laser.position.set(0, a.height / 2, 0);
    archGroup.add(laser);

    // Status lights
    const lightGeom = new THREE.SphereGeometry(0.015, 6, 6);
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const statusLight = new THREE.Mesh(lightGeom, greenMat);
    statusLight.position.set(0, a.height + 0.03, 0);
    archGroup.add(statusLight);

    archGroup.position.set(b.x, 0.08, b.z + a.relativeZ);
    this.group.add(archGroup);
  }

  createManualScan() {
    const b = layout.scanBelt;
    const m = b.manualScan;

    const stationGroup = new THREE.Group();
    stationGroup.name = 'manualScan';

    // Desk/counter
    const deskGeom = new THREE.BoxGeometry(m.width, 0.08, m.depth);
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x505050 });
    const desk = new THREE.Mesh(deskGeom, deskMat);
    desk.position.set(0.2, 0.04, 0);
    desk.castShadow = true;
    stationGroup.add(desk);

    // Monitor
    const monitorGeom = new THREE.BoxGeometry(0.08, 0.06, 0.01);
    const monitorMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const monitor = new THREE.Mesh(monitorGeom, monitorMat);
    monitor.position.set(0.2, 0.12, -0.05);
    monitor.castShadow = true;
    stationGroup.add(monitor);

    // Screen (lit)
    const screenGeom = new THREE.PlaneGeometry(0.07, 0.05);
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x44aaff });
    const screen = new THREE.Mesh(screenGeom, screenMat);
    screen.position.set(0.2, 0.12, -0.044);
    stationGroup.add(screen);

    // Handheld scanner
    const scannerGeom = new THREE.BoxGeometry(0.03, 0.02, 0.06);
    const scannerMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const scanner = new THREE.Mesh(scannerGeom, scannerMat);
    scanner.position.set(0.1, 0.09, 0.02);
    stationGroup.add(scanner);

    stationGroup.position.set(b.x, 0, b.z + m.relativeZ);
    this.group.add(stationGroup);
  }

  createRejectBin() {
    const b = layout.scanBelt;
    const r = b.rejectBin;

    const binGroup = new THREE.Group();
    binGroup.name = 'rejectBin';

    // Bin body
    const binGeom = new THREE.BoxGeometry(r.width, r.height, r.depth);
    const binMat = new THREE.MeshStandardMaterial({ color: 0x880000 });
    const bin = new THREE.Mesh(binGeom, binMat);
    bin.position.y = r.height / 2;
    bin.castShadow = true;
    binGroup.add(bin);

    // Reject label
    const labelGeom = new THREE.PlaneGeometry(0.1, 0.03);
    const labelMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const label = new THREE.Mesh(labelGeom, labelMat);
    label.position.set(0, r.height * 0.7, r.depth / 2 + 0.01);
    binGroup.add(label);

    binGroup.position.set(b.x - 0.3, 0, b.z + r.relativeZ);
    this.group.add(binGroup);
  }
}
