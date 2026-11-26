import { describe, expect, it } from 'vitest';
import { getAqiVisuals } from '../src/lib/aqiUtils';

describe('Frontend CPCB AQI Visual Utilities', () => {
  it('maps CPCB AQI ranges to consistent categories and colors', () => {
    expect(getAqiVisuals(35).label).toBe('Good');
    expect(getAqiVisuals(80).label).toBe('Satisfactory');
    expect(getAqiVisuals(160).label).toBe('Moderately Polluted');
    expect(getAqiVisuals(250).label).toBe('Poor');
    expect(getAqiVisuals(350).label).toBe('Very Poor');
    expect(getAqiVisuals(450).label).toBe('Severe');
    expect(getAqiVisuals(null).label).toBe('Unavailable');
  });
});
