/**
 * demoPotholes.js
 *
 * FAKE / DEMO data for presentations. These points are placed along
 * major roads of Patiala, Punjab (around Thapar Institute and the city
 * centre). On first load they are shown immediately, then each point is
 * "snapped" to the nearest drivable road using the public OSRM service
 * (see utils/snapToRoad.js), so the pins sit exactly on a road and get
 * the real OpenStreetMap street name.
 *
 * Fields:
 *  lat, lng  – approximate position on the road
 *  depthCm   – fake depth; severity is derived from it via severityConfig
 *  road      – fallback road label (used if snapping is not possible)
 *  daysAgo   – how many days ago it was "reported"
 */
export const DEMO_POTHOLE_SEEDS = [
  // Nabha Road (MDR32) – west of Thapar towards Dadhera
  { lat: 30.3517, lng: 76.3555, depthCm: 6.8, road: 'Nabha Road', daysAgo: 2 },
  { lat: 30.351, lng: 76.347, depthCm: 3.4, road: 'Nabha Road', daysAgo: 5 },
  { lat: 30.3496, lng: 76.3385, depthCm: 8.2, road: 'Nabha Road', daysAgo: 1 },
  { lat: 30.347, lng: 76.325, depthCm: 2.1, road: 'Nabha Road', daysAgo: 12 },
  { lat: 30.3205, lng: 76.3625, depthCm: 4.6, road: 'Sangrur Road', daysAgo: 3 },
  { lat: 30.313, lng: 76.409, depthCm: 5.9, road: 'Devigarh Road', daysAgo: 7 },

  // 22 No. Phatak flyover / Bhupindra Road / Leela Bhawan
  { lat: 30.3475, lng: 76.3762, depthCm: 3.8, road: '22 No. Railway Flyover', daysAgo: 4 },
  { lat: 30.344, lng: 76.379, depthCm: 1.9, road: 'Bhupindra Road', daysAgo: 15 },
  { lat: 30.3418, lng: 76.3808, depthCm: 7.4, road: 'Leela Bhawan Chowk', daysAgo: 2 },

  // City centre – Fountain Chowk, Mall Road, Bus Stand Road
  { lat: 30.3392, lng: 76.387, depthCm: 2.6, road: 'Fountain Chowk', daysAgo: 9 },
  { lat: 30.3375, lng: 76.3905, depthCm: 4.1, road: 'Mall Road', daysAgo: 6 },
  { lat: 30.3415, lng: 76.3965, depthCm: 9.5, road: 'Bus Stand Road', daysAgo: 1 },
  { lat: 30.3445, lng: 76.399, depthCm: 3.2, road: 'Bus Stand Road', daysAgo: 10 },

  // Sirhind Road (SH8) – going north
  { lat: 30.355, lng: 76.393, depthCm: 5.3, road: 'Sirhind Road', daysAgo: 3 },
  { lat: 30.365, lng: 76.3935, depthCm: 1.6, road: 'Sirhind Road', daysAgo: 20 },
  { lat: 30.378, lng: 76.3945, depthCm: 6.1, road: 'Sirhind Road', daysAgo: 8 },
  { lat: 30.39, lng: 76.396, depthCm: 3.7, road: 'Sirhind Road', daysAgo: 14 },

  // Rajpura Road (NH7) – towards Punjabi University
  { lat: 30.3395, lng: 76.402, depthCm: 4.4, road: 'Rajpura Road', daysAgo: 5 },
  { lat: 30.344, lng: 76.411, depthCm: 10.2, road: 'Rajpura Road', daysAgo: 1 },
  { lat: 30.35, lng: 76.421, depthCm: 2.3, road: 'Rajpura Road', daysAgo: 18 },
  { lat: 30.354, lng: 76.433, depthCm: 5.6, road: 'Rajpura Road', daysAgo: 6 },
  { lat: 30.358, lng: 76.446, depthCm: 3.9, road: 'Rajpura Road (Punjabi University)', daysAgo: 11 },

  // Sangrur Road (SH10) – south-west
  { lat: 30.33, lng: 76.378, depthCm: 7.8, road: 'Sangrur Road', daysAgo: 2 },
  { lat: 30.324, lng: 76.368, depthCm: 2.8, road: 'Sangrur Road', daysAgo: 13 },
  { lat: 30.317, lng: 76.357, depthCm: 4.9, road: 'Sangrur Road', daysAgo: 4 },
  { lat: 30.309, lng: 76.346, depthCm: 1.4, road: 'Sangrur Road', daysAgo: 25 },

  // Devigarh / Sanour Road – south-east
  { lat: 30.328, lng: 76.399, depthCm: 6.4, road: 'Devigarh Road', daysAgo: 3 },
  { lat: 30.318, lng: 76.406, depthCm: 3.1, road: 'Devigarh Road', daysAgo: 16 },
  { lat: 30.308, lng: 76.412, depthCm: 8.9, road: 'Devigarh Road', daysAgo: 2 },

  // Tripuri / Model Town inner roads
  { lat: 30.3555, lng: 76.382, depthCm: 2.4, road: 'Tripuri', daysAgo: 21 },
  { lat: 30.3485, lng: 76.386, depthCm: 4.3, road: 'Model Town', daysAgo: 7 },
  { lat: 30.3605, lng: 76.378, depthCm: 5.7, road: 'Tripuri Main Road', daysAgo: 4 },

  // Rajindra Hospital / Lower Mall
  { lat: 30.3335, lng: 76.3845, depthCm: 3.6, road: 'Lower Mall Road', daysAgo: 9 },
  { lat: 30.3355, lng: 76.38, depthCm: 1.8, road: 'Lower Mall Road', daysAgo: 27 },

  // Urban Estate / Bypass
  { lat: 30.357, lng: 76.405, depthCm: 4.7, road: 'Urban Estate Road', daysAgo: 5 },
  { lat: 30.362, lng: 76.412, depthCm: 2.2, road: 'Urban Estate Phase 2', daysAgo: 17 },
  { lat: 30.37, lng: 76.425, depthCm: 7.1, road: 'Patiala Bypass', daysAgo: 3 },
  { lat: 30.33, lng: 76.43, depthCm: 5.2, road: 'Patiala Bypass', daysAgo: 8 },

  // Old city – Adalat Bazaar / Baradari
  { lat: 30.334, lng: 76.396, depthCm: 3.3, road: 'Adalat Bazaar', daysAgo: 12 },
  { lat: 30.331, lng: 76.392, depthCm: 6.6, road: 'Baradari Road', daysAgo: 2 },

  // Extra points so every real dataset photo gets a pin
  { lat: 30.37, lng: 76.394, depthCm: 4, road: 'Sirhind Road', daysAgo: 6 },
  { lat: 30.384, lng: 76.395, depthCm: 4, road: 'Sirhind Road', daysAgo: 10 },
  { lat: 30.3505, lng: 76.352, depthCm: 4, road: 'Nabha Road', daysAgo: 4 },
  { lat: 30.3483, lng: 76.33, depthCm: 4, road: 'Nabha Road', daysAgo: 19 },
  { lat: 30.347, lng: 76.416, depthCm: 4, road: 'Rajpura Road', daysAgo: 3 },
  { lat: 30.356, lng: 76.44, depthCm: 4, road: 'Rajpura Road', daysAgo: 8 },
  { lat: 30.327, lng: 76.373, depthCm: 4, road: 'Sangrur Road', daysAgo: 5 },
  { lat: 30.313, lng: 76.351, depthCm: 4, road: 'Sangrur Road', daysAgo: 22 },
  { lat: 30.323, lng: 76.403, depthCm: 4, road: 'Devigarh Road', daysAgo: 9 },
  { lat: 30.3455, lng: 76.3775, depthCm: 4, road: 'Bhupindra Road', daysAgo: 2 },
  { lat: 30.3385, lng: 76.3885, depthCm: 4, road: 'Mall Road', daysAgo: 13 },
  { lat: 30.358, lng: 76.38, depthCm: 4, road: 'Tripuri', daysAgo: 7 },
  { lat: 30.3595, lng: 76.4085, depthCm: 4, road: 'Urban Estate Road', daysAgo: 11 },
  { lat: 30.34, lng: 76.432, depthCm: 4, road: 'Patiala Bypass', daysAgo: 15 },
  { lat: 30.3325, lng: 76.394, depthCm: 4, road: 'Old City', daysAgo: 1 },
];

/**
 * Areas where no pothole was observed (e.g. Thapar Institute campus).
 * If road-snapping moves a pin inside one of these boxes, the snap is
 * ignored and the pin stays at its original (outside) position.
 */
export const NO_POTHOLE_ZONES = [
  { name: 'Thapar Institute campus', south: 30.3505, north: 30.3595, west: 76.3585, east: 76.3755 },
];

export function isInNoPotholeZone(lat, lng) {
  return NO_POTHOLE_ZONES.some((z) => lat >= z.south && lat <= z.north && lng >= z.west && lng <= z.east);
}
