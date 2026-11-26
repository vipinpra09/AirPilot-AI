import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../src/config/env.js';
import {
  __testables,
  explainAqiWithFallback,
  generateChatReplyWithFallback,
  generateDailyPlanWithFallback,
} from '../../src/services/geminiService.js';

describe('Gemini Intelligence Service & Graceful Fallback', () => {
  const originalGeminiConfigured = env.isGeminiConfigured;

  beforeEach(() => {
    env.isGeminiConfigured = false;
  });

  afterEach(() => {
    env.isGeminiConfigured = originalGeminiConfigured;
  });

  const sampleAq = {
    location: { name: 'Bengaluru', latitude: 12.97, longitude: 77.59 },
    primary: {
      aqi: 92,
      category: { label: 'Satisfactory', healthImpact: 'Minor impact for sensitive individuals.' },
      dominantPollutant: { label: 'PM2.5', subIndex: 92 },
      pollutants: { pm25: 55, pm10: 84, no2: 28, so2: 12, co: 0.7, o3: 45 },
      dataType: 'fallback_modeled',
      sourceName: 'Open-Meteo CAMS Air Quality Model',
      freshness: { label: 'Updated just now' },
      insufficiencyReason: null,
    },
  };

  it('rejects malformed AI JSON via strict Zod validation', () => {
    expect(() =>
      __testables.dailyPlanZodSchema.parse({
        summary: 'Short', // fails min(10) and missing fields
      })
    ).toThrow();
  });

  it('falls back deterministically for daily plan when Gemini key is absent', async () => {
    const plan = await generateDailyPlanWithFallback({
      aqData: sampleAq,
      weather: { temperatureC: 24, humidityPct: 60, windSpeedKmh: 10 },
      profile: { household_size: 3 },
      familyMembers: [],
      forecast: [],
    });

    expect(plan.aiAvailable).toBe(false);
    expect(plan.generationMode).toBe('deterministic_fallback');
    expect(plan.timeBlocks.morning.whatToDo).toBeTruthy();
  });

  it('falls back gracefully for chatbot & AQI explainer when Gemini is unavailable', async () => {
    const reply = await generateChatReplyWithFallback({
      userMessage: 'Should I open my windows today?',
      history: [],
      aqData: sampleAq,
      weather: { temperatureC: 24, windSpeedKmh: 10 },
      profile: {},
    });

    expect(reply.aiAvailable).toBe(false);
    expect(reply.answerMarkdown).toContain('92');
    expect(reply.suggestedFollowUps.length).toBeGreaterThan(0);

    const explained = await explainAqiWithFallback({ aqData: sampleAq, weather: {} });
    expect(explained.plainLanguageSummary).toContain('Bengaluru');
  });
});
