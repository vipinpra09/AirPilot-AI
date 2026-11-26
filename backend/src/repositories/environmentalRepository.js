import { getServerCacheSupabaseClient } from '../config/supabase.js';
import { logger } from '../config/logger.js';

/**
 * Best-effort persistence of normalized environmental observations into PostgreSQL.
 * Runs only if optional server-side service role key is configured; failures never block live API responses.
 */
export async function persistAirQualitySnapshot(aqResult) {
  const db = getServerCacheSupabaseClient();
  if (!db || !aqResult?.primary) return;

  try {
    const { location, primary } = aqResult;
    await db.from('air_quality_readings').insert({
      latitude: location.latitude,
      longitude: location.longitude,
      aqi_standard: primary.standard,
      aqi_value: primary.aqi,
      aqi_category: primary.category?.label || null,
      dominant_pollutant: primary.dominantPollutant?.key || null,
      pm25: primary.pollutants?.pm25 ?? null,
      pm10: primary.pollutants?.pm10 ?? null,
      no2: primary.pollutants?.no2 ?? null,
      so2: primary.pollutants?.so2 ?? null,
      co: primary.pollutants?.co ?? null,
      o3: primary.pollutants?.o3 ?? null,
      data_type: primary.dataType,
      source_name: primary.sourceName,
      measured_at: primary.measuredAt || new Date().toISOString(),
    });
  } catch (err) {
    logger.debug('Skipped persisting air quality snapshot', { error: err.message });
  }
}

export async function persistWeatherSnapshot(lat, lon, weather) {
  const db = getServerCacheSupabaseClient();
  if (!db || !weather) return;

  try {
    await db.from('weather_readings').insert({
      latitude: lat,
      longitude: lon,
      temperature_c: weather.temperatureC ?? null,
      humidity_pct: weather.humidityPct ?? null,
      wind_speed_kmh: weather.windSpeedKmh ?? null,
      wind_direction_deg: weather.windDirectionDeg ?? null,
      source_name: weather.sourceName,
      observed_at: weather.observedAt || new Date().toISOString(),
    });
  } catch (err) {
    logger.debug('Skipped persisting weather snapshot', { error: err.message });
  }
}
