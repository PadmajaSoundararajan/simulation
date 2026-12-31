/**
 * CameraDirector - Cinematic camera system for portrait 720x1280
 * ALWAYS keeps parcel in frame with 10% safety margin
 * Uses parcel-centered aiming for all shots
 */

import * as THREE from 'three';
import {
  FULL_STAGE_CONFIG,
  STATION_STAGE_CONFIG,
  FULL_TOTAL_DURATION,
  getStageAtTime,
  getStageStartTime,
  Easing,
  RECAP_DURATION,
  PREVIEW_DURATION
} from './Timeline.js';
import { getParcelPosition, getStageStartPosition, getStageEndPosition } from './ParcelPath.js';

// Portrait aspect ratio constants
const ASPECT = 720 / 1280;
const PORTRAIT_FOV = 50;

// Strict visibility margin (10% from edge)
const FRAME_MARGIN = 0.90; // Must be within 90% of frame (10% margin from edge)

// Shot type timing (fractions of main action)
const SHOT_TIMING = {
  establishing: { start: 0, end: 0.12, isWide: true },
  tracking: { start: 0.12, end: 0.55, isWide: false },
  closeUp: { start: 0.55, end: 0.82, isWide: false },
  pullBack: { start: 0.82, end: 1.0, isWide: true }
};

// Camera distance by shot type
const SHOT_DISTANCES = {
  establishing: { distance: 5, height: 3.5, fovMult: 1.0 },
  tracking: { distance: 2.5, height: 1.2, fovMult: 1.0 },
  closeUp: { distance: 1.2, height: 0.6, fovMult: 0.9 },
  pullBack: { distance: 4, height: 2.5, fovMult: 1.0 },
  recap: { distance: 5, height: 4, fovMult: 1.0 },
  preview: { distance: 5, height: 3.5, fovMult: 1.0 }
};

// Camera orbit angles per stage (radians from +X axis, looking at parcel)
const STAGE_ANGLES = {
  S01: { start: Math.PI * 0.75, end: Math.PI * 0.5 },   // SW to S
  S02: { start: Math.PI * 0.5, end: Math.PI * 0.25 },   // S to SE
  S03: { start: Math.PI * 0.25, end: 0 },                // SE to E
  S04: { start: 0, end: -Math.PI * 0.1 },                // E
  S05: { start: -Math.PI * 0.1, end: -Math.PI * 0.25 },  // E to NE
  S06: { start: -Math.PI * 0.25, end: -Math.PI * 0.3 },  // NE
  S07: { start: -Math.PI * 0.3, end: Math.PI * 0.5 },    // NE to S (wrap)
  S08: { start: Math.PI * 0.5, end: Math.PI * 0.4 },     // S
  S09: { start: Math.PI * 0.4, end: Math.PI * 0.6 },     // S to SW
  S10: { start: Math.PI * 0.6, end: Math.PI * 0.75 }     // SW
};

export function getShotType(normalizedT) {
  if (normalizedT < SHOT_TIMING.establishing.end) return 'establishing';
  if (normalizedT < SHOT_TIMING.tracking.end) return 'tracking';
  if (normalizedT < SHOT_TIMING.closeUp.end) return 'closeUp';
  return 'pullBack';
}

export function getShotProgress(normalizedT) {
  const shot = getShotType(normalizedT);
  const timing = SHOT_TIMING[shot];
  return Math.max(0, Math.min(1, (normalizedT - timing.start) / (timing.end - timing.start)));
}

export function isWideShot(shotType) {
  return shotType === 'establishing' || shotType === 'pullBack' ||
         shotType === 'recap' || shotType === 'preview';
}

/**
 * CameraDirector class - Parcel-centered camera system
 */
export class CameraDirector {
  constructor(camera) {
    this.camera = camera;
    this.currentPosition = new THREE.Vector3(5, 5, 5);
    this.currentTarget = new THREE.Vector3(5, 0, 5);
    this.targetPosition = new THREE.Vector3();
    this.targetLookAt = new THREE.Vector3();
    this.filmMode = 'full';
    this.currentStageId = 'S01';
    this.currentShotType = 'establishing';

    // Smoothing
    this.positionSmoothing = 0.08;
    this.targetSmoothing = 0.1;

    // Configure for portrait
    this.camera.fov = PORTRAIT_FOV;
    this.camera.aspect = ASPECT;
    this.camera.updateProjectionMatrix();
  }

  setFilmMode(mode, stageId = 'S01') {
    this.filmMode = mode;
    this.currentStageId = stageId;
  }

  /**
   * Update camera - ALWAYS keeps parcel in frame
   */
  update(filmTime) {
    const parcelPos = this.getParcelPositionForFilm(filmTime);
    const shotType = this.getCurrentShotType(filmTime);
    this.currentShotType = shotType;

    // Calculate camera position based on shot type (always centered on parcel)
    this.calculateCameraPosition(filmTime, parcelPos, shotType);

    // Apply smoothing
    this.currentPosition.lerp(this.targetPosition, this.positionSmoothing);
    this.currentTarget.lerp(this.targetLookAt, this.targetSmoothing);

    // Apply to camera
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentTarget);
    this.camera.updateMatrixWorld();

    // STRICT visibility enforcement - adjust if needed
    this.enforceVisibility(parcelPos);

    return {
      shotType,
      isWideShot: isWideShot(shotType),
      parcelPos
    };
  }

  /**
   * Get parcel position based on current film mode and time
   */
  getParcelPositionForFilm(filmTime) {
    if (this.filmMode === 'full') {
      return getParcelPosition(filmTime, false);
    }

    const stageIndex = parseInt(this.currentStageId.substring(1));
    const hasRecap = stageIndex > 1;
    const hasPreview = stageIndex < 10;

    const recapDuration = hasRecap ? RECAP_DURATION : 0;
    const mainDuration = 27;
    const mainEnd = recapDuration + mainDuration;

    if (filmTime < recapDuration && hasRecap) {
      // Recap: show parcel at end of previous stage
      const prevStageId = `S${String(stageIndex - 1).padStart(2, '0')}`;
      return getStageEndPosition(prevStageId);
    } else if (filmTime < mainEnd) {
      // Main action
      const mainT = filmTime - recapDuration;
      const normalizedT = Math.min(1, mainT / mainDuration);
      const globalT = getStageStartTime(this.currentStageId, true) +
                      normalizedT * STATION_STAGE_CONFIG[this.currentStageId].duration;
      return getParcelPosition(globalT, true);
    } else if (hasPreview) {
      // Preview: show parcel at start of next stage
      const nextStageId = `S${String(stageIndex + 1).padStart(2, '0')}`;
      return getStageStartPosition(nextStageId);
    }

    return getStageEndPosition(this.currentStageId);
  }

  /**
   * Get current shot type based on film time
   */
  getCurrentShotType(filmTime) {
    if (this.filmMode === 'full') {
      const stageInfo = getStageAtTime(filmTime, false);
      return getShotType(stageInfo.normalizedT);
    }

    const stageIndex = parseInt(this.currentStageId.substring(1));
    const hasRecap = stageIndex > 1;
    const hasPreview = stageIndex < 10;

    const recapDuration = hasRecap ? RECAP_DURATION : 0;
    const mainDuration = 27;
    const mainEnd = recapDuration + mainDuration;

    if (filmTime < recapDuration && hasRecap) {
      return 'recap';
    } else if (filmTime >= mainEnd && hasPreview) {
      return 'preview';
    } else {
      const mainT = filmTime - recapDuration;
      const normalizedT = Math.min(1, mainT / mainDuration);
      return getShotType(normalizedT);
    }
  }

  /**
   * Calculate camera position - ALWAYS aimed at parcel
   */
  calculateCameraPosition(filmTime, parcelPos, shotType) {
    const shotConfig = SHOT_DISTANCES[shotType] || SHOT_DISTANCES.tracking;

    // Get orbit angle based on current stage
    let angle = this.getOrbitAngle(filmTime, shotType);

    // Calculate camera position orbiting around parcel
    const distance = shotConfig.distance;
    const height = shotConfig.height;

    this.targetPosition.set(
      parcelPos.x + Math.cos(angle) * distance,
      parcelPos.y + height,
      parcelPos.z + Math.sin(angle) * distance
    );

    // Always look at parcel (with slight offset for framing)
    this.targetLookAt.copy(parcelPos);

    // Slight vertical offset to frame parcel in lower third for establishing shots
    if (shotType === 'establishing' || shotType === 'recap' || shotType === 'preview') {
      this.targetLookAt.y += 0.1;
    }
  }

  /**
   * Get camera orbit angle based on stage and shot type
   */
  getOrbitAngle(filmTime, shotType) {
    let stageId = this.currentStageId;

    if (this.filmMode === 'full') {
      const stageInfo = getStageAtTime(filmTime, false);
      stageId = stageInfo.stageId;
    }

    const angles = STAGE_ANGLES[stageId] || STAGE_ANGLES.S01;

    // Get normalized time within shot
    let normalizedT = 0.5;

    if (this.filmMode === 'full') {
      const stageInfo = getStageAtTime(filmTime, false);
      normalizedT = stageInfo.normalizedT;
    } else {
      const stageIndex = parseInt(this.currentStageId.substring(1));
      const hasRecap = stageIndex > 1;
      const recapDuration = hasRecap ? RECAP_DURATION : 0;
      const mainDuration = 27;

      if (shotType === 'recap' || shotType === 'preview') {
        normalizedT = 0;
      } else {
        const mainT = filmTime - recapDuration;
        normalizedT = Math.min(1, mainT / mainDuration);
      }
    }

    // Interpolate angle based on progress
    const eased = Easing.easeInOut(normalizedT);
    return angles.start + (angles.end - angles.start) * eased;
  }

  /**
   * STRICT visibility enforcement - adjusts camera if parcel is out of frame
   */
  enforceVisibility(parcelPos) {
    const projected = parcelPos.clone().project(this.camera);

    // Check if within safe margins
    const marginX = Math.abs(projected.x) > FRAME_MARGIN;
    const marginY = Math.abs(projected.y) > FRAME_MARGIN;
    const behindCamera = projected.z < 0 || projected.z > 1;

    if (marginX || marginY || behindCamera) {
      // Calculate correction
      if (behindCamera) {
        // Move camera back to see parcel
        const dirToParcel = parcelPos.clone().sub(this.camera.position);
        this.camera.position.sub(dirToParcel.normalize().multiplyScalar(0.5));
      }

      // Adjust look target to bring parcel into frame
      const correction = parcelPos.clone().sub(this.currentTarget);
      const strength = 0.3;

      this.currentTarget.add(correction.multiplyScalar(strength));
      this.targetLookAt.copy(this.currentTarget);

      // Apply correction immediately
      this.camera.lookAt(this.currentTarget);
      this.camera.updateMatrixWorld();

      // Re-check and apply stronger correction if still out
      const recheck = parcelPos.clone().project(this.camera);
      if (Math.abs(recheck.x) > FRAME_MARGIN || Math.abs(recheck.y) > FRAME_MARGIN) {
        // Direct target adjustment
        this.currentTarget.lerp(parcelPos, 0.5);
        this.targetLookAt.copy(this.currentTarget);
        this.camera.lookAt(this.currentTarget);
        this.camera.updateMatrixWorld();
      }
    }
  }

  /**
   * Check if parcel is in frame with margin
   */
  isParcelInFrame(parcelPos) {
    this.camera.updateMatrixWorld();
    const projected = parcelPos.clone().project(this.camera);

    const inFrame = Math.abs(projected.x) <= FRAME_MARGIN &&
                    Math.abs(projected.y) <= FRAME_MARGIN;
    const inFront = projected.z > 0 && projected.z < 1;

    return inFrame && inFront;
  }

  /**
   * Get visibility info for debugging/testing
   */
  getVisibilityInfo(parcelPos) {
    this.camera.updateMatrixWorld();
    const projected = parcelPos.clone().project(this.camera);

    return {
      screenX: projected.x,
      screenY: projected.y,
      depth: projected.z,
      inFrame: this.isParcelInFrame(parcelPos),
      margin: FRAME_MARGIN
    };
  }

  /**
   * Get current shot type (for beacon control)
   */
  getCurrentShotTypeInfo() {
    return {
      shotType: this.currentShotType,
      isWide: isWideShot(this.currentShotType)
    };
  }

  /**
   * Set camera immediately (for initialization)
   */
  setImmediate(position, target) {
    this.currentPosition.copy(position);
    this.currentTarget.copy(target);
    this.targetPosition.copy(position);
    this.targetLookAt.copy(target);
    this.camera.position.copy(position);
    this.camera.lookAt(target);
  }

  configureForPortrait() {
    this.camera.fov = PORTRAIT_FOV;
    this.camera.aspect = ASPECT;
    this.camera.updateProjectionMatrix();
  }
}

export { SHOT_TIMING, FRAME_MARGIN, SHOT_DISTANCES };
