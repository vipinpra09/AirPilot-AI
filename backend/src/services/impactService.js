import {
  createUserAction,
  insertImpactRecord,
  listAllUserActionsLast30Days,
  listUserActions,
} from '../repositories/impactRepository.js';
import { calculateCommuteEmissions } from '../utils/emissions.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const ACTION_TO_MODE = {
  public_transit_commute: 'public_transit',
  carpool_commute: 'carpool',
  cycling_commute: 'cycle',
  walking_commute: 'walk',
  ev_commute: 'ev',
  work_from_home: 'remote',
};

const EXPOSURE_ACTION_TYPES = new Set([
  'hepa_purifier_schedule',
  'window_ventilation_timing',
  'n95_mask_protection',
  'clean_cooking_ventilation',
]);

export function computeActionMetrics(payload) {
  const isExposureAction = EXPOSURE_ACTION_TYPES.has(payload.action_type);
  const benefitDomain = isExposureAction ? 'personal_exposure' : 'environmental_emissions';

  let co2eAvoidedKg = 0;
  let assumptions = {
    note: isExposureAction
      ? 'Personal exposure protection reduces inhaled pollutant dose indoors/outdoors; it does not claim citywide emission reduction.'
      : 'Calculated from transparent transport emission factors.',
  };

  if (!isExposureAction) {
    const mode = ACTION_TO_MODE[payload.action_type];
    if (mode && payload.distance_km > 0 && payload.replaced_mode !== 'none') {
      const calc = calculateCommuteEmissions({
        distanceKm: payload.distance_km,
        chosenMode: mode,
        replacedMode: payload.replaced_mode || 'petrol_car',
      });
      co2eAvoidedKg = calc.co2eAvoidedKg;
      assumptions = calc.assumptions;
    } else if (payload.action_type === 'avoid_waste_burning') {
      co2eAvoidedKg = 0;
      assumptions = {
        methodology: 'Logged open-burning prevention action; direct CO2e depends on biomass volume so not estimated numerically.',
      };
    }
  }

  return {
    benefit_domain: benefitDomain,
    co2e_avoided_kg: co2eAvoidedKg,
    assumptions,
  };
}

export async function logUserAction(db, userId, payload) {
  const metrics = computeActionMetrics(payload);
  const action = await createUserAction(db, userId, {
    action_type: payload.action_type,
    benefit_domain: metrics.benefit_domain,
    title: sanitizePlainText(payload.title, 160),
    distance_km: Number(payload.distance_km || 0),
    replaced_mode: payload.replaced_mode || 'petrol_car',
    co2e_avoided_kg: metrics.co2e_avoided_kg,
    exposure_notes: payload.exposure_notes ? sanitizePlainText(payload.exposure_notes, 500) : null,
    assumptions: metrics.assumptions,
  });

  await insertImpactRecord(db, userId, {
    action_id: action.id,
    period_date: new Date().toISOString().slice(0, 10),
    co2e_avoided_kg: action.co2e_avoided_kg,
    emission_actions_count: metrics.benefit_domain === 'environmental_emissions' ? 1 : 0,
    exposure_actions_count: metrics.benefit_domain === 'personal_exposure' ? 1 : 0,
  });

  return action;
}

export async function getUserActionsPaginated(db, userId, { page, limit }) {
  return listUserActions(db, userId, { page, limit });
}

export async function getImpactSummary(db, userId) {
  const actions30d = await listAllUserActionsLast30Days(db, userId);
  const now = Date.now();
  const weekCutoff = now - 7 * 86400_000;

  let weeklyCo2eAvoidedKg = 0;
  let monthlyCo2eAvoidedKg = 0;
  let weeklyEmissionActions = 0;
  let monthlyEmissionActions = 0;
  let weeklyExposureActions = 0;
  let monthlyExposureActions = 0;

  const dailySeriesMap = new Map();
  const modeCounts = {};

  for (const action of actions30d) {
    const ts = new Date(action.performed_at).getTime();
    const dateKey = new Date(action.performed_at).toISOString().slice(0, 10);
    const avoided = Number(action.co2e_avoided_kg || 0);
    const isEmission = action.benefit_domain === 'environmental_emissions';

    monthlyCo2eAvoidedKg += avoided;
    if (isEmission) monthlyEmissionActions += 1;
    else monthlyExposureActions += 1;

    if (ts >= weekCutoff) {
      weeklyCo2eAvoidedKg += avoided;
      if (isEmission) weeklyEmissionActions += 1;
      else weeklyExposureActions += 1;
    }

    const dayEntry = dailySeriesMap.get(dateKey) || {
      date: dateKey,
      co2eAvoidedKg: 0,
      emissionActions: 0,
      exposureActions: 0,
    };
    dayEntry.co2eAvoidedKg = Number((dayEntry.co2eAvoidedKg + avoided).toFixed(3));
    if (isEmission) dayEntry.emissionActions += 1;
    else dayEntry.exposureActions += 1;
    dailySeriesMap.set(dateKey, dayEntry);

    modeCounts[action.action_type] = (modeCounts[action.action_type] || 0) + 1;
  }

  const achievements = [
    {
      id: 'first_step',
      title: 'Clean Air Starter',
      description: 'Log your first exposure or sustainable commute action.',
      unlocked: actions30d.length >= 1,
    },
    {
      id: 'co2_saver_10',
      title: '10 kg CO₂e Avoided',
      description: 'Avoid at least 10 kg of estimated commute CO₂e over 30 days.',
      unlocked: monthlyCo2eAvoidedKg >= 10,
    },
    {
      id: 'exposure_guardian',
      title: 'Household Exposure Guardian',
      description: 'Complete 5 personal exposure protection actions.',
      unlocked: monthlyExposureActions >= 5,
    },
    {
      id: 'green_commuter',
      title: 'Low-Emission Commuter',
      description: 'Complete 5 lower-emission commute actions.',
      unlocked: monthlyEmissionActions >= 5,
    },
  ];

  return {
    weekly: {
      co2eAvoidedKg: Number(weeklyCo2eAvoidedKg.toFixed(3)),
      emissionActions: weeklyEmissionActions,
      exposureActions: weeklyExposureActions,
      totalActions: weeklyEmissionActions + weeklyExposureActions,
    },
    monthly: {
      co2eAvoidedKg: Number(monthlyCo2eAvoidedKg.toFixed(3)),
      emissionActions: monthlyEmissionActions,
      exposureActions: monthlyExposureActions,
      totalActions: monthlyEmissionActions + monthlyExposureActions,
    },
    dailySeries: Array.from(dailySeriesMap.values()),
    actionBreakdown: modeCounts,
    achievements,
    methodologyNotice:
      'CO₂e avoided figures are estimated against a solo petrol car baseline (0.171 kg CO₂e/pkm) where applicable. Personal exposure actions protect household health without claiming reduced citywide ambient pollution.',
  };
}
