// ArenaFlow Main Application Logic

document.addEventListener("DOMContentLoaded", () => {
  // --- STATE ---
  let appState = {
    currentMode: "ops", // ops | fan
    currentScenario: "gates_open",
    arenaData: JSON.parse(JSON.stringify(INITIAL_ARENA_DATA)), // Clone data
    selectedSector: "north",
    incidents: [],
    fan: {
      language: "en",
      ticketQuadrant: "north",
      points: 0,
      completedTasks: [],
      chatHistory: []
    },
    accessibility: {
      fontScale: 1.0,
      highContrast: false,
      voiceAssist: false
    }
  };

  // --- SELECTORS & CACHING DOM ---
  // Headers and global buttons
  const bodyEl = document.getElementById("app-body");
  const btnModeOps = document.getElementById("btn-mode-ops");
  const btnModeFan = document.getElementById("btn-mode-fan");
  const viewOps = document.getElementById("view-ops");
  const viewFan = document.getElementById("view-fan");
  
  // Accessibility Dropdown Elements
  const accessibilityTrigger = document.getElementById("accessibility-trigger");
  const accessibilityDropdown = document.getElementById("accessibility-dropdown");
  const btnFontDec = document.getElementById("font-dec");
  const btnFontReset = document.getElementById("font-reset");
  const btnFontInc = document.getElementById("font-inc");
  const btnHighContrast = document.getElementById("high-contrast-toggle");
  const btnVoiceAssist = document.getElementById("voice-assist-toggle");
  
  // API Key config elements
  const btnApiTrigger = document.getElementById("api-trigger");
  const apiConfigSection = document.getElementById("api-config-section");
  const btnCloseApi = document.getElementById("btn-close-api");
  const inputApiKey = document.getElementById("gemini-api-key");
  const btnSaveApi = document.getElementById("btn-save-api");
  const btnClearApi = document.getElementById("btn-clear-api");
  const apiStatusText = document.getElementById("api-status-text");

  // Ops View elements
  const scenarioDescription = document.getElementById("scenario-description");
  const telGateFlow = document.getElementById("tel-gate-flow");
  const telPower = document.getElementById("tel-power");
  const telWater = document.getElementById("tel-water");
  const telTransit = document.getElementById("tel-transit");
  const aiDispatchContent = document.getElementById("ai-dispatch-content");
  const aiModeIndicator = document.getElementById("ai-mode-indicator");
  
  // SVG Sector paths
  const sectors = {
    north: document.getElementById("sector-north"),
    east: document.getElementById("sector-east"),
    south: document.getElementById("sector-south"),
    west: document.getElementById("sector-west")
  };
  
  // Sector Details DOM
  const detailsStandName = document.getElementById("details-stand-name");
  const dOccupancy = document.getElementById("d-occupancy");
  const dConcessions = document.getElementById("d-concessions");
  const dRestrooms = document.getElementById("d-restrooms");
  const dGates = document.getElementById("d-gates");
  const dServicesList = document.getElementById("d-services-list");
  const dAccessibilityList = document.getElementById("d-accessibility-list");

  // Incident Console elements
  const incidentForm = document.getElementById("incident-form");
  const incidentTypeSelect = document.getElementById("incident-type");
  const incidentQuadSelect = document.getElementById("incident-quadrant");
  const incidentDescText = document.getElementById("incident-description");
  const incidentList = document.getElementById("incident-list");
  const emptyIncidentMsg = document.getElementById("empty-incident-msg");
  const btnSubmitIncident = document.getElementById("btn-submit-incident");

  // Fan View elements
  const navDestination = document.getElementById("nav-destination");
  const btnGetRoute = document.getElementById("btn-get-route");
  const navigationResult = document.getElementById("navigation-result");
  const fanLangSelect = document.getElementById("fan-lang-select");
  const chatMessagesBox = document.getElementById("chat-messages-box");
  const quickSuggestionsBox = document.getElementById("quick-suggestions-box");
  const fanChatForm = document.getElementById("fan-chat-form");
  const fanChatInput = document.getElementById("fan-chat-input");
  
  // Fan Sustainability Quest Elements
  const questPointsDisplay = document.getElementById("quest-points-display");
  const questProgress = document.getElementById("quest-progress");
  const questTasksList = document.getElementById("quest-tasks-list");
  const badgesContainer = document.getElementById("badges-container");

  // Canvas context
  const waitTimesCanvas = document.getElementById("wait-times-chart");
  const chartCtx = waitTimesCanvas.getContext("2d");

  // --- INITIALIZATION ---
  function init() {
    setupEventListeners();
    updateApiStatusUI();
    
    // Set initial active quadrant styling
    selectQuadrant(appState.selectedSector);
    
    // Trigger initial scenario load
    triggerScenario(appState.currentScenario);
    
    // Draw initial chart
    renderWaitTimesChart();
    
    // Build Fan Sustainability Tasks
    renderSustainabilityTasks();
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Mode Switching
    btnModeOps.addEventListener("click", () => switchMode("ops"));
    btnModeFan.addEventListener("click", () => switchMode("fan"));

    // Accessibility Dropdown
    accessibilityTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const isExpanded = accessibilityTrigger.getAttribute("aria-expanded") === "true";
      accessibilityTrigger.setAttribute("aria-expanded", !isExpanded);
      accessibilityDropdown.classList.toggle("show");
    });

    document.addEventListener("click", (e) => {
      if (!accessibilityDropdown.contains(e.target) && e.target !== accessibilityTrigger) {
        accessibilityTrigger.setAttribute("aria-expanded", "false");
        accessibilityDropdown.classList.remove("show");
      }
    });

    // Font scaling
    btnFontDec.addEventListener("click", () => adjustFontScale(-0.1));
    btnFontInc.addEventListener("click", () => adjustFontScale(0.1));
    btnFontReset.addEventListener("click", () => adjustFontScale(0, true));

    // High Contrast toggle
    btnHighContrast.addEventListener("click", () => {
      appState.accessibility.highContrast = !appState.accessibility.highContrast;
      btnHighContrast.setAttribute("aria-pressed", appState.accessibility.highContrast);
      if (appState.accessibility.highContrast) {
        bodyEl.classList.add("high-contrast");
        btnHighContrast.textContent = "Toggle OFF";
      } else {
        bodyEl.classList.remove("high-contrast");
        btnHighContrast.textContent = "Toggle ON";
      }
    });

    // Voice Assist toggle
    btnVoiceAssist.addEventListener("click", () => {
      appState.accessibility.voiceAssist = !appState.accessibility.voiceAssist;
      btnVoiceAssist.setAttribute("aria-pressed", appState.accessibility.voiceAssist);
      btnVoiceAssist.textContent = appState.accessibility.voiceAssist ? "Toggle OFF" : "Toggle ON";
      if (appState.accessibility.voiceAssist && 'speechSynthesis' in window) {
        speakText("Voice assistance enabled.");
      }
    });

    // API Configurations
    btnApiTrigger.addEventListener("click", () => {
      const isCollapsed = apiConfigSection.classList.contains("collapsed");
      if (isCollapsed) {
        apiConfigSection.classList.remove("collapsed");
        apiConfigSection.setAttribute("aria-hidden", "false");
      } else {
        apiConfigSection.classList.add("collapsed");
        apiConfigSection.setAttribute("aria-hidden", "true");
      }
    });

    btnCloseApi.addEventListener("click", () => {
      apiConfigSection.classList.add("collapsed");
      apiConfigSection.setAttribute("aria-hidden", "true");
    });

    btnSaveApi.addEventListener("click", () => {
      const saved = ArenaAI.setApiKey(inputApiKey.value);
      if (saved) {
        updateApiStatusUI();
        triggerScenario(appState.currentScenario); // Refresh active AI dispatches
        alert("Gemini API Key saved successfully! The app will now fetch live generation dispatches.");
        apiConfigSection.classList.add("collapsed");
      } else {
        alert("Invalid API Key format. It should start with 'AIzaSy'.");
      }
    });

    btnClearApi.addEventListener("click", () => {
      ArenaAI.clearApiKey();
      inputApiKey.value = "";
      updateApiStatusUI();
      triggerScenario(appState.currentScenario); // Refresh
      alert("API Key cleared. Reverted back to high-fidelity simulated mode.");
    });

    // Scenario Selectors
    document.querySelectorAll(".scenario-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".scenario-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        
        const scenarioId = btn.getAttribute("data-scenario");
        triggerScenario(scenarioId);
      });
    });

    // SVG Map Quadrant selection
    Object.keys(sectors).forEach(key => {
      sectors[key].addEventListener("click", () => selectQuadrant(key));
      sectors[key].addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectQuadrant(key);
        }
      });
    });

    // Incident Form submission
    incidentForm.addEventListener("click", (e) => {
      if (e.target.id === "btn-submit-incident") {
        // Prevent default form behavior if click triggered
        e.preventDefault();
        submitIncident();
      }
    });
    incidentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitIncident();
    });

    // Fan Navigation request
    btnGetRoute.addEventListener("click", calculateFanRoute);

    // Fan Chatbot Form
    fanChatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitFanMessage();
    });

    // Fan Chat Quick Suggestions
    document.querySelectorAll(".quick-suggest-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        fanChatInput.value = btn.textContent;
        submitFanMessage();
      });
    });

    // Fan Language Selector
    fanLangSelect.addEventListener("change", (e) => {
      appState.fan.language = e.target.value;
      
      // Update welcome message based on selected language
      const langGreetings = {
        en: "Hello! I am your ArenaFlow Assistant. How can I help you navigate the stadium, access facilities, or participate in our sustainability challenges today?",
        es: "¡Hola! Soy tu asistente de ArenaFlow. ¿Cómo puedo ayudarte a navegar por el estadio, acceder a los servicios o participar en el Reto Verde hoy?",
        fr: "Bonjour! Je suis votre assistant ArenaFlow. Comment puis-je vous aider à naviguer dans le stade, à accéder aux services ou à participer au Défi Vert aujourd'hui?"
      };
      
      const welcomeMsg = langGreetings[appState.fan.language] || langGreetings.en;
      document.getElementById("chat-welcome-msg").textContent = welcomeMsg;
      if (appState.accessibility.voiceAssist) {
        speakText(welcomeMsg);
      }
    });
  }

  // --- ACTIONS ---

  // Switch display mode: Command Center vs Fan Companion
  function switchMode(mode) {
    if (mode === appState.currentMode) return;
    
    appState.currentMode = mode;
    
    if (mode === "ops") {
      btnModeOps.classList.add("active");
      btnModeOps.setAttribute("aria-pressed", "true");
      btnModeFan.classList.remove("active");
      btnModeFan.setAttribute("aria-pressed", "false");
      
      viewOps.classList.add("active-view");
      viewFan.classList.remove("active-view");
      
      // Redraw chart when dashboard is visible
      setTimeout(renderWaitTimesChart, 100);
    } else {
      btnModeFan.classList.add("active");
      btnModeFan.setAttribute("aria-pressed", "true");
      btnModeOps.classList.remove("active");
      btnModeOps.setAttribute("aria-pressed", "false");
      
      viewFan.classList.add("active-view");
      viewOps.classList.remove("active-view");
      
      // Update Fan ticket details based on currently selected quadrant
      updateFanTicketUI();
    }
  }

  // Adjust app font sizing
  function adjustFontScale(delta, reset = false) {
    if (reset) {
      appState.accessibility.fontScale = 1.0;
    } else {
      appState.accessibility.fontScale = Math.min(Math.max(appState.accessibility.fontScale + delta, 0.8), 1.4);
    }
    document.documentElement.style.setProperty("--font-scale", appState.accessibility.fontScale);
    
    // Redraw chart to align with text sizes
    renderWaitTimesChart();
  }

  // Speech helper
  function speakText(text) {
    if ('speechSynthesis' in window) {
      // Stop ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Attempt to match voice language based on fan config
      const langCodes = { en: 'en-US', es: 'es-MX', fr: 'fr-FR' };
      utterance.lang = langCodes[appState.fan.language] || 'en-US';
      
      window.speechSynthesis.speak(utterance);
    }
  }

  // Update API key status label
  function updateApiStatusUI() {
    const key = ArenaAI.getApiKey();
    if (key) {
      inputApiKey.value = key;
      apiStatusText.textContent = "Status: 🟢 Connected to live Gemini API. Dynamic responses active.";
      apiStatusText.style.color = "var(--color-success)";
      aiModeIndicator.textContent = "Mode: Gemini Live";
      aiModeIndicator.style.color = "var(--color-accent-sec)";
    } else {
      inputApiKey.value = "";
      apiStatusText.textContent = "Status: 📴 Running offline simulation mode.";
      apiStatusText.style.color = "var(--text-secondary)";
      aiModeIndicator.textContent = "Mode: Simulated";
      aiModeIndicator.style.color = "var(--text-secondary)";
    }
  }

  // Select stadium sector/quadrant
  function selectQuadrant(sectorKey) {
    appState.selectedSector = sectorKey;
    appState.fan.ticketQuadrant = sectorKey; // sync seat view
    
    // Remove selected state from SVG sectors
    Object.keys(sectors).forEach(k => {
      sectors[k].classList.remove("selected");
      sectors[k].style.strokeWidth = "6";
    });
    
    // Apply style
    if (sectors[sectorKey]) {
      sectors[sectorKey].classList.add("selected");
      sectors[sectorKey].style.strokeWidth = "8";
      sectors[sectorKey].focus();
    }

    // Update details card
    updateSectorDetailsCard(sectorKey);
  }

  // Populate Sector Details Card
  function updateSectorDetailsCard(sectorKey) {
    const quadrant = appState.arenaData.quadrants[sectorKey];
    if (!quadrant) return;

    detailsStandName.textContent = quadrant.name;
    
    const percentage = Math.round((quadrant.occupancy / quadrant.capacity) * 100);
    dOccupancy.textContent = `${percentage}% (${quadrant.occupancy.toLocaleString()} / ${quadrant.capacity.toLocaleString()})`;
    
    // Queue wait displays
    dConcessions.textContent = `${quadrant.concessionsQueue} mins`;
    dRestrooms.textContent = `${quadrant.restroomsQueue} mins`;
    dGates.textContent = `${quadrant.gateQueue} mins`;

    // Reset and build list values
    dServicesList.innerHTML = "";
    quadrant.services.forEach(serv => {
      const li = document.createElement("li");
      li.textContent = serv;
      dServicesList.appendChild(li);
    });

    dAccessibilityList.innerHTML = "";
    quadrant.accessibilityFeatures.forEach(acc => {
      const li = document.createElement("li");
      li.textContent = acc;
      dAccessibilityList.appendChild(li);
    });

    // Color code queue wait status depending on intensity
    updateStatusClasses(dConcessions, quadrant.concessionsQueue);
    updateStatusClasses(dRestrooms, quadrant.restroomsQueue);
    updateStatusClasses(dGates, quadrant.gateQueue);
  }

  function updateStatusClasses(element, minutes) {
    element.classList.remove("status-low", "status-medium", "status-high");
    if (minutes <= 5) {
      element.style.color = "var(--color-success)";
    } else if (minutes <= 12) {
      element.style.color = "var(--color-warning)";
    } else {
      element.style.color = "var(--color-danger)";
    }
  }

  // Trigger telemetry changes and AI dispatches when a scenario is selected
  async function triggerScenario(scenarioId) {
    appState.currentScenario = scenarioId;
    const scenario = appState.arenaData.scenarios[scenarioId];
    if (!scenario) return;

    // Update simulation summary
    scenarioDescription.textContent = scenario.description;
    
    // Update live metrics indicators
    telGateFlow.textContent = scenario.telemetry.gateFlowRate;
    telPower.textContent = scenario.telemetry.powerUsage;
    telWater.textContent = scenario.telemetry.waterUsage;
    telTransit.textContent = scenario.telemetry.transitWaitTime;

    // Apply multiplier rates to quadrants
    Object.keys(appState.arenaData.quadrants).forEach(qKey => {
      const quadrant = appState.arenaData.quadrants[qKey];
      
      // Calculate specific values
      quadrant.occupancy = Math.round(quadrant.capacity * scenario.occupancyRates[qKey]);
      quadrant.concessionsQueue = scenario.queues.concessions[qKey];
      quadrant.restroomsQueue = scenario.queues.restrooms[qKey];
      quadrant.gateQueue = scenario.queues.gates[qKey];

      // Update status tag
      const maxQueue = Math.max(quadrant.concessionsQueue, quadrant.restroomsQueue, quadrant.gateQueue);
      if (maxQueue <= 5) {
        quadrant.status = "low";
      } else if (maxQueue <= 12) {
        quadrant.status = "medium";
      } else {
        quadrant.status = "high";
      }

      // Update SVG path color class
      const path = sectors[qKey];
      if (path) {
        path.classList.remove("status-low", "status-medium", "status-high");
        path.classList.add(`status-${quadrant.status}`);
      }
    });

    // Refresh details panel for currently selected Stand
    updateSectorDetailsCard(appState.selectedSector);
    
    // Redraw wait time canvas
    renderWaitTimesChart();

    // Call GenAI operational Advisor
    aiDispatchContent.innerHTML = `<span class="chat-typing-indicator">GenAI Advisor is drafting dispatch instructions...</span>`;
    
    try {
      const advice = await ArenaAI.getOperationalDispatch(
        scenario,
        scenario.telemetry,
        appState.arenaData.quadrants
      );
      aiDispatchContent.textContent = advice;
    } catch (e) {
      aiDispatchContent.textContent = "AI Analysis unavailable. Running diagnostics.";
    }
  }

  // Draw pure HTML5 Canvas Chart showing concession and restroom waits
  function renderWaitTimesChart() {
    const width = waitTimesCanvas.clientWidth;
    const height = waitTimesCanvas.clientHeight;
    
    // Adjust size for High-DPI support
    const dpr = window.devicePixelRatio || 1;
    waitTimesCanvas.width = width * dpr;
    waitTimesCanvas.height = height * dpr;
    chartCtx.scale(dpr, dpr);

    const quadrants = appState.arenaData.quadrants;
    const keys = Object.keys(quadrants);
    
    // Chart geometry
    const paddingLeft = 40;
    const paddingRight = 10;
    const paddingTop = 15;
    const paddingBottom = 25;
    const chartW = width - paddingLeft - paddingRight;
    const chartH = height - paddingTop - paddingBottom;

    // Draw chart background grid
    chartCtx.clearRect(0, 0, width, height);
    chartCtx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    chartCtx.lineWidth = 1;
    
    // Let's assume maximum wait is 30 mins
    const maxVal = 25;
    
    // Y-axis grid
    for (let i = 0; i <= 5; i++) {
      const yVal = maxVal * (i / 5);
      const yPos = paddingTop + chartH - (chartH * (i / 5));
      
      chartCtx.beginPath();
      chartCtx.moveTo(paddingLeft, yPos);
      chartCtx.lineTo(paddingLeft + chartW, yPos);
      chartCtx.stroke();
      
      // Label
      chartCtx.fillStyle = "rgba(255, 255, 255, 0.4)";
      chartCtx.font = "9px 'Inter'";
      chartCtx.textAlign = "right";
      chartCtx.fillText(`${yVal}m`, paddingLeft - 8, yPos + 3);
    }

    // Render bars for each Stand
    const barWidth = 14;
    const groupGap = 20;
    const numGroups = keys.length;
    const availableWidth = chartW - (numGroups * groupGap);
    const stepX = (chartW) / numGroups;

    keys.forEach((key, index) => {
      const q = quadrants[key];
      const startX = paddingLeft + (index * stepX) + 10;
      
      // 1. Concessions Bar (Electric Cyan)
      const concH = (q.concessionsQueue / maxVal) * chartH;
      const concY = paddingTop + chartH - concH;
      chartCtx.fillStyle = "hsl(188, 100%, 50%)"; // Cyan
      chartCtx.fillRect(startX, concY, barWidth, concH);

      // 2. Restrooms Bar (Vibrant Lime)
      const restH = (q.restroomsQueue / maxVal) * chartH;
      const restY = paddingTop + chartH - restH;
      chartCtx.fillStyle = "hsl(84, 100%, 54%)"; // Lime
      chartCtx.fillRect(startX + barWidth + 3, restY, barWidth, restH);

      // X-axis label
      chartCtx.fillStyle = "rgba(255, 255, 255, 0.7)";
      chartCtx.font = "9px 'Outfit'";
      chartCtx.textAlign = "center";
      const standLabel = key.toUpperCase();
      chartCtx.fillText(standLabel, startX + barWidth + 1, paddingTop + chartH + 14);
    });

    // Draw Y-axis line
    chartCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    chartCtx.beginPath();
    chartCtx.moveTo(paddingLeft, paddingTop);
    chartCtx.lineTo(paddingLeft, paddingTop + chartH);
    chartCtx.lineTo(paddingLeft + chartW, paddingTop + chartH);
    chartCtx.stroke();

    // Chart Legend
    chartCtx.fillStyle = "hsl(188, 100%, 50%)";
    chartCtx.fillRect(paddingLeft + 15, paddingTop + chartH + 20, 6, 6);
    chartCtx.fillStyle = "rgba(255,255,255,0.6)";
    chartCtx.font = "8px 'Inter'";
    chartCtx.textAlign = "left";
    chartCtx.fillText("Concessions", paddingLeft + 25, paddingTop + chartH + 25);

    chartCtx.fillStyle = "hsl(84, 100%, 54%)";
    chartCtx.fillRect(paddingLeft + 95, paddingTop + chartH + 20, 6, 6);
    chartCtx.fillStyle = "rgba(255,255,255,0.6)";
    chartCtx.fillText("Restrooms", paddingLeft + 105, paddingTop + chartH + 25);
  }

  // Submit operations incidents
  async function submitIncident() {
    const type = incidentTypeSelect.value;
    const sectorKey = incidentQuadSelect.value;
    const description = incidentDescText.value.trim();

    if (!description) return;

    // Prevent double submits
    btnSubmitIncident.disabled = true;
    
    // Add active status to Incident List
    const incId = `inc-${Date.now()}`;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const incItem = document.createElement("div");
    incItem.className = "incident-item";
    incItem.id = incId;
    
    const displayStandName = appState.arenaData.quadrants[sectorKey].name;

    incItem.innerHTML = `
      <div class="inc-header">
        <span class="inc-badge" style="color: var(--color-danger)">${type} Emergency</span>
        <span class="inc-time">${timeStr}</span>
      </div>
      <div class="inc-desc"><strong>${displayStandName}:</strong> "${description}"</div>
      <div class="inc-dispatch" id="${incId}-protocol">
        <span class="chat-typing-indicator">GenAI Commander is drafting response guidelines...</span>
      </div>
      <button class="btn-resolve" data-id="${incId}">Resolve Incident</button>
    `;

    // Remove empty msg if present
    emptyIncidentMsg.style.display = "none";
    incidentList.insertBefore(incItem, incidentList.firstChild);

    // Clear form textarea
    incidentDescText.value = "";
    btnSubmitIncident.disabled = false;

    // Fetch GenAI incident response
    try {
      const response = await ArenaAI.getIncidentResponse(type, displayStandName, description);
      const protocolDiv = document.getElementById(`${incId}-protocol`);
      if (protocolDiv) {
        protocolDiv.textContent = response;
        if (appState.accessibility.voiceAssist) {
          speakText(`Incident logged: ${type} at ${displayStandName}. Protocol: ${response}`);
        }
      }
    } catch (e) {
      const protocolDiv = document.getElementById(`${incId}-protocol`);
      if (protocolDiv) protocolDiv.textContent = "Incident logged. Alert sent to local coordinators.";
    }

    // Attach Resolve button listener
    const resolveBtn = incItem.querySelector(".btn-resolve");
    resolveBtn.addEventListener("click", () => {
      incItem.classList.add("resolved");
      incItem.style.borderLeftColor = "var(--color-success)";
      
      const badge = incItem.querySelector(".inc-badge");
      badge.textContent = "RESOLVED";
      badge.style.color = "var(--color-success)";
      
      resolveBtn.remove();
      
      if (appState.accessibility.voiceAssist) {
        speakText(`Incident at ${displayStandName} has been resolved.`);
      }
    });
  }

  // --- FAN MODE LOGIC ---

  // Update Fan Companion Ticket info depending on selected quadrant
  function updateFanTicketUI() {
    const quadrant = appState.arenaData.quadrants[appState.fan.ticketQuadrant];
    if (quadrant) {
      document.getElementById("fan-ticket-info").textContent = `Group Stage • Ticket Zone: ${quadrant.name}`;
    }
  }

  // Smart routing calculations for fans
  function calculateFanRoute() {
    const destination = navDestination.value;
    const userQuadrantKey = appState.fan.ticketQuadrant;
    const userQuadrant = appState.arenaData.quadrants[userQuadrantKey];
    
    if (!userQuadrant) return;

    navigationResult.classList.remove("hidden");
    
    let heading = "";
    let steps = [];

    // Navigation logic taking wait queues into consideration
    if (destination === "seat") {
      const gate = userQuadrantKey === "north" ? "A" : (userQuadrantKey === "east" ? "B" : (userQuadrantKey === "south" ? "C" : "D"));
      heading = `🧭 Route to your ${userQuadrantKey.toUpperCase()} Stand seat:`;
      steps = [
        `Enter the stadium via <span class="route-step-accent">Gate ${gate}</span> (Current wait time: ${userQuadrant.gateQueue} mins).`,
        `Scan digital ticket at Turnstile ${gate}4.`,
        `Ascend standard access ramps to the main level.`,
        `Follow <span class="route-step-accent">${getQuadrantColor(userQuadrantKey)} markers</span> directly to Sector ${getQuadrantNumberRange(userQuadrantKey)}.`
      ];
    } else if (destination === "restroom") {
      // Find restroom queues in user stand vs neighbor stand to suggest fastest option
      const currentQueue = userQuadrant.restroomsQueue;
      const adjacentKey = getLeastCongestedAdjacentQuadrant(userQuadrantKey, "restroomsQueue");
      const adjacentStand = appState.arenaData.quadrants[adjacentKey];

      heading = `🚻 Nearest Restroom Route:`;

      if (currentQueue > 10 && adjacentStand && adjacentStand.restroomsQueue < currentQueue) {
        const timeSaved = currentQueue - adjacentStand.restroomsQueue;
        steps = [
          `Your Stand restroom wait is <span class="route-step-accent">${currentQueue} mins</span>.`,
          `Walk 2 minutes clockwise into the <span class="route-step-accent">${adjacentStand.name}</span> concourse.`,
          `Use Restroom Facility near Section ${getQuadrantNumberRange(adjacentKey).split("-")[0]}.`,
          `<span class="route-step-accent">AI Smart Saving</span>: Queue wait is only ${adjacentStand.restroomsQueue} mins. Saved approx ${timeSaved - 2} mins total.`
        ];
      } else {
        steps = [
          `Head out of your seating row toward the main corridor.`,
          `Turn right. Restroom facility is located 20 meters away, opposite Merch stall.`,
          `Current restroom wait time: <span class="route-step-accent">${currentQueue} mins</span> (Normal flow).`
        ];
      }
    } else if (destination === "concessions") {
      const currentQueue = userQuadrant.concessionsQueue;
      const adjacentKey = getLeastCongestedAdjacentQuadrant(userQuadrantKey, "concessionsQueue");
      const adjacentStand = appState.arenaData.quadrants[adjacentKey];

      heading = `🍔 Fastest Dining Route:`;

      if (currentQueue > 12 && adjacentStand && adjacentStand.concessionsQueue < currentQueue) {
        const timeSaved = currentQueue - adjacentStand.concessionsQueue;
        steps = [
          `Your Stand concessions queue wait is <span class="route-step-accent">${currentQueue} mins</span>.`,
          `Walk 3 minutes into the neighboring <span class="route-step-accent">${adjacentStand.name}</span>.`,
          `Visit the food vendors there (Current wait: ${adjacentStand.concessionsQueue} mins).`,
          `<span class="route-step-accent">AI Routing Recommendation</span>: Saves you ${timeSaved - 3} minutes queue wait time.`
        ];
      } else {
        steps = [
          `Exit your sector into the concourse.`,
          `Walk to Sector dining stands (e.g. ${userQuadrant.services[2] || "Food stand"}).`,
          `Current queue wait time: <span class="route-step-accent">${currentQueue} mins</span>.`
        ];
      }
    } else if (destination === "exit") {
      // Find fastest exit gate route
      const gate = userQuadrantKey === "north" ? "A" : (userQuadrantKey === "east" ? "B" : (userQuadrantKey === "south" ? "C" : "D"));
      const transitWait = appState.arenaData.scenarios[appState.currentScenario].telemetry.transitWaitTime;
      
      heading = `🚇 Stadium Egress & Transit Guide:`;
      steps = [
        `Leave seating rows via standard emergency exits.`,
        `Proceed to <span class="route-step-accent">Gate ${gate}</span> (Wait at gate turnstile: ${userQuadrant.gateQueue} mins).`,
        `Outward shuttle wait time: <span class="route-step-accent">${transitWait}</span>.`,
        `<strong>Sustainability Tip</strong>: Electric express shuttles are waiting at Transit Hub ${gate} to depart for Metro Line 3. Share transit ride to earn 50 Green Points!`
      ];
    }

    // Construct UI list
    let listHtml = `<h4>${heading}</h4><ul class="route-steps" style="list-style-type:none; margin-top:8px;">`;
    steps.forEach(step => {
      listHtml += `<li class="route-step" style="margin-bottom:6px;">🔹 ${step}</li>`;
    });
    listHtml += `</ul>`;
    
    navigationResult.innerHTML = listHtml;
    
    // Accessibility Speech
    if (appState.accessibility.voiceAssist) {
      const speechText = heading + " " + steps.map(s => s.replace(/<[^>]*>/g, '')).join(". ");
      speakText(speechText);
    }
  }

  function getQuadrantColor(q) {
    if (q === "north") return "Cyan";
    if (q === "east") return "Gold";
    if (q === "south") return "Red";
    return "Green";
  }

  function getQuadrantNumberRange(q) {
    if (q === "north") return "1-10";
    if (q === "east") return "11-20";
    if (q === "south") return "21-30";
    return "31-40";
  }

  // Find lowest wait queue quadrant adjacent to user stand
  function getLeastCongestedAdjacentQuadrant(userKey, queueProperty) {
    const adjacents = {
      north: ["east", "west"],
      east: ["north", "south"],
      south: ["east", "west"],
      west: ["north", "south"]
    };
    
    const candidates = adjacents[userKey] || [];
    let bestKey = candidates[0];
    let minWait = appState.arenaData.quadrants[bestKey][queueProperty];

    candidates.forEach(cand => {
      const val = appState.arenaData.quadrants[cand][queueProperty];
      if (val < minWait) {
        minWait = val;
        bestKey = cand;
      }
    });

    return bestKey;
  }

  // Fan chatbot interaction
  async function submitFanMessage() {
    const text = fanChatInput.value.trim();
    if (!text) return;

    // Append user message bubble
    appendChatMessage(text, "user");
    fanChatInput.value = "";
    
    // Hide quick suggestions
    quickSuggestionsBox.style.display = "none";

    // Create bot loading bubble
    const typingId = `typ-${Date.now()}`;
    const botBubble = document.createElement("div");
    botBubble.className = "msg bot";
    botBubble.id = typingId;
    botBubble.innerHTML = `<span class="chat-typing-indicator">AI Assistant is thinking...</span>`;
    chatMessagesBox.appendChild(botBubble);
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;

    try {
      const reply = await ArenaAI.getFanChatResponse(
        text,
        appState.fan.language,
        appState.fan.ticketQuadrant,
        appState.currentScenario
      );
      
      const typingBubble = document.getElementById(typingId);
      if (typingBubble) {
        typingBubble.textContent = reply;
        
        // Voice assistance readout
        if (appState.accessibility.voiceAssist) {
          speakText(reply);
        }
      }
    } catch (e) {
      const typingBubble = document.getElementById(typingId);
      if (typingBubble) {
        typingBubble.textContent = "I'm sorry, I encountered an issue. Please ask a nearby volunteer.";
      }
    }
    
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;
  }

  function appendChatMessage(text, sender) {
    const bubble = document.createElement("div");
    bubble.className = `msg ${sender}`;
    bubble.textContent = text;
    chatMessagesBox.appendChild(bubble);
    chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;
  }

  // --- sustainability QUEST LOGIC ---

  // Build the list of sustainability tasks in Fan UI
  function renderSustainabilityTasks() {
    questTasksList.innerHTML = "";
    const quest = appState.arenaData.sustainabilityQuest;

    quest.tasks.forEach(task => {
      const li = document.createElement("li");
      li.className = "task-item-ui";
      li.id = `task-li-${task.id}`;
      
      const isCompleted = appState.fan.completedTasks.includes(task.id);
      if (isCompleted) {
        li.classList.add("completed");
      }

      li.innerHTML = `
        <span class="task-icon-s">${task.icon}</span>
        <div class="task-details-s">
          <span class="task-t">${task.title}</span>
          <span class="task-d">${task.description}</span>
        </div>
        <span class="task-pts">+${task.points} pts</span>
        <input type="checkbox" class="task-chk" data-id="${task.id}" ${isCompleted ? "checked" : ""}>
      `;

      questTasksList.appendChild(li);

      // Event listener for checkbox shifts
      const chk = li.querySelector(".task-chk");
      chk.addEventListener("change", (e) => toggleTaskState(task.id, e.target.checked));
    });

    updateSustainabilityPointsDisplay();
  }

  // Add/remove completed tasks
  function toggleTaskState(taskId, isChecked) {
    const task = appState.arenaData.sustainabilityQuest.tasks.find(t => t.id === taskId);
    if (!task) return;

    const li = document.getElementById(`task-li-${taskId}`);

    if (isChecked) {
      if (!appState.fan.completedTasks.includes(taskId)) {
        appState.fan.completedTasks.push(taskId);
        appState.fan.points += task.points;
        if (li) li.classList.add("completed");
      }
    } else {
      const idx = appState.fan.completedTasks.indexOf(taskId);
      if (idx > -1) {
        appState.fan.completedTasks.splice(idx, 1);
        appState.fan.points -= task.points;
        if (li) li.classList.remove("completed");
      }
    }

    updateSustainabilityPointsDisplay();
  }

  // Recalculate progress bars and unlock badges
  function updateSustainabilityPointsDisplay() {
    const pts = appState.fan.points;
    questPointsDisplay.textContent = `${pts} pts`;

    // Max pts is sum of all tasks = 110 pts
    const maxPts = 110;
    const progressPercent = Math.min((pts / maxPts) * 100, 100);
    questProgress.style.width = `${progressPercent}%`;

    // Process badges unlocking
    const rewards = appState.arenaData.sustainabilityQuest.rewards;
    
    // Re-create badges HTML
    badgesContainer.innerHTML = "";
    
    rewards.forEach(r => {
      const unlocked = pts >= r.threshold;
      r.unlocked = unlocked;
      
      const span = document.createElement("span");
      span.className = `badge-item ${unlocked ? 'unlocked' : 'locked'}`;
      span.title = unlocked ? `Unlocked! Level: ${r.name}` : `Unlock at ${r.threshold} pts`;
      span.innerHTML = `${r.badge} ${r.name}`;
      
      badgesContainer.appendChild(span);
    });

    // Sync green values in Operations Command center (simulating live global offsets)
    const sustainOffsetKg = 1420 + (pts * 12);
    const sustainTransitRate = 72.4 + (pts * 0.15);
    const sustainCo2Offset = 3.4 + (pts * 0.03);

    document.getElementById("sus-recycled").textContent = `${sustainOffsetKg.toLocaleString()} kg`;
    document.getElementById("sus-transit").textContent = `${sustainTransitRate.toFixed(1)}%`;
    document.getElementById("sus-co2").textContent = `${sustainCo2Offset.toFixed(2)} tons`;
  }

  // --- TRIGGER INIT ---
  init();
});
