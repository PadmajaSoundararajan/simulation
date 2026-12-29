/**
 * Stage definitions for Package Journey Digital Twin
 * Scope: M5 through F8 ONLY (11 Active Stages)
 * Excludes: R1-R4, M1-M3, and M4 takeoff
 */

export const HERO_PACKAGE = 'PKG-HERO-001';

export const STAGES = [
  {
    id: 'm5',
    index: 0,
    title: 'Plane Arrival & ULD Dock',
    description: 'Aircraft arrives at destination hub. ULD containers are positioned for unloading.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'm6',
    index: 1,
    title: 'Unload, Scan, RFID & Screening',
    description: 'Packages unloaded from ULD, scanned for tracking, RFID tagged, and security screened.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'm7',
    index: 2,
    title: 'ATLAS Ground Move',
    description: 'Automated transfer to ground sorting facility via ATLAS conveyor system.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'f1',
    index: 3,
    title: 'Destination Sort',
    description: 'Packages sorted by final destination zip code and delivery region.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'f2',
    index: 4,
    title: 'Territory A/B/C',
    description: 'Assignment to specific delivery territory based on route optimization.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'f3',
    index: 5,
    title: 'Route Optimization',
    description: 'AI-driven route calculation for optimal delivery sequence.',
    ledStatus: 'AMBER',
    requiresAck: false
  },
  {
    id: 'f4',
    index: 6,
    title: 'Time Window / Known Closed',
    description: 'Delivery time windows applied. Known closed locations flagged for rescheduling.',
    ledStatus: 'AMBER',
    requiresAck: false
  },
  {
    id: 'f5',
    index: 7,
    title: 'Package-Car Load',
    description: 'Package loaded into delivery vehicle in optimized sequence.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'f6',
    index: 8,
    title: 'Dispatch',
    description: 'Delivery vehicle departs hub for route execution.',
    ledStatus: 'GREEN',
    requiresAck: false
  },
  {
    id: 'f7',
    index: 9,
    title: 'Delivery Instruction',
    description: 'Driver receives final delivery instructions. ACKNOWLEDGE required before advancing.',
    ledStatus: 'AMBER',
    requiresAck: true
  },
  {
    id: 'f8',
    index: 10,
    title: 'Delivery Completion',
    description: 'Package successfully delivered to recipient. Journey complete.',
    ledStatus: 'GREEN',
    requiresAck: false
  }
];

// Stage lookup by ID
export const STAGE_MAP = Object.fromEntries(STAGES.map(s => [s.id, s]));

// Valid stage IDs
export const VALID_STAGE_IDS = STAGES.map(s => s.id);

// Excluded upstream stages (return 404 or redirect)
export const EXCLUDED_STAGES = ['r1', 'r2', 'r3', 'r4', 'm1', 'm2', 'm3', 'm4'];

/**
 * Get next stage after given stage ID
 * @param {string} currentId - Current stage ID
 * @returns {object|null} Next stage object or null if at end
 */
export function getNextStage(currentId) {
  const current = STAGE_MAP[currentId];
  if (!current || current.index >= STAGES.length - 1) return null;
  return STAGES[current.index + 1];
}

/**
 * Get previous stage before given stage ID
 * @param {string} currentId - Current stage ID
 * @returns {object|null} Previous stage object or null if at start
 */
export function getPrevStage(currentId) {
  const current = STAGE_MAP[currentId];
  if (!current || current.index <= 0) return null;
  return STAGES[current.index - 1];
}

export default STAGES;
