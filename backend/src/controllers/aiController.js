import { getAirQualityForecast, getCurrentAirQuality } from '../services/airQualityService.js';
import { getCurrentWeather } from '../services/weatherService.js';
import {
  explainAqiWithFallback,
  generateCommuteAdviceWithFallback,
  generateDailyPlanWithFallback,
  generateIndoorGuidanceWithFallback,
} from '../services/geminiService.js';
import {
  clearConversation,
  getConversationMessages,
  getUserConversations,
  sendChatMessage,
} from '../services/chatService.js';
import { getUserProfile, listFamilyMembers } from '../repositories/profileRepository.js';
import { getTodaysPlan, saveDailyPlan, saveRecommendations } from '../repositories/planRepository.js';
import { evaluateCommuteOptions } from '../utils/emissions.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function postAiChat(req, res, next) {
  try {
    const result = await sendChatMessage(req.db, req.clientId, req.body);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function listAiConversations(req, res, next) {
  try {
    const conversations = await getUserConversations(req.db, req.clientId);
    return sendSuccess(res, { conversations });
  } catch (err) {
    return next(err);
  }
}

export async function getAiConversationDetail(req, res, next) {
  try {
    const data = await getConversationMessages(req.db, req.clientId, req.params.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function deleteAiConversation(req, res, next) {
  try {
    await clearConversation(req.db, req.clientId, req.params.id);
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return next(err);
  }
}

export async function postAiDailyPlan(req, res, next) {
  try {
    const { lat, lon, locationName, forceRegenerate } = req.body;
    const today = new Date().toISOString().slice(0, 10);

    if (!forceRegenerate) {
      const existing = await getTodaysPlan(req.db, req.clientId, today);
      const sameArea =
        existing &&
        Math.abs(existing.latitude - lat) < 0.08 &&
        Math.abs(existing.longitude - lon) < 0.08;
      if (sameArea) {
        return sendSuccess(res, {
          planId: existing.id,
          planDate: existing.plan_date,
          locationName: existing.location_name,
          ...existing.plan_payload,
          generationMode: existing.generation_mode,
          aiAvailable: existing.generation_mode === 'gemini',
          cachedFromDb: true,
        });
      }
    }

    const [aqData, weather, forecastRes, profile, familyMembers] = await Promise.all([
      getCurrentAirQuality({ lat, lon, locationName }),
      getCurrentWeather({ lat, lon }).catch(() => null),
      getAirQualityForecast({ lat, lon, hours: 24 }).catch(() => ({ points: [] })),
      getUserProfile(req.db, req.clientId).catch(() => null),
      listFamilyMembers(req.db, req.clientId).catch(() => []),
    ]);

    const plan = await generateDailyPlanWithFallback({
      aqData,
      weather,
      profile: profile || {},
      familyMembers: familyMembers || [],
      forecast: forecastRes?.points || [],
    });

    const saved = await saveDailyPlan(req.db, req.clientId, {
      plan_date: today,
      location_name: aqData.location.name,
      latitude: aqData.location.latitude,
      longitude: aqData.location.longitude,
      aqi_snapshot: aqData.primary.aqi,
      aqi_category: aqData.primary.category?.label || null,
      generation_mode: plan.generationMode,
      summary: plan.summary,
      plan_payload: {
        summary: plan.summary,
        timeBlocks: plan.timeBlocks,
        indoorSuggestions: plan.indoorSuggestions,
        outdoorGuidance: plan.outdoorGuidance,
        sustainableAction: plan.sustainableAction,
      },
      environmental_context: {
        aqi: aqData.primary.aqi,
        sourceName: aqData.primary.sourceName,
        dataType: aqData.primary.dataType,
      },
    });

    const items = [
      { time_block: 'morning', ...plan.timeBlocks.morning },
      { time_block: 'afternoon', ...plan.timeBlocks.afternoon },
      { time_block: 'evening', ...plan.timeBlocks.evening },
      { time_block: 'night', ...plan.timeBlocks.night },
      { time_block: 'indoor', ...plan.indoorSuggestions },
      { time_block: 'outdoor', ...plan.outdoorGuidance },
      { time_block: 'sustainable', ...plan.sustainableAction },
    ];
    await saveRecommendations(req.db, req.clientId, saved.id, items).catch(() => {});

    return sendSuccess(res, {
      planId: saved.id,
      planDate: today,
      locationName: aqData.location.name,
      aqiSnapshot: aqData.primary.aqi,
      category: aqData.primary.category?.label,
      ...plan,
      cachedFromDb: false,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postAiExplainAqi(req, res, next) {
  try {
    const { lat, lon, locationName } = req.body;
    const [aqData, weather] = await Promise.all([
      getCurrentAirQuality({ lat, lon, locationName }),
      getCurrentWeather({ lat, lon }).catch(() => null),
    ]);
    const explanation = await explainAqiWithFallback({ aqData, weather });
    return sendSuccess(res, {
      location: aqData.location,
      aqi: aqData.primary.aqi,
      category: aqData.primary.category,
      ...explanation,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postAiIndoorGuidance(req, res, next) {
  try {
    const { lat, lon, locationName } = req.body;
    const [aqData, weather, profile] = await Promise.all([
      getCurrentAirQuality({ lat, lon, locationName }),
      getCurrentWeather({ lat, lon }).catch(() => null),
      getUserProfile(req.db, req.clientId).catch(() => null),
    ]);
    const guidance = await generateIndoorGuidanceWithFallback({
      aqData,
      weather,
      profile: profile || {},
    });
    return sendSuccess(res, guidance);
  } catch (err) {
    return next(err);
  }
}

export async function postAiCommuteAdvice(req, res, next) {
  try {
    const { lat, lon, locationName, distanceKm } = req.body;
    const [aqData, profile] = await Promise.all([
      getCurrentAirQuality({ lat, lon, locationName }),
      getUserProfile(req.db, req.clientId).catch(() => null),
    ]);
    const hasVulnerableMembers = Boolean(profile?.has_children || profile?.has_older_adults);
    const commuteEvaluation = evaluateCommuteOptions({
      distanceKm,
      aqi: aqData.primary.aqi,
      hasVulnerableMembers,
    });
    const aiAdvice = await generateCommuteAdviceWithFallback({
      aqData,
      commuteEvaluation,
      distanceKm,
    });

    return sendSuccess(res, {
      ...commuteEvaluation,
      aiAdvice,
    });
  } catch (err) {
    return next(err);
  }
}
