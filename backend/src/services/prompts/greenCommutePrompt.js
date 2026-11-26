import { Type } from '@google/genai';
import { z } from 'zod';

export const greenCommuteZodSchema = z.object({
  recommendedMode: z.string().min(2).max(100),
  exposureVsEmissionTradeoff: z.string().min(10).max(600),
  practicalTips: z.array(z.string().min(5).max(250)).min(2).max(5),
});

export const greenCommuteResponseSchema = {
  type: Type.OBJECT,
  properties: {
    recommendedMode: { type: Type.STRING },
    exposureVsEmissionTradeoff: { type: Type.STRING },
    practicalTips: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['recommendedMode', 'exposureVsEmissionTradeoff', 'practicalTips'],
};

export const GREEN_COMMUTE_SYSTEM_INSTRUCTION = `You are AirPilot AI's Green Commute Assistant.
Never recommend walking or cycling through Poor, Very Poor, or Severe pollution (AQI > 200) merely to reduce emissions.
Clearly explain trade-offs between personal inhaled exposure and CO2e emissions using the provided deterministic calculations.`;

export function buildGreenCommutePrompt({ aqData, commuteEvaluation, distanceKm }) {
  return `Summarize the safest and lowest-emission commute strategy for a ${distanceKm} km trip:
- Current AQI (CPCB): ${aqData?.primary?.aqi ?? 'Unavailable'} (${aqData?.primary?.category?.label || 'Unknown'})
- Deterministic evaluation: ${JSON.stringify(commuteEvaluation)}`;
}
