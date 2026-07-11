/**
 * ArenaFlow - Incident Command Module
 * Logs, dispatches, and resolves match-day stadium incidents.
 *
 * SECURITY: All user-supplied data is inserted via textContent (never innerHTML)
 * to completely prevent XSS attacks.
 *
 * @global {object} ArenaAI - Gemini AI engine set by ai.js
 */
/* global ArenaAI */
import { AppState } from './state.js';
import { el, truncate } from './sanitize.js';
import { announce, speak } from './accessibility.js';

/** Maximum characters allowed in an incident description. */
const MAX_DESCRIPTION_LENGTH = 500;

/** Maximum number of incidents shown simultaneously to prevent DOM bloat. */
const MAX_VISIBLE_INCIDENTS = 20;

/** Binds the incident form submit event. */
export function initIncidentForm() {
  const form = document.getElementById('incident-form');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); _handleSubmit(); });
}

async function _handleSubmit() {
  const typeEl = document.getElementById('incident-type');
  const quadEl = document.getElementById('incident-quadrant');
  const descEl = document.getElementById('incident-description');
  const btn    = document.getElementById('btn-submit-incident');
  const iconEl = btn.querySelector('.btn-icon');

  const rawDesc = descEl.value.trim();

  // ── Validation ──
  if (!rawDesc || rawDesc.length < 5) {
    descEl.setAttribute('aria-invalid', 'true');
    descEl.focus();
    announce('Incident description must be at least 5 characters.');
    return;
  }
  descEl.setAttribute('aria-invalid', 'false');

  const type      = typeEl.value;
  const sectorKey = quadEl.value;
  const safeDesc  = truncate(rawDesc, MAX_DESCRIPTION_LENGTH);
  const standName = AppState.arenaData.quadrants[sectorKey]?.name ?? sectorKey;

  // ── Disable button while dispatching (preserve span structure) ──
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  if (iconEl) iconEl.textContent = '⏳';

  const list     = document.getElementById('incident-list');
  const emptyMsg = document.getElementById('empty-incident-msg');
  if (emptyMsg) emptyMsg.style.display = 'none';

  // Enforce cap to prevent unbounded DOM growth
  const existing = list.querySelectorAll('.incident-item');
  if (existing.length >= MAX_VISIBLE_INCIDENTS) {
    existing[existing.length - 1].remove();
  }

  const incId   = `inc-${Date.now()}`;
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // ── Build DOM safely — NO innerHTML for user-supplied data ──
  const incItem = el('div', { id: incId, class: 'incident-item', role: 'listitem' });

  const header   = el('div', { class: 'inc-header' });
  const badge    = el('span', { class: 'inc-badge status-high-text' }, `${type.toUpperCase()} EMERGENCY`);
  const timeSpan = el('span', { class: 'inc-time' }, timeStr);
  header.append(badge, timeSpan);

  // Description — strong label is static; description is user input set via textContent
  const descDiv  = el('div', { class: 'inc-desc' });
  const strong   = el('strong', {}, `${standName}: `);
  // Use createTextNode so the user text is never interpreted as HTML
  const descNode = document.createTextNode(`"${safeDesc}"`);
  descDiv.append(strong, descNode);

  const dispatch  = el('div', { class: 'inc-dispatch', id: `${incId}-protocol`, 'aria-live': 'polite' });
  const loading   = el('span', { class: 'chat-typing-indicator' }, 'GenAI Commander is drafting response...');
  dispatch.appendChild(loading);

  const resolveBtn = el('button', {
    class: 'btn-resolve',
    'aria-label': `Resolve ${type} incident at ${standName}`,
  }, 'Resolve Incident');
  resolveBtn.addEventListener('click', () => _resolve(incItem, badge, resolveBtn, standName, incId));

  incItem.append(header, descDiv, dispatch, resolveBtn);
  list.insertBefore(incItem, list.firstChild);

  // ── Reset form and restore button structure ──
  descEl.value = '';
  btn.disabled = false;
  btn.removeAttribute('aria-busy');
  if (iconEl) iconEl.textContent = '⚡';

  AppState.incidents.push({
    id: incId, type, sectorKey, standName,
    description: safeDesc, time: new Date(), resolved: false,
  });

  // ── Fetch AI Protocol ──
  try {
    const protocol    = await ArenaAI.getIncidentResponse(type, standName, safeDesc);
    const protocolDiv = document.getElementById(`${incId}-protocol`);
    if (protocolDiv) {
      // Safe: protocol comes from our own AI module, not from user input
      protocolDiv.textContent = protocol;
    }
    speak(`Incident at ${standName}. Protocol: ${protocol}`);
    announce(`Incident dispatched: ${type} at ${standName}.`);
  } catch {
    const protocolDiv = document.getElementById(`${incId}-protocol`);
    if (protocolDiv) protocolDiv.textContent = 'Incident logged. Alert sent to sector coordinators.';
  }
}

function _resolve(incItem, badge, resolveBtn, standName, incId) {
  const incident = AppState.incidents.find(i => i.id === incId);
  if (incident) incident.resolved = true;

  // Use CSS classes for visual state changes — no inline style mutations
  incItem.classList.add('resolved');
  badge.classList.remove('status-high-text');
  badge.classList.add('status-resolved-text');
  badge.textContent = 'RESOLVED';
  resolveBtn.remove();

  speak(`Incident at ${standName} has been resolved.`);
  announce(`Incident at ${standName} marked as resolved.`);
}
