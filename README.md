# ArenaFlow: Smart Stadium Operations & Fan Companion

GenAI-enabled command center and fan companion for the **FIFA World Cup 2026**. Submitted for **PromptWars Virtual [Challenge 4]: Smart Stadiums & Tournament Operations**.

---

## 🎯 Chosen Vertical & Persona

- **Vertical**: Challenge 4 — Smart Stadiums & Tournament Operations
- **Users**: Stadium Operations Staff, Security, Volunteers, and Match-Day Fans
- **Core Goal**: Use Generative AI to manage real-time crowd flow, resolve incidents, assist fans with navigation, support sustainability goals, and ensure accessibility for all spectators.

---

## ✨ Feature Set

### 🏟️ Operations Command Center
- **Live SVG Heatmap**: Interactive 4-quadrant stadium map with color AND text-coded density indicators (🟢 LOW / 🟡 MED / 🔴 HIGH) for color-blind accessibility. Click any sector for live telemetry details.
- **Scenario Simulator**: 4 match-day presets — *Gates Open, Halftime Rush, Weather Delay, Post-Match Outflow* — each triggers distinct crowd dynamics and AI advice.
- **GenAI Operational Dispatch**: Context-aware Gemini-powered AI writes volunteer orders based on live occupancy, queue wait times, and power/water telemetry.
- **Incident Command Console**: Log Medical / Security / Maintenance / Crowd incidents. AI generates immediate response protocols with access corridors and volunteer instructions.
- **Canvas Analytics Chart**: requestAnimationFrame-scheduled bar chart comparing wait times across all stands.

### 📱 Fan Companion Portal
- **Queue-Aware Smart Routing**: Compares wait times across adjacent stands and routes fans to the fastest gate, restroom, concession, or exit — with exact time savings shown.
- **Multilingual GenAI Chatbot**: Instant replies in **English 🇺🇸, Spanish 🇲🇽, French 🇫🇷** based on the fan's seat zone and current match scenario.
- **Gamified Green Quest**: Eco-tasks (recycling, electric shuttle, sustainable dining) award points and unlock badges. CO₂ offset telemetry updates live.

### ♿ Accessibility-First Design
- High Contrast Mode (manual toggle + OS `prefers-contrast: more` auto-detection)
- Font Scaling via CSS `--font-scale` variable (0.8× to 1.4×)
- Voice Assist using native Web Speech API (TTS for AI responses and routes)
- `aria-live="polite"` announcer region for all dynamic state changes
- `prefers-reduced-motion` media query disables all animations
- Keyboard-navigable SVG map (Enter/Space on sector paths)
- Color-blind text labels alongside color indicators

---

## 🛠️ Architecture

Zero-dependency, ES-module SPA. **~138 KB total** (well under the 10 MB limit).

```
├── index.html          # Semantic HTML5, CSP meta, ARIA roles
├── style.css           # CSS design tokens, glassmorphism, responsive grid
├── data.js             # Pure data layer — telemetry, FAQs, scenarios
├── ai.js               # Gemini API + high-fidelity offline simulator
├── app.js              # Thin orchestrator — wires modules, caches DOM refs
├── test-arena.js       # Async-aware Node.js test suite (27 tests, 5 suites)
└── modules/
    ├── state.js        # Centralized state (structuredClone)
    ├── sanitize.js     # XSS-safe DOM construction helpers
    ├── accessibility.js# Font scale, TTS, ARIA, OS contrast detection
    ├── chart.js        # RAF-scheduled Canvas chart
    ├── map.js          # SVG sector selection, aria-label, status labels
    ├── incident.js     # Incident command: validation, DOM-safe, capped
    └── fan.js          # Routing, chatbot, debounced sustainability quest
```

**GenAI Dual-Mode:**
- **Offline Simulator (default)**: Scenario-aware responses, zero configuration.
- **Live Gemini 1.5 Flash**: Paste your API key in the UI header for real-time AI.

---

## 🔒 Security

- **Content Security Policy** meta tag: `default-src 'self'`, restricts all external resource loading.
- **No hardcoded secrets**: API keys stored only in `sessionStorage` (cleared on tab close).
- **XSS prevention**: All user input inserted via `textContent` / `createTextNode` — never `innerHTML`.
- **Key validation regex**: `^AIzaSy[A-Za-z0-9_-]{33}$` — rejects partial or malformed keys.

---

## ⚡ Efficiency

- `structuredClone()` instead of `JSON.parse(JSON.stringify(...))` for state deep-copy.
- DOM elements cached at module scope in `_getDOM()` — no repeated `getElementById` calls.
- Canvas chart uses `requestAnimationFrame` and skips pixel-buffer resize when dimensions are unchanged.
- Task list and badge container use `DocumentFragment` + `replaceChildren()` — single DOM mutation per update.
- Sustainability display debounced at 50ms to batch rapid checkbox events.
- Incident list capped at 20 items to prevent unbounded DOM growth.

---

## 🧪 Testing — 27 Tests, 5 Suites

```bash
node test-arena.js
```

| Suite | Tests |
|---|---|
| 1. Data Schema Integrity | 8 |
| 2. AI Engine & Fallback Logic | 6 |
| 3. Multilingual Fan Chatbot | 4 |
| 4. Security & Input Validation | 5 |
| 5. Business Logic & Edge Cases | 4 |

---

## 🚀 Running Locally

```bash
git clone https://github.com/Xsayushn/hack2skillchalange4.git
cd hack2skillchalange4
npx serve .
```

Open `http://localhost:3000`. No install step required.

---

## 📌 Assumptions

1. **Offline-first**: Stadium Wi-Fi is unreliable at capacity. The offline simulator ensures full functionality without a network connection.
2. **Stadium model**: 4 quadrants (North/East/South/West) represent standard grandstands and VIP areas in a clear, navigable layout.
3. **Language coverage**: English, Spanish, and French cover the primary languages of FIFA 2026 host cities across the USA, Canada, and Mexico.
4. **Data layer**: IoT sensor data is mocked via the scenario simulator; the architecture is designed so real data streams can replace `data.js` with a simple adapter substitution.