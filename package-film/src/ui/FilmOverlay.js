/**
 * FilmOverlay - On-screen graphics for rendered films
 * Stage number, title, caption, journey progress strip
 * Designed for 720x1280 portrait video
 */

import { STAGE_CONFIG, getStageAtTime, FULL_TOTAL_DURATION } from '../animation/Timeline.js';

// UPS brand colors
const COLORS = {
  upsBrown: '#351c15',
  upsGold: '#ffb500',
  navy: '#1a1a2e',
  white: '#ffffff',
  glass: 'rgba(26, 26, 46, 0.85)'
};

// Stage descriptions for captions
const STAGE_CAPTIONS = {
  S01: 'Your package arrives by air',
  S02: 'Unloaded and prepared for transport',
  S03: 'Transferred to the sorting dock',
  S04: 'QR code scanned and verified',
  S05: 'Sorted to Chennai (MAA) lane',
  S06: 'Loaded onto delivery truck',
  S07: 'En route to logistics hub',
  S08: 'Assigned to delivery zone',
  S09: 'Dispatched for final delivery',
  S10: 'Delivered to your doorstep'
};

export class FilmOverlay {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.width = 720;
    this.height = 1280;
    this.currentStage = 'S01';
    this.filmMode = 'full'; // 'full' or 'station'
    this.stationId = 'S01';
  }

  /**
   * Initialize the overlay canvas
   */
  init(width = 720, height = 1280) {
    this.width = width;
    this.height = height;

    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');

    return this.canvas;
  }

  /**
   * Set the film mode
   */
  setMode(mode, stationId = 'S01') {
    this.filmMode = mode;
    this.stationId = stationId;
  }

  /**
   * Update overlay based on film time
   */
  update(filmTime, totalDuration) {
    if (!this.ctx) return;

    // Clear canvas
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Get current stage info
    let stageInfo;
    if (this.filmMode === 'full') {
      stageInfo = getStageAtTime(filmTime, false);
    } else {
      stageInfo = {
        stageId: this.stationId,
        stageName: STAGE_CONFIG[this.stationId]?.name || 'Unknown',
        normalizedT: Math.min(1, filmTime / totalDuration)
      };
    }

    this.currentStage = stageInfo.stageId;

    // Draw overlay elements
    this.drawTopBar(stageInfo);
    this.drawJourneyStrip(stageInfo);
    this.drawCaption(stageInfo);
    this.drawProgressBar(filmTime, totalDuration);
  }

  /**
   * Draw top bar with stage number and title
   */
  drawTopBar(stageInfo) {
    const ctx = this.ctx;
    const padding = 24;
    const barHeight = 80;

    // Glass background
    ctx.fillStyle = COLORS.glass;
    ctx.beginPath();
    ctx.roundRect(padding, padding, this.width - padding * 2, barHeight, 12);
    ctx.fill();

    // Stage badge
    const badgeWidth = 60;
    const badgeHeight = 36;
    const badgeX = padding + 16;
    const badgeY = padding + (barHeight - badgeHeight) / 2;

    ctx.fillStyle = COLORS.upsGold;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 6);
    ctx.fill();

    // Stage number text
    ctx.fillStyle = COLORS.upsBrown;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stageInfo.stageId, badgeX + badgeWidth / 2, badgeY + badgeHeight / 2);

    // Stage name
    ctx.fillStyle = COLORS.white;
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(stageInfo.stageName, badgeX + badgeWidth + 16, padding + barHeight / 2);
  }

  /**
   * Draw journey progress strip at bottom
   */
  drawJourneyStrip(stageInfo) {
    const ctx = this.ctx;
    const padding = 24;
    const stripHeight = 60;
    const stripY = this.height - padding - stripHeight - 50; // Above progress bar
    const stripWidth = this.width - padding * 2;

    // Glass background
    ctx.fillStyle = COLORS.glass;
    ctx.beginPath();
    ctx.roundRect(padding, stripY, stripWidth, stripHeight, 12);
    ctx.fill();

    // Draw stage indicators
    const stageIds = Object.keys(STAGE_CONFIG);
    const dotRadius = 8;
    const lineY = stripY + stripHeight / 2;
    const startX = padding + 30;
    const endX = this.width - padding - 30;
    const spacing = (endX - startX) / (stageIds.length - 1);

    // Draw connecting line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(endX, lineY);
    ctx.stroke();

    // Draw completed line
    const currentIdx = stageIds.indexOf(stageInfo.stageId);
    const completedX = startX + currentIdx * spacing;

    ctx.strokeStyle = COLORS.upsGold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(completedX, lineY);
    ctx.stroke();

    // Draw stage dots
    stageIds.forEach((id, i) => {
      const x = startX + i * spacing;
      const isCompleted = i < currentIdx;
      const isCurrent = i === currentIdx;

      // Dot
      ctx.beginPath();
      ctx.arc(x, lineY, isCurrent ? dotRadius + 2 : dotRadius, 0, Math.PI * 2);

      if (isCurrent) {
        ctx.fillStyle = COLORS.upsGold;
        ctx.fill();
        ctx.strokeStyle = COLORS.white;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (isCompleted) {
        ctx.fillStyle = COLORS.upsGold;
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fill();
      }

      // Stage number below (only every other to avoid crowding)
      if (i % 2 === 0 || isCurrent) {
        ctx.fillStyle = isCurrent ? COLORS.upsGold : 'rgba(255, 255, 255, 0.5)';
        ctx.font = isCurrent ? 'bold 10px system-ui' : '10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(id.replace('S', ''), x, lineY + 20);
      }
    });
  }

  /**
   * Draw caption text
   */
  drawCaption(stageInfo) {
    const ctx = this.ctx;
    const caption = STAGE_CAPTIONS[stageInfo.stageId] || '';
    const padding = 24;
    const captionY = this.height - 200;

    // Caption background
    ctx.fillStyle = COLORS.glass;
    ctx.beginPath();
    ctx.roundRect(padding, captionY, this.width - padding * 2, 50, 8);
    ctx.fill();

    // Caption text
    ctx.fillStyle = COLORS.white;
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, this.width / 2, captionY + 25);
  }

  /**
   * Draw thin progress bar at very bottom
   */
  drawProgressBar(filmTime, totalDuration) {
    const ctx = this.ctx;
    const padding = 24;
    const barHeight = 4;
    const barY = this.height - padding - barHeight;
    const barWidth = this.width - padding * 2;
    const progress = Math.min(1, filmTime / totalDuration);

    // Background track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(padding, barY, barWidth, barHeight, 2);
    ctx.fill();

    // Progress fill
    ctx.fillStyle = COLORS.upsGold;
    ctx.beginPath();
    ctx.roundRect(padding, barY, barWidth * progress, barHeight, 2);
    ctx.fill();
  }

  /**
   * Get the overlay canvas
   */
  getCanvas() {
    return this.canvas;
  }

  /**
   * Render overlay to a data URL
   */
  toDataURL() {
    return this.canvas ? this.canvas.toDataURL('image/png') : null;
  }
}
