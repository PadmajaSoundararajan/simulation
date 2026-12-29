/**
 * assets.js - Procedural 3D Asset Creators for UPS Package Journey Diorama
 * All assets are built with Three.js primitives - no external GLB files needed
 */

import * as THREE from '../vendor/three.module.js';

// UPS Brand Colors
const UPS_BROWN = 0x351c15;
const UPS_GOLD = 0xffb500;
const UPS_BROWN_LIGHT = 0x644536;

// Status LED Colors
const LED_GREEN = 0x22c55e;
const LED_AMBER = 0xf59e0b;
const LED_RED = 0xef4444;

// Material cache for performance
const materials = {
  upsBrown: new THREE.MeshStandardMaterial({ color: UPS_BROWN, roughness: 0.7 }),
  upsGold: new THREE.MeshStandardMaterial({ color: UPS_GOLD, metalness: 0.6, roughness: 0.3 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.9 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.3 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7, roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x87ceeb, transparent: true, opacity: 0.4 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.95 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 }),
  grass: new THREE.MeshStandardMaterial({ color: 0x4a7c4e, roughness: 0.95 }),
  white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
  red: new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.6 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 }),
};

/**
 * Create canvas texture with text
 */
function createTextTexture(text, options = {}) {
  const { width = 256, height = 128, fontSize = 32, bgColor = '#c4a574', textColor = '#351c15' } = options;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Create the Hero Package - persistent across all stages
 */
export function createHeroPackage() {
  const group = new THREE.Group();
  group.name = 'hero_package';

  // Cardboard box
  const boxGeo = new THREE.BoxGeometry(0.4, 0.3, 0.3);
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xc4a574,
    roughness: 0.9,
    map: createTextTexture('HERO #001', { width: 256, height: 64, fontSize: 28, bgColor: '#c4a574', textColor: '#351c15' })
  });
  const box = new THREE.Mesh(boxGeo, boxMat);
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  // UPS Label
  const labelGeo = new THREE.PlaneGeometry(0.15, 0.1);
  const labelMat = new THREE.MeshStandardMaterial({
    color: UPS_BROWN,
    roughness: 0.5
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.set(0, 0, 0.151);
  group.add(label);

  // Gold tracking ring (beacon)
  const ringGeo = new THREE.TorusGeometry(0.08, 0.015, 8, 24);
  const ringMat = new THREE.MeshStandardMaterial({
    color: UPS_GOLD,
    metalness: 0.8,
    roughness: 0.2,
    emissive: UPS_GOLD,
    emissiveIntensity: 0.3
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  ring.name = 'tracking_ring';
  group.add(ring);

  return group;
}

/**
 * Create Freighter Aircraft for M5
 */
export function createAircraft() {
  const group = new THREE.Group();
  group.name = 'aircraft';

  // Fuselage
  const fuselageGeo = new THREE.CylinderGeometry(0.8, 0.8, 6, 16);
  const fuselageMat = new THREE.MeshStandardMaterial({ color: UPS_BROWN, roughness: 0.6 });
  const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselage.rotation.z = Math.PI / 2;
  fuselage.castShadow = true;
  group.add(fuselage);

  // Nose cone
  const noseGeo = new THREE.ConeGeometry(0.8, 1.5, 16);
  const nose = new THREE.Mesh(noseGeo, fuselageMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 3.75;
  nose.castShadow = true;
  group.add(nose);

  // Tail
  const tailGeo = new THREE.ConeGeometry(0.8, 1, 16);
  const tail = new THREE.Mesh(tailGeo, fuselageMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -3.5;
  group.add(tail);

  // Vertical stabilizer
  const vStabGeo = new THREE.BoxGeometry(1.2, 1.5, 0.1);
  const vStab = new THREE.Mesh(vStabGeo, fuselageMat);
  vStab.position.set(-3, 1, 0);
  vStab.castShadow = true;
  group.add(vStab);

  // Wings
  const wingGeo = new THREE.BoxGeometry(1.5, 0.15, 5);
  const leftWing = new THREE.Mesh(wingGeo, fuselageMat);
  leftWing.position.set(0, 0, 2.5);
  leftWing.castShadow = true;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, fuselageMat);
  rightWing.position.set(0, 0, -2.5);
  rightWing.castShadow = true;
  group.add(rightWing);

  // Engines
  const engineGeo = new THREE.CylinderGeometry(0.25, 0.3, 1, 12);
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.7 });
  [-2, 2].forEach(z => {
    const engine = new THREE.Mesh(engineGeo, engineMat);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(0.5, -0.3, z);
    group.add(engine);
  });

  // Cargo door (animated)
  const doorGeo = new THREE.BoxGeometry(1.5, 1.2, 0.1);
  const door = new THREE.Mesh(doorGeo, fuselageMat);
  door.position.set(-1, -0.1, 0.85);
  door.name = 'cargo_door';
  group.add(door);

  // Stand beacons
  [-2.5, 2.5].forEach(x => {
    const beacon = createStatusLED(LED_AMBER);
    beacon.position.set(x, -1.2, 0);
    beacon.name = 'stand_beacon';
    group.add(beacon);
  });

  return group;
}

/**
 * Create ULD Container for M5-M6
 */
export function createULD() {
  const group = new THREE.Group();
  group.name = 'uld';

  // Main container body
  const bodyGeo = new THREE.BoxGeometry(1.5, 1.2, 1.2);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.5, roughness: 0.5 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Cutaway section (shows packages inside)
  const cutawayGeo = new THREE.BoxGeometry(0.5, 0.8, 0.05);
  const cutawayMat = new THREE.MeshStandardMaterial({ color: 0x222222, transparent: true, opacity: 0.3 });
  const cutaway = new THREE.Mesh(cutawayGeo, cutawayMat);
  cutaway.position.set(0, 0.1, 0.63);
  group.add(cutaway);

  // ID label
  const labelGeo = new THREE.PlaneGeometry(0.4, 0.2);
  const labelMat = new THREE.MeshStandardMaterial({
    map: createTextTexture('ULD-001', { width: 128, height: 64, fontSize: 24, bgColor: '#ffffff', textColor: '#000000' })
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.set(0, 0.4, 0.61);
  group.add(label);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
  [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, -0.65, z);
    group.add(wheel);
  });

  return group;
}

/**
 * Create Dock Bay with powered door
 */
export function createDockBay() {
  const group = new THREE.Group();
  group.name = 'dock_bay';

  // Platform
  const platformGeo = new THREE.BoxGeometry(4, 0.2, 3);
  const platform = new THREE.Mesh(platformGeo, materials.concrete);
  platform.receiveShadow = true;
  group.add(platform);

  // Bay structure
  const frameGeo = new THREE.BoxGeometry(0.2, 2.5, 3);
  [-1.9, 1.9].forEach(x => {
    const frame = new THREE.Mesh(frameGeo, materials.metal);
    frame.position.set(x, 1.25, 0);
    frame.castShadow = true;
    group.add(frame);
  });

  // Top beam
  const topGeo = new THREE.BoxGeometry(4, 0.2, 0.2);
  const top = new THREE.Mesh(topGeo, materials.metal);
  top.position.set(0, 2.5, 1.4);
  group.add(top);

  // Rolling door
  const doorGeo = new THREE.BoxGeometry(3.6, 2.3, 0.1);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.6 });
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 1.25, 1.45);
  door.name = 'bay_door';
  group.add(door);

  // Status LED
  const led = createStatusLED(LED_GREEN);
  led.position.set(1.7, 2.3, 1.5);
  led.name = 'dock_led';
  group.add(led);

  return group;
}

/**
 * Create Conveyor Belt for M6
 */
export function createConveyor(length = 4) {
  const group = new THREE.Group();
  group.name = 'conveyor';

  // Frame
  const frameGeo = new THREE.BoxGeometry(length, 0.1, 0.8);
  const frame = new THREE.Mesh(frameGeo, materials.metal);
  frame.position.y = 0.4;
  frame.receiveShadow = true;
  group.add(frame);

  // Belt surface
  const beltGeo = new THREE.BoxGeometry(length - 0.1, 0.05, 0.6);
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.position.y = 0.47;
  belt.name = 'belt_surface';
  group.add(belt);

  // Rollers
  const rollerGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8);
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.6 });
  const rollerCount = Math.floor(length / 0.3);
  for (let i = 0; i < rollerCount; i++) {
    const roller = new THREE.Mesh(rollerGeo, rollerMat);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(-length/2 + 0.15 + i * 0.3, 0.35, 0);
    roller.name = `roller_${i}`;
    group.add(roller);
  }

  // Legs
  const legGeo = new THREE.BoxGeometry(0.08, 0.4, 0.08);
  [[-length/2 + 0.2, -0.35], [-length/2 + 0.2, 0.35], [length/2 - 0.2, -0.35], [length/2 - 0.2, 0.35]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, materials.metal);
    leg.position.set(x, 0.2, z);
    group.add(leg);
  });

  return group;
}

/**
 * Create Scan Arch with laser and RFID ring for M6
 */
export function createScanArch() {
  const group = new THREE.Group();
  group.name = 'scan_arch';

  // Arch frame
  const archGeo = new THREE.TorusGeometry(1, 0.08, 8, 16, Math.PI);
  const arch = new THREE.Mesh(archGeo, materials.metal);
  arch.rotation.x = Math.PI / 2;
  arch.position.y = 1;
  arch.castShadow = true;
  group.add(arch);

  // Vertical posts
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1, 8);
  [-1, 1].forEach(x => {
    const post = new THREE.Mesh(postGeo, materials.metal);
    post.position.set(x, 0.5, 0);
    post.castShadow = true;
    group.add(post);
  });

  // Laser emitter
  const laserEmitterGeo = new THREE.BoxGeometry(0.15, 0.1, 0.1);
  const laserEmitter = new THREE.Mesh(laserEmitterGeo, materials.darkMetal);
  laserEmitter.position.set(0, 1.9, 0);
  group.add(laserEmitter);

  // Laser beam (animated)
  const laserGeo = new THREE.BoxGeometry(0.02, 1.4, 0.02);
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.8 });
  const laser = new THREE.Mesh(laserGeo, laserMat);
  laser.position.set(0, 1.1, 0);
  laser.name = 'laser_beam';
  group.add(laser);

  // RFID ring
  const rfidGeo = new THREE.TorusGeometry(0.6, 0.03, 8, 24);
  const rfidMat = new THREE.MeshStandardMaterial({
    color: 0x00ff00,
    emissive: 0x00ff00,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.6
  });
  const rfid = new THREE.Mesh(rfidGeo, rfidMat);
  rfid.rotation.y = Math.PI / 2;
  rfid.position.set(0, 0.8, 0);
  rfid.name = 'rfid_ring';
  group.add(rfid);

  // Status display
  const displayGeo = new THREE.PlaneGeometry(0.3, 0.15);
  const displayMat = new THREE.MeshBasicMaterial({
    color: LED_GREEN,
    emissive: LED_GREEN
  });
  const display = new THREE.Mesh(displayGeo, displayMat);
  display.position.set(0, 2.05, 0.1);
  display.name = 'scan_display';
  group.add(display);

  return group;
}

/**
 * Create ATLAS Tractor-Trailer for M7
 */
export function createATLAS() {
  const group = new THREE.Group();
  group.name = 'atlas';

  // Tractor cab
  const cabGeo = new THREE.BoxGeometry(1.2, 1, 1.2);
  const cab = new THREE.Mesh(cabGeo, materials.upsBrown);
  cab.position.set(1.5, 0.6, 0);
  cab.castShadow = true;
  group.add(cab);

  // Windshield
  const windshieldGeo = new THREE.PlaneGeometry(1, 0.5);
  const windshield = new THREE.Mesh(windshieldGeo, materials.glass);
  windshield.position.set(2.11, 0.75, 0);
  windshield.rotation.y = Math.PI / 2;
  group.add(windshield);

  // Trailer
  const trailerGeo = new THREE.BoxGeometry(3, 1.5, 1.4);
  const trailer = new THREE.Mesh(trailerGeo, materials.upsBrown);
  trailer.position.set(-0.8, 0.85, 0);
  trailer.castShadow = true;
  group.add(trailer);

  // UPS Logo area
  const logoGeo = new THREE.PlaneGeometry(1, 0.5);
  const logoMat = new THREE.MeshStandardMaterial({
    map: createTextTexture('UPS', { width: 128, height: 64, fontSize: 40, bgColor: '#351c15', textColor: '#ffb500' })
  });
  const logo = new THREE.Mesh(logoGeo, logoMat);
  logo.position.set(-0.8, 1.2, 0.71);
  group.add(logo);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [[1.3, -0.5], [1.3, 0.5], [-1.5, -0.55], [-1.5, 0.55], [-0.3, -0.55], [-0.3, 0.55]].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.2, z);
    group.add(wheel);
  });

  // Telematics panel
  const panelGeo = new THREE.PlaneGeometry(0.4, 0.25);
  const panelMat = new THREE.MeshBasicMaterial({ color: 0x001100 });
  const panel = new THREE.Mesh(panelGeo, panelMat);
  panel.position.set(-2.31, 1, 0);
  panel.rotation.y = -Math.PI / 2;
  panel.name = 'telematics_panel';
  group.add(panel);

  // Status LED on telematics
  const led = createStatusLED(LED_GREEN);
  led.scale.set(0.5, 0.5, 0.5);
  led.position.set(-2.32, 1.15, 0.12);
  led.name = 'atlas_led';
  group.add(led);

  return group;
}

/**
 * Create Sort Conveyor with Diverter for F1
 */
export function createSortConveyor() {
  const group = new THREE.Group();
  group.name = 'sort_conveyor';

  // Main belt
  const mainBelt = createConveyor(5);
  group.add(mainBelt);

  // Diverter arm (pivoting)
  const armGeo = new THREE.BoxGeometry(0.8, 0.1, 0.15);
  const armMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, metalness: 0.5 });
  const arm = new THREE.Mesh(armGeo, armMat);
  arm.position.set(0.5, 0.55, 0.3);
  arm.name = 'diverter_arm';
  group.add(arm);

  // Chutes (3 lanes)
  [-0.6, 0, 0.6].forEach((z, i) => {
    const chute = createConveyor(1.5);
    chute.rotation.y = Math.PI / 4;
    chute.position.set(2, 0, z);
    chute.name = `chute_${i}`;
    group.add(chute);
  });

  // Lane labels
  ['A', 'B', 'C'].forEach((label, i) => {
    const labelGeo = new THREE.PlaneGeometry(0.3, 0.2);
    const labelMat = new THREE.MeshBasicMaterial({
      map: createTextTexture(label, { width: 64, height: 64, fontSize: 40, bgColor: '#333333', textColor: '#ffffff' })
    });
    const mesh = new THREE.Mesh(labelGeo, labelMat);
    mesh.position.set(2.8, 0.7, [-0.6, 0, 0.6][i]);
    mesh.rotation.y = Math.PI / 4;
    group.add(mesh);
  });

  return group;
}

/**
 * Create City Block with Territories for F2
 */
export function createCityBlock() {
  const group = new THREE.Group();
  group.name = 'city_block';

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(8, 6);
  const ground = new THREE.Mesh(groundGeo, materials.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Roads
  const roadGeo = new THREE.PlaneGeometry(8, 0.8);
  const road = new THREE.Mesh(roadGeo, materials.asphalt);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  group.add(road);

  // Territory zones A, B, C
  const zones = [
    { name: 'A', color: 0x22c55e, pos: [-2.5, 0, -2] },
    { name: 'B', color: 0x3b82f6, pos: [0, 0, -2] },
    { name: 'C', color: 0xf59e0b, pos: [2.5, 0, -2] }
  ];

  zones.forEach(zone => {
    // Zone ground marker
    const zoneGeo = new THREE.PlaneGeometry(2, 2);
    const zoneMat = new THREE.MeshStandardMaterial({ color: zone.color, transparent: true, opacity: 0.3 });
    const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
    zoneMesh.rotation.x = -Math.PI / 2;
    zoneMesh.position.set(zone.pos[0], 0.02, zone.pos[2]);
    zoneMesh.name = `zone_${zone.name}`;
    group.add(zoneMesh);

    // Buildings
    for (let i = 0; i < 3; i++) {
      const height = 0.5 + Math.random() * 1;
      const buildingGeo = new THREE.BoxGeometry(0.5, height, 0.5);
      const buildingMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
      const building = new THREE.Mesh(buildingGeo, buildingMat);
      building.position.set(zone.pos[0] - 0.5 + i * 0.6, height / 2, zone.pos[2] - 0.3);
      building.castShadow = true;
      group.add(building);
    }

    // Zone label
    const labelGeo = new THREE.PlaneGeometry(0.4, 0.3);
    const labelMat = new THREE.MeshBasicMaterial({
      map: createTextTexture(`Zone ${zone.name}`, { width: 128, height: 64, fontSize: 24, bgColor: '#ffffff', textColor: '#000000' })
    });
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.set(zone.pos[0], 0.1, zone.pos[2] + 0.8);
    label.rotation.x = -Math.PI / 2;
    group.add(label);
  });

  return group;
}

/**
 * Create Route Display for F3
 */
export function createRouteDisplay() {
  const group = new THREE.Group();
  group.name = 'route_display';

  // Street network base
  const baseGeo = new THREE.PlaneGeometry(5, 4);
  const base = new THREE.Mesh(baseGeo, materials.asphalt);
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  group.add(base);

  // Main route (animated glow)
  const routeGeo = new THREE.BoxGeometry(3, 0.02, 0.2);
  const routeMat = new THREE.MeshBasicMaterial({ color: LED_GREEN, transparent: true, opacity: 0.8 });
  const route = new THREE.Mesh(routeGeo, routeMat);
  route.position.set(0, 0.02, 0);
  route.name = 'optimal_route';
  group.add(route);

  // Blocked alternate route
  const blockedGeo = new THREE.BoxGeometry(2, 0.02, 0.15);
  const blockedMat = new THREE.MeshBasicMaterial({ color: LED_AMBER, transparent: true, opacity: 0.5 });
  const blocked = new THREE.Mesh(blockedGeo, blockedMat);
  blocked.position.set(0.5, 0.02, 1);
  blocked.name = 'blocked_route';
  group.add(blocked);

  // Road closure barrier
  const barrier = createGate();
  barrier.scale.set(0.5, 0.5, 0.5);
  barrier.position.set(1.5, 0, 1);
  barrier.name = 'road_barrier';
  group.add(barrier);

  return group;
}

/**
 * Create Time Window Stop for F4
 */
export function createTimeWindowStop() {
  const group = new THREE.Group();
  group.name = 'time_window_stop';

  // Building (commercial/hospital)
  const buildingGeo = new THREE.BoxGeometry(2, 1.5, 1.5);
  const building = new THREE.Mesh(buildingGeo, materials.white);
  building.position.y = 0.75;
  building.castShadow = true;
  group.add(building);

  // Time window display
  const displayGeo = new THREE.PlaneGeometry(0.8, 0.3);
  const displayMat = new THREE.MeshBasicMaterial({
    map: createTextTexture('10:00-12:00', { width: 256, height: 64, fontSize: 32, bgColor: '#000000', textColor: '#00ff00' })
  });
  const display = new THREE.Mesh(displayGeo, displayMat);
  display.position.set(0, 1.3, 0.76);
  display.name = 'time_display';
  group.add(display);

  // CLOSED sign (movable)
  const signGeo = new THREE.BoxGeometry(0.6, 0.3, 0.05);
  const signMat = new THREE.MeshStandardMaterial({ color: LED_RED });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(1.2, 0.5, 0);
  sign.name = 'closed_sign';
  group.add(sign);

  const signLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.2),
    new THREE.MeshBasicMaterial({
      map: createTextTexture('CLOSED', { width: 128, height: 64, fontSize: 28, bgColor: '#cc0000', textColor: '#ffffff' })
    })
  );
  signLabel.position.set(1.2, 0.5, 0.03);
  signLabel.name = 'closed_label';
  group.add(signLabel);

  // Status LED
  const led = createStatusLED(LED_AMBER);
  led.position.set(-0.8, 1.6, 0.76);
  led.name = 'stop_led';
  group.add(led);

  return group;
}

/**
 * Create Package Car with cutaway interior for F5
 */
export function createPackageCar() {
  const group = new THREE.Group();
  group.name = 'package_car';

  // Cab
  const cabGeo = new THREE.BoxGeometry(1.2, 1.2, 1.4);
  const cab = new THREE.Mesh(cabGeo, materials.upsBrown);
  cab.position.set(1.2, 0.7, 0);
  cab.castShadow = true;
  group.add(cab);

  // Windshield
  const windshieldGeo = new THREE.PlaneGeometry(1, 0.6);
  const windshield = new THREE.Mesh(windshieldGeo, materials.glass);
  windshield.position.set(1.81, 0.9, 0);
  windshield.rotation.y = Math.PI / 2;
  group.add(windshield);

  // Cargo area (cutaway)
  const cargoGeo = new THREE.BoxGeometry(2.5, 1.8, 1.6);
  const cargoMat = new THREE.MeshStandardMaterial({ color: UPS_BROWN, transparent: true, opacity: 0.7 });
  const cargo = new THREE.Mesh(cargoGeo, cargoMat);
  cargo.position.set(-0.65, 1, 0);
  cargo.castShadow = true;
  group.add(cargo);

  // Interior shelving
  for (let row = 0; row < 3; row++) {
    const shelfGeo = new THREE.BoxGeometry(2.3, 0.05, 1.4);
    const shelf = new THREE.Mesh(shelfGeo, materials.metal);
    shelf.position.set(-0.65, 0.3 + row * 0.6, 0);
    shelf.name = `shelf_${row}`;
    group.add(shelf);
  }

  // Highlighted shelf slot
  const slotGeo = new THREE.BoxGeometry(0.5, 0.4, 0.4);
  const slotMat = new THREE.MeshBasicMaterial({ color: UPS_GOLD, transparent: true, opacity: 0.5 });
  const slot = new THREE.Mesh(slotGeo, slotMat);
  slot.position.set(-0.65, 0.5, 0.4);
  slot.name = 'target_slot';
  slot.visible = false;
  group.add(slot);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [[0.9, -0.6], [0.9, 0.6], [-1.3, -0.65], [-1.3, 0.65]].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.2, z);
    group.add(wheel);
  });

  // Headlights
  const lightGeo = new THREE.CircleGeometry(0.1, 12);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffcc });
  [-0.4, 0.4].forEach(z => {
    const light = new THREE.Mesh(lightGeo, lightMat);
    light.position.set(1.81, 0.4, z);
    light.rotation.y = Math.PI / 2;
    light.name = 'headlight';
    light.visible = false;
    group.add(light);
  });

  return group;
}

/**
 * Create Gate (facility exit or residential)
 */
export function createGate() {
  const group = new THREE.Group();
  group.name = 'gate';

  // Posts
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8);
  [-0.8, 0.8].forEach(x => {
    const post = new THREE.Mesh(postGeo, materials.metal);
    post.position.set(x, 0.6, 0);
    post.castShadow = true;
    group.add(post);
  });

  // Arm (animated)
  const armGeo = new THREE.BoxGeometry(1.6, 0.1, 0.08);
  const armMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const arm = new THREE.Mesh(armGeo, armMat);
  arm.position.set(0, 1, 0);
  arm.name = 'gate_arm';
  group.add(arm);

  // Warning stripes
  const stripeGeo = new THREE.BoxGeometry(0.15, 0.08, 0.09);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(-0.7 + i * 0.2, 1, 0);
    group.add(stripe);
  }

  // Control box
  const boxGeo = new THREE.BoxGeometry(0.3, 0.4, 0.2);
  const controlBox = new THREE.Mesh(boxGeo, materials.metal);
  controlBox.position.set(-1, 0.5, 0);
  group.add(controlBox);

  // Status LED
  const led = createStatusLED(LED_AMBER);
  led.position.set(-1, 0.75, 0.11);
  led.name = 'gate_led';
  group.add(led);

  return group;
}

/**
 * Create Delivery Porch/Door for F8
 */
export function createDeliveryPorch() {
  const group = new THREE.Group();
  group.name = 'delivery_porch';

  // House facade
  const facadeGeo = new THREE.BoxGeometry(3, 2, 0.3);
  const facade = new THREE.Mesh(facadeGeo, materials.white);
  facade.position.set(0, 1, -0.15);
  facade.castShadow = true;
  group.add(facade);

  // Door
  const doorGeo = new THREE.BoxGeometry(0.8, 1.6, 0.1);
  const doorMat = new THREE.MeshStandardMaterial({ color: UPS_BROWN_LIGHT });
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 0.8, 0.01);
  group.add(door);

  // Porch floor
  const porchGeo = new THREE.BoxGeometry(2, 0.1, 1);
  const porch = new THREE.Mesh(porchGeo, materials.concrete);
  porch.position.set(0, 0.05, 0.5);
  porch.receiveShadow = true;
  group.add(porch);

  // Steps
  const stepGeo = new THREE.BoxGeometry(1, 0.15, 0.3);
  [0, 1].forEach(i => {
    const step = new THREE.Mesh(stepGeo, materials.concrete);
    step.position.set(0, 0.075 - i * 0.15, 1 + i * 0.3);
    step.receiveShadow = true;
    group.add(step);
  });

  // Delivery spot marker
  const markerGeo = new THREE.CircleGeometry(0.3, 16);
  const markerMat = new THREE.MeshBasicMaterial({ color: UPS_GOLD, transparent: true, opacity: 0.5 });
  const marker = new THREE.Mesh(markerGeo, markerMat);
  marker.rotation.x = -Math.PI / 2;
  marker.position.set(-0.5, 0.11, 0.5);
  marker.name = 'delivery_spot';
  group.add(marker);

  // DELIVERED beacon
  const beacon = createStatusLED(LED_GREEN);
  beacon.scale.set(1.5, 1.5, 1.5);
  beacon.position.set(-0.5, 0.4, 0.5);
  beacon.name = 'delivered_beacon';
  beacon.visible = false;
  group.add(beacon);

  return group;
}

/**
 * Create Status LED indicator
 */
export function createStatusLED(color = LED_GREEN) {
  const group = new THREE.Group();
  group.name = 'status_led';

  // LED housing
  const housingGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12);
  const housing = new THREE.Mesh(housingGeo, materials.darkMetal);
  housing.rotation.x = Math.PI / 2;
  group.add(housing);

  // LED bulb
  const bulbGeo = new THREE.SphereGeometry(0.05, 12, 12);
  const bulbMat = new THREE.MeshBasicMaterial({ color: color });
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.z = 0.03;
  bulb.name = 'led_bulb';
  group.add(bulb);

  // Glow effect
  const glowGeo = new THREE.SphereGeometry(0.08, 12, 12);
  const glowMat = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0.3
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.position.z = 0.03;
  glow.name = 'led_glow';
  group.add(glow);

  // Store color for animations
  group.userData.color = color;

  return group;
}

/**
 * Update LED color
 */
export function setLEDColor(led, color) {
  const bulb = led.getObjectByName('led_bulb');
  const glow = led.getObjectByName('led_glow');
  if (bulb) bulb.material.color.setHex(color);
  if (glow) glow.material.color.setHex(color);
  led.userData.color = color;
}

// Export constants
export { UPS_BROWN, UPS_GOLD, LED_GREEN, LED_AMBER, LED_RED };
