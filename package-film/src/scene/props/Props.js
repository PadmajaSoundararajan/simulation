import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS, createPersonMaterial } from '../Materials.js';

export class Props {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'props';

    this.createPalms();
    this.createStreetlamps();
    this.createPeople();
    this.createFlowers();

    scene.add(this.group);
  }

  createPalm(x, z) {
    const p = layout.props.palm;
    const palmGroup = new THREE.Group();

    // Trunk
    const trunkGeom = new THREE.CylinderGeometry(
      p.trunkRadius * 0.7,
      p.trunkRadius,
      p.height * 0.7,
      6
    );
    const trunk = new THREE.Mesh(trunkGeom, materials.trunk);
    trunk.position.y = p.height * 0.35;
    trunk.castShadow = true;
    palmGroup.add(trunk);

    // Crown (multiple fronds represented as cones)
    const frondCount = 8;
    for (let i = 0; i < frondCount; i++) {
      const angle = (i / frondCount) * Math.PI * 2;
      const frondGeom = new THREE.ConeGeometry(p.crownRadius, p.height * 0.4, 4);
      const frond = new THREE.Mesh(frondGeom, materials.palm);

      frond.position.set(
        Math.cos(angle) * 0.05,
        p.height * 0.75,
        Math.sin(angle) * 0.05
      );
      frond.rotation.x = Math.PI * 0.6;
      frond.rotation.z = angle;
      frond.castShadow = true;
      palmGroup.add(frond);
    }

    palmGroup.position.set(x, 0, z);
    return palmGroup;
  }

  createPalms() {
    // Palm positions around the scene (based on render reference)
    const palmPositions = [
      // Around docking area
      { x: 10.5, z: 8.5 },
      { x: 10.8, z: 7.5 },
      { x: 10.3, z: 6.8 },
      // Along right edge
      { x: 10.7, z: 5.5 },
      { x: 10.5, z: 4.0 },
      { x: 10.8, z: 2.5 },
      // Near city lanes
      { x: 8.5, z: 6.0 },
      { x: 8.2, z: 4.5 },
      { x: 8.5, z: 3.0 },
      // Near sorting area
      { x: 7.0, z: 2.0 },
      { x: 6.5, z: 1.5 },
      // Near hub
      { x: 5.0, z: 0.8 },
      { x: 6.0, z: 0.6 },
      // City left side
      { x: 0.3, z: 5.0 },
      { x: 2.8, z: 4.8 },
      { x: 2.5, z: 2.5 },
      { x: 0.5, z: 1.0 }
    ];

    palmPositions.forEach(pos => {
      const palm = this.createPalm(pos.x, pos.z);
      this.group.add(palm);
    });
  }

  createStreetlamp(x, z) {
    const l = layout.props.streetlamp;
    const lampGroup = new THREE.Group();

    // Pole
    const poleGeom = new THREE.CylinderGeometry(l.poleRadius, l.poleRadius * 1.2, l.height, 6);
    const pole = new THREE.Mesh(poleGeom, materials.lamp);
    pole.position.y = l.height / 2;
    pole.castShadow = true;
    lampGroup.add(pole);

    // Lamp arm
    const armGeom = new THREE.BoxGeometry(0.08, 0.01, 0.01);
    const arm = new THREE.Mesh(armGeom, materials.lamp);
    arm.position.set(0.04, l.height - 0.01, 0);
    lampGroup.add(arm);

    // Light fixture
    const lightGeom = new THREE.SphereGeometry(l.lightRadius, 8, 8);
    const light = new THREE.Mesh(lightGeom, materials.lampGlow);
    light.position.set(0.08, l.height - 0.03, 0);
    lampGroup.add(light);

    // Point light for illumination
    const pointLight = new THREE.PointLight(COLORS.lampLight, 0.3, 0.8);
    pointLight.position.set(0.08, l.height - 0.03, 0);
    lampGroup.add(pointLight);

    lampGroup.position.set(x, 0, z);
    return lampGroup;
  }

  createStreetlamps() {
    // Streetlamp positions along roads and paths
    const lampPositions = [
      // Along city roads
      { x: 1.3, z: 0.8 },
      { x: 1.3, z: 2.0 },
      { x: 1.3, z: 3.5 },
      { x: 1.3, z: 5.0 },
      { x: 2.5, z: 1.0 },
      { x: 2.5, z: 2.5 },
      { x: 2.5, z: 4.0 },
      { x: 2.5, z: 5.5 },
      // Near sorting area
      { x: 5.5, z: 2.0 },
      { x: 5.5, z: 4.0 },
      { x: 5.5, z: 6.0 },
      // Near docking
      { x: 9.0, z: 7.0 },
      { x: 9.5, z: 5.5 },
      // Near hub
      { x: 4.5, z: 0.5 },
      { x: 6.0, z: 0.5 }
    ];

    lampPositions.forEach(pos => {
      const lamp = this.createStreetlamp(pos.x, pos.z);
      this.group.add(lamp);
    });
  }

  createPerson(x, z, rotation = 0) {
    const p = layout.props.person;
    const personGroup = new THREE.Group();

    // Body
    const bodyGeom = new THREE.CylinderGeometry(p.width / 2, p.width / 2, p.height * 0.5, 6);
    const body = new THREE.Mesh(bodyGeom, createPersonMaterial());
    body.position.y = p.height * 0.35;
    body.castShadow = true;
    personGroup.add(body);

    // Head
    const headGeom = new THREE.SphereGeometry(p.width * 0.6, 6, 6);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac });
    const head = new THREE.Mesh(headGeom, headMat);
    head.position.y = p.height * 0.75;
    head.castShadow = true;
    personGroup.add(head);

    personGroup.position.set(x, 0, z);
    personGroup.rotation.y = rotation;
    return personGroup;
  }

  createPeople() {
    // People positions around the scene
    const peoplePositions = [
      // Near terminal
      { x: 0.8, z: 6.3, rot: Math.PI / 4 },
      { x: 1.0, z: 6.5, rot: -Math.PI / 4 },
      { x: 0.6, z: 6.1, rot: Math.PI / 2 },
      // Near docking
      { x: 9.2, z: 7.8, rot: 0 },
      { x: 9.5, z: 7.5, rot: Math.PI },
      { x: 9.0, z: 7.3, rot: Math.PI / 2 },
      // Near sorting
      { x: 5.3, z: 3.5, rot: 0 },
      { x: 5.8, z: 3.8, rot: Math.PI / 2 },
      { x: 5.5, z: 4.2, rot: -Math.PI / 4 },
      // City streets
      { x: 1.5, z: 2.5, rot: 0 },
      { x: 2.2, z: 3.8, rot: Math.PI },
      { x: 1.0, z: 4.5, rot: Math.PI / 2 },
      { x: 2.0, z: 1.5, rot: -Math.PI / 2 },
      // Near hub
      { x: 4.8, z: 0.6, rot: Math.PI / 4 },
      { x: 5.2, z: 0.8, rot: -Math.PI / 4 },
      // Near city lanes
      { x: 8.0, z: 5.0, rot: 0 },
      { x: 8.3, z: 4.0, rot: Math.PI },
      { x: 8.0, z: 3.0, rot: Math.PI / 2 }
    ];

    peoplePositions.forEach(pos => {
      const person = this.createPerson(pos.x, pos.z, pos.rot);
      this.group.add(person);
    });
  }

  createFlower(x, z, color) {
    const f = layout.props.flower;
    const flowerGroup = new THREE.Group();

    // Stem
    const stemGeom = new THREE.CylinderGeometry(0.003, 0.003, f.height, 4);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x228b22 });
    const stem = new THREE.Mesh(stemGeom, stemMat);
    stem.position.y = f.height / 2;
    flowerGroup.add(stem);

    // Flower head
    const petalGeom = new THREE.SphereGeometry(f.radius, 6, 6);
    const petalMat = new THREE.MeshStandardMaterial({ color: color });
    const petal = new THREE.Mesh(petalGeom, petalMat);
    petal.position.y = f.height;
    flowerGroup.add(petal);

    flowerGroup.position.set(x, 0, z);
    return flowerGroup;
  }

  createFlowers() {
    // Flower bed positions
    const flowerBeds = [
      // Around airport
      { cx: 2.0, cz: 6.8, count: 8, spread: 0.3 },
      // Along city buildings
      { cx: 0.8, cz: 5.3, count: 6, spread: 0.25 },
      { cx: 0.5, cz: 4.3, count: 5, spread: 0.2 },
      { cx: 1.8, cz: 3.3, count: 6, spread: 0.25 },
      // Near sorting
      { cx: 6.5, cz: 2.5, count: 5, spread: 0.2 },
      // Near hub
      { cx: 5.0, cz: 1.2, count: 6, spread: 0.25 },
      // Right side
      { cx: 10.2, cz: 6.0, count: 8, spread: 0.3 },
      { cx: 10.0, cz: 4.5, count: 6, spread: 0.25 },
      { cx: 10.3, cz: 3.0, count: 5, spread: 0.2 }
    ];

    const flowerColors = [COLORS.flowerPink, COLORS.flowerRed, 0xffff44, 0xffffff];

    flowerBeds.forEach(bed => {
      for (let i = 0; i < bed.count; i++) {
        const angle = (i / bed.count) * Math.PI * 2;
        const radius = bed.spread * (0.5 + Math.random() * 0.5);
        const x = bed.cx + Math.cos(angle) * radius;
        const z = bed.cz + Math.sin(angle) * radius;
        const color = flowerColors[Math.floor(Math.random() * flowerColors.length)];

        const flower = this.createFlower(x, z, color);
        this.group.add(flower);
      }
    });
  }
}
