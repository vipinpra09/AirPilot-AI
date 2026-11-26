import {
  getAirQualityForecast,
  getAirQualityHistory,
  getCurrentAirQuality,
} from '../services/airQualityService.js';
import { persistAirQualitySnapshot } from '../repositories/environmentalRepository.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function currentAirQuality(req, res, next) {
  try {
    const data = await getCurrentAirQuality(req.query);
    persistAirQualitySnapshot(data).catch(() => {});
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function forecastAirQuality(req, res, next) {
  try {
    const data = await getAirQualityForecast(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function historyAirQuality(req, res, next) {
  try {
    const data = await getAirQualityHistory(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
