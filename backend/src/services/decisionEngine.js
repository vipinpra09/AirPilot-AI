/**
 * Layer 2: Deterministic Environmental Decision Engine.
 *
 * Performs authoritative safety classification, household vulnerability adjustment,
 * indoor ventilation heuristics, and deterministic rule-based recommendations
 * (both standalone and as graceful fallback if Gemini AI is unavailable).
 *
 * Never fabricates measurements; always labels indoor guidance as estimated guidance
 * unless an actual indoor sensor is connected.
 */

export function assessHouseholdRisk(aqi, profile = {}, familyMembers = []) {
  const safeAqi = typeof aqi === 'number' ? aqi : null;
  const hasVulnerable = Boolean(
    profile.has_children ||
      profile.has_older_adults ||
      profile.has_outdoor_workers ||
      (Array.isArray(profile.environmental_sensitivities) && profile.environmental_sensitivities.length > 0) ||
      familyMembers.some((m) => ['child', 'older_adult'].includes(m.age_group) || m.activity_level === 'outdoor_worker')
  );

  if (safeAqi === null) {
    return {
      riskLevel: 'unknown',
      hasVulnerableMembers: hasVulnerable,
      outdoorExerciseAllowed: null,
      maskRecommended: null,
      summary: 'Current AQI could not be determined due to missing particulate data.',
    };
  }

  // Vulnerable households receive stricter protective thresholds
  const effectiveAqi = hasVulnerable ? safeAqi + 35 : safeAqi;

  if (effectiveAqi <= 50) {
    return {
      riskLevel: 'low',
      hasVulnerableMembers: hasVulnerable,
      outdoorExerciseAllowed: true,
      maskRecommended: false,
      summary: 'Air quality is favorable for normal outdoor activities and natural ventilation.',
    };
  }
  if (effectiveAqi <= 100) {
    return {
      riskLevel: 'mild',
      hasVulnerableMembers: hasVulnerable,
      outdoorExerciseAllowed: true,
      maskRecommended: false,
      summary: hasVulnerable
        ? 'Satisfactory air quality, though sensitive family members should avoid strenuous traffic-side exertion.'
        : 'Satisfactory air quality for most routine outdoor activities.',
    };
  }
  if (effectiveAqi <= 200) {
    return {
      riskLevel: 'moderate',
      hasVulnerableMembers: hasVulnerable,
      outdoorExerciseAllowed: !hasVulnerable,
      maskRecommended: hasVulnerable,
      summary:
        'Moderately polluted air. Shorten high-exertion outdoor workouts and avoid peak rush-hour corridors.',
    };
  }
  if (effectiveAqi <= 300) {
    return {
      riskLevel: 'high',
      hasVulnerableMembers: hasVulnerable,
      outdoorExerciseAllowed: false,
      maskRecommended: true,
      summary:
        'Poor air quality. Shift exercise indoors, keep windows closed during smog peaks, and wear a well-fitted N95/KN95 outdoors.',
    };
  }
  return {
    riskLevel: 'critical',
    hasVulnerableMembers: hasVulnerable,
    outdoorExerciseAllowed: false,
    maskRecommended: true,
    summary:
      'Very Poor to Severe air quality. Minimize all non-essential outdoor exposure, run HEPA air purification indoors, and protect vulnerable household members.',
  };
}

/**
 * Deterministic Indoor Air Quality guidance.
 * Explicitly notes that indoor AQI is NOT measured without an indoor sensor.
 */
export function buildDeterministicIndoorGuidance({ aqi, weather = {}, profile = {} }) {
  const safeAqi = typeof aqi === 'number' ? aqi : 120;
  const windSpeed = weather.windSpeedKmh ?? null;
  const hasPurifier = Boolean(profile.has_hepa_purifier);

  const shouldOpenWindows = safeAqi <= 100;
  const ventilationWindowAdvice = shouldOpenWindows
    ? 'Outdoor AQI is <= 100. Cross-ventilate rooms for 20–30 minutes during midday when wind dispersion is stronger.'
    : 'Outdoor AQI exceeds 100. Keep exterior windows sealed during early morning and late evening winter inversion hours; use short midday ventilation only when outdoor AQI dips.';

  const purifierAdvice = hasPurifier
    ? 'Run your HEPA purifier continuously on Auto/Medium in occupied bedrooms and living spaces, keeping doors/windows closed so filtration stays effective.'
    : 'Without a HEPA purifier, reduce indoor dust resuspension (wet mopping instead of dry sweeping), seal window gaps, and avoid indoor combustion (incense, candles, smoking).';

  return {
    disclaimer:
      'Estimated indoor guidance based on outdoor environmental conditions and household setup. AirPilot AI does not measure indoor AQI directly unless paired with an indoor air monitor.',
    estimatedIndoorStatus: safeAqi > 200 ? 'Elevated infiltration risk' : safeAqi > 100 ? 'Moderate infiltration risk' : 'Favorable for ventilation',
    shouldOpenWindows,
    cards: [
      {
        topic: 'Window Opening & Ventilation',
        whatToDo: ventilationWindowAdvice,
        whyRecommended: `Current outdoor AQI is ${aqi ?? 'unavailable'}${windSpeed !== null ? ` with ${windSpeed} km/h wind` : ''}.`,
        expectedBenefit: 'Balances fresh air exchange against outdoor PM2.5 infiltration.',
        benefitDomain: 'personal_exposure',
      },
      {
        topic: 'HEPA Air Purifier & Filter Maintenance',
        whatToDo: purifierAdvice,
        whyRecommended: 'Fine PM2.5 particles infiltrate indoors even with closed windows and settle slowly.',
        expectedBenefit: 'Lowers indoor particulate concentration in sleeping and study areas.',
        benefitDomain: 'personal_exposure',
      },
      {
        topic: 'Cooking & Combustion Sources',
        whatToDo: 'Always run an exhaust hood or cracked kitchen window during frying/tadka, and avoid burning incense sticks, mosquito coils, or candles indoors.',
        whyRecommended: 'Indoor cooking and combustion generate sharp PM2.5 and NO2 spikes far above ambient levels.',
        expectedBenefit: 'Prevents acute indoor particulate spikes while keeping home air cleaner.',
        benefitDomain: 'personal_exposure',
      },
      {
        topic: 'Dust Reduction & Cleaning Practices',
        whatToDo: 'Use damp microfiber cloths and wet mopping instead of dry brooming or unsealed vacuuming; wash bedding weekly.',
        whyRecommended: 'Dry sweeping re-suspends coarse PM10 and settled fine dust back into breathing zones.',
        expectedBenefit: 'Reduces household particulate resuspension and dust irritation.',
        benefitDomain: 'personal_exposure',
      },
    ],
  };
}

/**
 * Deterministic Daily Routine Plan generator (also used as graceful fallback when Gemini fails).
 */
export function buildDeterministicDailyPlan({ aqData, weather, profile = {}, familyMembers = [], forecast = [] }) {
  const aqi = aqData?.primary?.aqi ?? null;
  const categoryLabel = aqData?.primary?.category?.label || 'Unknown';
  const dominant = aqData?.primary?.dominantPollutant?.label || 'Particulate Matter';
  const risk = assessHouseholdRisk(aqi, profile, familyMembers);
  const locationName = aqData?.location?.name || 'your area';

  // Find lowest-AQI window in next 24h forecast if available
  let bestWindow = '13:00–16:00';
  if (Array.isArray(forecast) && forecast.length > 0) {
    const next24 = forecast.slice(0, 24).filter((p) => typeof p.aqi === 'number');
    if (next24.length > 0) {
      const lowest = next24.reduce((min, cur) => (cur.aqi < min.aqi ? cur : min), next24[0]);
      const hr = new Date(lowest.time).getHours();
      bestWindow = `${String(hr).padStart(2, '0')}:00–${String((hr + 2) % 24).padStart(2, '0')}:00`;
    }
  }

  const highPollution = aqi !== null && aqi > 200;
  const moderatePollution = aqi !== null && aqi > 100 && aqi <= 200;

  return {
    generationMode: 'deterministic_fallback',
    summary: `Deterministic safety plan for ${locationName}: CPCB AQI is ${aqi ?? 'unavailable'} (${categoryLabel}), led by ${dominant}. ${risk.summary}`,
    timeBlocks: {
      morning: {
        whatToDo: highPollution || moderatePollution
          ? 'Keep morning workouts indoors and delay opening windows during cool early-morning inversion hours.'
          : 'Enjoy morning outdoor activity and brief cross-ventilation before traffic builds.',
        whyRecommended: `Morning boundary-layer inversion traps ${dominant} close to ground level; current AQI is ${aqi ?? 'N/A'}.`,
        expectedBenefit: 'Reduces peak morning particulate inhalation during higher breathing rates.',
        benefitDomain: 'personal_exposure',
      },
      afternoon: {
        whatToDo: highPollution
          ? `Limit outdoor errands to brief essentials around ${bestWindow} and wear an N95 mask along busy roads.`
          : `Schedule essential outdoor errands or light walks near ${bestWindow} when dispersion typically improves.`,
        whyRecommended: 'Daytime solar warming raises mixing height and lowers surface pollutant concentration.',
        expectedBenefit: 'Shifts unavoidable outdoor tasks into lower-pollution hours.',
        benefitDomain: 'personal_exposure',
      },
      evening: {
        whatToDo: highPollution
          ? 'Use enclosed public transit or carpool with cabin recirculation for the return commute; close exterior windows by dusk.'
          : 'Choose public transit or carpooling for evening travel and keep kitchen exhaust running during dinner prep.',
        whyRecommended: 'Evening rush hour plus cooling temperatures frequently trigger sharp PM2.5 and NO2 accumulation.',
        expectedBenefit: 'Cuts traffic-corridor exposure and avoids solo tailpipe emissions.',
        benefitDomain: 'both',
      },
      night: {
        whatToDo: profile.has_hepa_purifier
          ? 'Run HEPA air purifiers in bedrooms on Quiet/Medium overnight with doors and windows closed.'
          : 'Keep bedroom windows latched overnight, damp-wipe surfaces earlier in the evening, and avoid incense/candles.',
        whyRecommended: 'Nighttime cooling traps residual urban smog near ground level for 8+ sleeping hours.',
        expectedBenefit: 'Protects overnight respiratory recovery for children, adults, and older family members.',
        benefitDomain: 'personal_exposure',
      },
    },
    indoorSuggestions: {
      whatToDo: 'Use exhaust fans while cooking, wet-mop floors instead of dry sweeping, and seal drafty window frames.',
      whyRecommended: 'Indoor combustion and dust resuspension compound infiltrated outdoor smog.',
      expectedBenefit: 'Maintains cleaner indoor breathing zones without relying solely on outdoor air.',
      benefitDomain: 'personal_exposure',
    },
    outdoorGuidance: {
      whatToDo: risk.outdoorExerciseAllowed
        ? 'Outdoor activity is acceptable; prefer parks set back at least 100m from major arterial roads.'
        : 'Pause vigorous outdoor sports today; switch to indoor stretching, yoga, or home workouts.',
      whyRecommended: `Adjusted for household sensitivity profile at AQI ${aqi ?? 'N/A'} (${categoryLabel}).`,
      expectedBenefit: 'Prevents unnecessary deep-lung particulate deposition during high exertion.',
      benefitDomain: 'personal_exposure',
    },
    sustainableAction: {
      whatToDo: highPollution
        ? 'Replace solo petrol/diesel trips with metro/bus transit or telecommuting, and report any local waste burning.'
        : 'Walk, cycle, or take public transit for short local errands instead of starting a cold petrol engine.',
      whyRecommended: 'Cold-start vehicle trips and open burning contribute disproportionately to urban PM2.5 and CO2e.',
      expectedBenefit: 'Lowers personal transport CO2e emissions and local tailpipe exhaust.',
      benefitDomain: 'environmental_emissions',
    },
  };
}
