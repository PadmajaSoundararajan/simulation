import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS } from '../Materials.js';

export class Airport {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'airport';

    this.createRunway();
    this.createJet();
    this.createTerminal();
    this.createTower();
    this.createHangar();
    this.createRunwayLights();

    scene.add(this.group);
  }

  createRunway() {
    const r = layout.airport.runway;

    // Runway surface
    const runwayGeom = new THREE.PlaneGeometry(r.width, r.depth);
    const runway = new THREE.Mesh(runwayGeom, materials.runway);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(r.x + r.width / 2, 0.01, r.z + r.depth / 2);
    runway.receiveShadow = true;
    this.group.add(runway);

    // Center line markings
    const lineGeom = new THREE.PlaneGeometry(0.05, r.depth * 0.8);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const centerLine = new THREE.Mesh(lineGeom, lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(r.x + r.width / 2, 0.02, r.z + r.depth / 2);
    this.group.add(centerLine);

    // Threshold stripes
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(0.08, 0.3),
        lineMat
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(
        r.x + 0.5 + i * 0.15,
        0.02,
        r.z + 0.2
      );
      this.group.add(stripe);
    }
  }

  createJet() {
    const j = layout.airport.jet;
    const r = layout.airport.runway;
    const jetGroup = new THREE.Group();
    jetGroup.name = 'jet';

    // Fuselage
    const fuselageGeom = new THREE.CylinderGeometry(
      j.height / 3,
      j.height / 3,
      j.depth,
      12
    );
    const fuselage = new THREE.Mesh(fuselageGeom, materials.jet);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = j.height / 2;
    fuselage.castShadow = true;
    jetGroup.add(fuselage);

    // Nose cone
    const noseGeom = new THREE.ConeGeometry(j.height / 3, 0.3, 12);
    const nose = new THREE.Mesh(noseGeom, materials.jet);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, j.height / 2, j.depth / 2 + 0.15);
    nose.castShadow = true;
    jetGroup.add(nose);

    // Wings
    const wingGeom = new THREE.BoxGeometry(j.width, 0.02, 0.4);
    const wing = new THREE.Mesh(wingGeom, materials.metal);
    wing.position.set(0, j.height / 2, -0.1);
    wing.castShadow = true;
    jetGroup.add(wing);

    // Tail
    const tailGeom = new THREE.BoxGeometry(0.02, 0.3, 0.2);
    const tail = new THREE.Mesh(tailGeom, materials.metal);
    tail.position.set(0, j.height / 2 + 0.2, -j.depth / 2 + 0.1);
    tail.castShadow = true;
    jetGroup.add(tail);

    // Horizontal stabilizers
    const stabGeom = new THREE.BoxGeometry(0.4, 0.02, 0.15);
    const stab = new THREE.Mesh(stabGeom, materials.metal);
    stab.position.set(0, j.height / 2 + 0.1, -j.depth / 2 + 0.1);
    stab.castShadow = true;
    jetGroup.add(stab);

    // Engines (2)
    const engineGeom = new THREE.CylinderGeometry(0.06, 0.08, 0.25, 8);
    [-0.4, 0.4].forEach(xOff => {
      const engine = new THREE.Mesh(engineGeom, materials.metal);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(xOff, j.height / 2 - 0.05, 0);
      engine.castShadow = true;
      jetGroup.add(engine);
    });

    // Position on runway
    jetGroup.position.set(
      r.x + r.width / 2,
      0,
      r.z + r.depth / 2
    );

    this.group.add(jetGroup);
    this.jet = jetGroup;
  }

  createTerminal() {
    const t = layout.airport.terminal;
    const termGroup = new THREE.Group();
    termGroup.name = 'terminal';

    // Main building
    const mainGeom = new THREE.BoxGeometry(t.width, t.height, t.depth);
    const main = new THREE.Mesh(mainGeom, materials.terminal);
    main.position.y = t.height / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    termGroup.add(main);

    // Roof
    const roofGeom = new THREE.BoxGeometry(t.width + 0.1, 0.05, t.depth + 0.1);
    const roof = new THREE.Mesh(roofGeom, materials.roof);
    roof.position.y = t.height + 0.025;
    roof.castShadow = true;
    termGroup.add(roof);

    // Windows (lit)
    const windowGeom = new THREE.PlaneGeometry(0.15, 0.1);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const win = new THREE.Mesh(windowGeom, materials.windowLit);
        win.position.set(
          -t.width / 2 + 0.15 + col * 0.25,
          0.2 + row * 0.25,
          t.depth / 2 + 0.01
        );
        termGroup.add(win);
      }
    }

    // Entrance canopy
    const canopyGeom = new THREE.BoxGeometry(0.4, 0.05, 0.3);
    const canopy = new THREE.Mesh(canopyGeom, materials.metal);
    canopy.position.set(0, 0.3, t.depth / 2 + 0.15);
    canopy.castShadow = true;
    termGroup.add(canopy);

    termGroup.position.set(t.x + t.width / 2, 0, t.z + t.depth / 2);
    this.group.add(termGroup);
  }

  createTower() {
    const tw = layout.airport.tower;
    const towerGroup = new THREE.Group();
    towerGroup.name = 'tower';

    // Tower shaft
    const shaftGeom = new THREE.CylinderGeometry(
      tw.width / 2 * 0.7,
      tw.width / 2,
      tw.height * 0.7,
      8
    );
    const shaft = new THREE.Mesh(shaftGeom, materials.metal);
    shaft.position.y = tw.height * 0.35;
    shaft.castShadow = true;
    towerGroup.add(shaft);

    // Control room (glass box at top)
    const roomGeom = new THREE.BoxGeometry(tw.width * 1.5, tw.height * 0.25, tw.depth * 1.5);
    const room = new THREE.Mesh(roomGeom, materials.glass);
    room.position.y = tw.height * 0.8;
    room.castShadow = true;
    towerGroup.add(room);

    // Roof
    const roofGeom = new THREE.ConeGeometry(tw.width * 0.8, tw.height * 0.1, 8);
    const roof = new THREE.Mesh(roofGeom, materials.metal);
    roof.position.y = tw.height * 0.95;
    roof.castShadow = true;
    towerGroup.add(roof);

    // Beacon light
    const beaconGeom = new THREE.SphereGeometry(0.03, 8, 8);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const beacon = new THREE.Mesh(beaconGeom, beaconMat);
    beacon.position.y = tw.height + 0.05;
    towerGroup.add(beacon);

    towerGroup.position.set(tw.x + tw.width / 2, 0, tw.z + tw.depth / 2);
    this.group.add(towerGroup);
  }

  createHangar() {
    const h = layout.airport.hangar;
    const hangarGroup = new THREE.Group();
    hangarGroup.name = 'hangar';

    // Main structure (half-cylinder roof)
    const halfCylGeom = new THREE.CylinderGeometry(
      h.height,
      h.height,
      h.width,
      16,
      1,
      false,
      0,
      Math.PI
    );
    const halfCyl = new THREE.Mesh(halfCylGeom, materials.metal);
    halfCyl.rotation.z = Math.PI / 2;
    halfCyl.rotation.y = Math.PI / 2;
    halfCyl.position.y = 0;
    halfCyl.castShadow = true;
    hangarGroup.add(halfCyl);

    // Front and back walls
    const wallGeom = new THREE.PlaneGeometry(h.width, h.height);
    const frontWall = new THREE.Mesh(wallGeom, materials.metal);
    frontWall.position.set(0, h.height / 2, h.depth / 2);
    hangarGroup.add(frontWall);

    const backWall = new THREE.Mesh(wallGeom, materials.metal);
    backWall.position.set(0, h.height / 2, -h.depth / 2);
    backWall.rotation.y = Math.PI;
    hangarGroup.add(backWall);

    // Hangar door opening (dark interior)
    const doorGeom = new THREE.PlaneGeometry(h.width * 0.6, h.height * 0.8);
    const doorMat = new THREE.MeshBasicMaterial({ color: 0x101010 });
    const door = new THREE.Mesh(doorGeom, doorMat);
    door.position.set(0, h.height * 0.4, h.depth / 2 + 0.01);
    hangarGroup.add(door);

    hangarGroup.position.set(h.x + h.width / 2, 0, h.z + h.depth / 2);
    this.group.add(hangarGroup);
  }

  createRunwayLights() {
    const r = layout.airport.runway;
    const lightGeom = new THREE.SphereGeometry(0.02, 6, 6);
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Edge lights (green)
    for (let i = 0; i < 10; i++) {
      const leftLight = new THREE.Mesh(lightGeom, greenMat);
      leftLight.position.set(r.x + 0.1, 0.02, r.z + 0.1 + i * (r.depth / 10));
      this.group.add(leftLight);

      const rightLight = new THREE.Mesh(lightGeom, greenMat);
      rightLight.position.set(r.x + r.width - 0.1, 0.02, r.z + 0.1 + i * (r.depth / 10));
      this.group.add(rightLight);
    }

    // Threshold lights (white)
    for (let i = 0; i < 8; i++) {
      const threshLight = new THREE.Mesh(lightGeom, whiteMat);
      threshLight.position.set(r.x + 0.3 + i * 0.6, 0.02, r.z + 0.05);
      this.group.add(threshLight);
    }
  }

  getJet() {
    return this.jet;
  }
}
