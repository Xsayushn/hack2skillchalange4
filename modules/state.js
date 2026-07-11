/**
 * ArenaFlow - Centralized Application State
 * Single source of truth. Uses structuredClone() (native, fast) instead of JSON.parse/stringify.
 */
export const AppState = {
  currentMode: 'ops',       // 'ops' | 'fan'
  currentScenario: 'gates_open',
  arenaData: null,          // initialized via initArenaData()
  selectedSector: 'north',
  incidents: [],
  fan: {
    language: 'en',
    ticketQuadrant: 'north',
    points: 0,
    completedTasks: [],
  },
  accessibility: {
    fontScale: 1.0,
    highContrast: false,
    voiceAssist: false,
  },
};

/** Initialize arenaData with a proper structured clone of the initial data. */
export function initArenaData() {
  AppState.arenaData = structuredClone(INITIAL_ARENA_DATA);
}
