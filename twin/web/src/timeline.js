/**
 * Timeline Module - Animation playback control with 3D stage animations
 * Controls: play, pause, step, reset, speed modes, jumpToStage
 */

import { STAGES, STAGE_MAP, HERO_PACKAGE } from '../stages.js';
import { animateM5, animateM6, animateM7, cleanupMiddleMile } from './stages/middleMile.js';
import { animateF1, animateF2, animateF3, animateF4, animateF5, animateF6, animateF7, animateF8, triggerF7Acknowledge, isF7Waiting, cleanupFinalMile } from './stages/finalMile.js';
import { setCameraForStage } from './scene.js';

// Animation function map
const STAGE_ANIMATIONS = {
  m5: animateM5,
  m6: animateM6,
  m7: animateM7,
  f1: animateF1,
  f2: animateF2,
  f3: animateF3,
  f4: animateF4,
  f5: animateF5,
  f6: animateF6,
  f7: animateF7,
  f8: animateF8
};

// Timeline state
const state = {
  currentStageIndex: 0,
  isPlaying: false,
  speed: 'demo', // 'demo' (1x) or 'slow' (0.5x)
  animating: false,
  f7Acknowledged: false,
  callbacks: {
    onStageChange: null,
    onPlayStateChange: null,
    onComplete: null,
    onAckRequired: null,
    onAnimationStart: null,
    onAnimationEnd: null
  }
};

// Speed multipliers
const SPEED_MULTIPLIER = {
  demo: 1,
  slow: 0.5
};

/**
 * Initialize timeline
 * @param {object} options - Timeline options
 */
export async function initTimeline(options = {}) {
  if (options.onStageChange) state.callbacks.onStageChange = options.onStageChange;
  if (options.onPlayStateChange) state.callbacks.onPlayStateChange = options.onPlayStateChange;
  if (options.onComplete) state.callbacks.onComplete = options.onComplete;
  if (options.onAckRequired) state.callbacks.onAckRequired = options.onAckRequired;
  if (options.onAnimationStart) state.callbacks.onAnimationStart = options.onAnimationStart;
  if (options.onAnimationEnd) state.callbacks.onAnimationEnd = options.onAnimationEnd;
  if (options.speed) state.speed = options.speed;

  // Check URL for initial stage
  const urlStage = getStageFromURL();
  if (urlStage && STAGE_MAP[urlStage]) {
    state.currentStageIndex = STAGE_MAP[urlStage].index;
    console.log(`[Timeline] Starting at stage from URL: ${urlStage}`);
  }

  console.log('[Timeline] Initialized', { speed: state.speed, stages: STAGES.length });

  // Run initial stage animation
  runStageAnimation(getCurrentStage());

  // Notify initial stage
  notifyStageChange();
}

/**
 * Get stage ID from URL path
 */
function getStageFromURL() {
  const path = window.location.pathname;
  const match = path.match(/\/step\/([a-z0-9]+)/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Run animation for a stage
 */
function runStageAnimation(stage) {
  const animateFn = STAGE_ANIMATIONS[stage.id];
  if (!animateFn) {
    console.warn(`[Timeline] No animation for stage: ${stage.id}`);
    return;
  }

  state.animating = true;
  if (state.callbacks.onAnimationStart) {
    state.callbacks.onAnimationStart();
  }

  // Set camera for this stage
  setCameraForStage(stage.id);

  const speedMultiplier = SPEED_MULTIPLIER[state.speed] || 1;

  // Special handling for F7 (acknowledge gate)
  if (stage.id === 'f7') {
    animateFn(speedMultiplier, () => {
      state.animating = false;
      if (state.callbacks.onAnimationEnd) {
        state.callbacks.onAnimationEnd();
      }
      // Auto-advance if playing
      if (state.isPlaying && !isF7Waiting()) {
        advanceToNextStage();
      }
    }, () => {
      // onAckRequired callback
      if (state.callbacks.onAckRequired) {
        state.callbacks.onAckRequired(stage);
      }
    });
  } else {
    animateFn(speedMultiplier, () => {
      state.animating = false;
      if (state.callbacks.onAnimationEnd) {
        state.callbacks.onAnimationEnd();
      }
      // Auto-advance if playing
      if (state.isPlaying) {
        advanceToNextStage();
      }
    });
  }
}

/**
 * Advance to next stage
 */
function advanceToNextStage() {
  if (state.currentStageIndex >= STAGES.length - 1) {
    pause();
    if (state.callbacks.onComplete) {
      state.callbacks.onComplete();
    }
    return;
  }

  state.currentStageIndex++;
  const stage = getCurrentStage();

  // Cleanup previous stage assets
  cleanupMiddleMile();
  cleanupFinalMile();

  notifyStageChange();
  runStageAnimation(stage);
}

/**
 * Play the timeline
 */
export function play() {
  if (state.isPlaying) return;

  // Check if we're at F7 and need acknowledgment
  if (isF7Waiting()) {
    console.log('[Timeline] Cannot play: F7 requires ACKNOWLEDGE');
    if (state.callbacks.onAckRequired) {
      state.callbacks.onAckRequired(getCurrentStage());
    }
    return;
  }

  state.isPlaying = true;
  notifyPlayStateChange();

  // If not currently animating, start animation
  if (!state.animating) {
    runStageAnimation(getCurrentStage());
  }

  console.log('[Timeline] Playing at', state.speed, 'speed');
}

/**
 * Pause the timeline
 */
export function pause() {
  if (!state.isPlaying) return;

  state.isPlaying = false;
  notifyPlayStateChange();
  console.log('[Timeline] Paused');
}

/**
 * Step forward one stage
 * @returns {boolean} True if stepped, false if at end or blocked
 */
export function stepForward() {
  // Check F7 acknowledgment requirement
  if (isF7Waiting()) {
    console.log('[Timeline] Step blocked: F7 requires ACKNOWLEDGE');
    if (state.callbacks.onAckRequired) {
      state.callbacks.onAckRequired(getCurrentStage());
    }
    return false;
  }

  if (state.currentStageIndex >= STAGES.length - 1) {
    console.log('[Timeline] Already at last stage');
    return false;
  }

  pause();
  state.currentStageIndex++;

  // Cleanup and run new animation
  cleanupMiddleMile();
  cleanupFinalMile();

  notifyStageChange();
  runStageAnimation(getCurrentStage());
  return true;
}

/**
 * Alias for stepForward
 */
export const step = stepForward;

/**
 * Step backward one stage
 * @returns {boolean} True if stepped, false if at start
 */
export function stepBackward() {
  if (state.currentStageIndex <= 0) {
    console.log('[Timeline] Already at first stage');
    return false;
  }

  pause();
  state.currentStageIndex--;

  // Cleanup and run new animation
  cleanupMiddleMile();
  cleanupFinalMile();

  notifyStageChange();
  runStageAnimation(getCurrentStage());
  return true;
}

/**
 * Reset timeline to beginning
 */
export function reset() {
  pause();
  state.currentStageIndex = 0;
  state.f7Acknowledged = false;

  // Cleanup all stage assets
  cleanupMiddleMile();
  cleanupFinalMile();

  notifyStageChange();
  runStageAnimation(getCurrentStage());
  console.log('[Timeline] Reset to beginning');
}

/**
 * Jump to a specific stage
 * @param {string} stageId - Stage ID to jump to
 * @returns {boolean} True if jumped, false if invalid stage
 */
export function jumpToStage(stageId) {
  const stage = STAGE_MAP[stageId];

  if (!stage) {
    console.error(`[Timeline] Invalid stage ID: ${stageId}`);
    return false;
  }

  pause();
  state.currentStageIndex = stage.index;
  state.f7Acknowledged = false;

  // Cleanup and run new animation
  cleanupMiddleMile();
  cleanupFinalMile();

  notifyStageChange();
  runStageAnimation(getCurrentStage());
  console.log(`[Timeline] Jumped to stage: ${stageId}`);
  return true;
}

/**
 * Set playback speed
 * @param {'demo'|'slow'} speed - Speed mode
 */
export function setSpeed(speed) {
  if (!SPEED_MULTIPLIER[speed]) {
    console.error(`[Timeline] Invalid speed: ${speed}`);
    return;
  }

  state.speed = speed;
  console.log(`[Timeline] Speed set to: ${speed}`);
}

/**
 * Acknowledge F7 stage (required to proceed)
 */
export function acknowledgeF7() {
  const currentStage = getCurrentStage();

  if (currentStage.id !== 'f7') {
    console.warn('[Timeline] ACKNOWLEDGE only valid at F7 stage');
    return false;
  }

  if (!isF7Waiting()) {
    console.warn('[Timeline] F7 not waiting for acknowledge');
    return false;
  }

  state.f7Acknowledged = true;
  triggerF7Acknowledge();
  console.log('[Timeline] F7 ACKNOWLEDGED');
  return true;
}

/**
 * Get current stage
 * @returns {object} Current stage object
 */
export function getCurrentStage() {
  return STAGES[state.currentStageIndex];
}

/**
 * Get timeline state
 * @returns {object} Current timeline state
 */
export function getTimelineState() {
  return {
    currentStage: getCurrentStage(),
    currentIndex: state.currentStageIndex,
    totalStages: STAGES.length,
    isPlaying: state.isPlaying,
    isAnimating: state.animating,
    speed: state.speed,
    f7Acknowledged: state.f7Acknowledged,
    f7Waiting: isF7Waiting(),
    heroPackage: HERO_PACKAGE,
    progress: ((state.currentStageIndex + 1) / STAGES.length) * 100
  };
}

/**
 * Check if timeline is at the end
 * @returns {boolean} True if at last stage
 */
export function isAtEnd() {
  return state.currentStageIndex >= STAGES.length - 1;
}

/**
 * Check if timeline is at the start
 * @returns {boolean} True if at first stage
 */
export function isAtStart() {
  return state.currentStageIndex === 0;
}

// Internal notification functions
function notifyStageChange() {
  if (state.callbacks.onStageChange) {
    state.callbacks.onStageChange(getCurrentStage(), getTimelineState());
  }
}

function notifyPlayStateChange() {
  if (state.callbacks.onPlayStateChange) {
    state.callbacks.onPlayStateChange(state.isPlaying);
  }
}

export default {
  initTimeline,
  play,
  pause,
  step,
  stepForward,
  stepBackward,
  reset,
  jumpToStage,
  setSpeed,
  acknowledgeF7,
  getCurrentStage,
  getTimelineState,
  isAtEnd,
  isAtStart
};
