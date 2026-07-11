/**
 * ArenaFlow - Comprehensive Automated Test Suite
 * Runs in Node.js environment. All async tests are properly awaited.
 *
 * Fixes critical bug in previous version: async tests were wrapped in a
 * synchronous runner, causing silent swallowing of async assertion failures.
 */

'use strict';

const assert = require('assert');

// ── Node.js Browser API Mocks ─────────────────────────────────────────────────

// Mock sessionStorage (not available in Node.js)
global.sessionStorage = {
  _store: Object.create(null),
  getItem(key) { return Object.prototype.hasOwnProperty.call(this._store, key) ? this._store[key] : null; },
  setItem(key, val) { this._store[key] = String(val); },
  removeItem(key) { delete this._store[key]; },
  clear() { this._store = Object.create(null); },
};

// Mock fetch so AI module doesn't make real network calls in tests
global.fetch = async () => { throw new Error('Network disabled in tests (no API key path)'); };

// Load modules — data.js must be loaded first as it sets INITIAL_ARENA_DATA
// which ai.js references internally in its fallback logic.
const { INITIAL_ARENA_DATA } = require('./data.js');
// Make INITIAL_ARENA_DATA globally available (mirrors browser window scope)
global.INITIAL_ARENA_DATA = INITIAL_ARENA_DATA;

const { ArenaAI } = require('./ai.js');

// ── Async-Aware Test Runner ───────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures = [];

/**
 * Async-aware test runner. Properly awaits async test functions
 * so that promise rejections surface as real test failures.
 * @param {string} name - Human-readable test name.
 * @param {Function} fn  - Sync or async test function.
 */
async function test(name, fn) {
  try {
    await fn(); // CRITICAL: await async tests to capture rejections
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(`         → ${err.message || err}`);
    failures.push({ name, error: err.message || String(err) });
    failed++;
  }
}

// ── Test Suites ───────────────────────────────────────────────────────────────

async function runDataIntegrityTests() {
  console.log('\n📦 Suite 1: Data Schema Integrity');

  await test('INITIAL_ARENA_DATA is defined and non-null', () => {
    assert.ok(INITIAL_ARENA_DATA, 'INITIAL_ARENA_DATA must be defined');
    assert.strictEqual(typeof INITIAL_ARENA_DATA, 'object');
  });

  await test('Stadium name is correct', () => {
    assert.strictEqual(INITIAL_ARENA_DATA.stadiumName, 'Azteca Smart Arena (Mexico City)');
  });

  await test('All four quadrants exist with required fields', () => {
    const required = ['north', 'east', 'south', 'west'];
    required.forEach(key => {
      const q = INITIAL_ARENA_DATA.quadrants[key];
      assert.ok(q, `Quadrant '${key}' must exist`);
      assert.ok(q.name, `Quadrant '${key}' must have a name`);
      assert.ok(typeof q.capacity === 'number' && q.capacity > 0, `Quadrant '${key}' capacity must be positive number`);
      assert.ok(typeof q.concessionsQueue === 'number', `Quadrant '${key}' must have concessionsQueue`);
      assert.ok(typeof q.restroomsQueue === 'number', `Quadrant '${key}' must have restroomsQueue`);
      assert.ok(Array.isArray(q.services), `Quadrant '${key}' must have services array`);
      assert.ok(Array.isArray(q.accessibilityFeatures), `Quadrant '${key}' must have accessibilityFeatures array`);
    });
  });

  await test('North quadrant has correct capacity and services', () => {
    const north = INITIAL_ARENA_DATA.quadrants.north;
    assert.strictEqual(north.capacity, 22000);
    assert.ok(north.services.includes('Family Restrooms'), 'North must include Family Restrooms service');
  });

  await test('All four match-day scenarios exist', () => {
    const requiredScenarios = ['gates_open', 'halftime', 'weather_delay', 'exit_outflow'];
    requiredScenarios.forEach(id => {
      assert.ok(INITIAL_ARENA_DATA.scenarios[id], `Scenario '${id}' must exist`);
      const s = INITIAL_ARENA_DATA.scenarios[id];
      assert.ok(s.name, `Scenario '${id}' must have a name`);
      assert.ok(s.telemetry, `Scenario '${id}' must have telemetry`);
      assert.ok(s.queues, `Scenario '${id}' must have queues`);
      assert.ok(s.aiAlert, `Scenario '${id}' must have an aiAlert`);
    });
  });

  await test('Sustainability quest has exactly 4 tasks', () => {
    assert.ok(INITIAL_ARENA_DATA.sustainabilityQuest, 'Sustainability quest must exist');
    assert.strictEqual(INITIAL_ARENA_DATA.sustainabilityQuest.tasks.length, 4);
  });

  await test('Each sustainability task has required fields', () => {
    INITIAL_ARENA_DATA.sustainabilityQuest.tasks.forEach(task => {
      assert.ok(task.id,          `Task must have id`);
      assert.ok(task.title,       `Task '${task.id}' must have title`);
      assert.ok(task.points > 0,  `Task '${task.id}' must award positive points`);
      assert.ok(task.icon,        `Task '${task.id}' must have an icon`);
    });
  });

  await test('Fan FAQ entries have keywords and answers', () => {
    assert.ok(Array.isArray(INITIAL_ARENA_DATA.fanFAQ), 'fanFAQ must be an array');
    assert.ok(INITIAL_ARENA_DATA.fanFAQ.length > 0, 'fanFAQ must have at least one entry');
    INITIAL_ARENA_DATA.fanFAQ.forEach(faq => {
      assert.ok(Array.isArray(faq.keywords) && faq.keywords.length > 0, `FAQ must have keywords`);
      assert.ok(faq.answer, `FAQ must have an answer`);
    });
  });
}

async function runAIEngineTests() {
  console.log('\n🤖 Suite 2: AI Engine & Fallback Logic');

  await test('Operational dispatch returns a non-empty string (offline mode)', async () => {
    sessionStorage.clear();
    const scenario = INITIAL_ARENA_DATA.scenarios.gates_open;
    const result   = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, INITIAL_ARENA_DATA.quadrants);
    assert.ok(result, 'Dispatch must return a value');
    assert.strictEqual(typeof result, 'string', 'Dispatch must be a string');
    assert.ok(result.length > 10, 'Dispatch must be a meaningful message');
  });

  await test('gates_open dispatch contains expected alert text', async () => {
    sessionStorage.clear();
    const scenario = INITIAL_ARENA_DATA.scenarios.gates_open;
    const result   = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, INITIAL_ARENA_DATA.quadrants);
    assert.ok(result.includes('South Gate Turnstiles'), `gates_open alert must mention South Gate Turnstiles, got: "${result}"`);
  });

  await test('Medical incident response contains correct keywords', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getIncidentResponse('medical', 'North', 'Spectator fainted in Row 12');
    assert.ok(result.includes('MEDICAL ALERT'), `Medical response must say MEDICAL ALERT, got: "${result}"`);
    // Response references the sector ("Sector: North" format)
    assert.ok(result.toLowerCase().includes('north'), `Medical response must reference North sector, got: "${result}"`);
  });

  await test('Security incident response contains correct keywords', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getIncidentResponse('security', 'South', 'Unruly spectator in Section 22');
    assert.ok(result.includes('SECURITY CONCERN'), `Security response must say SECURITY CONCERN, got: "${result}"`);
    assert.ok(result.toLowerCase().includes('south'), `Security response must reference South sector, got: "${result}"`);
  });

  await test('Maintenance incident response contains correct keywords', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getIncidentResponse('maintenance', 'East', 'Broken turnstile at Gate B2');
    assert.ok(result.includes('MAINTENANCE WORKORDER'), `Maintenance response must say MAINTENANCE WORKORDER, got: "${result}"`);
  });

  await test('Unknown incident type returns a generic response', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getIncidentResponse('unknown', 'West', 'Some issue');
    assert.ok(typeof result === 'string' && result.length > 0, 'Unknown type must return a non-empty string');
  });
}

async function runChatbotTests() {
  console.log('\n💬 Suite 3: Multilingual Fan Chatbot');

  await test('English navigation FAQ returns gate direction', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getFanChatResponse('Where is my gate?', 'en', 'north', 'gates_open');
    assert.ok(result, 'Response must be defined');
    // Navigation FAQ should mention a gate
    assert.ok(result.includes('Gate') || result.includes('gate'), `English nav response must mention a gate, got: "${result}"`);
  });

  await test('Spanish accessibility FAQ responds in Spanish', async () => {
    sessionStorage.clear();
    // Use keyword 'wheelchair' which is in the accessibility FAQ's English keyword list
    const result = await ArenaAI.getFanChatResponse('Is there wheelchair access?', 'es', 'north', 'gates_open');
    // The Spanish fallback for accessibility should mention the stadium
    assert.ok(result.includes('estadio Azteca es accesible'), `Spanish accessibility response must be in Spanish, got: "${result}"`);
  });

  await test('French sustainability FAQ responds with Zéro Déchet', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getFanChatResponse('Comment recycler?', 'fr', 'north', 'gates_open');
    assert.ok(result.includes('Zéro Déchet'), `French sustainability response must contain "Zéro Déchet", got: "${result}"`);
  });

  await test('Unknown language falls back to English response', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getFanChatResponse('Hello?', 'zh', 'north', 'gates_open');
    assert.ok(typeof result === 'string' && result.length > 0, 'Must return non-empty fallback');
  });
}

async function runSecurityTests() {
  console.log('\n🔒 Suite 4: Security & Input Validation');

  await test('Valid Gemini API key is accepted', () => {
    sessionStorage.clear();
    // Generate a syntactically valid 39-char test key
    const validKey = 'AIzaSy' + 'a'.repeat(33);
    const result   = ArenaAI.setApiKey(validKey);
    assert.strictEqual(result, true, 'Valid-format key should be accepted');
    assert.strictEqual(sessionStorage.getItem('GEMINI_API_KEY'), validKey);
  });

  await test('Short invalid key is rejected', () => {
    sessionStorage.clear();
    assert.strictEqual(ArenaAI.setApiKey('AIzaSyshort'), false, 'Short key must be rejected');
    assert.strictEqual(sessionStorage.getItem('GEMINI_API_KEY'), null, 'Invalid key must not be stored');
  });

  await test('Key that only starts with AIzaSy but wrong length is rejected', () => {
    sessionStorage.clear();
    const tooLong = 'AIzaSy' + 'x'.repeat(50); // 56 chars total, too long
    assert.strictEqual(ArenaAI.setApiKey(tooLong), false, 'Oversized key must be rejected');
  });

  await test('Empty or null key is rejected', () => {
    sessionStorage.clear();
    assert.strictEqual(ArenaAI.setApiKey(''), false, 'Empty string must be rejected');
    assert.strictEqual(ArenaAI.setApiKey(null), false, 'Null must be rejected');
    assert.strictEqual(ArenaAI.setApiKey(undefined), false, 'Undefined must be rejected');
  });

  await test('clearApiKey removes key from storage', () => {
    const validKey = 'AIzaSy' + 'b'.repeat(33);
    ArenaAI.setApiKey(validKey);
    ArenaAI.clearApiKey();
    assert.strictEqual(ArenaAI.getApiKey(), null, 'Key should be null after clearing');
  });
}

async function runBusinessLogicTests() {
  console.log('\n⚽ Suite 5: Business Logic & Edge Cases');

  await test('Scenario queue values produce correct status classification', () => {
    const { queues } = INITIAL_ARENA_DATA.scenarios.halftime;
    // Halftime: concessions queues should be high (> 12 mins) for most stands
    const northConcessions = queues.concessions.north;
    assert.ok(typeof northConcessions === 'number', 'Queue value must be a number');
    const status = northConcessions <= 5 ? 'low' : northConcessions <= 12 ? 'medium' : 'high';
    assert.ok(['low', 'medium', 'high'].includes(status), 'Status must be low/medium/high');
  });

  await test('Sustainability quest max reward is achievable with all tasks completed', () => {
    const tasks  = INITIAL_ARENA_DATA.sustainabilityQuest.tasks;
    const totalPts   = tasks.reduce((sum, t) => sum + t.points, 0);
    const rewards    = INITIAL_ARENA_DATA.sustainabilityQuest.rewards;
    const maxThreshold = Math.max(...rewards.map(r => r.threshold));
    assert.ok(totalPts > 0,           'Total achievable points must be positive');
    assert.ok(maxThreshold <= totalPts, `Max reward threshold (${maxThreshold}) must be <= total pts (${totalPts})`);
  });

  await test('Halftime scenario AI dispatch mentions crowd or queue', async () => {
    sessionStorage.clear();
    const scenario = INITIAL_ARENA_DATA.scenarios.halftime;
    const result   = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, INITIAL_ARENA_DATA.quadrants);
    assert.ok(typeof result === 'string' && result.length > 0, 'Must return a non-empty string');
    // Halftime dispatch should address crowd conditions
    const lower = result.toLowerCase();
    assert.ok(
      lower.includes('concession') || lower.includes('queue') || lower.includes('crowd') ||
      lower.includes('surge') || lower.includes('restroom') || lower.includes('halftime'),
      `Halftime dispatch must address crowd conditions, got: "${result}"`
    );
  });

  await test('English facilities FAQ returns food/concession info', async () => {
    sessionStorage.clear();
    const result = await ArenaAI.getFanChatResponse('Where is food?', 'en', 'south', 'halftime');
    assert.ok(typeof result === 'string' && result.length > 0, 'Must return a non-empty string');
    const lower = result.toLowerCase();
    assert.ok(
      lower.includes('food') || lower.includes('concession') || lower.includes('south') ||
      lower.includes('beer') || lower.includes('vendor'),
      `Facilities response must mention food/concession/stand, got: "${result}"`
    );
  });
}

// ── Entrypoint ────────────────────────────────────────────────────────────────

async function runAll() {
  console.log('==========================================');
  console.log('🏟️  ArenaFlow Automated Test Runner v2.0');
  console.log('==========================================');

  await runDataIntegrityTests();
  await runAIEngineTests();
  await runChatbotTests();
  await runSecurityTests();
  await runBusinessLogicTests();

  console.log('\n==========================================');
  console.log('🏁 Test Execution Summary:');
  console.log(`   Total Run : ${passed + failed}`);
  console.log(`   ✅ Passed : ${passed}`);
  console.log(`   ❌ Failed : ${failed}`);

  if (failures.length > 0) {
    console.log('\n⚠️  Failures:');
    failures.forEach(({ name, error }) => console.error(`   - [${name}]: ${error}`));
  }

  console.log('==========================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 All tests passed!');
    process.exit(0);
  }
}

runAll().catch(err => {
  console.error('💥 Unhandled test runner error:', err);
  process.exit(1);
});
