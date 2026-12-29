/**
 * Timeline Module - Animation playback control
 * Controls: play, pause, step, reset, speed modes, jumpToStage
 */

import { STAGES, STAGE_MAP, VALID_STAGE_IDS, getNextStage, getPrevStage, HERO_PACKAGE } from '../stages.js';

// Timeline state
const state = {
  currentStageIndex: 0,
  isPlaying: false,
  speed: 'demo', // 'demo' (fast) or 'slow' (detailed)
  intervalId: null,
  f7Acknowledged: false,
  callbacks: {
    onStageChange: null,
    onPlayStateChange: null,
    onComplete: null,
    onAckRequired: null
  }
};

// Speed configurations (ms per stage)
const SPEED_CONFIG = {
  demo: 2000,    // 2 seconds per stage
  slow: 5000     // 5 seconds per stage
};

/**
 * Initialize timeline
 * @param {object} options - Timeline options
 */
export function initTimeline(options = {}) {
  if (options.onStageChange) state.callbacks.onStageChange = options.onStageChange;
  if (options.onPlayStateChange) state.callbacks.onPlayStateChange = options.onPlayStateChange;
  if (options.onComplete) state.callbacks.onComplete = options.onComplete;
  if (options.onAckRequired) state.callbacks.onAckRequired = options.onAckRequired;
  if (options.speed) state.speed = options.speed;

  console.log('[Timeline] Initialized', { speed: state.speed, stages: STAGES.length });

  // Notify initial stage
  notifyStageChange();
}

/**
 * Play the timeline
 */
export function play() {
  if (state.isPlaying) return;

  // Check if we're at F7 and need acknowledgment
  const currentStage = getCurrentStage();
  if (currentStage.id === 'f7' && !state.f7Acknowledged) {
    console.log('[Timeline] Cannot play: F7 requires ACKNOWLEDGE');
    if (state.callbacks.onAckRequired) {
      state.callbacks.onAckRequired(currentStage);
    }
    return;
  }

  state.isPlaying = true;
  notifyPlayStateChange();

  const interval = SPEED_CONFIG[state.speed] || SPEED_CONFIG.demo;

  state.intervalId = setInterval(() => {
    if (!stepForward()) {
      pause();
      if (state.callbacks.onComplete) {
        state.callbacks.onComplete();
      }
    }
  }, interval);

  console.log('[Timeline] Playing at', state.speed, 'speed');
}

/**
 * Pause the timeline
 */
export function pause() {
  if (!state.isPlaying) return;

  state.isPlaying = false;

  if (state.intervalId) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }

  notifyPlayStateChange();
  console.log('[Timeline] Paused');
}

/**
 * Step forward one stage
 * @returns {boolean} True if stepped, false if at end or blocked
 */
export function stepForward() {
  const currentStage = getCurrentStage();

  // Check F7 acknowledgment requirement
  if (currentStage.id === 'f7' && !state.f7Acknowledged) {
    console.log('[Timeline] Step blocked: F7 requires ACKNOWLEDGE');
    if (state.callbacks.onAckRequired) {
      state.callbacks.onAckRequired(currentStage);
    }
    return false;
  }

  if (state.currentStageIndex >= STAGES.length - 1) {
    console.log('[Timeline] Already at last stage');
    return false;
  }

  state.currentStageIndex++;

  // Reset F7 ack for next time
  if (currentStage.id === 'f7') {
    state.f7Acknowledged = false;
  }

  notifyStageChange();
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

  state.currentStageIndex--;
  notifyStageChange();
  return true;
}

/**
 * Reset timeline to beginning
 */
export function reset() {
  pause();
  state.currentStageIndex = 0;
  state.f7Acknowledged = false;
  notifyStageChange();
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
  notifyStageChange();
  console.log(`[Timeline] Jumped to stage: ${stageId}`);
  return true;
}

/**
 * Set playback speed
 * @param {'demo'|'slow'} speed - Speed mode
 */
export function setSpeed(speed) {
  if (!SPEED_CONFIG[speed]) {
    console.error(`[Timeline] Invalid speed: ${speed}`);
    return;
  }

  const wasPlaying = state.isPlaying;
  if (wasPlaying) pause();

  state.speed = speed;
  console.log(`[Timeline] Speed set to: ${speed}`);

  if (wasPlaying) play();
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

  state.f7Acknowledged = true;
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
    speed: state.speed,
    f7Acknowledged: state.f7Acknowledged,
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
