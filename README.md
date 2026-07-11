# ArenaFlow: Smart Stadium Operations & Fan Companion

ArenaFlow is a GenAI-enabled command center and fan companion application designed to optimize stadium operations, streamline crowd management, and elevate the spectator experience during the **FIFA World Cup 2026**. 

This repository houses the submission for **PromptWars Virtual [Challenge 4]: Smart Stadiums & Tournament Operations**.

---

## 🎯 Chosen Vertical & Persona

- **Vertical**: Challenge 4 – Smart Stadiums & Tournament Operations
- **Target Audience**: Stadium Operations Staff, Security Personnel, Volunteers, and Match Spectators (Fans).
- **Core Goal**: Leverage Generative AI to manage crowding, resolve stadium incidents, assist fans with navigation, and incentivize sustainable behaviors like recycling and public transit.

---

## ✨ Core Features

### 1. Operations Command Center (Desktop Dashboard)
- **Live SVG Crowding Map**: An interactive vector map of the stadium quadrants (North, East, South, West) that updates in real-time based on active scenarios. Green (low wait times), Yellow (medium wait times), and Red (high wait times). Hovering or clicking a quadrant pulls up detailed metrics (occupancy, wait times, accessibility features, and volunteer staff allocation).
- **Match-Day Scenario Simulator**: Simulates shifts in crowd flow with pre-defined scenarios:
  - *Gates Open*: High turnstile entrance queues.
  - *Halftime Rush*: Surge in restrooms and food concessions wait times.
  - *Weather Delay*: Shelter-in-concourse overcrowding.
  - *Post-Match Outflow*: High gate egress and transit hub congestion.
- **GenAI Operational Dispatch**: A Generative AI advisor that drafts real-time commands and instructions for volunteers (e.g., rerouting crowds from congested Gates to clear ones).
- **Incident Command Console**: A console to log match-day incidents (Medical, Security, Facilities, Maintenance). GenAI generates immediate response protocols, priority transit routes, and evacuation/volunteer guidelines.
- **Live Telemetry & Analytics**: Displays energy usage, water consumption, transit wait times, and live Canvas-based charts showing queue wait times across all stands.

### 2. Fan Companion Portal (Mobile-Responsive Mockup)
- **Queue-Aware Smart Routing**: Dynamically directs fans to the fastest restrooms, concession stalls, or exits by comparing queue wait times between stands. (e.g., *"North Stand concessions wait is 18m. Walk 3m to East Stand concessions with <5m wait. Saves 10 minutes total."*).
- **Multilingual GenAI Chatbot**: Instant, localized helper assistant that answers fan queries in **English 🇺🇸, Spanish 🇲🇽, and French 🇫🇷**. Supports context-aware ticketing assistance (recommends optimal entry gate based on seat location).
- **Gamified Green Quest**: A list of sustainability quests (Smart Recycling, Public Transit, Sustainable Dining, Eco Pledges). Checkboxes add points and dynamically unlock badges (🥉 Rookie, 🥈 Champion, 🥇 Hero) while updating stadium-wide offset analytics.

### 3. Accessibility First Design
- **High Contrast Toggle**: Pure black backgrounds and high-contrast yellow/white borders meeting AAA standards.
- **Font Scaling (A+ / A- / Reset)**: Dynamically scales viewport text size for visually impaired patrons.
- **Voice Assist (Text-to-Speech)**: Uses the browser's native speech synthesis engine to read aloud AI chatbot answers, navigation routes, and incident protocols.

---

## 🛠️ Architecture & Technology Stack

To ensure reliability, speed, and strict compliance with submission requirements, we built ArenaFlow as a **Single-Page Application (SPA)** using:

1. **HTML5**: Semantic tags (`<header>`, `<main>`, `<section>`, `<aside>`) and ARIA roles for accessibility.
2. **Vanilla CSS**: Custom CSS variables, responsive grids/flexbox, and glassmorphic designs with no Tailwind dependencies.
3. **Vanilla JavaScript**: State-driven data rendering, responsive canvas drawing, and prompt constructors.
4. **Google Gemini 1.5 Flash API**: Dual-mode engine supporting:
   - **Simulated Mode (Default)**: A high-fidelity offline prompt-result model mapping that works immediately out-of-the-box with zero configuration.
   - **Live Gemini API Mode**: Input a Gemini API key into the UI header, and the app connects directly to Google's live endpoints to generate dynamic operational dispatches, incident solutions, and fan chat replies.

**Footprint Advantage**: Less than **50 KB** total size (well within the 10 MB limitation) and **zero npm dependencies**, eliminating any build-tool incompatibilities.

---

## 🚀 How to Run the Project

Since ArenaFlow has zero dependencies, you can launch it instantly:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Xsayushn/hack2skillchalange4.git
   cd hack2skillchalange4
   ```
2. **Open in Browser**:
   Double-click the `index.html` file or run a simple local server:
   ```bash
   npx serve .
   ```
3. **Use the Gemini Live API (Optional)**:
   - Open the app.
   - Click the **API Key** button in the header.
   - Paste your Gemini API Key (starts with `AIzaSy...`).
   - Click **Save Key**. The app will now communicate directly with Google's live model.

---

## 🧪 Verification & Testing

ArenaFlow comes with an automated Node.js test script to verify data structures and AI simulation engines:

Run the test suite:
```bash
node test-arena.js
```

### Test Coverage:
- **Data Schema Integrity**: Verifies quadrant services, capacity ranges, and scenario telemetry schemas.
- **AI Operational Dispatch**: Verifies dispatch alerts match telemetry metrics.
- **Incident Response**: Checks incident console protocols.
- **Multilingual Support**: Asserts English, Spanish, and French language outputs match the keyword FAQ triggers.

---

## 📝 Evaluation Compliance Focus

- **Code Quality**: Clear separation of concerns (`data.js` for data, `ai.js` for generative interfaces, `app.js` for UI interactions, and `style.css` for design tokens).
- **Security**: No hardcoded API keys. User API keys are stored solely in client-side `sessionStorage` and never sent to external servers other than directly to the Google Generative Language API.
- **Efficiency**: Very low memory footprint, zero dependencies, responsive Canvas rendering.
- **Accessibility**: ARIA-labeled buttons, keyboard-navigable SVG paths, adjustable sizing, high contrast, and screen-reading capabilities.

---

## 📌 Assumptions Made

1. **Connectivity**: We assume that internet connectivity inside a packed stadium can sometimes be spotty. Thus, the app defaults to a highly functional, robust Offline Simulator so fans and staff can still use core navigation, FAQ lookups, and routing options offline.
2. **Stadium Model**: The Azteca Smart Arena is modelled as 4 main quadrants (North, East, South, West) representing standard grandstands and VIP areas to present a readable dashboard layout.
3. **Language**: We assume fans at the World Cup 2026 will primarily communicate in English, Spanish, and French, which we supported fully in the fan assistant chatbot.