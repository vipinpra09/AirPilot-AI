import { Type } from '@google/genai';
import { z } from 'zod';

export const aqiExplainZodSchema = z.object({
  plainLanguageSummary: z.string().min(10).max(700),
  keyDrivers: z.array(z.string().min(3).max(240)).min(1).max(5),
  weatherInteraction: z.string().min(10).max(450),
  actionableTakeaways: z.array(z.string().min(5).max(240)).min(2).max(5),
  dataLimitations: z.string().min(5).max(350),
});

export const aqiExplainResponseSchema = {
  type: Type.OBJECT,
  properties: {
    plainLanguageSummary: { type: Type.STRING },
    keyDrivers: { type: Type.ARRAY, items: { type: Type.STRING } },
    weatherInteraction: { type: Type.STRING },
    actionableTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
    dataLimitations: { type: Type.STRING },
  },
  required: ['plainLanguageSummary', 'keyDrivers', 'weatherInteraction', 'actionableTakeaways', 'dataLimitations'],
};

export const AQI_EXPLAIN_SYSTEM_INSTRUCTION = `You are AirPilot AI. Explain CPCB India AQI conditions in clear, accessible everyday language for families.
Use ONLY the numbers supplied. Clearly note if data is modeled/fallback or stale, and never diagnose medical conditions.`;

export function buildAqiExplainPrompt({ aqData, weather }) {
  return `Explain today's air quality clearly:
- Location: ${aqData?.location?.name || 'Unknown'}
- Standard: Indian CPCB NAQI
- AQI: ${aqData?.primary?.aqi ?? 'Unavailable'} (${aqData?.primary?.category?.label || 'Unknown'})
- Dominant Pollutant: ${aqData?.primary?.dominantPollutant?.label || 'Unavailable'}
- Pollutants: ${JSON.stringify(aqData?.primary?.pollutants || {})}
- Data Type: ${aqData?.primary?.dataType} (${aqData?.primary?.sourceName})
- Freshness: ${aqData?.primary?.freshness?.label}
- CPCB Sufficiency: ${aqData?.primary?.isOfficialCpcbSufficient ? 'Meets >=3 pollutant rule' : aqData?.primary?.insufficiencyReason || 'Partial data'}
- Weather: Temp ${weather?.temperatureC ?? 'N/A'}°C, Humidity ${weather?.humidityPct ?? 'N/A'}%, Wind ${weather?.windSpeedKmh ?? 'N/A'} km/h (${weather?.dispersionHint || ''})`;
}
