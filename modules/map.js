/**
 * ArenaFlow - SVG Stadium Map Module
 * Manages quadrant selection, visual density status updates,
 * keyboard navigation, and screen-reader announcements.
 */
import { AppState } from './state.js';
import { announce, speak } from './accessibility.js';

const SECTOR_KEYS = ['north', 'east', 'south', 'west'];

const STATUS_LABEL = {
  low:    '🟢 LOW',
  medium: '🟡 MED',
  high:   '🔴 HIGH',
};

/**
 * Binds click and keyboard events to SVG sector paths.
 * @param {Function} onSelect - Callback invoked with sector key when selected.
 */
export function initMap(onSelect) {
  SECTOR_KEYS.forEach(key => {
    const path = document.getElementById(`sector-${key}`);
    if (!path) return;
    path.addEventListener('click', () => onSelect(key));
    path.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(key);
      }
    });
  });
}

/**
 * Updates the fill/stroke status class and aria-label on each SVG sector.
 * Includes text-based status labels so color is not the only indicator.
 * @param {Object} quadrants - Current arenaData.quadrants
 */
export function updateMapColors(quadrants) {
  SECTOR_KEYS.forEach(key => {
    const path = document.getElementById(`sector-${key}`);
    const label = document.getElementById(`sector-label-${key}`);
    if (!path) return;

    const q = quadrants[key];
    path.classList.remove('status-low', 'status-medium', 'status-high');
    path.classList.add(`status-${q.status || 'low'}`);

    // Update the text-based status label (in SVG) for color-blind users
    if (label) {
      label.textContent = STATUS_LABEL[q.status] || STATUS_LABEL.low;
    }

    const pct = Math.round((q.occupancy / q.capacity) * 100);
    const statusText = q.status === 'high' ? 'Critical — high density'
      : q.status === 'medium' ? 'Busy — moderate density'
      : 'Normal — low density';

    path.setAttribute('aria-label',
      `${q.name}: ${pct}% occupancy. ` +
      `Concessions ${q.concessionsQueue} min. Restrooms ${q.restroomsQueue} min. ` +
      `Gate ${q.gateQueue} min. Status: ${statusText}.`
    );
  });
}

/**
 * Selects a stadium sector visually and notifies assistive technology.
 * Updates both command-center view and fan companion ticket context.
 * @param {string} key - One of 'north'|'east'|'south'|'west'.
 */
export function selectSector(key) {
  AppState.selectedSector = key;
  AppState.fan.ticketQuadrant = key;

  SECTOR_KEYS.forEach(k => {
    const p = document.getElementById(`sector-${k}`);
    if (p) { p.classList.remove('selected'); p.style.strokeWidth = '6'; }
  });

  const selected = document.getElementById(`sector-${key}`);
  if (selected) {
    selected.classList.add('selected');
    selected.style.strokeWidth = '8';
    selected.focus();
  }

  const q = AppState.arenaData?.quadrants[key];
  if (q) {
    const pct = Math.round((q.occupancy / q.capacity) * 100);
    const msg =
      `${q.name} selected. Occupancy: ${pct}%. ` +
      `Concessions wait: ${q.concessionsQueue} minutes. Gate wait: ${q.gateQueue} minutes.`;
    announce(msg);
    speak(msg);
  }
}
