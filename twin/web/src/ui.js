/**
 * ui.js - Cinematic Diorama HUD
 * Floating pills UI for UPS Package Journey Twin
 */

import { STAGES, HERO_PACKAGE } from '../stages.js';
import timeline from './timeline.js';
import { setCameraPreset, zoomCamera } from './scene.js';

// UI state
const state = {
  container: null,
  elements: {},
  initialized: false,
  qrCardsVisible: false,
  currentSpeed: 'demo'
};

/**
 * Initialize the UI
 */
export function initUI(container) {
  state.container = typeof container === 'string'
    ? document.querySelector(container)
    : container;

  createNavPill();
  createStagePill();
  createLegendPill();
  createQRCardsContainer();

  state.initialized = true;
  console.log('[UI] Cinematic HUD initialized');
}

/**
 * Create top navigation pill
 */
function createNavPill() {
  const nav = document.createElement('div');
  nav.className = 'nav-pill';
  nav.innerHTML = `
    <button class="nav-btn active" data-camera="cinematic">Cinematic</button>
    <button class="nav-btn" data-camera="follow_hero">Follow HERO</button>
    <button class="nav-btn" data-camera="overview">Overview</button>
    <button class="nav-btn" data-camera="airfield">Airfield</button>
    <button class="nav-btn" data-camera="sort">Sort</button>
    <button class="nav-btn" data-camera="final_mile">Final Mile</button>
    <div class="nav-divider"></div>
    <button class="zoom-btn" id="zoom-out">−</button>
    <button class="zoom-btn" id="zoom-in">+</button>
    <div class="nav-divider"></div>
    <button class="qr-toggle" id="qr-toggle">QR Cards</button>
    <div class="status-dot" id="status-dot">Live</div>
  `;
  document.body.appendChild(nav);

  // Bind camera preset buttons
  nav.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      nav.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setCameraPreset(btn.dataset.camera);
    });
  });

  // Zoom buttons
  document.getElementById('zoom-out').addEventListener('click', () => zoomCamera('out'));
  document.getElementById('zoom-in').addEventListener('click', () => zoomCamera('in'));

  // QR toggle
  document.getElementById('qr-toggle').addEventListener('click', toggleQRCards);

  state.elements.statusDot = document.getElementById('status-dot');
}

/**
 * Create bottom-left stage pill
 */
function createStagePill() {
  const pill = document.createElement('div');
  pill.className = 'stage-pill';
  pill.id = 'stage-pill';
  pill.innerHTML = `
    <div class="stage-header">
      <span class="stage-badge" id="stage-badge">1 / 11</span>
      <span class="stage-id" id="stage-id">M5</span>
    </div>
    <div class="stage-title" id="stage-title">Plane Arrival & ULD Dock</div>
    <div class="stage-caption" id="stage-caption">Aircraft arrives at destination hub</div>
    <div class="stage-controls">
      <button class="ctrl-btn" id="btn-prev">Prev</button>
      <button class="ctrl-btn play-btn" id="btn-play">Play</button>
      <button class="ctrl-btn" id="btn-next">Next</button>
      <button class="ctrl-btn" id="btn-reset">Reset</button>
      <button class="ctrl-btn ack-btn" id="btn-ack" style="display: none;">ACKNOWLEDGE</button>
      <div class="speed-toggle">
        <button class="speed-btn active" data-speed="demo">1×</button>
        <button class="speed-btn" data-speed="slow">½×</button>
      </div>
    </div>
  `;
  document.body.appendChild(pill);

  // Cache elements
  state.elements.stageBadge = document.getElementById('stage-badge');
  state.elements.stageId = document.getElementById('stage-id');
  state.elements.stageTitle = document.getElementById('stage-title');
  state.elements.stageCaption = document.getElementById('stage-caption');
  state.elements.btnPrev = document.getElementById('btn-prev');
  state.elements.btnPlay = document.getElementById('btn-play');
  state.elements.btnNext = document.getElementById('btn-next');
  state.elements.btnReset = document.getElementById('btn-reset');
  state.elements.btnAck = document.getElementById('btn-ack');

  // Bind controls
  state.elements.btnPrev.addEventListener('click', () => timeline.stepBackward());
  state.elements.btnPlay.addEventListener('click', togglePlay);
  state.elements.btnNext.addEventListener('click', () => timeline.stepForward());
  state.elements.btnReset.addEventListener('click', () => timeline.reset());
  state.elements.btnAck.addEventListener('click', handleAcknowledge);

  // Speed buttons
  pill.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      pill.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      timeline.setSpeed(btn.dataset.speed);
      state.currentSpeed = btn.dataset.speed;
    });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', handleKeyboard);
}

/**
 * Create bottom-right legend pill
 */
function createLegendPill() {
  const legend = document.createElement('div');
  legend.className = 'legend-pill';
  legend.innerHTML = `
    <div class="legend-item"><span class="legend-dot cleared"></span> Cleared</div>
    <div class="legend-item"><span class="legend-dot active"></span> Active</div>
    <div class="legend-item"><span class="legend-dot hold"></span> Hold</div>
    <div class="legend-item"><span class="legend-hero"></span> HERO #001</div>
  `;
  document.body.appendChild(legend);
}

/**
 * Create QR cards container
 */
function createQRCardsContainer() {
  const container = document.createElement('div');
  container.className = 'qr-cards-container';
  container.id = 'qr-cards-container';
  container.style.display = 'none';
  document.body.appendChild(container);
  state.elements.qrContainer = container;
}

/**
 * Toggle QR cards visibility
 */
function toggleQRCards() {
  state.qrCardsVisible = !state.qrCardsVisible;
  const btn = document.getElementById('qr-toggle');
  const container = state.elements.qrContainer;

  if (state.qrCardsVisible) {
    btn.classList.add('active');
    container.style.display = 'block';
    renderQRCards();
  } else {
    btn.classList.remove('active');
    container.style.display = 'none';
  }
}

/**
 * Render QR cards
 */
function renderQRCards() {
  const container = state.elements.qrContainer;
  container.innerHTML = '';

  // Position cards around the viewport
  const positions = [
    { id: 'm5', x: '15%', y: '25%' },
    { id: 'm6', x: '25%', y: '35%' },
    { id: 'm7', x: '35%', y: '30%' },
    { id: 'f1', x: '50%', y: '25%' },
    { id: 'f2', x: '60%', y: '35%' },
    { id: 'f3', x: '70%', y: '30%' },
    { id: 'f4', x: '80%', y: '25%' },
    { id: 'f5', x: '20%', y: '65%' },
    { id: 'f6', x: '40%', y: '70%' },
    { id: 'f7', x: '60%', y: '65%' },
    { id: 'f8', x: '80%', y: '70%' }
  ];

  positions.forEach(pos => {
    const card = document.createElement('div');
    card.className = 'qr-card';
    card.style.left = pos.x;
    card.style.top = pos.y;
    card.innerHTML = `
      <img src="../qr/${pos.id}.svg" alt="${pos.id.toUpperCase()}" onerror="this.style.display='none'">
      <div class="qr-card-label">${pos.id.toUpperCase()}</div>
    `;
    card.addEventListener('click', () => {
      timeline.jumpToStage(pos.id);
    });
    container.appendChild(card);
  });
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
 * Handle F7 acknowledge
 */
function handleAcknowledge() {
  if (timeline.acknowledgeF7()) {
    state.elements.btnAck.style.display = 'none';
  }
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboard(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

  switch (e.key) {
    case ' ':
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowRight':
      timeline.stepForward();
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
      if (timelineState.currentStage.id === 'f7' && timelineState.f7Waiting) {
        handleAcknowledge();
      }
      break;
  }
}

/**
 * Update UI with current stage
 */
export function updateStage(stage, timelineState) {
  if (!state.initialized) return;

  const { elements } = state;

  // Update stage info
  elements.stageBadge.textContent = `${timelineState.currentIndex + 1} / ${timelineState.totalStages}`;
  elements.stageId.textContent = `${stage.id.toUpperCase()} · ${stage.title.split(' ')[0]}`;
  elements.stageTitle.textContent = stage.title;
  elements.stageCaption.textContent = stage.description.substring(0, 50);

  // Update button states
  elements.btnPrev.disabled = timelineState.currentIndex === 0;
  elements.btnNext.disabled = timelineState.currentIndex === timelineState.totalStages - 1;

  // Show/hide acknowledge button for F7
  if (stage.id === 'f7' && stage.requiresAck) {
    elements.btnAck.style.display = 'inline-block';
  } else {
    elements.btnAck.style.display = 'none';
  }
}

/**
 * Update play button state
 */
export function updatePlayState(isPlaying) {
  if (!state.initialized) return;

  state.elements.btnPlay.textContent = isPlaying ? 'Pause' : 'Play';
  state.elements.btnPlay.classList.toggle('playing', isPlaying);

  // Update status dot
  if (state.elements.statusDot) {
    state.elements.statusDot.textContent = isPlaying ? 'Live' : 'Paused';
    state.elements.statusDot.classList.toggle('paused', !isPlaying);
  }
}

/**
 * Show acknowledge required prompt
 */
export function showAckRequired(stage) {
  if (!state.initialized) return;

  state.elements.btnAck.style.display = 'inline-block';
}

export default {
  initUI,
  updateStage,
  updatePlayState,
  showAckRequired
};
