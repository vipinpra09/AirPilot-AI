import { describe, expect, it, vi } from 'vitest';
import { verifyImageMagicBytes } from '../../src/services/communityService.js';
import { computeActionMetrics } from '../../src/services/impactService.js';

describe('Ownership, Upload Signature & Impact Domain Separation', () => {
  it('separates personal exposure actions from environmental emission reductions', () => {
    const exposureAction = computeActionMetrics({
      action_type: 'hepa_purifier_schedule',
      distance_km: 15, // even if passed, exposure actions never fabricate CO2e savings
      replaced_mode: 'petrol_car',
    });
    expect(exposureAction.benefit_domain).toBe('personal_exposure');
    expect(exposureAction.co2e_avoided_kg).toBe(0);

    const transitAction = computeActionMetrics({
      action_type: 'public_transit_commute',
      distance_km: 10,
      replaced_mode: 'petrol_car',
    });
    expect(transitAction.benefit_domain).toBe('environmental_emissions');
    expect(transitAction.co2e_avoided_kg).toBe(1.3);
  });

  it('validates image magic bytes to block spoofed non-image uploads', () => {
    const fakeScriptBuffer = Buffer.from('<script>alert("xss")</script>123456');
    expect(verifyImageMagicBytes(fakeScriptBuffer, 'image/jpeg')).toBe(false);
    expect(verifyImageMagicBytes(fakeScriptBuffer, 'image/png')).toBe(false);

    const validJpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(verifyImageMagicBytes(validJpegHeader, 'image/jpeg')).toBe(true);

    const validPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(verifyImageMagicBytes(validPngHeader, 'image/png')).toBe(true);
  });
});
