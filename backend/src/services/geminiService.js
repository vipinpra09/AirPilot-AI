import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { sanitizeForPrompt } from '../utils/sanitize.js';
import {
  DAILY_PLAN_SYSTEM_INSTRUCTION,
  buildDailyPlanPrompt,
  dailyPlanResponseSchema,
  dailyPlanZodSchema,
} from './prompts/dailyPlanPrompt.js';
import {
  AQI_EXPLAIN_SYSTEM_INSTRUCTION,
  aqiExplainResponseSchema,
  aqiExplainZodSchema,
  buildAqiExplainPrompt,
} from './prompts/aqiExplainPrompt.js';
import {
  INDOOR_AIR_SYSTEM_INSTRUCTION,
  buildIndoorAirPrompt,
  indoorAirResponseSchema,
  indoorAirZodSchema,
} from './prompts/indoorAirPrompt.js';
import {
  GREEN_COMMUTE_SYSTEM_INSTRUCTION,
  buildGreenCommutePrompt,
  greenCommuteResponseSchema,
  greenCommuteZodSchema,
} from './prompts/greenCommutePrompt.js';
import {
  CHATBOT_SYSTEM_INSTRUCTION,
  buildChatbotPrompt,
  chatbotResponseSchema,
  chatbotZodSchema,
} from './prompts/chatbotPrompt.js';
import {
  COMMUNITY_SUMMARY_SYSTEM_INSTRUCTION,
  buildCommunitySummaryPrompt,
  communitySummaryResponseSchema,
  communitySummaryZodSchema,
} from './prompts/communitySummaryPrompt.js';
import {
  assessHouseholdRisk,
  buildDeterministicDailyPlan,
  buildDeterministicIndoorGuidance,
} from './decisionEngine.js';

let genAiClient = null;

function getGeminiClient() {
  if (!env.isGeminiConfigured) return null;
  if (!genAiClient) {
    genAiClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return genAiClient;
}

function isRetryableGeminiError(err) {
  const status = err?.status || err?.statusCode;
  if (status === 429 || (status >= 500 && status < 600)) return true;
  if (err?.code === 'GEMINI_TIMEOUT' || err?.name === 'AbortError') return true;
  return false;
}

/**
 * Execute a structured JSON Gemini call with timeout, single transient retry,
 * and strict Zod validation.
 */
async function generateStructuredJson({ systemInstruction, contents, responseSchema, zodSchema, maxOutputTokens = 1400 }) {
  const client = getGeminiClient();
  if (!client) {
    const err = new Error('Gemini API key is not configured on the server.');
    err.code = 'GEMINI_UNCONFIGURED';
    throw err;
  }

  let lastError = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const apiPromise = client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.35,
          maxOutputTokens,
        },
      });

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          const tErr = new Error(`Gemini request timed out after ${env.GEMINI_TIMEOUT_MS}ms`);
          tErr.code = 'GEMINI_TIMEOUT';
          reject(tErr);
        }, env.GEMINI_TIMEOUT_MS);
      });

      const response = await Promise.race([apiPromise, timeoutPromise]);
      const rawText = response?.text;
      if (!rawText || typeof rawText !== 'string') {
        const emptyErr = new Error('Gemini returned an empty response');
        emptyErr.code = 'GEMINI_EMPTY_RESPONSE';
        throw emptyErr;
      }

      const parsedJson = JSON.parse(rawText);
      const validated = zodSchema.parse(parsedJson);
      return validated;
    } catch (err) {
      lastError = err;
      logger.warn('Gemini structured generation attempt failed', {
        attempt,
        code: err.code || err.name,
        message: err.message,
      });

      if (attempt < maxAttempts && isRetryableGeminiError(err)) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      break;
    }
  }

  throw lastError;
}

export async function generateDailyPlanWithFallback({ aqData, weather, profile, familyMembers, forecast }) {
  try {
    const aiPlan = await generateStructuredJson({
      systemInstruction: DAILY_PLAN_SYSTEM_INSTRUCTION,
      contents: buildDailyPlanPrompt({ aqData, weather, profile, familyMembers, forecast }),
      responseSchema: dailyPlanResponseSchema,
      zodSchema: dailyPlanZodSchema,
      maxOutputTokens: 1600,
    });

    return {
      ...aiPlan,
      generationMode: 'gemini',
      aiAvailable: true,
      modelUsed: env.GEMINI_MODEL,
      fallbackReason: null,
    };
  } catch (err) {
    const fallback = buildDeterministicDailyPlan({ aqData, weather, profile, familyMembers, forecast });
    return {
      ...fallback,
      aiAvailable: false,
      modelUsed: null,
      fallbackReason:
        err.code === 'GEMINI_UNCONFIGURED'
          ? 'AI service not configured; showing deterministic safety plan.'
          : 'AI service temporarily unavailable; showing deterministic safety plan.',
    };
  }
}

export async function explainAqiWithFallback({ aqData, weather }) {
  const aqi = aqData?.primary?.aqi ?? null;
  const category = aqData?.primary?.category;
  const dominant = aqData?.primary?.dominantPollutant;
  const freshness = aqData?.primary?.freshness;

  try {
    const ai = await generateStructuredJson({
      systemInstruction: AQI_EXPLAIN_SYSTEM_INSTRUCTION,
      contents: buildAqiExplainPrompt({ aqData, weather }),
      responseSchema: aqiExplainResponseSchema,
      zodSchema: aqiExplainZodSchema,
      maxOutputTokens: 900,
    });
    return { ...ai, aiAvailable: true, generationMode: 'gemini' };
  } catch {
    return {
      aiAvailable: false,
      generationMode: 'deterministic_fallback',
      plainLanguageSummary:
        aqi !== null
          ? `The current Indian CPCB AQI in ${aqData?.location?.name || 'this area'} is ${aqi} (${category?.label}), primarily driven by ${dominant?.label || 'particulate matter'}. ${category?.healthImpact || ''}`
          : `AQI data is currently unavailable for ${aqData?.location?.name || 'this area'} due to missing particulate readings.`,
      keyDrivers: [
        dominant
          ? `${dominant.label} is the dominant pollutant with sub-index ${dominant.subIndex}.`
          : 'Insufficient pollutant readings to isolate dominant driver.',
        `Source: ${aqData?.primary?.sourceName || 'Unknown'} (${aqData?.primary?.dataType || 'unknown'}).`,
      ],
      weatherInteraction:
        weather?.dispersionHint || 'Wind and humidity measurements help determine how fast pollutants disperse.',
      actionableTakeaways: [
        aqi > 200
          ? 'Avoid prolonged outdoor exertion and wear a fitted N95 mask on busy roads.'
          : 'Plan outdoor activities during midday hours when dispersion is stronger.',
        'Monitor hourly forecasts before opening windows for cross-ventilation.',
      ],
      dataLimitations: `${freshness?.label || 'Freshness unknown'}. ${aqData?.primary?.insufficiencyReason || 'Calculated per CPCB NAQI rules.'}`,
    };
  }
}

export async function generateIndoorGuidanceWithFallback({ aqData, weather, profile }) {
  const deterministic = buildDeterministicIndoorGuidance({
    aqi: aqData?.primary?.aqi ?? null,
    weather,
    profile,
  });

  try {
    const ai = await generateStructuredJson({
      systemInstruction: INDOOR_AIR_SYSTEM_INSTRUCTION,
      contents: buildIndoorAirPrompt({ aqData, weather, profile }),
      responseSchema: indoorAirResponseSchema,
      zodSchema: indoorAirZodSchema,
      maxOutputTokens: 900,
    });
    return {
      ...deterministic,
      aiGuidance: ai,
      aiAvailable: true,
    };
  } catch {
    return {
      ...deterministic,
      aiGuidance: null,
      aiAvailable: false,
    };
  }
}

export async function generateCommuteAdviceWithFallback({ aqData, commuteEvaluation, distanceKm }) {
  try {
    const ai = await generateStructuredJson({
      systemInstruction: GREEN_COMMUTE_SYSTEM_INSTRUCTION,
      contents: buildGreenCommutePrompt({ aqData, commuteEvaluation, distanceKm }),
      responseSchema: greenCommuteResponseSchema,
      zodSchema: greenCommuteZodSchema,
      maxOutputTokens: 700,
    });
    return { ...ai, aiAvailable: true };
  } catch {
    const best = commuteEvaluation.options.find((o) => o.recommended) || commuteEvaluation.options[0];
    return {
      aiAvailable: false,
      recommendedMode: best?.label || 'Public Transit',
      exposureVsEmissionTradeoff: commuteEvaluation.tradeOffSummary,
      practicalTips: [
        'Use enclosed transit with air filtration when AQI exceeds 200.',
        'Enable cabin air recirculation in vehicles during heavy traffic.',
        'Combine errands into single trips to lower total emissions and exposure.',
      ],
    };
  }
}

export async function generateChatReplyWithFallback({ userMessage, history, aqData, weather, profile }) {
  const { sanitized, flaggedInjection } = sanitizeForPrompt(userMessage, 1500);
  if (!sanitized) {
    const err = new Error('Message cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const ai = await generateStructuredJson({
      systemInstruction: CHATBOT_SYSTEM_INSTRUCTION,
      contents: buildChatbotPrompt({
        userMessage: sanitized,
        history,
        aqData,
        weather,
        profile,
      }),
      responseSchema: chatbotResponseSchema,
      zodSchema: chatbotZodSchema,
      maxOutputTokens: 1200,
    });

    return {
      ...ai,
      aiAvailable: true,
      generationMode: 'gemini',
      flaggedInjection,
    };
  } catch {
    const aqi = aqData?.primary?.aqi ?? null;
    const category = aqData?.primary?.category?.label || 'Unavailable';
    const risk = assessHouseholdRisk(aqi, profile);

    return {
      aiAvailable: false,
      generationMode: 'deterministic_fallback',
      flaggedInjection,
      answerMarkdown: `**AI Assistant Notice:** Gemini AI is temporarily unavailable, so here is verified environmental guidance from AirPilot's deterministic engine.\n\n- **Location:** ${aqData?.location?.name || 'Current selection'}\n- **CPCB AQI:** ${aqi ?? 'Unavailable'} (**${category}**)\n- **Guidance:** ${risk.summary}\n- **Weather Context:** ${weather?.temperatureC ?? 'N/A'}°C, Wind ${weather?.windSpeedKmh ?? 'N/A'} km/h (${weather?.dispersionHint || 'N/A'})`,
      suggestedFollowUps: [
        'Is it safe to exercise outdoors today?',
        'Should I open my windows?',
        'How can I reduce pollution during my commute?',
      ],
      dataConfidenceNote: `Source: ${aqData?.primary?.sourceName || 'Unavailable'} • ${aqData?.primary?.freshness?.label || 'Unknown freshness'} • Standard: Indian CPCB NAQI`,
    };
  }
}

export async function summarizeCommunityReportsWithFallback({ reports, locationName }) {
  if (!reports || reports.length === 0) {
    return {
      aiAvailable: false,
      overview: 'No community pollution observations have been posted for this area yet.',
      commonThemes: ['No community observations recorded'],
      verificationNotice: 'Community reports reflect citizen observations and are separate from verified CPCB/OpenAQ measurements.',
    };
  }

  try {
    const ai = await generateStructuredJson({
      systemInstruction: COMMUNITY_SUMMARY_SYSTEM_INSTRUCTION,
      contents: buildCommunitySummaryPrompt({ reports, locationName }),
      responseSchema: communitySummaryResponseSchema,
      zodSchema: communitySummaryZodSchema,
      maxOutputTokens: 600,
    });
    return { ...ai, aiAvailable: true };
  } catch {
    const categories = [...new Set(reports.map((r) => r.category.replace(/_/g, ' ')))].slice(0, 4);
    return {
      aiAvailable: false,
      overview: `${reports.length} recent community observation(s) logged around ${locationName || 'this region'}.`,
      commonThemes: categories,
      verificationNotice: 'User-submitted observations are unverified community reports and are displayed separately from official air quality measurements.',
    };
  }
}

export const __testables = {
  generateStructuredJson,
  dailyPlanZodSchema,
  chatbotZodSchema,
};
