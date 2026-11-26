import { getTodaysPlan, listRecommendationsForPlan } from '../repositories/planRepository.js';
import { getUserProfile, listFamilyMembers } from '../repositories/profileRepository.js';
import { getCurrentAirQuality } from '../services/airQualityService.js';
import { getCurrentWeather } from '../services/weatherService.js';
import { buildDeterministicDailyPlan } from '../services/decisionEngine.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getRecommendationsToday(req, res, next) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const lat = Number(req.query.lat ?? 28.6139);
    const lon = Number(req.query.lon ?? 77.209);
    const locationName = req.query.locationName || 'New Delhi';

    const existing = await getTodaysPlan(req.db, req.clientId, today).catch(() => null);
    const sameArea =
      existing &&
      Math.abs(existing.latitude - lat) < 0.08 &&
      Math.abs(existing.longitude - lon) < 0.08;

    if (sameArea) {
      const items = await listRecommendationsForPlan(req.db, req.clientId, existing.id);
      return sendSuccess(res, {
        planDate: existing.plan_date,
        locationName: existing.location_name,
        generationMode: existing.generation_mode,
        summary: existing.summary,
        plan: existing.plan_payload,
        items,
      });
    }

    const [aqData, weather, profile, familyMembers] = await Promise.all([
      getCurrentAirQuality({ lat, lon, locationName }),
      getCurrentWeather({ lat, lon }).catch(() => null),
      getUserProfile(req.db, req.clientId).catch(() => null),
      listFamilyMembers(req.db, req.clientId).catch(() => []),
    ]);

    const deterministic = buildDeterministicDailyPlan({
      aqData,
      weather,
      profile: profile || {},
      familyMembers: familyMembers || [],
    });

    return sendSuccess(res, {
      planDate: today,
      locationName: aqData.location.name,
      generationMode: deterministic.generationMode,
      summary: deterministic.summary,
      plan: deterministic,
      items: [],
    });
  } catch (err) {
    return next(err);
  }
}
