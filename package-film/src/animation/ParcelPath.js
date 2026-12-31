/**
 * ParcelPath - Defines the hero parcel's journey through all stages
 * All positions are pure functions of time t
 * Supports both FULL (compact) and STATION (extended) timing modes
 *
 * Key positions (in scene coordinates, 1 unit = 1 ft):
 * - Runway center: (2.75, 0, 8.3)
 * - ULD staging: (6.0, 0, 8.3)
 * - Dock: (9.5, 0, 8.0)
 * - Belt start: (10.5, 0.1, 7.0)
 * - QR arch: (10.5, 0.1, 5.5)
 * - MAA lane: (8.7, 0.1, 5.5)
 * - MAA truck: (8.4, 0.2, 5.5)
 * - Hub: (5.5, 0.1, 0.5)
 * - Sorting 01: (5.8, 0.4, 3.5)
 * - Van: (4.5, 0.2, 3.5)
 * - Delivery address: (1.5, 0.1, 5.0)
 */

import * as THREE from 'three';
import {
  FULL_STAGE_CONFIG,
  STATION_STAGE_CONFIG,
  Easing,
  lerp,
  lerpVec3
} from './Timeline.js';

// Key waypoints for the parcel journey
const WAYPOINTS = {
  // S01: Jet landing - parcel inside jet
  jetApproach: new THREE.Vector3(2.75, 2.0, 12.0),
  jetTouchdown: new THREE.Vector3(2.75, 0.3, 10.0),
  jetParked: new THREE.Vector3(2.75, 0.3, 8.3),

  // S02: ULD unload and tug drive
  inJetCargo: new THREE.Vector3(2.75, 0.3, 8.3),
  onULD: new THREE.Vector3(3.5, 0.3, 8.0),
  uldStaging: new THREE.Vector3(6.0, 0.3, 8.0),
  tugPickup: new THREE.Vector3(6.5, 0.3, 7.8),
  tugMidway: new THREE.Vector3(8.0, 0.3, 7.8),
  atDock: new THREE.Vector3(9.5, 0.3, 7.8),

  // S03: Dock unloading onto belt
  dockUnload: new THREE.Vector3(9.8, 0.3, 7.5),
  onBeltStart: new THREE.Vector3(10.5, 0.12, 7.0),

  // S04: Belt to QR scan
  beltPreScan: new THREE.Vector3(10.5, 0.12, 6.0),
  atQRArch: new THREE.Vector3(10.5, 0.12, 5.5),
  beltPostScan: new THREE.Vector3(10.5, 0.12, 5.0),

  // S05: Sort to MAA lane
  diverterPoint: new THREE.Vector3(10.2, 0.12, 5.5),
  maaLaneEntry: new THREE.Vector3(9.5, 0.12, 5.5),
  maaLaneMiddle: new THREE.Vector3(9.0, 0.12, 5.5),
  maaLaneEnd: new THREE.Vector3(8.7, 0.12, 5.5),

  // S06: Truck loading
  atTruckTail: new THREE.Vector3(8.5, 0.12, 5.5),
  inTruck: new THREE.Vector3(8.3, 0.25, 5.5),

  // S07: Truck to hub
  truckDepart: new THREE.Vector3(8.0, 0.25, 5.5),
  truckTurn1: new THREE.Vector3(7.0, 0.25, 4.0),
  truckTurn2: new THREE.Vector3(6.0, 0.25, 2.0),
  atHub: new THREE.Vector3(5.5, 0.25, 0.8),

  // S08: Sorting 01
  hubEntry: new THREE.Vector3(5.5, 0.15, 1.5),
  sorting01Entry: new THREE.Vector3(5.8, 0.4, 2.5),
  sorting01Middle: new THREE.Vector3(5.8, 0.4, 3.5),
  sorting01Exit: new THREE.Vector3(5.5, 0.4, 4.0),

  // S09: Van dispatch
  vanLoadPoint: new THREE.Vector3(4.8, 0.15, 3.5),
  inVan: new THREE.Vector3(4.5, 0.2, 3.5),
  vanDepart: new THREE.Vector3(4.0, 0.2, 3.5),
  vanTurn: new THREE.Vector3(3.0, 0.2, 4.0),
  vanRoute: new THREE.Vector3(2.0, 0.2, 4.5),

  // S10: Delivery
  nearAddress: new THREE.Vector3(1.5, 0.2, 5.0),
  atDoor: new THREE.Vector3(1.3, 0.1, 5.2),
  delivered: new THREE.Vector3(1.3, 0.05, 5.2)
};

// Relative timing for each segment within a stage (will be scaled to stage duration)
// Values are relative weights, not absolute seconds
const STAGE_PATH_SEGMENTS = {
  S01: [
    { pos: WAYPOINTS.jetApproach, weight: 3 },
    { pos: WAYPOINTS.jetTouchdown, weight: 3 },
    { pos: WAYPOINTS.jetParked, weight: 2 }
  ],
  S02: [
    { pos: WAYPOINTS.inJetCargo, weight: 1 },
    { pos: WAYPOINTS.onULD, weight: 1.5 },
    { pos: WAYPOINTS.uldStaging, weight: 1 },
    { pos: WAYPOINTS.tugPickup, weight: 0.5 },
    { pos: WAYPOINTS.tugMidway, weight: 1.5 },
    { pos: WAYPOINTS.atDock, weight: 1.5 }
  ],
  S03: [
    { pos: WAYPOINTS.atDock, weight: 1 },
    { pos: WAYPOINTS.dockUnload, weight: 2 },
    { pos: WAYPOINTS.onBeltStart, weight: 2 }
  ],
  S04: [
    { pos: WAYPOINTS.onBeltStart, weight: 1 },
    { pos: WAYPOINTS.beltPreScan, weight: 1.5 },
    { pos: WAYPOINTS.atQRArch, weight: 1 },
    { pos: WAYPOINTS.beltPostScan, weight: 0.5 }
  ],
  S05: [
    { pos: WAYPOINTS.beltPostScan, weight: 0.5 },
    { pos: WAYPOINTS.diverterPoint, weight: 1 },
    { pos: WAYPOINTS.maaLaneEntry, weight: 1.5 },
    { pos: WAYPOINTS.maaLaneMiddle, weight: 1 },
    { pos: WAYPOINTS.maaLaneEnd, weight: 1 }
  ],
  S06: [
    { pos: WAYPOINTS.maaLaneEnd, weight: 1 },
    { pos: WAYPOINTS.atTruckTail, weight: 1.5 },
    { pos: WAYPOINTS.inTruck, weight: 1.5 }
  ],
  S07: [
    { pos: WAYPOINTS.inTruck, weight: 0.5 },
    { pos: WAYPOINTS.truckDepart, weight: 1 },
    { pos: WAYPOINTS.truckTurn1, weight: 1.5 },
    { pos: WAYPOINTS.truckTurn2, weight: 1.5 },
    { pos: WAYPOINTS.atHub, weight: 1.5 }
  ],
  S08: [
    { pos: WAYPOINTS.atHub, weight: 0.5 },
    { pos: WAYPOINTS.hubEntry, weight: 1 },
    { pos: WAYPOINTS.sorting01Entry, weight: 1.5 },
    { pos: WAYPOINTS.sorting01Middle, weight: 1 },
    { pos: WAYPOINTS.sorting01Exit, weight: 1 }
  ],
  S09: [
    { pos: WAYPOINTS.sorting01Exit, weight: 0.5 },
    { pos: WAYPOINTS.vanLoadPoint, weight: 1 },
    { pos: WAYPOINTS.inVan, weight: 1 },
    { pos: WAYPOINTS.vanDepart, weight: 1 },
    { pos: WAYPOINTS.vanTurn, weight: 1.5 },
    { pos: WAYPOINTS.vanRoute, weight: 1 }
  ],
  S10: [
    { pos: WAYPOINTS.vanRoute, weight: 0.5 },
    { pos: WAYPOINTS.nearAddress, weight: 1.5 },
    { pos: WAYPOINTS.atDoor, weight: 2 },
    { pos: WAYPOINTS.delivered, weight: 1 }
  ]
};

/**
 * Scale path weights to actual durations based on stage config
 */
function getScaledPath(stageId, stageConfig) {
  const segments = STAGE_PATH_SEGMENTS[stageId];
  if (!segments) return [];

  const stageDuration = stageConfig[stageId].duration;
  const totalWeight = segments.reduce((sum, s) => sum + s.weight, 0);
  const scale = stageDuration / totalWeight;

  return segments.map(s => ({
    pos: s.pos,
    duration: s.weight * scale
  }));
}

/**
 * Get parcel position at global time t
 * @param {number} t - Global time in seconds
 * @param {boolean} useExtended - Use extended (station) timing
 */
export function getParcelPosition(t, useExtended = false) {
  const config = useExtended ? STATION_STAGE_CONFIG : FULL_STAGE_CONFIG;

  let elapsed = 0;
  for (const [stageId, stageConfig] of Object.entries(config)) {
    const stageDuration = stageConfig.duration;

    if (t < elapsed + stageDuration) {
      const localT = t - elapsed;
      return getParcelPositionInStage(stageId, localT, useExtended);
    }

    elapsed += stageDuration;
  }

  // After all stages, return final position
  return WAYPOINTS.delivered.clone();
}

/**
 * Get parcel position within a specific stage
 */
export function getParcelPositionInStage(stageId, localT, useExtended = false) {
  const config = useExtended ? STATION_STAGE_CONFIG : FULL_STAGE_CONFIG;
  const path = getScaledPath(stageId, config);

  if (!path || path.length === 0) {
    return new THREE.Vector3();
  }

  // Calculate total path duration
  let totalDuration = 0;
  for (const wp of path) {
    totalDuration += wp.duration;
  }

  // Clamp local time
  const clampedT = Math.max(0, Math.min(localT, totalDuration));

  // Find segment
  let segmentStart = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const segmentDuration = path[i].duration;

    if (clampedT < segmentStart + segmentDuration) {
      const segmentT = (clampedT - segmentStart) / segmentDuration;
      const easedT = Easing.easeInOut(segmentT);

      const result = new THREE.Vector3();
      result.lerpVectors(path[i].pos, path[i + 1].pos, easedT);
      return result;
    }

    segmentStart += segmentDuration;
  }

  // Return last position
  return path[path.length - 1].pos.clone();
}

/**
 * Get start position for a stage
 */
export function getStageStartPosition(stageId) {
  const segments = STAGE_PATH_SEGMENTS[stageId];
  if (segments && segments.length > 0) {
    return segments[0].pos.clone();
  }
  return new THREE.Vector3();
}

/**
 * Get end position for a stage
 */
export function getStageEndPosition(stageId) {
  const segments = STAGE_PATH_SEGMENTS[stageId];
  if (segments && segments.length > 0) {
    return segments[segments.length - 1].pos.clone();
  }
  return new THREE.Vector3();
}

/**
 * Verify continuity between stages
 */
export function verifyContinuity() {
  const stages = Object.keys(FULL_STAGE_CONFIG);
  const results = [];

  for (let i = 0; i < stages.length - 1; i++) {
    const currentStage = stages[i];
    const nextStage = stages[i + 1];

    const endPos = getStageEndPosition(currentStage);
    const startPos = getStageStartPosition(nextStage);

    const distance = endPos.distanceTo(startPos);
    const continuous = distance < 0.001;

    results.push({
      from: currentStage,
      to: nextStage,
      endPos: endPos.toArray().map(v => v.toFixed(3)),
      startPos: startPos.toArray().map(v => v.toFixed(3)),
      distance: distance.toFixed(6),
      continuous
    });
  }

  return results;
}

export { WAYPOINTS, STAGE_PATH_SEGMENTS };
