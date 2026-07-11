/**
 * ArenaFlow - Fan Companion Module
 * Handles: smart navigation routing, multilingual AI chatbot,
 * and the gamified Green Quest (sustainability tracker).
 *
 * Debounces sustainability display updates for efficiency.
 * All DOM builds use safe textContent assignments (no innerHTML for user data).
 *
 * @global {object} INITIAL_ARENA_DATA - Static data set by data.js
 * @global {object} ArenaAI            - Gemini AI engine set by ai.js
 */
/* global INITIAL_ARENA_DATA, ArenaAI */
import { AppState } from './state.js';
import { el } from './sanitize.js';
import { announce, speak } from './accessibility.js';

const LANG_GREETINGS = {
  en: 'Hello! I am your ArenaFlow Assistant. How can I help you today?',
  es: '¡Hola! Soy tu asistente de ArenaFlow. ¿Cómo puedo ayudarte hoy?',
  fr: "Bonjour! Je suis votre assistant ArenaFlow. Comment puis-je vous aider aujourd'hui?",
};

const GATE_MAP   = { north: 'A', east: 'B', south: 'C', west: 'D' };
const COLOR_MAP  = { north: 'Cyan', east: 'Gold', south: 'Red', west: 'Green' };
const SECTOR_MAP = { north: '1–10', east: '11–20', south: '21–30', west: '31–40' };
const ADJACENT   = { north: ['east','west'], east: ['north','south'], south: ['east','west'], west: ['north','south'] };

let _debounceTimer = null;

// ── Initialization ─────────────────────────────────────────────────

/** Wires all fan companion interactivity. */
export function initFan() {
  document.getElementById('btn-get-route').addEventListener('click', _calculateRoute);

  document.getElementById('fan-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    _sendChatMessage();
  });

  document.getElementById('fan-lang-select').addEventListener('change', (e) => {
    AppState.fan.language = e.target.value;
    _updateWelcomeMessage();
  });

  document.querySelectorAll('.quick-suggest-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('fan-chat-input').value = btn.textContent;
      _sendChatMessage();
    });
  });

  renderSustainabilityTasks();
}

/** Updates the fan ticket info to reflect the currently selected sector. */
export function updateFanTicketUI() {
  const q        = AppState.arenaData?.quadrants[AppState.fan.ticketQuadrant];
  const ticketEl = document.getElementById('fan-ticket-info');
  if (q && ticketEl) ticketEl.textContent = `Group Stage • Ticket Zone: ${q.name}`;
}

// ── Navigation ─────────────────────────────────────────────────────

function _calculateRoute() {
  const dest    = document.getElementById('nav-destination').value;
  const qKey    = AppState.fan.ticketQuadrant;
  const quadrant = AppState.arenaData?.quadrants[qKey];
  if (!quadrant) return;

  const resultBox = document.getElementById('navigation-result');
  resultBox.classList.remove('hidden');
  resultBox.textContent = '';

  let heading = '';
  const steps = [];

  if (dest === 'seat') {
    heading = `🧭 Route to your ${qKey.toUpperCase()} Stand seat:`;
    steps.push(
      `Enter via Gate ${GATE_MAP[qKey]} (turnstile wait: ${quadrant.gateQueue} mins).`,
      `Scan your digital ticket at Turnstile ${GATE_MAP[qKey]}4.`,
      `Follow ${COLOR_MAP[qKey]} overhead markers to Sectors ${SECTOR_MAP[qKey]}.`,
    );
  } else if (dest === 'restroom') {
    heading = '🚻 Nearest Restroom Route:';
    const adjKey = _bestAdjacent(qKey, 'restroomsQueue');
    const adjQ   = AppState.arenaData.quadrants[adjKey];
    if (quadrant.restroomsQueue > 10 && adjQ.restroomsQueue < quadrant.restroomsQueue) {
      steps.push(
        `Your stand restroom wait: ${quadrant.restroomsQueue} mins.`,
        `AI Recommendation: Walk 2 mins to ${adjQ.name} (wait: ${adjQ.restroomsQueue} mins).`,
        `Net time saved: ~${quadrant.restroomsQueue - adjQ.restroomsQueue - 2} minutes.`,
      );
    } else {
      steps.push(
        `Exit your row to the main concourse.`,
        `Restroom is 20m ahead, opposite the merchandise stall.`,
        `Current wait: ${quadrant.restroomsQueue} mins.`,
      );
    }
  } else if (dest === 'concessions') {
    heading = '🍔 Fastest Dining Route:';
    const adjKey = _bestAdjacent(qKey, 'concessionsQueue');
    const adjQ   = AppState.arenaData.quadrants[adjKey];
    if (quadrant.concessionsQueue > 12 && adjQ.concessionsQueue < quadrant.concessionsQueue) {
      steps.push(
        `Your stand concessions wait: ${quadrant.concessionsQueue} mins.`,
        `AI Recommendation: Walk 3 mins to ${adjQ.name} (wait: ${adjQ.concessionsQueue} mins).`,
        `Net time saved: ~${quadrant.concessionsQueue - adjQ.concessionsQueue - 3} minutes.`,
      );
    } else {
      steps.push(
        `Head to the food vendor area in your sector.`,
        `Current wait: ${quadrant.concessionsQueue} mins.`,
      );
    }
  } else if (dest === 'exit') {
    heading = '🚇 Stadium Exit & Transit Guide:';
    const scenario = AppState.arenaData?.scenarios[AppState.currentScenario];
    steps.push(
      `Exit your row via the nearest aisle emergency exit.`,
      `Proceed to Gate ${GATE_MAP[qKey]} (egress wait: ${quadrant.gateQueue} mins).`,
      `Transit wait: ${scenario?.telemetry?.transitWaitTime ?? 'Check transit boards'}.`,
      `♻️ Sustainability Tip: Take the electric shuttle for +50 Green Points!`,
    );
  }

  // Build route DOM safely
  const h4 = el('h4', {}, heading);
  const ul = el('ul', { class: 'route-steps', style: { listStyle: 'none', marginTop: '8px' } });
  steps.forEach(s => {
    const li = el('li', { class: 'route-step', style: { marginBottom: '6px' } }, `🔹 ${s}`);
    ul.appendChild(li);
  });
  resultBox.append(h4, ul);

  const speechText = `${heading} ${steps.join('. ')}`;
  speak(speechText);
  announce(speechText);
}

// ── Chatbot ────────────────────────────────────────────────────────

async function _sendChatMessage() {
  const input = document.getElementById('fan-chat-input');
  const text  = input.value.trim();
  if (!text) return;

  _appendMessage(text, 'user');
  input.value = '';
  document.getElementById('quick-suggestions-box').style.display = 'none';

  const box      = document.getElementById('chat-messages-box');
  const typingId = `typ-${Date.now()}`;
  const bubble   = el('div', { class: 'msg bot', id: typingId });
  const indicator = el('span', { class: 'chat-typing-indicator' }, 'AI Assistant is thinking…');
  bubble.appendChild(indicator);
  box.appendChild(bubble);
  box.scrollTop = box.scrollHeight;

  try {
    const reply = await ArenaAI.getFanChatResponse(
      text, AppState.fan.language, AppState.fan.ticketQuadrant, AppState.currentScenario
    );
    const b = document.getElementById(typingId);
    if (b) b.textContent = reply;
    speak(reply);
    announce(`Assistant replied: ${reply}`);
  } catch {
    const b = document.getElementById(typingId);
    if (b) b.textContent = "I'm sorry, I'm having trouble responding. Please ask a nearby volunteer.";
  }
  box.scrollTop = box.scrollHeight;
}

function _appendMessage(text, sender) {
  const bubble = el('div', { class: `msg ${sender}` }, text);
  const box    = document.getElementById('chat-messages-box');
  box.appendChild(bubble);
  box.scrollTop = box.scrollHeight;
}

function _updateWelcomeMessage() {
  const el = document.getElementById('chat-welcome-msg');
  if (el) el.textContent = LANG_GREETINGS[AppState.fan.language] || LANG_GREETINGS.en;
}

// ── Sustainability Quest ───────────────────────────────────────────

/** Renders the sustainability task checklist in the Fan Companion view. */
export function renderSustainabilityTasks() {
  const list = document.getElementById('quest-tasks-list');
  if (!list) return;

  const fragment = document.createDocumentFragment();

  INITIAL_ARENA_DATA.sustainabilityQuest.tasks.forEach(task => {
    const completed = AppState.fan.completedTasks.includes(task.id);
    const li = el('li', { id: `task-li-${task.id}`, class: `task-item-ui${completed ? ' completed' : ''}` });

    const icon    = el('span', { class: 'task-icon-s', 'aria-hidden': 'true' }, task.icon);
    const details = el('div', { class: 'task-details-s' });
    details.append(
      el('span', { class: 'task-t' }, task.title),
      el('span', { class: 'task-d' }, task.description),
    );
    const pts = el('span', { class: 'task-pts' }, `+${task.points} pts`);

    const chk = el('input', {
      type: 'checkbox',
      class: 'task-chk',
      'data-id': task.id,
      'aria-label': `Complete task: ${task.title} (+${task.points} points)`,
    });
    if (completed) chk.checked = true;
    chk.addEventListener('change', (e) => _toggleTask(task.id, task.points, e.target.checked));

    li.append(icon, details, pts, chk);
    fragment.appendChild(li);
  });

  // Single DOM mutation: replace all children at once via DocumentFragment
  list.replaceChildren(fragment);
  updateQuestDisplay();
}

function _toggleTask(taskId, points, checked) {
  const li = document.getElementById(`task-li-${taskId}`);
  if (checked) {
    if (!AppState.fan.completedTasks.includes(taskId)) {
      AppState.fan.completedTasks.push(taskId);
      AppState.fan.points += points;
      if (li) li.classList.add('completed');
    }
  } else {
    const idx = AppState.fan.completedTasks.indexOf(taskId);
    if (idx > -1) {
      AppState.fan.completedTasks.splice(idx, 1);
      AppState.fan.points -= points;
      if (li) li.classList.remove('completed');
    }
  }
  // Debounce display update to batch rapid checkbox toggling
  clearTimeout(_debounceTimer);
  _debounceTimer = setTimeout(updateQuestDisplay, 50);
}

/** Updates points display, progress bar, badges, and sustainability telemetry. */
export function updateQuestDisplay() {
  const pts    = AppState.fan.points;
  const maxPts = INITIAL_ARENA_DATA.sustainabilityQuest.tasks.reduce((s, t) => s + t.points, 0);
  const pct    = Math.min((pts / maxPts) * 100, 100);

  const display = document.getElementById('quest-points-display');
  if (display) display.textContent = `${pts} pts`;

  const bar = document.getElementById('quest-progress');
  if (bar) bar.style.width = `${pct}%`;

  // Badges: build in a fragment, then swap in one mutation
  const container = document.getElementById('badges-container');
  if (container) {
    const badgeFrag = document.createDocumentFragment();
    INITIAL_ARENA_DATA.sustainabilityQuest.rewards.forEach(r => {
      const unlocked = pts >= r.threshold;
      const span = el('span', {
        class: `badge-item ${unlocked ? 'unlocked' : 'locked'}`,
        title: unlocked ? `Unlocked! ${r.name}` : `Unlock at ${r.threshold} pts`,
        'aria-label': `${r.name} badge: ${unlocked ? 'unlocked' : `locked, requires ${r.threshold} points`}`,
      }, `${r.badge} ${r.name}`);
      badgeFrag.appendChild(span);
    });
    container.replaceChildren(badgeFrag);
  }

  // Sync sustainability impact in the Command Center (debounced via caller)
  const recycled = document.getElementById('sus-recycled');
  const transit  = document.getElementById('sus-transit');
  const co2      = document.getElementById('sus-co2');
  if (recycled) recycled.textContent = `${(1420 + pts * 12).toLocaleString()} kg`;
  if (transit)  transit.textContent  = `${(72.4 + pts * 0.15).toFixed(1)}%`;
  if (co2)      co2.textContent      = `${(3.4 + pts * 0.03).toFixed(2)} tons`;
}

// ── Helpers ────────────────────────────────────────────────────────

function _bestAdjacent(key, prop) {
  const candidates = ADJACENT[key] || [];
  return candidates.reduce((best, cand) => {
    const bestVal = AppState.arenaData.quadrants[best]?.[prop] ?? Infinity;
    const candVal = AppState.arenaData.quadrants[cand]?.[prop] ?? Infinity;
    return candVal < bestVal ? cand : best;
  }, candidates[0]);
}
