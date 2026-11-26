import { getCurrentWeather, getWeatherForecast } from '../services/weatherService.js';
import { persistWeatherSnapshot } from '../repositories/environmentalRepository.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function currentWeather(req, res, next) {
  try {
    const data = await getCurrentWeather(req.query);
    persistWeatherSnapshot(req.query.lat, req.query.lon, data).catch(() => {});
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function forecastWeather(req, res, next) {
  try {
    const data = await getWeatherForecast(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
