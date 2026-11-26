import { describe, expect, it } from 'vitest';
import { calculateCommuteEmissions, evaluateCommuteOptions } from '../../src/utils/emissions.js';

describe('Emissions & Green Commute Trade-off Engine', () => {
  it('calculates transparent CO2e avoided vs solo petrol car', () => {
    const res = calculateCommuteEmissions({
      distanceKm: 10,
      chosenMode: 'public_transit',
      replacedMode: 'petrol_car',
    });
    // Petrol: 10 * 0.171 = 1.71 kg, Transit: 10 * 0.041 = 0.41 kg -> avoided 1.30 kg
    expect(res.baselineKgCo2e).toBe(1.71);
    expect(res.chosenKgCo2e).toBe(0.41);
    expect(res.co2eAvoidedKg).toBe(1.3);
    expect(res.assumptions.methodology).toBeTruthy();
  });

  it('never recommends walking or cycling during Poor/Very Poor/Severe AQI (>200)', () => {
    const evalHigh = evaluateCommuteOptions({
      distanceKm: 5,
      aqi: 315,
      hasVulnerableMembers: false,
    });
    const walk = evalHigh.options.find((o) => o.mode === 'walk');
    const cycle = evalHigh.options.find((o) => o.mode === 'cycle');
    const transit = evalHigh.options.find((o) => o.mode === 'public_transit');

    expect(walk.recommended).toBe(false);
    expect(walk.exposureRisk).toBe('high');
    expect(cycle.recommended).toBe(false);
    expect(transit.recommended).toBe(true);
  });

  it('recommends active modes when AQI is Good', () => {
    const evalGood = evaluateCommuteOptions({ distanceKm: 3, aqi: 38 });
    const walk = evalGood.options.find((o) => o.mode === 'walk');
    expect(walk.recommended).toBe(true);
    expect(walk.exposureRisk).toBe('low');
  });
});
