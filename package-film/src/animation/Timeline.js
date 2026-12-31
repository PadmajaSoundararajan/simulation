/**
 * Timeline - Deterministic animation system
 * All positions are pure functions of time t (seconds)
 * No Date.now(), no unseeded randomness
 *
 * Supports two modes:
 * - FULL film: 48s total, compact cuts
 * - STATION films: 35s each (4s recap + 27s main + 4s preview)
 */

import * as THREE from 'three';

// Easing functions
export const Easing = {
  linear: t => t,
  easeInOut: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  easeIn: t => t * t,
  easeOut: t => 1 - (1 - t) * (1 - t),
  easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
};

// Interpolate between two values
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Interpolate between two Vector3
export function lerpVec3(a, b, t, out = new THREE.Vector3()) {
  out.x = lerp(a.x, b.x, t);
  out.y = lerp(a.y, b.y, t);
  out.z = lerp(a.z, b.z, t);
  return out;
}

// Follow a path of waypoints
export function followPath(waypoints, t, easing = Easing.easeInOut) {
  if (waypoints.length === 0) return new THREE.Vector3();
  if (waypoints.length === 1) return waypoints[0].pos.clone();

  // Find which segment we're in
  let totalDuration = 0;
  for (const wp of waypoints) {
    totalDuration += wp.duration || 1;
  }

  const clampedT = Math.max(0, Math.min(t, totalDuration));

  let elapsed = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const segmentDuration = waypoints[i].duration || 1;

    if (clampedT <= elapsed + segmentDuration) {
      const segmentT = (clampedT - elapsed) / segmentDuration;
      const easedT = easing(segmentT);
      return lerpVec3(waypoints[i].pos, waypoints[i + 1].pos, easedT);
    }

    elapsed += segmentDuration;
  }

  // Return last position
  return waypoints[waypoints.length - 1].pos.clone();
}

// COMPACT timing for FULL film (48s total)
export const FULL_STAGE_CONFIG = {
  S01: { duration: 6, name: 'Cargo jet lands' },
  S02: { duration: 5, name: 'ULD unloaded, tug drives to dock' },
  S03: { duration: 4, name: 'Dock unloading onto belt' },
  S04: { duration: 4, name: 'QR/RFID scan, parcel clears' },
  S05: { duration: 5, name: 'Sort to Chennai (MAA) lane' },
  S06: { duration: 4, name: 'Truck loading and scan' },
  S07: { duration: 6, name: 'Truck drives to logistics hub' },
  S08: { duration: 5, name: 'Sorting 01 assigns delivery area' },
  S09: { duration: 5, name: 'Van dispatch and route' },
  S10: { duration: 4, name: 'Doorstep delivery' }
};

// EXTENDED timing for STATION films (27s main action per stage)
export const STATION_STAGE_CONFIG = {
  S01: { duration: 27, name: 'Cargo jet lands' },
  S02: { duration: 27, name: 'ULD unloaded, tug drives to dock' },
  S03: { duration: 27, name: 'Dock unloading onto belt' },
  S04: { duration: 27, name: 'QR/RFID scan, parcel clears' },
  S05: { duration: 27, name: 'Sort to Chennai (MAA) lane' },
  S06: { duration: 27, name: 'Truck loading and scan' },
  S07: { duration: 27, name: 'Truck drives to logistics hub' },
  S08: { duration: 27, name: 'Sorting 01 assigns delivery area' },
  S09: { duration: 27, name: 'Van dispatch and route' },
  S10: { duration: 27, name: 'Doorstep delivery' }
};

// Default to FULL config for backwards compatibility
export const STAGE_CONFIG = FULL_STAGE_CONFIG;

// Timing constants for station films
export const RECAP_DURATION = 4;
export const PREVIEW_DURATION = 4;
export const STATION_TOTAL_DURATION = RECAP_DURATION + 27 + PREVIEW_DURATION; // 35s

// Calculate total duration for FULL film
export const FULL_TOTAL_DURATION = Object.values(FULL_STAGE_CONFIG).reduce((sum, s) => sum + s.duration, 0);
export const TOTAL_DURATION = FULL_TOTAL_DURATION; // 48s

// Get stage info at time t for FULL film
export function getStageAtTime(t, useExtended = false) {
  const config = useExtended ? STATION_STAGE_CONFIG : FULL_STAGE_CONFIG;
  let elapsed = 0;
  const stages = Object.entries(config);

  for (const [stageId, stageConfig] of stages) {
    if (t < elapsed + stageConfig.duration) {
      return {
        stageId,
        stageName: stageConfig.name,
        stageIndex: parseInt(stageId.substring(1)) - 1,
        localT: t - elapsed,
        normalizedT: (t - elapsed) / stageConfig.duration,
        duration: stageConfig.duration
      };
    }
    elapsed += stageConfig.duration;
  }

  // After all stages, return last stage at end
  const lastConfig = config.S10;
  return {
    stageId: 'S10',
    stageName: lastConfig.name,
    stageIndex: 9,
    localT: lastConfig.duration,
    normalizedT: 1,
    duration: lastConfig.duration
  };
}

// Get start time for a stage in FULL film
export function getStageStartTime(stageId, useExtended = false) {
  const config = useExtended ? STATION_STAGE_CONFIG : FULL_STAGE_CONFIG;
  let elapsed = 0;
  for (const [id, stageConfig] of Object.entries(config)) {
    if (id === stageId) return elapsed;
    elapsed += stageConfig.duration;
  }
  return elapsed;
}

// Get duration for specific film type
export function getFilmDuration(filmId) {
  if (filmId === 'FULL') {
    return FULL_TOTAL_DURATION;
  }
  // Station films: 4s recap + 27s main + 4s preview = 35s
  // But S01 has no recap, S10 has no preview
  if (filmId === 'S01') return 27 + PREVIEW_DURATION; // 31s
  if (filmId === 'S10') return RECAP_DURATION + 27;   // 31s
  return STATION_TOTAL_DURATION; // 35s
}

// Validate film durations
export function validateDurations() {
  const results = [];

  // Check FULL film
  const fullDuration = FULL_TOTAL_DURATION;
  results.push({
    filmId: 'FULL',
    duration: fullDuration,
    valid: fullDuration >= 45 && fullDuration <= 50,
    expected: '45-50s'
  });

  // Check station films
  const stationIds = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10'];
  for (const id of stationIds) {
    const duration = getFilmDuration(id);
    results.push({
      filmId: id,
      duration: duration,
      valid: duration >= 30 && duration <= 50,
      expected: '30-50s'
    });
  }

  return results;
}

/**
 * Timeline class - manages the entire animation
 */
export class Timeline {
  constructor() {
    this.currentTime = 0;
    this.isPlaying = false;
    this.playbackSpeed = 1;
    this.listeners = [];
    this.filmMode = 'full'; // 'full' or 'station'
    this.stageId = null;    // For station mode
  }

  // Set film mode
  setFilmMode(mode, stageId = null) {
    this.filmMode = mode;
    this.stageId = stageId;
  }

  // Set time directly (for scrubbing)
  setTime(t) {
    const maxDuration = this.filmMode === 'full' ? FULL_TOTAL_DURATION : STATION_TOTAL_DURATION;
    this.currentTime = Math.max(0, Math.min(t, maxDuration));
    this.notifyListeners();
  }

  // Get current time
  getTime() {
    return this.currentTime;
  }

  // Advance time by delta (for playback)
  advance(deltaSeconds) {
    if (this.isPlaying) {
      const maxDuration = this.filmMode === 'full' ? FULL_TOTAL_DURATION : STATION_TOTAL_DURATION;
      this.currentTime += deltaSeconds * this.playbackSpeed;
      if (this.currentTime >= maxDuration) {
        this.currentTime = maxDuration;
        this.isPlaying = false;
      }
      this.notifyListeners();
    }
  }

  // Jump to stage
  goToStage(stageId) {
    this.setTime(getStageStartTime(stageId));
  }

  // Playback controls
  play() { this.isPlaying = true; }
  pause() { this.isPlaying = false; }
  toggle() { this.isPlaying = !this.isPlaying; }
  reset() { this.setTime(0); }

  // Event system
  addListener(fn) {
    this.listeners.push(fn);
  }

  removeListener(fn) {
    this.listeners = this.listeners.filter(l => l !== fn);
  }

  notifyListeners() {
    const useExtended = this.filmMode === 'station';
    const info = getStageAtTime(this.currentTime, useExtended);
    for (const fn of this.listeners) {
      fn(this.currentTime, info);
    }
  }
}

export default Timeline;
