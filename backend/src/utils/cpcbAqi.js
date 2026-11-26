/**
 * Official India CPCB National Air Quality Index (NAQI) Calculation Engine.
 *
 * Standard: Central Pollution Control Board (CPCB), Ministry of Environment,
 * Forest & Climate Change, Government of India (2014).
 *
 * Units:
 * - PM2.5 (24-hr avg): ug/m3
 * - PM10  (24-hr avg): ug/m3
 * - NO2   (24-hr avg): ug/m3
 * - SO2   (24-hr avg): ug/m3
 * - CO    (8-hr avg):  mg/m3  (Note: Open-Meteo returns ug/m3 -> divide by 1000)
 * - O3    (8-hr avg):  ug/m3
 */

export const AQI_STANDARD = 'CPCB_INDIA';

export const CPCB_CATEGORIES = [
  {
    key: 'good',
    label: 'Good',
    min: 0,
    max: 50,
    color: '#15803D',
    bgColor: '#DCFCE7',
    healthImpact: 'Minimal impact on the general population.',
  },
  {
    key: 'satisfactory',
    label: 'Satisfactory',
    min: 51,
    max: 100,
    color: '#65A30D',
    bgColor: '#ECFCCB',
    healthImpact: 'May cause minor breathing discomfort to sensitive people.',
  },
  {
    key: 'moderately_polluted',
    label: 'Moderately Polluted',
    min: 101,
    max: 200,
    color: '#CA8A04',
    bgColor: '#FEF9C3',
    healthImpact:
      'May cause breathing discomfort to people with lung conditions, heart conditions, children, and older adults.',
  },
  {
    key: 'poor',
    label: 'Poor',
    min: 201,
    max: 300,
    color: '#EA580C',
    bgColor: '#FFEDD5',
    healthImpact:
      'May cause breathing discomfort to people on prolonged exposure, and discomfort to people with heart conditions on short exposure.',
  },
  {
    key: 'very_poor',
    label: 'Very Poor',
    min: 301,
    max: 400,
    color: '#DC2626',
    bgColor: '#FEE2E2',
    healthImpact:
      'May cause respiratory discomfort on prolonged exposure; effects are more pronounced in people with lung or heart conditions.',
  },
  {
    key: 'severe',
    label: 'Severe',
    min: 401,
    max: 500,
    color: '#881337',
    bgColor: '#FFE4E6',
    healthImpact:
      'May affect even healthy individuals and cause serious discomfort for sensitive groups, even during light physical activity.',
  },
];

/**
 * CPCB breakpoint intervals [cLow, cHigh, iLow, iHigh].
 * Continuous bridging ensures exact CPCB boundary alignment (e.g. 30->50, 60->100, 90->200).
 */
export const CPCB_BREAKPOINTS = {
  pm25: {
    label: 'PM2.5',
    unit: 'µg/m³',
    averagingPeriod: '24-hour',
    bands: [
      [0, 30, 0, 50],
      [30, 60, 50, 100],
      [60, 90, 100, 200],
      [90, 120, 200, 300],
      [120, 250, 300, 400],
      [250, 380, 400, 500],
    ],
  },
  pm10: {
    label: 'PM10',
    unit: 'µg/m³',
    averagingPeriod: '24-hour',
    bands: [
      [0, 50, 0, 50],
      [50, 100, 50, 100],
      [100, 250, 100, 200],
      [250, 350, 200, 300],
      [350, 430, 300, 400],
      [430, 510, 400, 500],
    ],
  },
  no2: {
    label: 'NO₂',
    unit: 'µg/m³',
    averagingPeriod: '24-hour',
    bands: [
      [0, 40, 0, 50],
      [40, 80, 50, 100],
      [80, 180, 100, 200],
      [180, 280, 200, 300],
      [280, 400, 300, 400],
      [400, 520, 400, 500],
    ],
  },
  so2: {
    label: 'SO₂',
    unit: 'µg/m³',
    averagingPeriod: '24-hour',
    bands: [
      [0, 40, 0, 50],
      [40, 80, 50, 100],
      [80, 380, 100, 200],
      [380, 800, 200, 300],
      [800, 1600, 300, 400],
      [1600, 2100, 400, 500],
    ],
  },
  co: {
    label: 'CO',
    unit: 'mg/m³',
    averagingPeriod: '8-hour',
    bands: [
      [0, 1.0, 0, 50],
      [1.0, 2.0, 50, 100],
      [2.0, 10.0, 100, 200],
      [10.0, 17.0, 200, 300],
      [17.0, 34.0, 300, 400],
      [34.0, 46.0, 400, 500],
    ],
  },
  o3: {
    label: 'O₃',
    unit: 'µg/m³',
    averagingPeriod: '8-hour (1-hour >= 209)',
    bands: [
      [0, 50, 0, 50],
      [50, 100, 50, 100],
      [100, 168, 100, 200],
      [168, 208, 200, 300],
      [208, 748, 300, 400],
      [748, 998, 400, 500],
    ],
  },
};

/**
 * Calculate sub-index for a single pollutant under CPCB breakpoints.
 * @param {'pm25'|'pm10'|'no2'|'so2'|'co'|'o3'} pollutantKey
 * @param {number|null|undefined} concentration
 * @returns {{ subIndex: number, cappedAt500: boolean } | null}
 */
export function calculatePollutantSubIndex(pollutantKey, concentration) {
  const spec = CPCB_BREAKPOINTS[pollutantKey];
  if (!spec || concentration === null || concentration === undefined || Number.isNaN(Number(concentration))) {
    return null;
  }

  const c = Number(concentration);
  if (c < 0) return null;

  for (const [cLow, cHigh, iLow, iHigh] of spec.bands) {
    if (c <= cHigh) {
      const raw = iLow + ((iHigh - iLow) / (cHigh - cLow)) * (c - cLow);
      return {
        subIndex: Math.round(raw),
        cappedAt500: false,
      };
    }
  }

  return {
    subIndex: 500,
    cappedAt500: true,
  };
}

/**
 * Classify an AQI integer into CPCB category metadata.
 * @param {number|null|undefined} aqi
 */
export function getCpcbCategory(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return {
      key: 'unavailable',
      label: 'Unavailable',
      min: null,
      max: null,
      color: '#64748B',
      bgColor: '#F1F5F9',
      healthImpact: 'Insufficient pollutant data to classify air quality.',
    };
  }
  const value = Math.max(0, Math.round(Number(aqi)));
  for (const category of CPCB_CATEGORIES) {
    if (value <= category.max) return category;
  }
  return CPCB_CATEGORIES[CPCB_CATEGORIES.length - 1];
}

/**
 * Compute full CPCB AQI result from available pollutant concentrations.
 * Enforces CPCB data sufficiency: >= 3 pollutants AND at least PM2.5 or PM10.
 * Never invents missing pollutant values.
 *
 * @param {object} pollutants - { pm25, pm10, no2, so2, co, o3 } (co in mg/m3)
 * @param {{ requireThreePollutants?: boolean }} options
 */
export function calculateCpcbAqi(pollutants = {}, options = {}) {
  const { requireThreePollutants = true } = options;
  const subIndices = {};
  const availablePollutants = [];

  for (const key of Object.keys(CPCB_BREAKPOINTS)) {
    const val = pollutants[key];
    const result = calculatePollutantSubIndex(key, val);
    if (result !== null) {
      availablePollutants.push(key);
      subIndices[key] = {
        pollutant: key,
        label: CPCB_BREAKPOINTS[key].label,
        concentration: Number(Number(val).toFixed(3)),
        unit: CPCB_BREAKPOINTS[key].unit,
        averagingPeriod: CPCB_BREAKPOINTS[key].averagingPeriod,
        subIndex: result.subIndex,
        cappedAt500: result.cappedAt500,
      };
    }
  }

  const hasParticulate = availablePollutants.includes('pm25') || availablePollutants.includes('pm10');
  const meetsMinimumCount = availablePollutants.length >= 3;
  const isSufficient = hasParticulate && meetsMinimumCount;

  let insufficiencyReason = null;
  if (!hasParticulate) {
    insufficiencyReason = 'CPCB NAQI requires at least PM2.5 or PM10 data, which is currently missing.';
  } else if (!meetsMinimumCount) {
    insufficiencyReason = `CPCB NAQI requires at least 3 pollutants; only ${availablePollutants.length} (${availablePollutants.join(', ')}) available.`;
  }

  // Determine highest sub-index if any pollutant exists
  let dominant = null;
  for (const entry of Object.values(subIndices)) {
    if (!dominant || entry.subIndex > dominant.subIndex) {
      dominant = entry;
    }
  }

  const canComputeOfficial = isSufficient && dominant !== null;
  const canComputeIndicative = !requireThreePollutants && hasParticulate && dominant !== null;

  const aqi = canComputeOfficial || canComputeIndicative ? dominant.subIndex : null;
  const category = getCpcbCategory(aqi);

  return {
    standard: AQI_STANDARD,
    aqi,
    isOfficialCpcbSufficient: isSufficient,
    isIndicativeOnly: !isSufficient && aqi !== null,
    insufficiencyReason,
    category,
    dominantPollutant: dominant
      ? {
          key: dominant.pollutant,
          label: dominant.label,
          subIndex: dominant.subIndex,
        }
      : null,
    availablePollutants,
    missingPollutants: Object.keys(CPCB_BREAKPOINTS).filter((k) => !availablePollutants.includes(k)),
    subIndices,
  };
}

/**
 * Evaluate environmental reading freshness against current timestamp.
 * @param {string|Date|null|undefined} timestamp
 * @param {number} [nowMs]
 */
export function assessDataFreshness(timestamp, nowMs = Date.now()) {
  if (!timestamp) {
    return {
      status: 'unavailable',
      ageMinutes: null,
      isStale: true,
      label: 'Timestamp unavailable',
    };
  }
  const parsedMs = new Date(timestamp).getTime();
  if (Number.isNaN(parsedMs)) {
    return {
      status: 'unavailable',
      ageMinutes: null,
      isStale: true,
      label: 'Invalid timestamp',
    };
  }

  const ageMinutes = Math.max(0, Math.round((nowMs - parsedMs) / 60000));
  if (ageMinutes <= 120) {
    return {
      status: 'fresh',
      ageMinutes,
      isStale: false,
      label: ageMinutes < 5 ? 'Updated just now' : `Updated ${ageMinutes}m ago`,
    };
  }
  if (ageMinutes <= 360) {
    const hrs = Math.round((ageMinutes / 60) * 10) / 10;
    return {
      status: 'aging',
      ageMinutes,
      isStale: false,
      label: `Aging (${hrs}h old)`,
    };
  }
  const hrs = Math.round(ageMinutes / 60);
  return {
    status: 'stale',
    ageMinutes,
    isStale: true,
    label: `Stale (${hrs}h old)`,
  };
}
