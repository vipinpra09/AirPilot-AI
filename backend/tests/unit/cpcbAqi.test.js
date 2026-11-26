import { describe, expect, it } from 'vitest';
import {
  assessDataFreshness,
  calculateCpcbAqi,
  calculatePollutantSubIndex,
  getCpcbCategory,
} from '../../src/utils/cpcbAqi.js';

describe('CPCB NAQI Calculation Engine', () => {
  it('computes exact CPCB PM2.5 breakpoint boundaries', () => {
    expect(calculatePollutantSubIndex('pm25', 0).subIndex).toBe(0);
    expect(calculatePollutantSubIndex('pm25', 30).subIndex).toBe(50);
    expect(calculatePollutantSubIndex('pm25', 60).subIndex).toBe(100);
    expect(calculatePollutantSubIndex('pm25', 90).subIndex).toBe(200);
    expect(calculatePollutantSubIndex('pm25', 120).subIndex).toBe(300);
    expect(calculatePollutantSubIndex('pm25', 250).subIndex).toBe(400);
    expect(calculatePollutantSubIndex('pm25', 380).subIndex).toBe(500);
    expect(calculatePollutantSubIndex('pm25', 450)).toEqual({ subIndex: 500, cappedAt500: true });
  });

  it('returns null for missing or negative pollutant readings without inventing data', () => {
    expect(calculatePollutantSubIndex('pm25', null)).toBeNull();
    expect(calculatePollutantSubIndex('pm25', undefined)).toBeNull();
    expect(calculatePollutantSubIndex('pm10', -5)).toBeNull();
  });

  it('enforces official CPCB 3-pollutant sufficiency rule including PM2.5 or PM10', () => {
    const insufficientCount = calculateCpcbAqi({ pm25: 75, no2: 45 }, { requireThreePollutants: true });
    expect(insufficientCount.isOfficialCpcbSufficient).toBe(false);
    expect(insufficientCount.aqi).toBeNull();
    expect(insufficientCount.insufficiencyReason).toContain('at least 3 pollutants');

    const missingParticulate = calculateCpcbAqi({ no2: 60, so2: 20, o3: 80 }, { requireThreePollutants: true });
    expect(missingParticulate.isOfficialCpcbSufficient).toBe(false);
    expect(missingParticulate.aqi).toBeNull();
    expect(missingParticulate.insufficiencyReason).toContain('PM2.5 or PM10');
  });

  it('selects highest sub-index as overall AQI and dominant pollutant', () => {
    const result = calculateCpcbAqi({
      pm25: 105, // Poor (between 90->200 and 120->300 => 250)
      pm10: 140, // Moderately polluted (~127)
      no2: 50,   // Satisfactory (~63)
      co: 1.5,   // Satisfactory (75)
    });

    expect(result.isOfficialCpcbSufficient).toBe(true);
    expect(result.aqi).toBe(250);
    expect(result.category.label).toBe('Poor');
    expect(result.dominantPollutant.key).toBe('pm25');
    expect(result.missingPollutants).toEqual(expect.arrayContaining(['so2', 'o3']));
  });

  it('classifies AQI categories accurately', () => {
    expect(getCpcbCategory(32).label).toBe('Good');
    expect(getCpcbCategory(88).label).toBe('Satisfactory');
    expect(getCpcbCategory(145).label).toBe('Moderately Polluted');
    expect(getCpcbCategory(245).label).toBe('Poor');
    expect(getCpcbCategory(355).label).toBe('Very Poor');
    expect(getCpcbCategory(440).label).toBe('Severe');
    expect(getCpcbCategory(null).label).toBe('Unavailable');
  });

  it('evaluates data freshness for fresh, aging, stale, and missing timestamps', () => {
    const now = Date.parse('2026-11-26T12:00:00Z');
    expect(assessDataFreshness('2026-11-26T11:30:00Z', now).status).toBe('fresh');
    expect(assessDataFreshness('2026-11-26T08:00:00Z', now).status).toBe('aging');
    expect(assessDataFreshness('2026-11-26T02:00:00Z', now).status).toBe('stale');
    expect(assessDataFreshness('2026-11-26T02:00:00Z', now).isStale).toBe(true);
    expect(assessDataFreshness(null, now).status).toBe('unavailable');
  });
});
