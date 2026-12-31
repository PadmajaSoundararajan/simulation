/**
 * Film Duration and Visibility Tests
 * Fails if duration or visibility constraints are not met
 */

import {
  FULL_TOTAL_DURATION,
  getFilmDuration,
  validateDurations
} from '../src/animation/Timeline.js';

// Test configuration
const DURATION_LIMITS = {
  FULL: { min: 45, max: 50 },
  STATION: { min: 30, max: 50 }
};

const MAX_VISIBILITY_ISSUES = 0; // Target: 0 bad frames outside intentional transitions

/**
 * Test film durations
 */
export function testDurations() {
  console.log('\n=== Duration Tests ===\n');

  const results = validateDurations();
  let allPassed = true;

  for (const result of results) {
    const limits = result.filmId === 'FULL' ? DURATION_LIMITS.FULL : DURATION_LIMITS.STATION;
    const passed = result.duration >= limits.min && result.duration <= limits.max;

    const status = passed ? 'PASS' : 'FAIL';
    const icon = passed ? '\u2705' : '\u274C';

    console.log(`${icon} ${result.filmId}: ${result.duration}s (expected: ${limits.min}-${limits.max}s) [${status}]`);

    if (!passed) allPassed = false;
  }

  console.log('');
  return allPassed;
}

/**
 * Test visibility issues
 * @param {Object} visibilityResults - Results from render with visibility counts per film
 */
export function testVisibility(visibilityResults) {
  console.log('\n=== Visibility Tests ===\n');

  let allPassed = true;

  for (const [filmId, issues] of Object.entries(visibilityResults)) {
    const passed = issues <= MAX_VISIBILITY_ISSUES;
    const status = passed ? 'PASS' : 'FAIL';
    const icon = passed ? '\u2705' : '\u274C';

    console.log(`${icon} ${filmId}: ${issues} visibility issues (max: ${MAX_VISIBILITY_ISSUES}) [${status}]`);

    if (!passed) allPassed = false;
  }

  console.log('');
  return allPassed;
}

/**
 * Run all tests
 */
export function runTests(visibilityResults = null) {
  console.log('\n' + '='.repeat(50));
  console.log('  FILM TESTS');
  console.log('='.repeat(50));

  const durationsPassed = testDurations();

  let visibilityPassed = true;
  if (visibilityResults) {
    visibilityPassed = testVisibility(visibilityResults);
  } else {
    console.log('\n=== Visibility Tests ===\n');
    console.log('(Skipped - no visibility data provided)\n');
  }

  const allPassed = durationsPassed && visibilityPassed;

  console.log('='.repeat(50));
  if (allPassed) {
    console.log('  ALL TESTS PASSED');
  } else {
    console.log('  SOME TESTS FAILED');
  }
  console.log('='.repeat(50) + '\n');

  return allPassed;
}

// Run duration tests when executed directly
if (process.argv[1].includes('filmTests')) {
  const passed = runTests();
  process.exit(passed ? 0 : 1);
}
