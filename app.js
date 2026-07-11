/**
 * ArenaFlow - Main Application Orchestrator
 * Imports and wires all feature modules. Thin coordinator only —
 * no business logic lives here; it delegates to focused modules.
 *
 * Loaded as type="module" so it: (a) defers automatically,
 * (b) runs in strict mode, (c) has its own module scope.
 */
import { AppState, initArenaData }                from './modules/state.js';
import { initSystemAccessibility, adjustFontScale,
         toggleHighContrast, toggleVoiceAssist, announce } from './modules/accessibility.js';
import { scheduleChartDraw }                       from './modules/chart.js';
import { initMap, updateMapColors, selectSector }  from './modules/map.js';
import { initIncidentForm }                        from './modules/incident.js';
import { initFan, updateFanTicketUI,
         renderSustainabilityTasks }               from './modules/fan.js';

// ── Bootstrap ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initArenaData();           // structuredClone of INITIAL_ARENA_DATA
  initSystemAccessibility(); // detect OS prefers-contrast

  _bindGlobalUI();
  _bindApiConfig();
  _bindScenarioSelector();

  // Pass a composite callback so sector selection always updates both
  // the SVG map focus/ARIA state AND the details panel — one clean flow.
  initMap((key) => {
    selectSector(key);
    _updateSectorDetails(key);
  });

  initIncidentForm();
  initFan();

  // Initial render
  selectSector(AppState.selectedSector);
  _updateSectorDetails(AppState.selectedSector);
  _triggerScenario(AppState.currentScenario);
  _updateApiStatusUI();
});

// ── Mode Switching ─────────────────────────────────────────────────
function _switchMode(mode) {
  if (mode === AppState.currentMode) return;
  AppState.currentMode = mode;

  const isOps = mode === 'ops';
  document.getElementById('btn-mode-ops').classList.toggle('active', isOps);
  document.getElementById('btn-mode-ops').setAttribute('aria-pressed', String(isOps));
  document.getElementById('btn-mode-fan').classList.toggle('active', !isOps);
  document.getElementById('btn-mode-fan').setAttribute('aria-pressed', String(!isOps));
  document.getElementById('view-ops').classList.toggle('active-view', isOps);
  document.getElementById('view-fan').classList.toggle('active-view', !isOps);

  if (isOps) {
    // Redraw chart after view becomes visible (layout must be applied first)
    setTimeout(() => scheduleChartDraw(AppState.arenaData.quadrants), 100);
  } else {
    updateFanTicketUI();
    renderSustainabilityTasks();
  }
  announce(`Switched to ${isOps ? 'Command Center' : 'Fan Companion'} view.`);
}

// ── Global UI Bindings ─────────────────────────────────────────────
function _bindGlobalUI() {
  document.getElementById('btn-mode-ops').addEventListener('click', () => _switchMode('ops'));
  document.getElementById('btn-mode-fan').addEventListener('click', () => _switchMode('fan'));

  // Accessibility dropdown — closes on outside click
  const trigger  = document.getElementById('accessibility-trigger');
  const dropdown = document.getElementById('accessibility-dropdown');
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!expanded));
    dropdown.classList.toggle('show', !expanded);
  });
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target) && e.target !== trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      dropdown.classList.remove('show');
    }
  });

  // Accessibility controls
  document.getElementById('font-dec').addEventListener('click',   () => adjustFontScale(-0.1));
  document.getElementById('font-reset').addEventListener('click', () => adjustFontScale(0, true));
  document.getElementById('font-inc').addEventListener('click',   () => adjustFontScale(0.1));
  document.getElementById('high-contrast-toggle').addEventListener('click', toggleHighContrast);
  document.getElementById('voice-assist-toggle').addEventListener('click', toggleVoiceAssist);
}

// ── API Configuration Panel ────────────────────────────────────────
function _bindApiConfig() {
  const section = document.getElementById('api-config-section');
  const input   = document.getElementById('gemini-api-key');

  document.getElementById('api-trigger').addEventListener('click', () => {
    const collapsed = section.classList.contains('collapsed');
    section.classList.toggle('collapsed', !collapsed);
    section.setAttribute('aria-hidden', String(!collapsed));
  });

  document.getElementById('btn-close-api').addEventListener('click', () => {
    section.classList.add('collapsed');
    section.setAttribute('aria-hidden', 'true');
  });

  document.getElementById('btn-save-api').addEventListener('click', () => {
    const saved = ArenaAI.setApiKey(input.value);
    if (saved) {
      _updateApiStatusUI();
      _triggerScenario(AppState.currentScenario);
      section.classList.add('collapsed');
      announce('Gemini API Key saved. Live AI responses now active.');
    } else {
      announce('Invalid API key format. Key must be a valid Gemini API key (AIzaSy...).');
      input.focus();
    }
  });

  document.getElementById('btn-clear-api').addEventListener('click', () => {
    ArenaAI.clearApiKey();
    input.value = '';
    _updateApiStatusUI();
    _triggerScenario(AppState.currentScenario);
    announce('API Key cleared. Reverted to simulation mode.');
  });
}

function _updateApiStatusUI() {
  const hasKey   = Boolean(ArenaAI.getApiKey());
  const statusEl = document.getElementById('api-status-text');
  const modeEl   = document.getElementById('ai-mode-indicator');
  if (statusEl) {
    statusEl.textContent = hasKey
      ? 'Status: Connected to live Gemini API. Dynamic responses active.'
      : 'Status: Running offline simulation mode.';
    statusEl.style.color = hasKey ? 'var(--color-success)' : 'var(--text-secondary)';
  }
  if (modeEl) {
    modeEl.textContent = hasKey ? 'Mode: Gemini Live' : 'Mode: Simulated';
    modeEl.style.color = hasKey ? 'var(--color-accent-sec)' : 'var(--text-secondary)';
  }
}

// ── Scenario Simulator ─────────────────────────────────────────────
function _bindScenarioSelector() {
  document.querySelectorAll('.scenario-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      _triggerScenario(btn.getAttribute('data-scenario'));
    });
  });
}

async function _triggerScenario(scenarioId) {
  AppState.currentScenario = scenarioId;
  const scenario = AppState.arenaData.scenarios[scenarioId];
  if (!scenario) return;

  // Update description text
  const descEl = document.getElementById('scenario-description');
  if (descEl) descEl.textContent = scenario.description;

  // Update telemetry stat chips
  document.getElementById('tel-gate-flow').textContent = scenario.telemetry.gateFlowRate;
  document.getElementById('tel-power').textContent     = scenario.telemetry.powerUsage;
  document.getElementById('tel-water').textContent     = scenario.telemetry.waterUsage;
  document.getElementById('tel-transit').textContent   = scenario.telemetry.transitWaitTime;

  // Recalculate occupancy & queue wait times for each quadrant
  const qs = AppState.arenaData.quadrants;
  Object.keys(qs).forEach(qKey => {
    const q = qs[qKey];
    q.occupancy        = Math.round(q.capacity * scenario.occupancyRates[qKey]);
    q.concessionsQueue = scenario.queues.concessions[qKey];
    q.restroomsQueue   = scenario.queues.restrooms[qKey];
    q.gateQueue        = scenario.queues.gates[qKey];

    const maxQ = Math.max(q.concessionsQueue, q.restroomsQueue, q.gateQueue);
    q.status   = maxQ <= 5 ? 'low' : maxQ <= 12 ? 'medium' : 'high';
  });

  updateMapColors(AppState.arenaData.quadrants);
  _updateSectorDetails(AppState.selectedSector);
  scheduleChartDraw(AppState.arenaData.quadrants);

  // Request AI Dispatch for the new scenario
  const dispatchEl = document.getElementById('ai-dispatch-content');
  if (dispatchEl) {
    dispatchEl.textContent = 'Analyzing stadium crowd telemetry...';
    try {
      const advice = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, qs);
      dispatchEl.textContent = advice;
      announce(`AI Dispatch: ${advice}`);
    } catch {
      dispatchEl.textContent = 'AI analysis unavailable. Running diagnostics.';
    }
  }
}

// ── Sector Details Panel ───────────────────────────────────────────

/**
 * Populates the details panel with live metrics for the given sector.
 * Called both on sector click AND after every scenario change.
 * @param {string} key - Sector key ('north'|'east'|'south'|'west').
 */
function _updateSectorDetails(key) {
  const q = AppState.arenaData?.quadrants[key];
  if (!q) return;

  const pct = Math.round((q.occupancy / q.capacity) * 100);
  document.getElementById('details-stand-name').textContent = q.name;
  document.getElementById('d-occupancy').textContent   = `${pct}% (${q.occupancy.toLocaleString()} / ${q.capacity.toLocaleString()})`;
  document.getElementById('d-concessions').textContent = `${q.concessionsQueue} mins`;
  document.getElementById('d-restrooms').textContent   = `${q.restroomsQueue} mins`;
  document.getElementById('d-gates').textContent       = `${q.gateQueue} mins`;

  _colorCode(document.getElementById('d-concessions'), q.concessionsQueue);
  _colorCode(document.getElementById('d-restrooms'),   q.restroomsQueue);
  _colorCode(document.getElementById('d-gates'),       q.gateQueue);

  _renderTags('d-services-list',      q.services);
  _renderTags('d-accessibility-list', q.accessibilityFeatures);
}

/**
 * Colors a metric element based on urgency thresholds.
 * @param {HTMLElement} el - The value element to color.
 * @param {number} minutes - Wait time in minutes.
 */
function _colorCode(el, minutes) {
  if (!el) return;
  el.style.color = minutes <= 5  ? 'var(--color-success)'
    : minutes <= 12 ? 'var(--color-warning)'
    : 'var(--color-danger)';
}

/**
 * Renders a list of text tags into a <ul> element safely.
 * Uses textContent exclusively — never innerHTML.
 * @param {string} listId - ID of the <ul> element.
 * @param {string[]} items - Array of text labels.
 */
function _renderTags(listId, items) {
  const ul = document.getElementById(listId);
  if (!ul) return;
  ul.innerHTML = '';
  items.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text;
    ul.appendChild(li);
  });
}
