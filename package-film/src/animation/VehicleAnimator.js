/**
 * VehicleAnimator - Animates vehicles in sync with parcel journey
 * Jet, tug, trucks, vans move as pure functions of t
 */

import * as THREE from 'three';
import { STAGE_CONFIG, getStageStartTime, Easing, lerp } from './Timeline.js';
import { WAYPOINTS } from './ParcelPath.js';

/**
 * Get jet state at time t
 * S01: Jet lands and parks
 */
export function getJetState(t) {
  const s01Start = 0;
  const s01Duration = STAGE_CONFIG.S01.duration;

  if (t < s01Start) {
    // Before animation - in the air
    return {
      position: new THREE.Vector3(2.75, 3.0, 14.0),
      rotation: 0,
      visible: true
    };
  }

  if (t < s01Start + s01Duration) {
    const localT = t - s01Start;
    const normalizedT = localT / s01Duration;

    // Landing sequence
    if (normalizedT < 0.4) {
      // Approach
      const approachT = normalizedT / 0.4;
      const easedT = Easing.easeOut(approachT);
      return {
        position: new THREE.Vector3(
          2.75,
          lerp(3.0, 0.3, easedT),
          lerp(14.0, 10.0, easedT)
        ),
        rotation: 0,
        visible: true
      };
    } else if (normalizedT < 0.7) {
      // Touchdown and roll
      const rollT = (normalizedT - 0.4) / 0.3;
      const easedT = Easing.easeOut(rollT);
      return {
        position: new THREE.Vector3(
          2.75,
          0.3,
          lerp(10.0, 8.5, easedT)
        ),
        rotation: 0,
        visible: true
      };
    } else {
      // Taxi to parking
      const taxiT = (normalizedT - 0.7) / 0.3;
      const easedT = Easing.easeInOut(taxiT);
      return {
        position: new THREE.Vector3(
          2.75,
          0.3,
          lerp(8.5, 8.3, easedT)
        ),
        rotation: 0,
        visible: true
      };
    }
  }

  // After S01 - parked
  return {
    position: new THREE.Vector3(2.75, 0.3, 8.3),
    rotation: 0,
    visible: true
  };
}

/**
 * Get tug state at time t
 * S02: Tug picks up ULD and drives to dock
 */
export function getTugState(t) {
  const s02Start = getStageStartTime('S02');
  const s02Duration = STAGE_CONFIG.S02.duration;

  if (t < s02Start) {
    // Before S02 - waiting at ULD staging
    return {
      position: new THREE.Vector3(5.5, 0, 8.0),
      rotation: Math.PI / 2, // Facing right
      visible: true
    };
  }

  if (t < s02Start + s02Duration) {
    const localT = t - s02Start;
    const normalizedT = localT / s02Duration;

    // Tug sequence
    if (normalizedT < 0.3) {
      // Drive to jet
      const driveT = normalizedT / 0.3;
      const easedT = Easing.easeInOut(driveT);
      return {
        position: new THREE.Vector3(
          lerp(5.5, 3.5, easedT),
          0,
          8.0
        ),
        rotation: -Math.PI / 2, // Facing left toward jet
        visible: true
      };
    } else if (normalizedT < 0.5) {
      // Loading ULD
      return {
        position: new THREE.Vector3(3.5, 0, 8.0),
        rotation: -Math.PI / 2,
        visible: true
      };
    } else {
      // Drive to dock
      const dockT = (normalizedT - 0.5) / 0.5;
      const easedT = Easing.easeInOut(dockT);
      return {
        position: new THREE.Vector3(
          lerp(3.5, 9.0, easedT),
          0,
          lerp(8.0, 7.8, easedT)
        ),
        rotation: lerp(-Math.PI / 2, Math.PI / 2, Easing.easeInOut(dockT)), // Turn around
        visible: true
      };
    }
  }

  // After S02 - at dock
  return {
    position: new THREE.Vector3(9.0, 0, 7.8),
    rotation: Math.PI / 2,
    visible: true
  };
}

/**
 * Get MAA truck state at time t
 * S06-S07: Loads parcel, drives to hub
 */
export function getMAATruckState(t) {
  const s06Start = getStageStartTime('S06');
  const s07Start = getStageStartTime('S07');
  const s07Duration = STAGE_CONFIG.S07.duration;
  const s07End = s07Start + s07Duration;

  if (t < s06Start) {
    // Before loading - at MAA lane
    return {
      position: new THREE.Vector3(8.0, 0, 5.5),
      rotation: Math.PI, // Facing left
      visible: true
    };
  }

  if (t < s07Start) {
    // S06: Loading
    return {
      position: new THREE.Vector3(8.0, 0, 5.5),
      rotation: Math.PI,
      visible: true
    };
  }

  if (t < s07End) {
    // S07: Driving to hub
    const localT = t - s07Start;
    const normalizedT = localT / s07Duration;

    if (normalizedT < 0.2) {
      // Depart
      const departT = normalizedT / 0.2;
      return {
        position: new THREE.Vector3(
          lerp(8.0, 7.5, Easing.easeIn(departT)),
          0,
          5.5
        ),
        rotation: Math.PI,
        visible: true
      };
    } else if (normalizedT < 0.5) {
      // Turn south
      const turnT = (normalizedT - 0.2) / 0.3;
      const easedT = Easing.easeInOut(turnT);
      return {
        position: new THREE.Vector3(
          lerp(7.5, 6.5, easedT),
          0,
          lerp(5.5, 3.0, easedT)
        ),
        rotation: lerp(Math.PI, Math.PI * 1.5, easedT), // Turn south
        visible: true
      };
    } else {
      // Drive to hub
      const hubT = (normalizedT - 0.5) / 0.5;
      const easedT = Easing.easeInOut(hubT);
      return {
        position: new THREE.Vector3(
          lerp(6.5, 5.5, easedT),
          0,
          lerp(3.0, 0.8, easedT)
        ),
        rotation: Math.PI * 1.5, // Facing down
        visible: true
      };
    }
  }

  // After S07 - at hub
  return {
    position: new THREE.Vector3(5.5, 0, 0.8),
    rotation: Math.PI * 1.5,
    visible: true
  };
}

/**
 * Get delivery van state at time t
 * S09-S10: Loads, dispatches, delivers
 */
export function getVanState(t, vanIndex = 0) {
  const s09Start = getStageStartTime('S09');
  const s10Start = getStageStartTime('S10');
  const s10Duration = STAGE_CONFIG.S10.duration;
  const s10End = s10Start + s10Duration;

  // Only animate van 0 (the delivery van)
  if (vanIndex !== 0) {
    return {
      position: new THREE.Vector3(4.5 - vanIndex * 0.5, 0, 3.5 + vanIndex * 1.5),
      rotation: Math.PI,
      visible: true
    };
  }

  if (t < s09Start) {
    // Before dispatch - at sorting
    return {
      position: new THREE.Vector3(4.5, 0, 3.5),
      rotation: Math.PI,
      visible: true
    };
  }

  if (t < s10Start) {
    // S09: Loading and departing
    const localT = t - s09Start;
    const normalizedT = localT / STAGE_CONFIG.S09.duration;

    if (normalizedT < 0.5) {
      // Loading
      return {
        position: new THREE.Vector3(4.5, 0, 3.5),
        rotation: Math.PI,
        visible: true
      };
    } else {
      // Departing
      const departT = (normalizedT - 0.5) / 0.5;
      const easedT = Easing.easeInOut(departT);
      return {
        position: new THREE.Vector3(
          lerp(4.5, 2.5, easedT),
          0,
          lerp(3.5, 4.2, easedT)
        ),
        rotation: lerp(Math.PI, Math.PI * 0.75, easedT),
        visible: true
      };
    }
  }

  if (t < s10End) {
    // S10: Delivery
    const localT = t - s10Start;
    const normalizedT = localT / s10Duration;

    if (normalizedT < 0.4) {
      // Driving to address
      const driveT = normalizedT / 0.4;
      const easedT = Easing.easeInOut(driveT);
      return {
        position: new THREE.Vector3(
          lerp(2.5, 1.6, easedT),
          0,
          lerp(4.2, 4.8, easedT)
        ),
        rotation: Math.PI * 0.6,
        visible: true
      };
    } else {
      // Parked at address
      return {
        position: new THREE.Vector3(1.6, 0, 4.8),
        rotation: Math.PI * 0.6,
        visible: true
      };
    }
  }

  // After S10 - parked at address
  return {
    position: new THREE.Vector3(1.6, 0, 4.8),
    rotation: Math.PI * 0.6,
    visible: true
  };
}

/**
 * Get diverter state (sorting arm) at time t
 * S05: Diverts parcel to MAA lane
 */
export function getDiverterState(t) {
  const s05Start = getStageStartTime('S05');
  const s05Duration = STAGE_CONFIG.S05.duration;

  if (t < s05Start || t > s05Start + s05Duration) {
    return { angle: 0, active: false };
  }

  const localT = t - s05Start;
  const normalizedT = localT / s05Duration;

  if (normalizedT > 0.2 && normalizedT < 0.6) {
    // Diverter active
    const activeT = (normalizedT - 0.2) / 0.4;
    const angle = Math.sin(activeT * Math.PI) * 0.5; // Swing motion
    return { angle, active: true };
  }

  return { angle: 0, active: false };
}

/**
 * Get worker/person animation state at key positions
 */
export function getWorkerStates(t) {
  const workers = [];

  // Dock worker (S03)
  const s03Start = getStageStartTime('S03');
  const s03Active = t >= s03Start && t < s03Start + STAGE_CONFIG.S03.duration;
  workers.push({
    id: 'dockWorker',
    position: new THREE.Vector3(9.6, 0, 7.6),
    active: s03Active,
    animation: s03Active ? 'working' : 'idle'
  });

  // Scanner operator (S04)
  const s04Start = getStageStartTime('S04');
  const s04Active = t >= s04Start && t < s04Start + STAGE_CONFIG.S04.duration;
  workers.push({
    id: 'scanOperator',
    position: new THREE.Vector3(10.3, 0, 5.3),
    active: s04Active,
    animation: s04Active ? 'scanning' : 'idle'
  });

  // Truck loader (S06)
  const s06Start = getStageStartTime('S06');
  const s06Active = t >= s06Start && t < s06Start + STAGE_CONFIG.S06.duration;
  workers.push({
    id: 'truckLoader',
    position: new THREE.Vector3(8.3, 0, 5.3),
    active: s06Active,
    animation: s06Active ? 'loading' : 'idle'
  });

  // Sorting worker (S08)
  const s08Start = getStageStartTime('S08');
  const s08Active = t >= s08Start && t < s08Start + STAGE_CONFIG.S08.duration;
  workers.push({
    id: 'sortWorker',
    position: new THREE.Vector3(5.6, 0, 3.3),
    active: s08Active,
    animation: s08Active ? 'sorting' : 'idle'
  });

  // Delivery person (S10)
  const s10Start = getStageStartTime('S10');
  const s10Duration = STAGE_CONFIG.S10.duration;
  const s10Active = t >= s10Start && t < s10Start + s10Duration;

  if (s10Active) {
    const localT = t - s10Start;
    const normalizedT = localT / s10Duration;

    if (normalizedT > 0.5) {
      // Walking to door with parcel
      const walkT = (normalizedT - 0.5) / 0.5;
      const easedT = Easing.easeInOut(walkT);
      workers.push({
        id: 'deliveryPerson',
        position: new THREE.Vector3(
          lerp(1.6, 1.3, easedT),
          0,
          lerp(4.8, 5.2, easedT)
        ),
        active: true,
        animation: 'delivering'
      });
    }
  }

  return workers;
}

// Functions are exported inline above
