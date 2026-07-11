/**
 * ArenaFlow - Accessibility Module
 * Handles: font scaling, high contrast, voice assist (TTS),
 * ARIA live announcements, and OS-level preference detection.
 */
import { AppState } from './state.js';

const LANG_CODES = { en: 'en-US', es: 'es-MX', fr: 'fr-FR' };

// ── Voice Assistance ──────────────────────────────────────────────

/**
 * Speaks text aloud via the Web Speech API.
 * Respects voiceAssist state and fan language for correct pronunciation.
 * @param {string} text
 */
export function speak(text) {
  if (!AppState.accessibility.voiceAssist) return;
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(String(text));
  utt.lang = LANG_CODES[AppState.fan.language] || 'en-US';
  window.speechSynthesis.speak(utt);
}

// ── ARIA Live Announcements ───────────────────────────────────────

/**
 * Pushes a message to the ARIA live region for screen-reader announcement.
 * Forces a DOM reflow so repeated identical messages are detected.
 * @param {string} message
 */
export function announce(message) {
  const region = document.getElementById('aria-live-announcer');
  if (!region) return;
  region.textContent = '';
  // Force reflow so screen readers detect the content change
  void region.offsetHeight;
  region.textContent = message;
}

// ── Font Scale ────────────────────────────────────────────────────

/**
 * Adjusts --font-scale CSS variable clamped between 0.8× and 1.4×.
 * @param {number} delta - Amount to add (use 0 with reset=true to reset).
 * @param {boolean} [reset=false] - If true, resets to 1.0.
 */
export function adjustFontScale(delta, reset = false) {
  if (reset) {
    AppState.accessibility.fontScale = 1.0;
  } else {
    AppState.accessibility.fontScale = Math.min(
      Math.max(AppState.accessibility.fontScale + delta, 0.8), 1.4
    );
  }
  document.documentElement.style.setProperty('--font-scale', AppState.accessibility.fontScale);
}

// ── High Contrast ─────────────────────────────────────────────────

/** Toggles high contrast mode on the body element and updates button state. */
export function toggleHighContrast() {
  AppState.accessibility.highContrast = !AppState.accessibility.highContrast;
  document.getElementById('app-body').classList.toggle(
    'high-contrast', AppState.accessibility.highContrast
  );
  const btn = document.getElementById('high-contrast-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(AppState.accessibility.highContrast));
    btn.textContent = AppState.accessibility.highContrast ? 'Toggle OFF' : 'Toggle ON';
  }
  announce(`High contrast mode ${AppState.accessibility.highContrast ? 'enabled' : 'disabled'}.`);
}

// ── Voice Assist Toggle ───────────────────────────────────────────

/** Toggles Text-to-Speech assistance and updates button state. */
export function toggleVoiceAssist() {
  AppState.accessibility.voiceAssist = !AppState.accessibility.voiceAssist;
  const btn = document.getElementById('voice-assist-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(AppState.accessibility.voiceAssist));
    btn.textContent = AppState.accessibility.voiceAssist ? 'Toggle OFF' : 'Toggle ON';
  }
  if (AppState.accessibility.voiceAssist) {
    speak('Voice assistance enabled. I will now read important updates aloud.');
  }
  announce(`Voice assistance ${AppState.accessibility.voiceAssist ? 'enabled' : 'disabled'}.`);
}

// ── System-Level Preference Detection ────────────────────────────

/**
 * Detects OS-level `prefers-contrast: more` and auto-enables high contrast.
 * Also hooks into the matchMedia change event for live updates.
 */
export function initSystemAccessibility() {
  // Detect OS high-contrast preference
  if (window.matchMedia) {
    const hcQuery = window.matchMedia('(prefers-contrast: more)');
    if (hcQuery.matches && !AppState.accessibility.highContrast) {
      toggleHighContrast();
    }
    hcQuery.addEventListener('change', (e) => {
      if (e.matches !== AppState.accessibility.highContrast) {
        toggleHighContrast();
      }
    });
  }
}
