import { Type } from '@google/genai';
import { z } from 'zod';

const recommendationItemZod = z.object({
  whatToDo: z.string().min(5).max(500),
  whyRecommended: z.string().min(5).max(500),
  expectedBenefit: z.string().min(5).max(400),
  benefitDomain: z.enum(['personal_exposure', 'environmental_emissions', 'both']),
});

export const dailyPlanZodSchema = z.object({
  summary: z.string().min(10).max(600),
  timeBlocks: z.object({
    morning: recommendationItemZod,
    afternoon: recommendationItemZod,
    evening: recommendationItemZod,
    night: recommendationItemZod,
  }),
  indoorSuggestions: recommendationItemZod,
  outdoorGuidance: recommendationItemZod,
  sustainableAction: recommendationItemZod,
});

const itemSchema = {
  type: Type.OBJECT,
  properties: {
    whatToDo: { type: Type.STRING, description: 'Specific, actionable step the user should take.' },
    whyRecommended: { type: Type.STRING, description: 'Reason tied strictly to the provided AQI, weather, and household profile.' },
    expectedBenefit: { type: Type.STRING, description: 'Clear expected benefit.' },
    benefitDomain: {
      type: Type.STRING,
      enum: ['personal_exposure', 'environmental_emissions', 'both'],
      description: 'Whether this reduces personal exposure, environmental emissions, or both.',
    },
  },
  required: ['whatToDo', 'whyRecommended', 'expectedBenefit', 'benefitDomain'],
};

export const dailyPlanResponseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    timeBlocks: {
      type: Type.OBJECT,
      properties: {
        morning: itemSchema,
        afternoon: itemSchema,
        evening: itemSchema,
        night: itemSchema,
      },
      required: ['morning', 'afternoon', 'evening', 'night'],
    },
    indoorSuggestions: itemSchema,
    outdoorGuidance: itemSchema,
    sustainableAction: itemSchema,
  },
  required: ['summary', 'timeBlocks', 'indoorSuggestions', 'outdoorGuidance', 'sustainableAction'],
};

export const DAILY_PLAN_SYSTEM_INSTRUCTION = `You are AirPilot AI, an environmental intelligence assistant.
Rules:
1. Use ONLY the verified environmental measurements, forecasts, and household preferences provided in the prompt context. Never invent numbers, stations, or forecasts.
2. Never diagnose medical conditions. Frame advice around exposure management and practical air quality habits.
3. Explicitly distinguish personal exposure reduction from environmental emissions reduction.
4. Never recommend walking or cycling outdoors through Poor, Very Poor, or Severe AQI (>200) merely to cut emissions.
5. Do not claim to measure indoor air quality unless an indoor sensor reading is explicitly provided.`;

export function buildDailyPlanPrompt({ aqData, weather, profile, familyMembers, forecast }) {
  const compactForecast = (forecast || []).slice(0, 12).map((p) => ({
    time: p.time,
    aqi: p.aqi,
    pm25: p.pm25,
  }));

  return `Generate a personalized daily air quality routine plan for today.
Environmental Context (CPCB India AQI Standard):
- Location: ${aqData?.location?.name || 'Unknown'}
- Current AQI: ${aqData?.primary?.aqi ?? 'Unavailable'} (${aqData?.primary?.category?.label || 'Unknown'})
- Data Type & Source: ${aqData?.primary?.dataType} via ${aqData?.primary?.sourceName}
- Freshness: ${aqData?.primary?.freshness?.label}
- Dominant Pollutant: ${aqData?.primary?.dominantPollutant?.label || 'Unavailable'}
- Pollutants: ${JSON.stringify(aqData?.primary?.pollutants || {})}
- Weather: Temp ${weather?.temperatureC ?? 'N/A'}°C, Humidity ${weather?.humidityPct ?? 'N/A'}%, Wind ${weather?.windSpeedKmh ?? 'N/A'} km/h (${weather?.windCardinal || 'N/A'})
- Next 12h Forecast: ${JSON.stringify(compactForecast)}

Household Preferences:
- Household size: ${profile?.household_size ?? 1}
- Children present: ${Boolean(profile?.has_children)}
- Older adults present: ${Boolean(profile?.has_older_adults)}
- Outdoor workers present: ${Boolean(profile?.has_outdoor_workers)}
- Exercise habit: ${profile?.exercise_habit || 'moderate'}
- Preferred commute: ${profile?.preferred_commute || 'public_transit'}
- HEPA purifier available: ${Boolean(profile?.has_hepa_purifier)}
- Sensitivities: ${(profile?.environmental_sensitivities || []).join(', ') || 'none specified'}
- Schedule: ${JSON.stringify(profile?.daily_schedule || {})}
- Family members summary: ${JSON.stringify((familyMembers || []).slice(0, 6).map((m) => ({ ageGroup: m.age_group, activity: m.activity_level, commute: m.commute_mode })))}`;
}
