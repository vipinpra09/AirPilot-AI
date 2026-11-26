import { Type } from '@google/genai';
import { z } from 'zod';

export const indoorAirZodSchema = z.object({
  headline: z.string().min(8).max(300),
  ventilationWindowAdvice: z.string().min(10).max(500),
  filtrationAndCleaningTips: z.array(z.string().min(5).max(250)).min(2).max(5),
  cookingAndSourceControl: z.array(z.string().min(5).max(250)).min(2).max(4),
  estimationDisclaimer: z.string().min(10).max(300),
});

export const indoorAirResponseSchema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    ventilationWindowAdvice: { type: Type.STRING },
    filtrationAndCleaningTips: { type: Type.ARRAY, items: { type: Type.STRING } },
    cookingAndSourceControl: { type: Type.ARRAY, items: { type: Type.STRING } },
    estimationDisclaimer: { type: Type.STRING },
  },
  required: ['headline', 'ventilationWindowAdvice', 'filtrationAndCleaningTips', 'cookingAndSourceControl', 'estimationDisclaimer'],
};

export const INDOOR_AIR_SYSTEM_INSTRUCTION = `You are AirPilot AI's Indoor Air Advisor.
Never claim to have measured indoor AQI without an actual indoor sensor. Clearly label guidance as outdoor-informed estimates.`;

export function buildIndoorAirPrompt({ aqData, weather, profile }) {
  return `Provide tailored indoor air quality guidance:
- Outdoor AQI (CPCB): ${aqData?.primary?.aqi ?? 'Unavailable'} (${aqData?.primary?.category?.label || 'Unknown'})
- PM2.5: ${aqData?.primary?.pollutants?.pm25 ?? 'N/A'} ug/m3, PM10: ${aqData?.primary?.pollutants?.pm10 ?? 'N/A'} ug/m3
- Wind: ${weather?.windSpeedKmh ?? 'N/A'} km/h, Humidity: ${weather?.humidityPct ?? 'N/A'}%
- Household has HEPA purifier: ${Boolean(profile?.has_hepa_purifier)} (count: ${profile?.purifier_count ?? 0})
- Children: ${Boolean(profile?.has_children)}, Older adults: ${Boolean(profile?.has_older_adults)}
- Household size: ${profile?.household_size ?? 1}`;
}
