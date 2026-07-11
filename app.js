/**
 * ArenaFlow - Main Application Orchestrator
 * Imports and wires all feature modules. Thin coordinator only —
 * no business logic lives here; it delegates to focused modules.
 *
 * Loaded as type="module": auto-deferred, strict mode, own scope.
 *
 * Note: `ArenaAI` is loaded as a global via ai.js (non-module script)
 * for Node.js test compatibility. It is intentionally accessed via
 * the global scope here, consistent with the dual-environment design.
 *
 * @global {object} ArenaAI - Gemini AI engine set by ai.js
 */
/* global ArenaAI */
import { AppState, initArenaData }                from './modules/state.js';
import { initSystemAccessibility, adjustFontScale,
         toggleHighContrast, toggleVoiceAssist, announce } from './modules/accessibility.js';
import { scheduleChartDraw }                       from './modules/chart.js';
import { initMap, updateMapColors, selectSector }  from './modules/map.js';
import { initIncidentForm }                        from './modules/incident.js';
import { initFan, updateFanTicketUI,
         renderSustainabilityTasks }               from './modules/fan.js';

// ── Cache frequently-used DOM references ──────────────────────────
// Cached at module scope so _updateSectorDetails never re-queries the DOM.
let _domCache = null;

function _getDOM() {
  if (_domCache) return _domCache;
  _domCache = {
    standName:    document.getElementById('details-stand-name'),
    dOccupancy:   document.getElementById('d-occupancy'),
    dConcessions: document.getElementById('d-concessions'),
    dRestrooms:   document.getElementById('d-restrooms'),
    dGates:       document.getElementById('d-gates'),
    servicesList: document.getElementById('d-services-list'),
    a11yList:     document.getElementById('d-accessibility-list'),
    dispatchEl:   document.getElementById('ai-dispatch-content'),
    apiStatus:    document.getElementById('api-status-text'),
    aiMode:       document.getElementById('ai-mode-indicator'),
    scenarioDesc: document.getElementById('scenario-description'),
    telGateFlow:  document.getElementById('tel-gate-flow'),
    telPower:     document.getElementById('tel-power'),
    telWater:     document.getElementById('tel-water'),
    telTransit:   document.getElementById('tel-transit'),
  };
  return _domCache;
}

// ── Bootstrap ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initArenaData();           // structuredClone of INITIAL_ARENA_DATA
  initSystemAccessibility(); // detect OS prefers-contrast

  _bindGlobalUI();
  _bindApiConfig();
  _bindScenarioSelector();

  // Composite callback: sector selection updates SVG ARIA state + details panel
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
    // Use RAF instead of setTimeout — respects browser paint cycle correctly
    requestAnimationFrame(() => scheduleChartDraw(AppState.arenaData.quadrants));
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
  const hasKey = Boolean(ArenaAI.getApiKey());
  const dom    = _getDOM();
  if (dom.apiStatus) {
    dom.apiStatus.textContent = hasKey
      ? 'Status: Connected to live Gemini API. Dynamic responses active.'
      : 'Status: Running offline simulation mode.';
    dom.apiStatus.classList.toggle('api-connected', hasKey);
    dom.apiStatus.classList.toggle('api-offline', !hasKey);
  }
  if (dom.aiMode) {
    dom.aiMode.textContent = hasKey ? 'Mode: Gemini Live' : 'Mode: Simulated';
    dom.aiMode.classList.toggle('api-connected', hasKey);
    dom.aiMode.classList.toggle('api-offline', !hasKey);
  }
}

// ── Scenario Simulator ─────────────────────────────────────────────

// Cache scenario buttons to avoid re-querying on every scenario change
const _scenarioBtns = [];

function _bindScenarioSelector() {
  document.querySelectorAll('.scenario-btn').forEach(btn => {
    _scenarioBtns.push(btn);
    btn.addEventListener('click', () => {
      _scenarioBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      _triggerScenario(btn.getAttribute('data-scenario'));
    });
  });
}

async function _triggerScenario(scenarioId) {
  AppState.currentScenario = scenarioId;
  const scenario = AppState.arenaData.scenarios[scenarioId];
  if (!scenario) return;

  const dom = _getDOM();
  if (dom.scenarioDesc) dom.scenarioDesc.textContent = scenario.description;

  // Update telemetry chips from cached references
  dom.telGateFlow.textContent = scenario.telemetry.gateFlowRate;
  dom.telPower.textContent    = scenario.telemetry.powerUsage;
  dom.telWater.textContent    = scenario.telemetry.waterUsage;
  dom.telTransit.textContent  = scenario.telemetry.transitWaitTime;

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
  if (dom.dispatchEl) {
    dom.dispatchEl.textContent = 'Analyzing stadium crowd telemetry...';
    try {
      const advice = await ArenaAI.getOperationalDispatch(scenario, scenario.telemetry, qs);
      dom.dispatchEl.textContent = advice;
      announce(`AI Dispatch: ${advice}`);
    } catch {
      dom.dispatchEl.textContent = 'AI analysis unavailable. Running diagnostics.';
    }
  }
}

// ── Sector Details Panel ───────────────────────────────────────────

/**
 * Populates the details panel with live metrics for the given sector.
 * Uses cached DOM references to avoid repeated getElementById calls.
 * @param {string} key - Sector key: 'north' | 'east' | 'south' | 'west'
 */
function _updateSectorDetails(key) {
  const q = AppState.arenaData?.quadrants[key];
  if (!q) return;

  const dom = _getDOM();
  const pct = Math.round((q.occupancy / q.capacity) * 100);

  dom.standName.textContent    = q.name;
  dom.dOccupancy.textContent   = `${pct}% (${q.occupancy.toLocaleString()} / ${q.capacity.toLocaleString()})`;
  dom.dConcessions.textContent = `${q.concessionsQueue} mins`;
  dom.dRestrooms.textContent   = `${q.restroomsQueue} mins`;
  dom.dGates.textContent       = `${q.gateQueue} mins`;

  _colorCode(dom.dConcessions, q.concessionsQueue);
  _colorCode(dom.dRestrooms,   q.restroomsQueue);
  _colorCode(dom.dGates,       q.gateQueue);

  _renderTags(dom.servicesList, q.services);
  _renderTags(dom.a11yList,     q.accessibilityFeatures);
}

/**
 * Colors a metric element based on urgency thresholds using CSS classes.
 * Avoids inline style mutations — classes are defined in style.css.
 * @param {HTMLElement} el - The value element to classify.
 * @param {number} minutes - Wait time in minutes.
 */
function _colorCode(el, minutes) {
  if (!el) return;
  el.classList.remove('status-low', 'status-medium', 'status-high');
  if (minutes <= 5)  el.classList.add('status-low');
  else if (minutes <= 12) el.classList.add('status-medium');
  else el.classList.add('status-high');
}

/**
 * Renders a list of text tags into a <ul> element.
 * Uses replaceChildren() for a single efficient DOM mutation (no innerHTML).
 * @param {HTMLUListElement} ul - The list element.
 * @param {string[]} items - Array of text labels.
 */
function _renderTags(ul, items) {
  if (!ul) return;
  const fragment = document.createDocumentFragment();
  items.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text;
    fragment.appendChild(li);
  });
  ul.replaceChildren(fragment);
}
