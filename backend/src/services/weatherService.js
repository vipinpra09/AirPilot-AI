import { env } from '../config/env.js';
import { environmentalCache } from '../utils/cache.js';
import { assessDataFreshness } from '../utils/cpcbAqi.js';
import { fetchWithTimeout } from '../utils/fetchWithTimeout.js';

function windDirectionToCardinal(deg) {
  if (deg === null || deg === undefined || Number.isNaN(Number(deg))) return 'N/A';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((Number(deg) % 360) / 45)) % 8;
  return dirs[idx];
}

async function fetchOpenMeteoWeather(lat, lon, forecastDays = 2) {
  const params = new URLSearchParams({
    latitude: String(Number(lat).toFixed(4)),
    longitude: String(Number(lon).toFixed(4)),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code',
    hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation_probability',
    forecast_days: String(forecastDays),
    timezone: 'auto',
  });
  const url = `${env.OPEN_METEO_WEATHER_URL}?${params.toString()}`;
  return fetchWithTimeout(url, {}, env.EXTERNAL_API_TIMEOUT_MS);
}

export async function getCurrentWeather({ lat, lon }) {
  const cacheKey = `wx:current:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}`;

  const { value, cached } = await environmentalCache.getOrSet(cacheKey, 300_000, async () => {
    const data = await fetchOpenMeteoWeather(lat, lon, 1);
    const cur = data?.current || {};

    return {
      sourceName: 'Open-Meteo Weather API',
      dataType: 'modeled_forecast',
      timezone: data?.timezone || 'UTC',
      observedAt: cur.time || new Date().toISOString(),
      freshness: assessDataFreshness(cur.time || new Date().toISOString()),
      temperatureC: cur.temperature_2m ?? null,
      humidityPct: cur.relative_humidity_2m ?? null,
      windSpeedKmh: cur.wind_speed_10m ?? null,
      windDirectionDeg: cur.wind_direction_10m ?? null,
      windCardinal: windDirectionToCardinal(cur.wind_direction_10m),
      weatherCode: cur.weather_code ?? null,
      dispersionHint:
        typeof cur.wind_speed_10m === 'number'
          ? cur.wind_speed_10m < 6
            ? 'Low wind speed (<6 km/h) can trap surface pollutants and worsen winter smog accumulation.'
            : cur.wind_speed_10m > 18
              ? 'Stronger winds (>18 km/h) help disperse particulate buildup.'
              : 'Moderate wind dispersion.'
          : 'Wind dispersion data unavailable.',
    };
  });

  return { ...value, cached };
}

export async function getWeatherForecast({ lat, lon, hours = 48 }) {
  const cacheKey = `wx:forecast:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}:${hours}`;

  const { value, cached } = await environmentalCache.getOrSet(cacheKey, 600_000, async () => {
    const data = await fetchOpenMeteoWeather(lat, lon, 3);
    const hourly = data?.hourly || {};
    const times = hourly.time || [];
    const now = Date.now();
    const points = [];

    for (let i = 0; i < times.length; i += 1) {
      const tsMs = new Date(times[i]).getTime();
      if (Number.isNaN(tsMs) || tsMs < now - 3600_000) continue;

      points.push({
        time: times[i],
        temperatureC: hourly.temperature_2m?.[i] ?? null,
        humidityPct: hourly.relative_humidity_2m?.[i] ?? null,
        windSpeedKmh: hourly.wind_speed_10m?.[i] ?? null,
        windDirectionDeg: hourly.wind_direction_10m?.[i] ?? null,
        precipitationProbability: hourly.precipitation_probability?.[i] ?? null,
      });

      if (points.length >= hours) break;
    }

    return {
      sourceName: 'Open-Meteo Weather Forecast API',
      timezone: data?.timezone || 'UTC',
      points,
    };
  });

  return { ...value, cached };
}
