# ArenaFlow: Smart Stadium Operations & Fan Companion — FIFA World Cup 2026

ArenaFlow is a GenAI-enabled dual-interface platform designed to optimize stadium operations, streamline crowd management, and elevate the spectator experience during the **FIFA World Cup 2026**.

This repository is the submission for **PromptWars Virtual [Challenge 4]: Smart Stadiums & Tournament Operations**.

---

## 🎯 Challenge Vertical & Persona

| Item | Detail |
|---|---|
| **Vertical** | Challenge 4 – Smart Stadiums & Tournament Operations |
| **Primary Users** | Stadium Operations Staff, Security, Medical, Volunteer Coordinators |
| **Secondary Users** | Match Spectators / Fans (all languages & accessibility needs) |
| **Core Goal** | Deploy Generative AI to solve real FIFA 2026 operational challenges: crowd flow, incident response, fan navigation, multilingual assistance, and sustainability. |

---

## 🗺️ Problem Statement Alignment

The challenge asks for a smart, dynamic assistant that demonstrates **logical decision-making based on user context** and **practical, real-world usability**. ArenaFlow addresses every core requirement:

| Challenge Requirement | ArenaFlow Solution |
|---|---|
| **Real-time crowd management** | Live SVG heatmap with 4-scenario telemetry simulator. AI dispatches crowd redistribution orders to volunteers automatically. |
| **Fan navigation** | Queue-aware smart routing that compares wait times across all 4 stands and directs fans to the fastest gate/restroom/concession. |
| **Emergency & incident response** | Incident Command Console generates AI protocols for Medical, Security, Maintenance, and Crowd events — including access routes and volunteer positioning. |
| **Multilingual support** | Full EN/ES/FR chatbot with context-aware responses (ticket zone, current scenario, language-appropriate vocabulary). |
| **Sustainability & green operations** | Gamified Green Quest (recycling, eco-transit, sustainable dining) with live badge unlocks and real-time CO₂ offset stats. |
| **Accessibility for all fans** | High-contrast mode, font scaling, TTS voice assist, ARIA live regions, keyboard-navigable SVG, and color-blind text indicators. |
| **Transportation coordination** | Post-match transit dispatch auto-activates electric shuttle routes and updates signage flow in the exit scenario. |
| **Logical AI decision-making** | AI reads live telemetry (occupancy, queues, power load, transit delay) to issue context-relevant dispatches for each scenario. |

---

## ✨ Feature Breakdown

### 1. 🏟️ Operations Command Center (Staff Dashboard)
- **Interactive SVG Crowding Heatmap**: 4-quadrant stadium map updates in real-time. Color AND text-coded density indicators (🟢 LOW / 🟡 MED / 🔴 HIGH) for color-blind accessibility. Sector click reveals full telemetry details.
- **Match-Day Scenario Simulator**: 4 event presets — *Gates Open, Halftime Rush, Weather Delay, Post-Match Outflow* — each with distinct crowd dynamics and AI advice.
- **GenAI Operational Dispatch**: Gemini-powered advisor writes authoritative, context-specific crowd management orders for stadium volunteers in under 60 words.
- **Incident Command Console**: Log Medical / Security / Maintenance / Crowd incidents. AI generates immediate response protocols with access routes and volunteer positioning. Incidents are capped and resolvable.
- **Live Telemetry Chips**: Gate scan inflow, power load, water usage, and transit wait times update with every scenario change.
- **Wait-Time Canvas Chart**: requestAnimationFrame-scheduled bar chart comparing concession and restroom wait times across all stands.

### 2. 📱 Fan Companion Portal (Mobile-Responsive)
- **Queue-Aware Smart Routing**: AI compares wait times across adjacent stands to route fans to the fastest restroom, food stall, entry gate, or exit — showing exact time savings.
- **Multilingual GenAI Chatbot**: Instant, context-aware replies in **English 🇺🇸, Spanish 🇲🇽, French 🇫🇷**. Adapts answers to the fan's specific ticket stand location and the current match-day scenario.
- **Gamified Sustainability Quest**: 4 eco-actions (smart recycling, electric shuttle, compostable food, eco pledge) award points and unlock badges. Stadium CO₂ offset telemetry updates live.

### 3. ♿ Accessibility-First Design
| Feature | Implementation |
|---|---|
| High Contrast Mode | Full CSS variable override + auto-detects OS `prefers-contrast: more` |
| Font Scaling | `--font-scale` CSS variable, 0.8× to 1.4× |
| Voice Assist (TTS) | Web Speech API reads AI dispatches, routes, and chatbot replies |
| ARIA Live Region | `aria-live="polite"` announcer for all dynamic state changes |
| Keyboard Navigation | All SVG sectors accept Enter/Space key events |
| Reduced Motion | `prefers-reduced-motion` media query disables all animations |
| Color-Blind Labels | Text status labels alongside color indicators in SVG and legend |

---

## 🛠️ Architecture & Technology Stack

ArenaFlow is a **zero-dependency, ES-module Single-Page Application**:

```
arenaflow/
├── index.html              # Semantic HTML5, CSP meta, ARIA roles
├── style.css               # CSS design token system, glassmorphism, responsive
├── data.js                 # Pure data layer — all mock telemetry & FAQs
├── ai.js                   # Gemini API integration + high-fidelity offline simulator
├── app.js                  # Thin orchestrator — wires modules, no business logic
├── test-arena.js           # Async-aware Node.js test suite (23 tests, 4 suites)
└── modules/
    ├── state.js            # Centralized state (structuredClone)
    ├── sanitize.js         # XSS-safe DOM construction helpers
    ├── accessibility.js    # Font scale, TTS, ARIA announce, OS preference detection
    ├── chart.js            # requestAnimationFrame-scheduled Canvas chart
    ├── map.js              # SVG sector selection + aria-label + color-blind labels
    ├── incident.js         # Incident command: validation, DOM-safe build, cap
    └── fan.js              # Routing, chatbot, debounced sustainability quest
```

**Why no build step?** The submission rules require < 10 MB. ArenaFlow ships at **~138 KB** with zero npm dependencies, instant startup, and no Webpack/Vite overhead.

**GenAI Integration**: Dual-mode engine:
- **Offline Simulator (default)**: High-fidelity scenario-aware responses — zero configuration.
- **Live Gemini 1.5 Flash API**: Paste any Gemini API key to activate real-time generative dispatches, incident protocols, and chatbot replies.

---

## 🔒 Security

- **Content Security Policy** (`default-src 'self'`): Blocks all external script injection.
- **Zero hardcoded secrets**: API keys live only in `sessionStorage` (cleared on tab close).
- **XSS prevention**: All user-supplied input inserted via `textContent` / `createTextNode` — never `innerHTML`.
- **Validated API key format**: Regex `^AIzaSy[A-Za-z0-9_-]{33}$` rejects malformed keys before storage.

---

## ⚡ Efficiency

- `structuredClone()` replaces slow `JSON.parse(JSON.stringify(...))` for state cloning.
- Canvas chart uses `requestAnimationFrame` and only resizes pixel buffer when dimensions change.
- Sustainability quest display updates are debounced at 50 ms to batch rapid checkbox events.
- Incident list is capped at 20 items to prevent unbounded DOM growth.

---

## 🧪 Testing (23 Tests — 4 Suites)

```bash
node test-arena.js
```

| Suite | Tests | Coverage |
|---|---|---|
| Data Schema Integrity | 8 | Quadrants, scenarios, quest tasks, FAQ structure |
| AI Engine & Fallback Logic | 6 | Dispatch text, medical/security/maintenance/unknown incidents |
| Multilingual Fan Chatbot | 4 | EN/ES/FR responses, unknown language fallback |
| Security & Input Validation | 5 | Valid key, short key, oversized key, empty/null, clear key |

**Critical fix from v1**: The async test runner now properly `await`s all test functions, preventing silent swallowing of async assertion failures.

---

## 🚀 How to Run

```bash
git clone https://github.com/Xsayushn/hack2skillchalange4.git
cd hack2skillchalange4
npx serve .
```
Open `http://localhost:3000` in your browser.

**Optional — Live Gemini API:**
1. Click the **🔑 API Key** button in the header.
2. Paste your Gemini API key (`AIzaSy...`).
3. Click **Save Key** — the app switches from simulated to live AI mode.

---

## 📌 Design Assumptions

1. **Offline-first**: Stadium Wi-Fi is unreliable at capacity. The default offline simulator ensures core functionality works without network connectivity.
2. **Stadium model**: Azteca Smart Arena is modelled as 4 quadrants (North/East/South/West) for a clear, navigable dashboard layout.
3. **Language coverage**: English, Spanish, and French cover the primary language demographics of FIFA 2026 host cities across USA, Canada, and Mexico.
4. **Hackathon prototype**: IoT sensor data is mocked via the scenario simulator; the architecture is designed to accept real data streams with a simple data adapter substitution in `data.js`.