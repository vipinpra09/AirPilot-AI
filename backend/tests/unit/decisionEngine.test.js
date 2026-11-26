import { describe, expect, it } from 'vitest';
import {
  assessHouseholdRisk,
  buildDeterministicDailyPlan,
  buildDeterministicIndoorGuidance,
} from '../../src/services/decisionEngine.js';

describe('Deterministic Decision Engine', () => {
  it('applies stricter protection thresholds when children or older adults are present', () => {
    const healthyAdultRisk = assessHouseholdRisk(140, { has_children: false, has_older_adults: false });
    const familyRisk = assessHouseholdRisk(180, { has_children: true, has_older_adults: false });

    expect(healthyAdultRisk.outdoorExerciseAllowed).toBe(true);
    expect(familyRisk.outdoorExerciseAllowed).toBe(false);
    expect(familyRisk.maskRecommended).toBe(true);
  });

  it('includes explicit non-sensor disclaimer in indoor air guidance', () => {
    const guidance = buildDeterministicIndoorGuidance({
      aqi: 240,
      weather: { windSpeedKmh: 4 },
      profile: { has_hepa_purifier: true },
    });

    expect(guidance.shouldOpenWindows).toBe(false);
    expect(guidance.disclaimer).toContain('does not measure indoor AQI directly');
    expect(guidance.cards.length).toBeGreaterThanOrEqual(4);
  });

  it('builds complete deterministic fallback daily plan with domain separation', () => {
    const plan = buildDeterministicDailyPlan({
      aqData: {
        location: { name: 'Delhi' },
        primary: {
          aqi: 265,
          category: { label: 'Poor' },
          dominantPollutant: { label: 'PM2.5' },
        },
      },
      weather: { windSpeedKmh: 5 },
      profile: { has_hepa_purifier: true },
      forecast: [{ time: '2026-11-26T14:00:00Z', aqi: 190 }],
    });

    expect(plan.generationMode).toBe('deterministic_fallback');
    expect(plan.timeBlocks.morning.whatToDo).toBeTruthy();
    expect(plan.timeBlocks.morning.whyRecommended).toBeTruthy();
    expect(plan.timeBlocks.morning.expectedBenefit).toBeTruthy();
    expect(['personal_exposure', 'environmental_emissions', 'both']).toContain(
      plan.sustainableAction.benefitDomain
    );
  });
});
