/**
 * UI Module - Stage display, LED badge, controls, F7 Acknowledge button
 */

import { STAGES, STAGE_MAP, HERO_PACKAGE } from '../stages.js';
import timeline from './timeline.js';

// UI state
const state = {
  container: null,
  elements: {},
  initialized: false
};

// LED colors
const LED_COLORS = {
  GREEN: { bg: '#00b894', shadow: '0 0 20px #00b894' },
  AMBER: { bg: '#fdcb6e', shadow: '0 0 20px #fdcb6e' },
  RED: { bg: '#d63031', shadow: '0 0 20px #d63031' }
};

/**
 * Initialize the UI
 * @param {HTMLElement|string} container - Container element or selector
 */
export function initUI(container) {
  state.container = typeof container === 'string'
    ? document.querySelector(container)
    : container;

  if (!state.container) {
    console.error('[UI] Container not found');
    return;
  }

  createUIElements();
  bindEvents();
  state.initialized = true;

  console.log('[UI] Initialized');
}

/**
 * Create UI DOM elements
 */
function createUIElements() {
  state.container.innerHTML = `
    <div class="twin-ui">
      <!-- Header with package ID and LED -->
      <div class="twin-header">
        <div class="package-id">
          <span class="label">Package:</span>
          <span class="value">${HERO_PACKAGE}</span>
        </div>
        <div class="led-badge" id="led-badge">
          <span class="led-indicator"></span>
          <span class="led-text">GREEN</span>
        </div>
      </div>

      <!-- Stage Info -->
      <div class="stage-info">
        <div class="stage-number" id="stage-number">M5</div>
        <h2 class="stage-title" id="stage-title">Plane Arrival & ULD Dock</h2>
        <p class="stage-caption" id="stage-caption">Aircraft arrives at destination hub.</p>
      </div>

      <!-- Progress Bar -->
      <div class="progress-container">
        <div class="progress-bar">
          <div class="progress-fill" id="progress-fill" style="width: 9%"></div>
        </div>
        <div class="progress-text" id="progress-text">1 / 11</div>
      </div>

      <!-- Controls -->
      <div class="controls">
        <button class="btn btn-secondary" id="btn-reset" title="Reset">
          ⏮ Reset
        </button>
        <button class="btn btn-secondary" id="btn-prev" title="Previous">
          ⏪ Prev
        </button>
        <button class="btn btn-primary" id="btn-play" title="Play/Pause">
          ▶ Play
        </button>
        <button class="btn btn-secondary" id="btn-next" title="Next">
          Next ⏩
        </button>
      </div>

      <!-- Speed Toggle -->
      <div class="speed-toggle">
        <span class="label">Speed:</span>
        <button class="speed-btn active" id="speed-demo" data-speed="demo">Demo</button>
        <button class="speed-btn" id="speed-slow" data-speed="slow">Slow</button>
      </div>

      <!-- F7 Acknowledge Button (hidden by default) -->
      <div class="ack-container" id="ack-container" style="display: none;">
        <div class="ack-message">
          ⚠️ Driver acknowledgment required before proceeding
        </div>
        <button class="btn btn-ack" id="btn-acknowledge">
          ✓ ACKNOWLEDGE
        </button>
      </div>

      <!-- Stage Quick Nav -->
      <div class="stage-nav">
        <span class="label">Jump to:</span>
        <select id="stage-select">
          ${STAGES.map(s => `<option value="${s.id}">${s.id.toUpperCase()} - ${s.title}</option>`).join('')}
        </select>
      </div>
    </div>
  `;

  // Cache element references
  state.elements = {
    ledBadge: document.getElementById('led-badge'),
    stageNumber: document.getElementById('stage-number'),
    stageTitle: document.getElementById('stage-title'),
    stageCaption: document.getElementById('stage-caption'),
    progressFill: document.getElementById('progress-fill'),
    progressText: document.getElementById('progress-text'),
    btnReset: document.getElementById('btn-reset'),
    btnPrev: document.getElementById('btn-prev'),
    btnPlay: document.getElementById('btn-play'),
    btnNext: document.getElementById('btn-next'),
    speedDemo: document.getElementById('speed-demo'),
    speedSlow: document.getElementById('speed-slow'),
    ackContainer: document.getElementById('ack-container'),
    btnAcknowledge: document.getElementById('btn-acknowledge'),
    stageSelect: document.getElementById('stage-select')
  };

  // Inject styles
  injectStyles();
}

/**
 * Bind UI event handlers
 */
function bindEvents() {
  const { elements } = state;

  // Control buttons
  elements.btnReset.addEventListener('click', () => timeline.reset());
  elements.btnPrev.addEventListener('click', () => timeline.stepBackward());
  elements.btnPlay.addEventListener('click', togglePlay);
  elements.btnNext.addEventListener('click', () => timeline.step());

  // Speed buttons
  elements.speedDemo.addEventListener('click', () => setSpeed('demo'));
  elements.speedSlow.addEventListener('click', () => setSpeed('slow'));

  // Acknowledge button
  elements.btnAcknowledge.addEventListener('click', handleAcknowledge);

  // Stage select
  elements.stageSelect.addEventListener('change', (e) => {
    timeline.jumpToStage(e.target.value);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', handleKeyboard);
}

/**
 * Toggle play/pause
 */
function togglePlay() {
  const timelineState = timeline.getTimelineState();
  if (timelineState.isPlaying) {
    timeline.pause();
  } else {
    timeline.play();
  }
}

/**
 * Set playback speed
 */
function setSpeed(speed) {
  timeline.setSpeed(speed);
  state.elements.speedDemo.classList.toggle('active', speed === 'demo');
  state.elements.speedSlow.classList.toggle('active', speed === 'slow');
}

/**
 * Handle F7 acknowledge
 */
function handleAcknowledge() {
  if (timeline.acknowledgeF7()) {
    state.elements.ackContainer.style.display = 'none';
    // Auto-advance after acknowledge
    timeline.step();
  }
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboard(e) {
  // Ignore if typing in input
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

  switch (e.key) {
    case ' ':
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowRight':
      timeline.step();
      break;
    case 'ArrowLeft':
      timeline.stepBackward();
      break;
    case 'r':
    case 'R':
      timeline.reset();
      break;
    case 'Enter':
      const timelineState = timeline.getTimelineState();
      if (timelineState.currentStage.id === 'f7' && !timelineState.f7Acknowledged) {
        handleAcknowledge();
      }
      break;
  }
}

/**
 * Update UI with current stage
 * @param {object} stage - Current stage object
 * @param {object} timelineState - Full timeline state
 */
export function updateStage(stage, timelineState) {
  if (!state.initialized) return;

  const { elements } = state;

  // Update stage info
  elements.stageNumber.textContent = stage.id.toUpperCase();
  elements.stageTitle.textContent = stage.title;
  elements.stageCaption.textContent = stage.description;

  // Update LED badge
  const ledColor = LED_COLORS[stage.ledStatus] || LED_COLORS.GREEN;
  elements.ledBadge.querySelector('.led-indicator').style.background = ledColor.bg;
  elements.ledBadge.querySelector('.led-indicator').style.boxShadow = ledColor.shadow;
  elements.ledBadge.querySelector('.led-text').textContent = stage.ledStatus;
  elements.ledBadge.className = `led-badge led-${stage.ledStatus.toLowerCase()}`;

  // Update progress
  elements.progressFill.style.width = `${timelineState.progress}%`;
  elements.progressText.textContent = `${timelineState.currentIndex + 1} / ${timelineState.totalStages}`;

  // Update stage select
  elements.stageSelect.value = stage.id;

  // Show/hide acknowledge button for F7
  if (stage.id === 'f7' && stage.requiresAck && !timelineState.f7Acknowledged) {
    elements.ackContainer.style.display = 'block';
  } else {
    elements.ackContainer.style.display = 'none';
  }

  // Update button states
  elements.btnPrev.disabled = timelineState.currentIndex === 0;
  elements.btnNext.disabled = timelineState.currentIndex === timelineState.totalStages - 1;
}

/**
 * Update play button state
 * @param {boolean} isPlaying - Current play state
 */
export function updatePlayState(isPlaying) {
  if (!state.initialized) return;

  state.elements.btnPlay.innerHTML = isPlaying ? '⏸ Pause' : '▶ Play';
  state.elements.btnPlay.classList.toggle('playing', isPlaying);
}

/**
 * Show acknowledge required prompt
 * @param {object} stage - Current stage requiring acknowledgment
 */
export function showAckRequired(stage) {
  if (!state.initialized) return;

  state.elements.ackContainer.style.display = 'block';
  state.elements.ackContainer.classList.add('pulse');
  setTimeout(() => {
    state.elements.ackContainer.classList.remove('pulse');
  }, 500);
}

/**
 * Inject CSS styles
 */
function injectStyles() {
  if (document.getElementById('twin-ui-styles')) return;

  const style = document.createElement('style');
  style.id = 'twin-ui-styles';
  style.textContent = `
    .twin-ui {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: rgba(26, 26, 46, 0.95);
      color: #fff;
      padding: 20px;
      border-radius: 12px;
      max-width: 400px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }

    .twin-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }

    .package-id .label {
      color: #888;
      font-size: 12px;
    }

    .package-id .value {
      display: block;
      font-weight: 600;
      font-size: 14px;
      color: #6c5ce7;
    }

    .led-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 20px;
      background: rgba(0,0,0,0.3);
    }

    .led-indicator {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #00b894;
      box-shadow: 0 0 20px #00b894;
    }

    .led-text {
      font-size: 12px;
      font-weight: 600;
    }

    .stage-info {
      text-align: center;
      margin-bottom: 20px;
    }

    .stage-number {
      display: inline-block;
      background: #6c5ce7;
      color: white;
      padding: 4px 12px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 14px;
      margin-bottom: 10px;
    }

    .stage-title {
      margin: 0 0 8px 0;
      font-size: 18px;
      font-weight: 600;
    }

    .stage-caption {
      margin: 0;
      color: #aaa;
      font-size: 14px;
      line-height: 1.4;
    }

    .progress-container {
      margin-bottom: 20px;
    }

    .progress-bar {
      height: 6px;
      background: rgba(255,255,255,0.1);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 8px;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #6c5ce7, #a29bfe);
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    .progress-text {
      text-align: center;
      font-size: 12px;
      color: #888;
    }

    .controls {
      display: flex;
      gap: 8px;
      margin-bottom: 15px;
    }

    .btn {
      flex: 1;
      padding: 10px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-primary {
      background: #6c5ce7;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #5b4cdb;
    }

    .btn-primary.playing {
      background: #e17055;
    }

    .btn-secondary {
      background: rgba(255,255,255,0.1);
      color: white;
    }

    .btn-secondary:hover:not(:disabled) {
      background: rgba(255,255,255,0.2);
    }

    .speed-toggle {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 15px;
    }

    .speed-toggle .label {
      font-size: 12px;
      color: #888;
    }

    .speed-btn {
      padding: 6px 16px;
      border: 1px solid rgba(255,255,255,0.2);
      background: transparent;
      color: #888;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s;
    }

    .speed-btn.active {
      background: #6c5ce7;
      border-color: #6c5ce7;
      color: white;
    }

    .ack-container {
      background: rgba(253, 203, 110, 0.15);
      border: 1px solid #fdcb6e;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 15px;
      text-align: center;
    }

    .ack-container.pulse {
      animation: pulse 0.5s ease;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.02); }
    }

    .ack-message {
      font-size: 13px;
      color: #fdcb6e;
      margin-bottom: 12px;
    }

    .btn-ack {
      background: #fdcb6e;
      color: #2d3436;
      padding: 12px 24px;
      font-weight: 600;
      width: 100%;
    }

    .btn-ack:hover {
      background: #ffeaa7;
    }

    .stage-nav {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .stage-nav .label {
      font-size: 12px;
      color: #888;
    }

    .stage-nav select {
      flex: 1;
      padding: 8px;
      border: 1px solid rgba(255,255,255,0.2);
      background: rgba(0,0,0,0.3);
      color: white;
      border-radius: 4px;
      font-size: 12px;
    }

    .stage-nav select option {
      background: #1a1a2e;
    }
  `;
  document.head.appendChild(style);
}

export default {
  initUI,
  updateStage,
  updatePlayState,
  showAckRequired
};
