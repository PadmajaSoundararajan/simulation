import * as THREE from 'three';

// Color palette from render reference
export const COLORS = {
  // Ground and roads
  ground: 0x1a1a2e,
  road: 0x2d2d3a,
  roadMarkings: 0xffffff,

  // Runway
  runway: 0x3d3d4a,
  runwayMarkings: 0xffffff,
  runwayLights: 0x00ff00,

  // Buildings
  buildingWall: 0x8b7355,
  buildingRoof: 0x654321,
  buildingWindow: 0xffd700,
  buildingWindowOff: 0x2a2a3a,

  // Terminal and airport
  terminalWall: 0xd4a574,
  terminalRoof: 0x8b4513,
  towerBase: 0x696969,
  towerGlass: 0x87ceeb,
  hangarMetal: 0x708090,

  // Vehicles
  jetWhite: 0xf5f5f5,
  jetWing: 0xc0c0c0,
  truckBrown: 0x5c4033,
  vanWhite: 0xf0f0f0,
  tugYellow: 0xffd700,
  carColors: [0xff4444, 0x4444ff, 0x44ff44, 0xffff44, 0xffffff],

  // Props
  palmTrunk: 0x8b4513,
  palmLeaves: 0x228b22,
  flowerPink: 0xff69b4,
  flowerRed: 0xff4444,
  lampPost: 0x404040,
  lampLight: 0xfff4e0,

  // Belts and sorting
  beltGray: 0x505050,
  sortingTable: 0x606060,
  qrArch: 0x303030,

  // ULD and cargo
  uldSilver: 0xa0a0a0,

  // Hero parcel
  parcelBrown: 0x8b4513,
  parcelHalo: 0xffb347,

  // UPS branding
  upsBrown: 0x351c15,
  upsGold: 0xffb500,

  // Ambient
  skyNight: 0x0a0a1a,
  ambientLight: 0x404060,

  // City zones
  residential: 0xdeb887,
  commercial: 0xcd853f,
  industrial: 0x696969,
  healthcare: 0xffffff,
  fireStation: 0xcc0000
};

// Shared materials
export const materials = {
  ground: new THREE.MeshStandardMaterial({
    color: COLORS.ground,
    roughness: 0.9
  }),

  road: new THREE.MeshStandardMaterial({
    color: COLORS.road,
    roughness: 0.8
  }),

  runway: new THREE.MeshStandardMaterial({
    color: COLORS.runway,
    roughness: 0.7
  }),

  building: new THREE.MeshStandardMaterial({
    color: COLORS.buildingWall,
    roughness: 0.6
  }),

  roof: new THREE.MeshStandardMaterial({
    color: COLORS.buildingRoof,
    roughness: 0.7
  }),

  windowLit: new THREE.MeshStandardMaterial({
    color: COLORS.buildingWindow,
    emissive: COLORS.buildingWindow,
    emissiveIntensity: 0.5
  }),

  windowOff: new THREE.MeshStandardMaterial({
    color: COLORS.buildingWindowOff
  }),

  metal: new THREE.MeshStandardMaterial({
    color: COLORS.hangarMetal,
    metalness: 0.6,
    roughness: 0.4
  }),

  glass: new THREE.MeshStandardMaterial({
    color: COLORS.towerGlass,
    transparent: true,
    opacity: 0.6
  }),

  jet: new THREE.MeshStandardMaterial({
    color: COLORS.jetWhite,
    roughness: 0.3
  }),

  truck: new THREE.MeshStandardMaterial({
    color: COLORS.truckBrown,
    roughness: 0.5
  }),

  van: new THREE.MeshStandardMaterial({
    color: COLORS.vanWhite,
    roughness: 0.4
  }),

  tug: new THREE.MeshStandardMaterial({
    color: COLORS.tugYellow,
    roughness: 0.5
  }),

  palm: new THREE.MeshStandardMaterial({
    color: COLORS.palmLeaves,
    roughness: 0.8
  }),

  trunk: new THREE.MeshStandardMaterial({
    color: COLORS.palmTrunk,
    roughness: 0.9
  }),

  lamp: new THREE.MeshStandardMaterial({
    color: COLORS.lampPost,
    metalness: 0.5
  }),

  lampGlow: new THREE.MeshStandardMaterial({
    color: COLORS.lampLight,
    emissive: COLORS.lampLight,
    emissiveIntensity: 1.0
  }),

  belt: new THREE.MeshStandardMaterial({
    color: COLORS.beltGray,
    roughness: 0.6
  }),

  uld: new THREE.MeshStandardMaterial({
    color: COLORS.uldSilver,
    metalness: 0.4,
    roughness: 0.5
  }),

  parcel: new THREE.MeshStandardMaterial({
    color: COLORS.parcelBrown,
    roughness: 0.7
  }),

  parcelHalo: new THREE.MeshBasicMaterial({
    color: COLORS.parcelHalo,
    transparent: true,
    opacity: 0.4
  }),

  terminal: new THREE.MeshStandardMaterial({
    color: COLORS.terminalWall,
    roughness: 0.6
  }),

  fireStation: new THREE.MeshStandardMaterial({
    color: COLORS.fireStation,
    roughness: 0.5
  }),

  healthcare: new THREE.MeshStandardMaterial({
    color: COLORS.healthcare,
    roughness: 0.4
  })
};

// Create person material with random color
export function createPersonMaterial() {
  const colors = [0x3366cc, 0xcc3366, 0x66cc33, 0xcc6633, 0x6633cc];
  return new THREE.MeshStandardMaterial({
    color: colors[Math.floor(Math.random() * colors.length)],
    roughness: 0.8
  });
}

// Create car material with random color
export function createCarMaterial() {
  return new THREE.MeshStandardMaterial({
    color: COLORS.carColors[Math.floor(Math.random() * COLORS.carColors.length)],
    metalness: 0.3,
    roughness: 0.4
  });
}
