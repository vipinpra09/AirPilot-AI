/**
 * Transparent Commute Emission Factors & Exposure vs. Emissions Evaluator.
 *
 * Emission factors in kg CO2e per passenger-km (conservative averages derived from
 * India GHG Program / DEFRA transport emission factors).
 * All assumptions are surfaced transparently in API responses and UI.
 */

export const EMISSION_FACTORS_KG_PER_KM = {
  petrol_car: {
    label: 'Petrol Car (Solo)',
    kgPerKm: 0.171,
    source: 'Average mid-size petrol passenger car (1 occupant)',
  },
  diesel_car: {
    label: 'Diesel Car (Solo)',
    kgPerKm: 0.168,
    source: 'Average mid-size diesel passenger car (1 occupant)',
  },
  two_wheeler: {
    label: 'Petrol Two-Wheeler',
    kgPerKm: 0.056,
    source: 'Average 110-150cc petrol motorcycle/scooter',
  },
  carpool: {
    label: 'Carpool (3 occupants)',
    kgPerKm: 0.057,
    source: 'Petrol car emissions divided across 3 passengers',
  },
  ev: {
    label: 'Electric Vehicle (Grid-charged)',
    kgPerKm: 0.068,
    source: 'Grid electricity emission intensity factor for urban EV',
  },
  public_transit: {
    label: 'Metro / Urban Bus Transit',
    kgPerKm: 0.041,
    source: 'Weighted urban metro & city bus per-passenger average',
  },
  cycle: {
    label: 'Bicycle',
    kgPerKm: 0.0,
    source: 'Zero direct tailpipe emissions',
  },
  walk: {
    label: 'Walking',
    kgPerKm: 0.0,
    source: 'Zero direct tailpipe emissions',
  },
  remote: {
    label: 'Work / Study from Home',
    kgPerKm: 0.0,
    source: 'Avoids commute trip emissions',
  },
};

/**
 * Calculate CO2e emissions and savings for a commute trip.
 * @param {object} params
 * @param {number} params.distanceKm
 * @param {string} params.chosenMode
 * @param {string} [params.replacedMode='petrol_car']
 */
export function calculateCommuteEmissions({ distanceKm, chosenMode, replacedMode = 'petrol_car' }) {
  const safeDistance = Math.max(0, Number(distanceKm) || 0);
  const chosen = EMISSION_FACTORS_KG_PER_KM[chosenMode] || EMISSION_FACTORS_KG_PER_KM.public_transit;
  const baseline = EMISSION_FACTORS_KG_PER_KM[replacedMode] || EMISSION_FACTORS_KG_PER_KM.petrol_car;

  const chosenKg = Number((safeDistance * chosen.kgPerKm).toFixed(3));
  const baselineKg = Number((safeDistance * baseline.kgPerKm).toFixed(3));
  const avoidedKg = Number(Math.max(0, baselineKg - chosenKg).toFixed(3));

  return {
    distanceKm: safeDistance,
    chosenMode,
    chosenLabel: chosen.label,
    chosenKgCo2e: chosenKg,
    baselineMode: replacedMode,
    baselineLabel: baseline.label,
    baselineKgCo2e: baselineKg,
    co2eAvoidedKg: avoidedKg,
    assumptions: {
      chosenFactorKgPerKm: chosen.kgPerKm,
      chosenSource: chosen.source,
      baselineFactorKgPerKm: baseline.kgPerKm,
      baselineSource: baseline.source,
      methodology: 'Distance (km) x mode factor (kg CO2e/pkm); savings = max(0, baseline - chosen).',
    },
  };
}

/**
 * Evaluate green commute options balancing BOTH environmental emissions AND personal exposure.
 * Never recommends walking/cycling in Poor/Very Poor/Severe AQI solely to cut emissions.
 */
export function evaluateCommuteOptions({ distanceKm = 8, aqi = null, hasVulnerableMembers = false }) {
  const safeAqi = typeof aqi === 'number' ? aqi : null;
  const highPollution = safeAqi !== null && safeAqi > 200;
  const moderatePollution = safeAqi !== null && safeAqi > 100 && safeAqi <= 200;

  const modes = ['public_transit', 'carpool', 'ev', 'cycle', 'walk', 'remote'];

  const comparisons = modes.map((mode) => {
    const emission = calculateCommuteEmissions({
      distanceKm,
      chosenMode: mode,
      replacedMode: 'petrol_car',
    });

    let exposureRisk = 'moderate';
    let exposureNote = 'Moderate outdoor air exposure depending on ventilation.';
    let recommended = true;

    if (mode === 'walk' || mode === 'cycle') {
      if (highPollution) {
        exposureRisk = 'high';
        recommended = false;
        exposureNote =
          'Not recommended at current AQI (>200). Increased breathing rate during walking/cycling raises inhaled PM2.5 dose significantly.';
      } else if (moderatePollution) {
        exposureRisk = hasVulnerableMembers ? 'high' : 'elevated';
        recommended = !hasVulnerableMembers && distanceKm <= 4;
        exposureNote =
          'Elevated particulate inhalation risk during Moderate AQI (101–200). Keep trips short, use low-traffic lanes, or switch to enclosed transit.';
      } else {
        exposureRisk = 'low';
        exposureNote = 'Safe outdoor air quality for active travel.';
      }
    } else if (mode === 'public_transit') {
      exposureRisk = highPollution ? 'moderate' : 'low';
      exposureNote = highPollution
        ? 'Prefer air-conditioned enclosed metro/bus with filtered air and wear an N95 mask at stations.'
        : 'Enclosed transit keeps inhaled dose lower than open roads while cutting per-passenger emissions.';
    } else if (mode === 'carpool' || mode === 'ev') {
      exposureRisk = 'low';
      exposureNote = 'Use cabin recirculation mode during peak traffic or smog episodes to limit particulate ingress.';
    } else if (mode === 'remote') {
      exposureRisk = 'minimal';
      exposureNote = 'Eliminates commute tailpipe emissions and outdoor traffic-corridor exposure.';
    }

    return {
      mode,
      label: emission.chosenLabel,
      emissionsKgCo2e: emission.chosenKgCo2e,
      co2eAvoidedVsPetrolCarKg: emission.co2eAvoidedKg,
      exposureRisk,
      recommended,
      exposureNote,
      assumptions: emission.assumptions,
    };
  });

  return {
    distanceKm,
    aqiReference: safeAqi,
    tradeOffSummary: highPollution
      ? 'Air quality is Poor or worse (AQI > 200). Prioritize reducing personal PM2.5 inhalation via enclosed public transit, carpooling with cabin recirculation, or remote work rather than walking/cycling.'
      : moderatePollution
        ? 'Air quality is Moderately Polluted (AQI 101–200). Public transit or carpooling balances lower emissions with lower inhaled pollution.'
        : 'Air quality is Good/Satisfactory. Walking, cycling, and public transit deliver both low personal exposure and low emissions.',
    options: comparisons,
  };
}
