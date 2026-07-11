// ArenaFlow - GenAI Core Simulation & Gemini API Integration

const ArenaAI = {
  // Retrieve API key from Session Storage
  getApiKey() {
    return sessionStorage.getItem("GEMINI_API_KEY") || null;
  },

  // Save API key — validates the full Gemini key format (AIzaSy + 33 chars)
  setApiKey(key) {
    // Gemini API keys follow the pattern: AIzaSy + exactly 33 alphanumeric/dash/underscore chars
    const validKeyRegex = /^AIzaSy[A-Za-z0-9_-]{33}$/;
    if (key && validKeyRegex.test(key.trim())) {
      sessionStorage.setItem("GEMINI_API_KEY", key.trim());
      return true;
    }
    return false;
  },

  // Clear API key
  clearApiKey() {
    sessionStorage.removeItem("GEMINI_API_KEY");
  },

  // Core function to call Gemini API or fallback to simulator
  async generateContent(prompt, systemInstruction = "") {
    const apiKey = this.getApiKey();
    
    if (!apiKey) {
      // Simulate API call delay for realism (300-800ms)
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 400));
      return null; // Signals fallback to caller
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ],
          systemInstruction: systemInstruction ? {
            parts: [{ text: systemInstruction }]
          } : undefined,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 250
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        console.error("Gemini API Error:", errData);
        throw new Error(errData.error?.message || "Failed to generate AI response.");
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
    } catch (error) {
      console.warn("Gemini API call failed, falling back to simulated output.", error);
      return null; // fallback
    }
  },

  // Generate real-time operational advice
  async getOperationalDispatch(scenario, telemetry, quadrants) {
    const systemInstruction = "You are ArenaFlow AI, a smart stadium coordinator for FIFA World Cup 2026. Your role is to write brief, high-impact operational dispatches and dispatch guidance (under 60 words) for stadium staff, volunteers, and security based on live telemetry.";
    
    const prompt = `
      CURRENT MATCH-DAY SCENARIO: ${scenario.name}
      Scenario Description: ${scenario.description}
      
      LIVE TELEMETRY:
      - Gate inflow rate: ${telemetry.gateFlowRate}
      - Total attendance: ${telemetry.attendance}
      - Power Grid load: ${telemetry.powerUsage}
      - Water consumption: ${telemetry.waterUsage}
      - Transit Wait Delay: ${telemetry.transitWaitTime}
      
      STAND TELEMETRY:
      - North Stand: Occupancy ${quadrants.north.occupancy}/${quadrants.north.capacity}, Concession Wait: ${quadrants.north.concessionsQueue}m, Restroom Wait: ${quadrants.north.restroomsQueue}m, Turnstile Gate Wait: ${quadrants.north.gateQueue}m.
      - East Stand: Occupancy ${quadrants.east.occupancy}/${quadrants.east.capacity}, Concession Wait: ${quadrants.east.concessionsQueue}m, Restroom Wait: ${quadrants.east.restroomsQueue}m, Turnstile Gate Wait: ${quadrants.east.gateQueue}m.
      - South Stand: Occupancy ${quadrants.south.occupancy}/${quadrants.south.capacity}, Concession Wait: ${quadrants.south.concessionsQueue}m, Restroom Wait: ${quadrants.south.restroomsQueue}m, Turnstile Gate Wait: ${quadrants.south.gateQueue}m.
      - West Stand: Occupancy ${quadrants.west.occupancy}/${quadrants.west.capacity}, Concession Wait: ${quadrants.west.concessionsQueue}m, Restroom Wait: ${quadrants.west.restroomsQueue}m, Turnstile Gate Wait: ${quadrants.west.gateQueue}m.

      Write a short, highly professional dispatch warning and staff action command. Highlight any stands with restrooms or gates exceeding 12 minutes wait, and provide a concrete action for volunteers.
    `;

    const apiResponse = await this.generateContent(prompt, systemInstruction);
    if (apiResponse) return apiResponse;

    // SIMULATED FALLBACKS: High-quality scenarios based on selected option
    return scenario.aiAlert;
  },

  // Generate incident dispatch recommendations
  async getIncidentResponse(type, quadrantName, description) {
    const systemInstruction = "You are the ArenaFlow AI Incident Commander. You analyze reports and generate immediate action protocols for stadium staff and volunteers. Be extremely concise (under 75 words), authoritative, and practical.";
    
    const prompt = `
      INCIDENT REPORTED:
      - Type: ${type} (Medical/Crowd/Maintenance/Security)
      - Location: ${quadrantName} Stand
      - Description: "${description}"

      Provide:
      1. Immediate dispatch order (e.g. medical team, maintenance crew, security squad).
      2. Priority access route (e.g. Sector access tunnels, gate points).
      3. Guidelines for local volunteers to manage the crowd.
    `;

    const apiResponse = await this.generateContent(prompt, systemInstruction);
    if (apiResponse) return apiResponse;

    // SIMULATED FALLBACKS
    const locationStr = quadrantName.charAt(0).toUpperCase() + quadrantName.slice(1);
    
    switch (type.toLowerCase()) {
      case "medical":
        return `🚨 MEDICAL ALERT (Sector: ${locationStr}): Sector First Aid Crew dispatched to reported location via the lower concourse service corridor. Volunteers, please stand by to clear spectators from Access Ramp ${locationStr.substring(0, 1)}2. Keep emergency lanes open. ETA 90 seconds.`;
      case "crowd":
        return `⚠️ CROWD MANAGEMENT (Sector: ${locationStr}): High density reported. Dispatching 6 auxiliary crowd control volunteers to redirect traffic. Adjusting sector digital signage to point incoming spectators toward adjacent gates. Volunteers to form guiding chains.`;
      case "maintenance":
        return `🛠️ MAINTENANCE WORKORDER (Sector: ${locationStr}): Maintenance technician dispatched to resolve: "${description}". If turnstiles or gates are affected, operations is opening backup manual gates in sector. Volunteers should assist in queuing.`;
      case "security":
        return `🔒 SECURITY CONCERN (Sector: ${locationStr}): Sector Security Patrol redirected to location. Control room monitoring quadrant CCTV. Volunteers, please remain calm, reassure fans, and report any updates via radio channel 4.`;
      default:
        return `📢 OPERATIONAL ORDER (Sector: ${locationStr}): Sector staff and volunteers notified. Please investigate "${description}" and report back.`;
    }
  },

  // Fan chatbot support (multilingual)
  async getFanChatResponse(question, language, ticketQuadrant, activeScenarioId) {
    const currentLangName = language === "es" ? "Spanish" : (language === "fr" ? "French" : "English");
    
    const systemInstruction = `You are the ArenaFlow Fan Assistant for the FIFA World Cup 2026. You are friendly, helpful, and speak fluent ${currentLangName}. You answer fan questions about gates, routes, concessions, and accessibility. You use the provided context and ticket seat location to write customized answers. Keep replies under 60 words.`;
    
    const contextText = `
      Match: Mexico vs. Germany at Azteca Smart Arena.
      Fan's Ticket Stand: ${ticketQuadrant} Stand.
      Current Stadium Status: ${activeScenarioId}.
      AZTECA ARENA DETAILS:
      - Gate A: North Stand. Gate B: East Stand (VIP/Elevators). Gate C: South Stand. Gate D: West Stand.
      - Restrooms & concessions are in all quadrants.
      - Wheelchair access ramps at all gates. Braille and audio-guides at North Info Booth.
      - Green Quest: fans earn points by recycling plastic at smart bins, carpooling, taking the electric shuttle bus, or choosing compostable boxes.
    `;

    const prompt = `
      Fan Seat: ${ticketQuadrant}
      Fan Language: ${currentLangName}
      Fan Question: "${question}"

      Reply to the fan in ${currentLangName} using the Azteca Arena details. Be polite and welcoming.
    `;

    const apiResponse = await this.generateContent(prompt, systemInstruction);
    if (apiResponse) return apiResponse;

    // SIMULATED FALLBACKS (Smart Keyword Scan with Translations)
    const q = question.toLowerCase();
    
    // Find closest FAQ topic
    let matchedFAQ = null;
    for (const faq of INITIAL_ARENA_DATA.fanFAQ) {
      if (faq.keywords.some(kw => q.includes(kw))) {
        matchedFAQ = faq;
        break;
      }
    }

    const defaultAnswers = {
      en: {
        welcome: "Hello! I am your ArenaFlow Assistant. How can I help you navigate the stadium, access facilities, or participate in our sustainability challenges today?",
        default: "That is a great question! For detailed assistance, please check the map overlays, consult one of our green-jacket volunteer guides, or drop by the Information Desk in the East Stand. Enjoy the match!",
        not_found: "I understand you are asking about that. Generally, most concessions and restrooms are available in every stand. You can check wait times in our live map. Is there anything else I can help with?"
      },
      es: {
        welcome: "¡Hola! Soy tu asistente de ArenaFlow. ¿Cómo puedo ayudarte a navegar por el estadio, acceder a los servicios o participar en el Reto Verde hoy?",
        default: "¡Excelente pregunta! Para obtener más detalles, consulta los mapas en la aplicación, habla con uno de nuestros voluntarios con chaleco verde o visita el Módulo de Información en el Stand Este. ¡Disfruta el partido!",
        not_found: "Entiendo tu pregunta. Por lo general, los baños y puestos de comida están en cada tribuna. Puedes ver los tiempos de espera en el mapa en vivo. ¿Te puedo ayudar con algo más?"
      },
      fr: {
        welcome: "Bonjour! Je suis votre assistant ArenaFlow. Comment puis-je vous aider à naviguer dans le stade, à accéder aux services ou à participer au Défi Vert aujourd'hui?",
        default: "C'est une excellente question! Pour plus d'assistance, veuillez consulter les cartes, vous adresser à nos guides bénévoles en gilet vert, ou vous rendre au bureau d'information de la Tribune Est. Bon match!",
        not_found: "Je comprends votre question. Généralement, les concessions et les toilettes sont disponibles dans chaque tribune. Vous pouvez vérifier les temps d'attente sur notre carte en direct."
      }
    };

    const lang = defaultAnswers[language] ? language : "en";
    
    if (!matchedFAQ) {
      return defaultAnswers[lang].default;
    }

    // Translation logic for matched FAQ (simulated translations for high-fidelity feel)
    const faq = matchedFAQ;
    
    if (lang === "en") {
      // Custom additions for ticket quadrant
      if (faq.category === "navigation" && ticketQuadrant) {
        return `Welcome! Since your ticket is in the ${ticketQuadrant} Stand, your best entrance is Gate ${ticketQuadrant === "north" ? "A" : (ticketQuadrant === "east" ? "B" : (ticketQuadrant === "south" ? "C" : "D"))}. Follow the color markers inside the stadium.`;
      }
      return faq.answer;
    }

    if (lang === "es") {
      switch (faq.category) {
        case "navigation":
          return `¡Hola! Tu puerta de entrada sugerida es la que indica tu boleto. Los fanáticos del Norte entran por la Puerta A; Este/VIP por la Puerta B; Sur por la Puerta C; y Oeste por la Puerta D. Sigue las señales de colores en los pasillos: Norte (Cian), Este (Oro), Sur (Rojo), Oeste (Verde).`;
        case "accessibility":
          return `El estadio Azteca es accesible. Cuenta con rampas en todos los accesos. Elevadores en los stands Este (VIP) y Oeste. Baños accesibles en todos los sectores. Audífonos de audiodescripción gratuitos en el Info Desk del Norte. Plataformas para sillas de ruedas en sectores 8, 18, 28 y 38.`;
        case "sustainability":
          return `¡Ayúdanos a lograr un Mundial Residuo Cero! Usa los botes inteligentes (Azul reciclable, Verde composta, Negro basura). Escanea el código QR del bote para sumar puntos en tu 'Reto Verde' y ganar premios. Todos los platos y vasos son 100% compostables.`;
        case "facilities":
          return `Hay comida y bebidas en cada sector. El Stand Sur tiene la Terraza Cervecera, y el Oeste la Plaza de Food Trucks. Puestos de Primeros Auxilios en las secciones 5 (Norte) y 25 (Sur). Revisa los tiempos de espera de baños en nuestro mapa de la app.`;
        case "rules":
          return `El juego inicia a las 18:00. Puertas abren a las 15:00. Política de bolsas transparentes: se permiten bolsas pequeñas o bolsas de plástico transparente. Mochilas, cámaras profesionales y envases de vidrio están prohibidos. Ten tus boletos digitales listos.`;
        default:
          return defaultAnswers.es.default;
      }
    }

    if (lang === "fr") {
      switch (faq.category) {
        case "navigation":
          return `Bienvenue! Votre porte d'entrée dépend de votre billet. Tribune Nord: Porte A. Tribune Est/VIP: Porte B. Tribune Sud: Porte C. Tribune Ouest: Porte D. Suivez les panneaux colorés à l'intérieur: Nord (Cyan), Est (Or), Sud (Rouge), Ouest (Vert).`;
        case "accessibility":
          return `Le stade est accessible. Accès de plain-pied par rampe à toutes les portes. Ascenseurs dans les tribunes Est (VIP) et Ouest. Toilettes adaptées dans tous les secteurs. Casques d'audiodescription gratuits disponibles au stand info Nord.`;
        case "sustainability":
          return `Objectif Zéro Déchet! Utilisez nos poubelles intelligentes (Bleu recyclage, Vert compost, Noir déchets). Scannez le QR code sur la poubelle pour enregistrer vos actions dans le 'Défi Vert' et gagner des badges. Tous les emballages sont compostables.`;
        case "facilities":
          return `La restauration est disponible dans chaque secteur. La Tribune Sud dispose de la brasserie, la Tribune Ouest propose des Food Trucks. Postes de secours près des sections 5 (Nord) et 25 (Sud). Suivez les files d'attente en direct sur notre carte!`;
        case "rules":
          return `Coup d'envoi à 18h00. Portes ouvertes à 15h00. Sacs transparents uniquement: petits sacs ou sacs plastiques transparents autorisés. Sacs à dos, bouteilles en verre et caméras professionnelles interdits. Préparez vos billets sur votre mobile.`;
        default:
          return defaultAnswers.fr.default;
      }
    }

    return faq.answer;
  }
};

// Node compatibility
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ArenaAI };
}
