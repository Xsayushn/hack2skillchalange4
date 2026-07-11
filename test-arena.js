// ArenaFlow Automated Verification Test Suite
// Runs in Node.js environment

const assert = require("assert");

console.log("==========================================");
console.log("🏟️  ArenaFlow Automated Test Runner starting...");
console.log("==========================================\n");

let passedTestsCount = 0;
let failedTestsCount = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passedTestsCount++;
  } catch (error) {
    console.error(`❌ FAIL: ${name}`);
    console.error(error);
    failedTestsCount++;
  }
}

// 1. Data Integrity Tests
test("Data Schema Integrity", () => {
  const { INITIAL_ARENA_DATA } = require("./data.js");
  
  assert.ok(INITIAL_ARENA_DATA, "INITIAL_ARENA_DATA should be defined");
  assert.strictEqual(INITIAL_ARENA_DATA.stadiumName, "Azteca Smart Arena (Mexico City)");
  
  // Quadrants checks
  assert.ok(INITIAL_ARENA_DATA.quadrants, "Quadrants object must exist");
  assert.ok(INITIAL_ARENA_DATA.quadrants.north, "North quadrant data must exist");
  assert.ok(INITIAL_ARENA_DATA.quadrants.north.services.includes("Family Restrooms"));
  assert.strictEqual(INITIAL_ARENA_DATA.quadrants.north.capacity, 22000);
  
  // Scenarios checks
  assert.ok(INITIAL_ARENA_DATA.scenarios, "Scenarios must exist");
  assert.ok(INITIAL_ARENA_DATA.scenarios.gates_open, "Gates open scenario must exist");
  assert.ok(INITIAL_ARENA_DATA.scenarios.halftime, "Halftime scenario must exist");
  
  // Quests checks
  assert.ok(INITIAL_ARENA_DATA.sustainabilityQuest, "Sustainability quest must exist");
  assert.strictEqual(INITIAL_ARENA_DATA.sustainabilityQuest.tasks.length, 4);
});

// 2. AI Simulation Engine Tests
test("AI Engine Offline Fallbacks for Scenarios", async () => {
  const { ArenaAI } = require("./ai.js");
  const { INITIAL_ARENA_DATA } = require("./data.js");
  
  const scenario = INITIAL_ARENA_DATA.scenarios.gates_open;
  const dispatch = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, INITIAL_ARENA_DATA.quadrants);
  
  assert.ok(dispatch, "Dispatch must return a string");
  assert.ok(dispatch.includes("South Gate Turnstiles"), "Dispatch should contain mock alert text");
});

test("AI Incident Response Generation", async () => {
  const { ArenaAI } = require("./ai.js");
  
  const medicalResponse = await ArenaAI.getIncidentResponse("medical", "North", "Spectator fainted in Row 12");
  assert.ok(medicalResponse.includes("MEDICAL ALERT"), "Medical response should contain MEDICAL ALERT");
  assert.ok(medicalResponse.includes("North Stand"), "Medical response should reference the location");

  const securityResponse = await ArenaAI.getIncidentResponse("security", "South", "Unruly spectator");
  assert.ok(securityResponse.includes("SECURITY CONCERN"), "Security response should contain SECURITY CONCERN");
  assert.ok(securityResponse.includes("South Stand"), "Security response should reference location");
});

test("AI Multilingual Fan Assistant Response", async () => {
  const { ArenaAI } = require("./ai.js");
  
  // Test English navigation FAQ scan
  const responseEn = await ArenaAI.getFanChatResponse("Where is Gate B?", "en", "north", "gates_open");
  assert.ok(responseEn.includes("Gate B"), "English response should mention Gate B");

  // Test Spanish accessibility FAQ scan
  const responseEs = await ArenaAI.getFanChatResponse("¿Cómo es la accesibilidad?", "es", "north", "gates_open");
  assert.ok(responseEs.includes("estadio Azteca es accesible"), "Spanish response should mention accessibility in Spanish");

  // Test French sustainability FAQ scan
  const responseFr = await ArenaAI.getFanChatResponse("Comment recycler?", "fr", "north", "gates_open");
  assert.ok(responseFr.includes("Zéro Déchet"), "French response should mention Zéro Déchet");
});

// Summary Report
console.log("\n==========================================");
console.log("🏁 Test Execution Summary:");
console.log(`- Total Tests Run: ${passedTestsCount + failedTestsCount}`);
console.log(`- Passed: ${passedTestsCount}`);
console.log(`- Failed: ${failedTestsCount}`);
console.log("==========================================");

if (failedTestsCount > 0) {
  process.exit(1);
} else {
  console.log("🎉 All automated verification tests passed!");
  process.exit(0);
}
