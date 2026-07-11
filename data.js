// ArenaFlow Smart Stadium & Operations Data

const INITIAL_ARENA_DATA = {
  stadiumName: "Azteca Smart Arena (Mexico City)",
  matchDetails: {
    match: "Mexico vs. Germany",
    stage: "Group Stage - Match 12",
    date: "June 16, 2026",
    kickoff: "18:00 Local Time",
    status: "Pre-Match (Gates Open)",
    attendance: "87,500 Capacity"
  },
  
  // Quadrants of the stadium
  quadrants: {
    north: {
      name: "North Stand (Familia & Fan Club)",
      capacity: 22000,
      occupancy: 4500, // Starts low, increases with scenarios
      concessionsQueue: 5, // minutes
      restroomsQueue: 2, // minutes
      gateQueue: 12, // minutes
      activeVolunteers: 45,
      services: ["Family Restrooms", "First Aid", "Merchandise Stall 1 & 2", "Sensory Room"],
      accessibilityFeatures: ["Ramp Access", "Tactile Paving", "Audio-Descriptive Commentary Headset Pickup"],
      status: "normal" // normal, warning, critical
    },
    east: {
      name: "East Stand (Grandstand & VIP)",
      capacity: 24000,
      occupancy: 5200,
      concessionsQueue: 4,
      restroomsQueue: 3,
      gateQueue: 8,
      activeVolunteers: 60,
      services: ["VIP Lounge", "Press Box", "Executive Suites", "Main Info Desk"],
      accessibilityFeatures: ["Elevators", "Accessible Restrooms", "Braille Signage"],
      status: "normal"
    },
    south: {
      name: "South Stand (Active Support Section)",
      capacity: 21500,
      occupancy: 6100,
      concessionsQueue: 8,
      restroomsQueue: 4,
      gateQueue: 15,
      activeVolunteers: 40,
      services: ["Beer Garden", "First Aid Station 2", "Lost & Found"],
      accessibilityFeatures: ["Wheelchair Platforms", "Step-free Entry"],
      status: "normal"
    },
    west: {
      name: "West Stand (General Admission)",
      capacity: 20000,
      occupancy: 4200,
      concessionsQueue: 6,
      restroomsQueue: 3,
      gateQueue: 10,
      activeVolunteers: 50,
      services: ["Food Truck Plaza", "Merchandise Hub", "Public Transport Shuttle Link"],
      accessibilityFeatures: ["Ramp Access", "Assistance Dog Relief Area"],
      status: "normal"
    }
  },

  // Simulating live operational scenarios
  scenarios: {
    gates_open: {
      id: "gates_open",
      name: "Gates Open (Pre-Match)",
      description: "Fans are arriving at the stadium. High gate queues at all entrances. Concessions and restroom lines are low.",
      occupancyRates: { north: 0.25, east: 0.25, south: 0.35, west: 0.25 },
      queues: {
        concessions: { north: 4, east: 3, south: 6, west: 4 },
        restrooms: { north: 2, east: 2, south: 3, west: 2 },
        gates: { north: 14, east: 12, south: 18, west: 15 }
      },
      telemetry: {
        gateFlowRate: "620 fans/min",
        powerUsage: "820 kW (Eco mode)",
        waterUsage: "120 L/min",
        transitWaitTime: "4 mins"
      },
      aiAlert: "CRITICAL FLOW ALERT: Heavy congestion detected at South Gate Turnstiles (18 min wait). Recommend directing incoming South Stand ticket holders to West Gate 2 (5 min walk, 4 min wait)."
    },
    halftime: {
      id: "halftime",
      name: "Halftime Rush",
      description: "Match is at halftime. Stadium is at peak occupancy. Restroom and concession queues are extreme, but gates are clear.",
      occupancyRates: { north: 0.96, east: 0.94, south: 0.98, west: 0.95 },
      queues: {
        concessions: { north: 18, east: 14, south: 22, west: 16 },
        restrooms: { north: 15, east: 10, south: 18, west: 12 },
        gates: { north: 1, east: 1, south: 2, west: 1 }
      },
      telemetry: {
        gateFlowRate: "12 fans/min",
        powerUsage: "1450 kW (Peak grid)",
        waterUsage: "480 L/min (Restroom flushing surge)",
        transitWaitTime: "1 min"
      },
      aiAlert: "CONCESSION STRATEGY ALERT: Concession lines in South Stand are exceeding 20 minutes. GenAI has updated digital menu boards in Sector 4 to display a 15% discount on West Stand stalls (wait time <5 mins) to balance crowd distribution."
    },
    weather_delay: {
      id: "weather_delay",
      name: "Heavy Rain / Match Delay",
      description: "Heavy rainstorm causes a temporary match delay. Fans seek shelter in concourses and VIP areas, creating high indoor crowd density.",
      occupancyRates: { north: 0.92, east: 0.95, south: 0.92, west: 0.91 },
      queues: {
        concessions: { north: 12, east: 15, south: 14, west: 12 },
        restrooms: { north: 8, east: 6, south: 9, west: 7 },
        gates: { north: 4, east: 3, south: 5, west: 4 }
      },
      telemetry: {
        gateFlowRate: "45 fans/min (Sheltering)",
        powerUsage: "1200 kW (Concourse lighting active)",
        waterUsage: "180 L/min",
        transitWaitTime: "15 mins (Bus delays due to rain)"
      },
      aiAlert: "SAFETY ADVISORY: High concourse density in West Stand (0.85 people/sqm). GenAI recommends broadcasting concourse safety bulletins. Dispatching auxiliary volunteers to distribute free biodegradable ponchos at exit gates."
    },
    exit_outflow: {
      id: "exit_outflow",
      name: "Post-Match Outflow",
      description: "Match has ended. Fans are exiting the stadium. Gates are extremely congested for egress. Public transit hubs are at peak load.",
      occupancyRates: { north: 0.40, east: 0.35, south: 0.45, west: 0.38 },
      queues: {
        concessions: { north: 1, east: 1, south: 2, west: 1 },
        restrooms: { north: 4, east: 3, south: 5, west: 3 },
        gates: { north: 22, east: 16, south: 26, west: 20 } // now representing exit gate wait
      },
      telemetry: {
        gateFlowRate: "890 fans/min exiting",
        powerUsage: "950 kW",
        waterUsage: "90 L/min",
        transitWaitTime: "24 mins"
      },
      aiAlert: "TRANSIT DESPATCH: Metro Link queue is backed up to 35 minutes. AI has coordinated with city transit: 8 additional electric shuttle buses dispatched to South Transit Hub. Dynamic signboards updated to suggest walking to East Ride-Share zone (10 min wait)."
    }
  },

  // Knowledge base for the fan chatbot
  fanFAQ: [
    {
      category: "navigation",
      keywords: ["gate", "entrance", "entrance gate", "where is", "find", "get to"],
      answer: "Your designated entry gate is listed on your digital ticket. North Stand fans should enter via Gate A (Sector 1-10). East Stand/VIP via Gate B (Sectors 11-20). South Stand via Gate C (Sectors 21-30). West Stand via Gate D (Sectors 31-40). Inside the stadium, follow the color-coded overhead signage: North (Cyan), East (Gold), South (Red), West (Green)."
    },
    {
      category: "accessibility",
      keywords: ["wheelchair", "disabled", "accessible", "blind", "elevator", "ramp", "hearing", "assist"],
      answer: "Azteca Smart Arena is fully accessible. Step-free ramp access is available at all gates. Elevators are located in the East Stand (VIP/Grandstand) and West Stand. Accessible restrooms are located in every concourse sector. For visually impaired fans, audio-description commentary headsets can be picked up for free at the North Stand Info Booth. Dedicated wheelchair platforms are in Sectors 8, 18, 28, and 38."
    },
    {
      category: "sustainability",
      keywords: ["recycle", "trash", "compost", "green", "sustainability", "points", "quest", "plastic"],
      answer: "We aim for a Zero-Waste World Cup. Look for our Smart Sorting bins (Blue for Recyclables, Green for Compostables, Black for Landfill) located every 15 meters. Scan the QR code on any bin to log your waste disposal in your 'Green Quest' panel to earn points and claim rewards! All food vendors serve items in 100% compostable packaging."
    },
    {
      category: "facilities",
      keywords: ["food", "drink", "beer", "restroom", "toilet", "merchandise", "shop", "first aid", "medical"],
      answer: "Food & drink concessions are located in every sector. South Stand features the Beer Garden, while West Stand hosts the Food Truck Plaza. First Aid stations are located near Section 5 (North) and Section 25 (South). Restrooms are placed throughout the concourses. To avoid long lines, check the live wait times on the 'Sector Status' map in this app!"
    },
    {
      category: "rules",
      keywords: ["bag", "backpack", "allowed", "kickoff", "time", "ticket", "refund", "camera"],
      answer: "Kickoff is at 18:00 local time. Gates open 3 hours prior (15:00). A clear-bag policy is in effect: only small clutch bags (up to 4.5\"x6.5\") or clear plastic bags (up to 12\"x6\"x12\") are permitted. Backpacks, professional cameras, glass bottles, and cans are prohibited. Have your digital tickets ready on your phone with screen brightness set to high before approaching turnstiles."
    }
  ],

  // Sustainability Tasks
  sustainabilityQuest: {
    tasks: [
      {
        id: "eco_transit",
        title: "Eco-Friendly Transit",
        description: "Travel to the arena using metro, electric shuttles, or carpooling.",
        points: 50,
        icon: "🚆"
      },
      {
        id: "smart_recycle",
        title: "Smart Waste Sorting",
        description: "Dispose of your cups or waste at a designated smart recycling bin.",
        points: 30,
        icon: "♻️"
      },
      {
        id: "green_dining",
        title: "Sustainable Dining",
        description: "Purchase food or beverage from vendors using compostable containers.",
        points: 20,
        icon: "🥗"
      },
      {
        id: "sustainability_pledge",
        title: "Take the Green Pledge",
        description: "Commit to reducing waste and respecting stadium eco-rules.",
        points: 10,
        icon: "🌱"
      }
    ],
    rewards: [
      { threshold: 30, name: "Eco Rookie", badge: "🥉", unlocked: false },
      { threshold: 60, name: "Green Champion", badge: "🥈", unlocked: false },
      { threshold: 100, name: "Zero-Waste Hero", badge: "🥇", unlocked: false }
    ]
  }
};

// Node compatibility if running test suite
if (typeof module !== "undefined" && module.exports) {
  module.exports = { INITIAL_ARENA_DATA };
}
