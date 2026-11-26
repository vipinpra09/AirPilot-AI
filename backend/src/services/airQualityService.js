import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { environmentalCache } from '../utils/cache.js';
import { assessDataFreshness, calculateCpcbAqi } from '../utils/cpcbAqi.js';
import { fetchWithTimeout } from '../utils/fetchWithTimeout.js';

const OPENAQ_BASE = 'https://api.openaq.org/v3';

/**
 * Convert common OpenAQ gas/particulate units into CPCB standard units:
 * - pm25, pm10, no2, so2, o3 -> ug/m3
 * - co -> mg/m3
 */
function normalizeOpenAqValue(parameterName, rawValue, rawUnit) {
  if (rawValue === null || rawValue === undefined || Number.isNaN(Number(rawValue)) || Number(rawValue) < 0) {
    return null;
  }
  const value = Number(rawValue);
  const unit = (rawUnit || '').toLowerCase().trim();
  const param = (parameterName || '').toLowerCase().trim();

  if (param === 'co') {
    if (unit === 'mg/m³' || unit === 'mg/m3') return value;
    if (unit === 'µg/m³' || unit === 'ug/m3') return value / 1000;
    if (unit === 'ppm') return value * 1.145; // 25C, 1 atm: CO MW=28.01 -> 1 ppm = 1.145 mg/m3
    if (unit === 'ppb') return (value * 1.145) / 1000;
    return value > 50 ? value / 1000 : value;
  }

  // Particulate & other gases target ug/m3
  if (unit === 'µg/m³' || unit === 'ug/m3' || unit === '') return value;
  if (unit === 'mg/m³' || unit === 'mg/m3') return value * 1000;

  const mwMap = { no2: 46.01, so2: 64.07, o3: 48.0 };
  const mw = mwMap[param];
  if (mw) {
    if (unit === 'ppm') return (value * mw * 1000) / 24.45;
    if (unit === 'ppb') return (value * mw) / 24.45;
  }
  return value;
}

function mapOpenAqParameterKey(name) {
  const n = (name || '').toLowerCase();
  if (n === 'pm25' || n === 'pm2.5') return 'pm25';
  if (n === 'pm10') return 'pm10';
  if (n === 'no2') return 'no2';
  if (n === 'so2') return 'so2';
  if (n === 'co') return 'co';
  if (n === 'o3') return 'o3';
  return null;
}

/**
 * Fetch nearest ground-station observations from OpenAQ v3 if OPENAQ_API_KEY is configured.
 */
async function fetchOpenAqStations(lat, lon) {
  if (!env.isOpenAqConfigured) {
    return { available: false, reason: 'OPENAQ_API_KEY not configured', stations: [] };
  }

  const headers = { 'X-API-Key': env.OPENAQ_API_KEY };
  const coords = `${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`;
  const url = `${OPENAQ_BASE}/locations?coordinates=${coords}&radius=25000&limit=10`;

  const locRes = await fetchWithTimeout(url, { headers }, env.EXTERNAL_API_TIMEOUT_MS);
  const results = Array.isArray(locRes?.results) ? locRes.results : [];
  if (results.length === 0) {
    return { available: true, reason: 'No OpenAQ monitoring stations within 25 km', stations: [] };
  }

  // Query latest readings for top 3 closest stations
  const topStations = results.slice(0, 3);
  const enriched = await Promise.all(
    topStations.map(async (station) => {
      try {
        const latestRes = await fetchWithTimeout(
          `${OPENAQ_BASE}/locations/${station.id}/latest`,
          { headers },
          env.EXTERNAL_API_TIMEOUT_MS
        );
        const sensorMetaMap = new Map(
          (station.sensors || []).map((s) => [s.id, s.parameter])
        );

        const pollutants = { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null };
        let latestTimestamp = null;

        for (const item of latestRes?.results || []) {
          const paramMeta = sensorMetaMap.get(item.sensorsId);
          const key = mapOpenAqParameterKey(paramMeta?.name);
          if (!key) continue;

          const normalized = normalizeOpenAqValue(key, item.value, paramMeta?.units);
          if (normalized !== null) {
            pollutants[key] = Number(normalized.toFixed(3));
          }
          const ts = item.datetime?.utc || item.datetime?.local;
          if (ts && (!latestTimestamp || new Date(ts) > new Date(latestTimestamp))) {
            latestTimestamp = ts;
          }
        }

        const cpcb = calculateCpcbAqi(pollutants, { requireThreePollutants: false });
        const freshness = assessDataFreshness(latestTimestamp);

        return {
          stationId: String(station.id),
          name: station.name || `Station #${station.id}`,
          locality: station.locality || null,
          country: station.country?.name || station.country?.code || null,
          provider: station.provider?.name || 'OpenAQ',
          latitude: station.coordinates?.latitude ?? lat,
          longitude: station.coordinates?.longitude ?? lon,
          distanceMeters: station.distance ?? null,
          measuredAt: latestTimestamp,
          freshness,
          pollutants,
          cpcb,
          dataType: 'measured',
        };
      } catch (err) {
        logger.warn('Failed to fetch OpenAQ station latest readings', {
          stationId: station.id,
          error: err.message,
        });
        return null;
      }
    })
  );

  return {
    available: true,
    reason: null,
    stations: enriched.filter(Boolean),
  };
}

/**
 * Fetch Open-Meteo Air Quality hourly series (covers past days + current + 72h forecast).
 */
async function fetchOpenMeteoAq(lat, lon, { pastDays = 1, forecastDays = 3 } = {}) {
  const params = new URLSearchParams({
    latitude: String(Number(lat).toFixed(4)),
    longitude: String(Number(lon).toFixed(4)),
    hourly: 'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone',
    current: 'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone',
    past_days: String(pastDays),
    forecast_days: String(forecastDays),
    timezone: 'auto',
  });

  const url = `${env.OPEN_METEO_AQ_URL}?${params.toString()}`;
  return fetchWithTimeout(url, {}, env.EXTERNAL_API_TIMEOUT_MS);
}

function normalizeOpenMeteoPoint(raw, time) {
  const pollutants = {
    pm25: raw.pm2_5 ?? null,
    pm10: raw.pm10 ?? null,
    no2: raw.nitrogen_dioxide ?? null,
    so2: raw.sulphur_dioxide ?? null,
    // Open-Meteo returns CO in ug/m3; CPCB requires mg/m3
    co: raw.carbon_monoxide !== null && raw.carbon_monoxide !== undefined
      ? Number((raw.carbon_monoxide / 1000).toFixed(3))
      : null,
    o3: raw.ozone ?? null,
  };

  return {
    timestamp: time,
    pollutants,
    cpcb: calculateCpcbAqi(pollutants, { requireThreePollutants: true }),
  };
}

/**
 * Get current air quality for coordinates.
 * Preserves strict distinction between OpenAQ measured stations and Open-Meteo modeled data.
 */
export async function getCurrentAirQuality({ lat, lon, locationName }) {
  const cacheKey = `aq:current:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}`;

  const { value, cached } = await environmentalCache.getOrSet(cacheKey, 180_000, async () => {
    const [openAqResult, openMeteoResult] = await Promise.allSettled([
      fetchOpenAqStations(lat, lon),
      fetchOpenMeteoAq(lat, lon, { pastDays: 1, forecastDays: 2 }),
    ]);

    const openAq =
      openAqResult.status === 'fulfilled'
        ? openAqResult.value
        : { available: false, reason: openAqResult.reason?.message || 'OpenAQ unavailable', stations: [] };

    let modeledCurrent = null;
    let openMeteoTimezone = 'UTC';

    if (openMeteoResult.status === 'fulfilled') {
      const om = openMeteoResult.value;
      openMeteoTimezone = om.timezone || 'UTC';
      const cur = om.current || {};
      const normalized = normalizeOpenMeteoPoint(cur, cur.time || new Date().toISOString());
      modeledCurrent = {
        ...normalized,
        freshness: assessDataFreshness(normalized.timestamp),
        sourceName: 'Open-Meteo CAMS Air Quality Model',
        dataType: 'modeled_forecast',
      };
    }

    // Choose best measured station if fresh & has particulate readings
    const usableStation = openAq.stations.find(
      (s) => !s.freshness.isStale && s.cpcb.aqi !== null
    ) || openAq.stations.find((s) => s.cpcb.aqi !== null);

    let primary;
    let fallbackUsed = false;
    let fallbackReason = null;

    if (usableStation && usableStation.cpcb.isOfficialCpcbSufficient && !usableStation.freshness.isStale) {
      primary = {
        aqi: usableStation.cpcb.aqi,
        standard: usableStation.cpcb.standard,
        category: usableStation.cpcb.category,
        dominantPollutant: usableStation.cpcb.dominantPollutant,
        isOfficialCpcbSufficient: usableStation.cpcb.isOfficialCpcbSufficient,
        isIndicativeOnly: usableStation.cpcb.isIndicativeOnly,
        insufficiencyReason: usableStation.cpcb.insufficiencyReason,
        pollutants: usableStation.pollutants,
        subIndices: usableStation.cpcb.subIndices,
        availablePollutants: usableStation.cpcb.availablePollutants,
        missingPollutants: usableStation.cpcb.missingPollutants,
        dataType: 'measured',
        sourceName: `OpenAQ (${usableStation.provider} — ${usableStation.name})`,
        measuredAt: usableStation.measuredAt,
        freshness: usableStation.freshness,
      };
    } else if (modeledCurrent) {
      fallbackUsed = true;
      if (!env.isOpenAqConfigured) {
        fallbackReason = 'OpenAQ API key not configured; showing modeled CAMS atmospheric estimate.';
      } else if (!usableStation) {
        fallbackReason = openAq.reason || 'No live ground monitoring station available nearby; showing modeled CAMS data.';
      } else if (usableStation.freshness.isStale) {
        fallbackReason = `Nearest OpenAQ station (${usableStation.name}) data is stale (${usableStation.freshness.label}); showing modeled CAMS data as primary while preserving station snapshot.`;
      } else {
        fallbackReason = `Nearest OpenAQ station (${usableStation.name}) lacks 3-pollutant CPCB sufficiency; showing modeled CAMS estimate as primary while preserving partial station measurement.`;
      }

      primary = {
        aqi: modeledCurrent.cpcb.aqi,
        standard: modeledCurrent.cpcb.standard,
        category: modeledCurrent.cpcb.category,
        dominantPollutant: modeledCurrent.cpcb.dominantPollutant,
        isOfficialCpcbSufficient: modeledCurrent.cpcb.isOfficialCpcbSufficient,
        isIndicativeOnly: modeledCurrent.cpcb.isIndicativeOnly,
        insufficiencyReason: modeledCurrent.cpcb.insufficiencyReason,
        pollutants: modeledCurrent.pollutants,
        subIndices: modeledCurrent.cpcb.subIndices,
        availablePollutants: modeledCurrent.cpcb.availablePollutants,
        missingPollutants: modeledCurrent.cpcb.missingPollutants,
        dataType: 'fallback_modeled',
        sourceName: modeledCurrent.sourceName,
        measuredAt: modeledCurrent.timestamp,
        freshness: modeledCurrent.freshness,
      };
    } else if (usableStation) {
      primary = {
        aqi: usableStation.cpcb.aqi,
        standard: usableStation.cpcb.standard,
        category: usableStation.cpcb.category,
        dominantPollutant: usableStation.cpcb.dominantPollutant,
        isOfficialCpcbSufficient: usableStation.cpcb.isOfficialCpcbSufficient,
        isIndicativeOnly: usableStation.cpcb.isIndicativeOnly,
        insufficiencyReason: usableStation.cpcb.insufficiencyReason,
        pollutants: usableStation.pollutants,
        subIndices: usableStation.cpcb.subIndices,
        availablePollutants: usableStation.cpcb.availablePollutants,
        missingPollutants: usableStation.cpcb.missingPollutants,
        dataType: 'measured',
        sourceName: `OpenAQ (${usableStation.provider} — ${usableStation.name})`,
        measuredAt: usableStation.measuredAt,
        freshness: usableStation.freshness,
      };
    } else {
      const error = new Error('All air quality data providers are currently unavailable.');
      error.statusCode = 503;
      error.code = 'AQ_PROVIDERS_UNAVAILABLE';
      throw error;
    }

    return {
      location: {
        name: locationName || usableStation?.locality || usableStation?.name || `${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)}`,
        latitude: Number(lat),
        longitude: Number(lon),
        timezone: openMeteoTimezone,
      },
      primary,
      fallbackUsed,
      fallbackReason,
      nearbyStations: openAq.stations,
      modeledReference: modeledCurrent,
    };
  });

  return { ...value, cached };
}

/**
 * Get hourly air quality forecast (next 48h) with CPCB AQI computed per hour.
 */
export async function getAirQualityForecast({ lat, lon, hours = 48 }) {
  const cacheKey = `aq:forecast:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}:${hours}`;

  const { value, cached } = await environmentalCache.getOrSet(cacheKey, 600_000, async () => {
    const om = await fetchOpenMeteoAq(lat, lon, { pastDays: 0, forecastDays: 3 });
    const hourly = om?.hourly || {};
    const times = hourly.time || [];
    const now = Date.now();

    const series = [];
    for (let i = 0; i < times.length; i += 1) {
      const tsMs = new Date(times[i]).getTime();
      if (Number.isNaN(tsMs) || tsMs < now - 3600_000) continue;

      const point = normalizeOpenMeteoPoint(
        {
          pm2_5: hourly.pm2_5?.[i],
          pm10: hourly.pm10?.[i],
          nitrogen_dioxide: hourly.nitrogen_dioxide?.[i],
          sulphur_dioxide: hourly.sulphur_dioxide?.[i],
          carbon_monoxide: hourly.carbon_monoxide?.[i],
          ozone: hourly.ozone?.[i],
        },
        times[i]
      );

      series.push({
        time: times[i],
        aqi: point.cpcb.aqi,
        category: point.cpcb.category.label,
        color: point.cpcb.category.color,
        dominantPollutant: point.cpcb.dominantPollutant?.label || null,
        ...point.pollutants,
      });

      if (series.length >= hours) break;
    }

    return {
      standard: 'CPCB_INDIA',
      dataType: 'modeled_forecast',
      sourceName: 'Open-Meteo CAMS Air Quality Forecast',
      timezone: om?.timezone || 'UTC',
      points: series,
    };
  });

  return { ...value, cached };
}

/**
 * Get historical air quality trend (past 48h–7d) via Open-Meteo archive window.
 */
export async function getAirQualityHistory({ lat, lon, days = 3 }) {
  const safeDays = Math.min(7, Math.max(1, Number(days) || 3));
  const cacheKey = `aq:history:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}:${safeDays}`;

  const { value, cached } = await environmentalCache.getOrSet(cacheKey, 600_000, async () => {
    const om = await fetchOpenMeteoAq(lat, lon, { pastDays: safeDays, forecastDays: 1 });
    const hourly = om?.hourly || {};
    const times = hourly.time || [];
    const now = Date.now();

    const series = [];
    for (let i = 0; i < times.length; i += 1) {
      const tsMs = new Date(times[i]).getTime();
      if (Number.isNaN(tsMs) || tsMs > now) continue;

      const point = normalizeOpenMeteoPoint(
        {
          pm2_5: hourly.pm2_5?.[i],
          pm10: hourly.pm10?.[i],
          nitrogen_dioxide: hourly.nitrogen_dioxide?.[i],
          sulphur_dioxide: hourly.sulphur_dioxide?.[i],
          carbon_monoxide: hourly.carbon_monoxide?.[i],
          ozone: hourly.ozone?.[i],
        },
        times[i]
      );

      series.push({
        time: times[i],
        aqi: point.cpcb.aqi,
        category: point.cpcb.category.label,
        color: point.cpcb.category.color,
        ...point.pollutants,
      });
    }

    return {
      standard: 'CPCB_INDIA',
      dataType: 'modeled_forecast',
      sourceName: 'Open-Meteo CAMS Historical Reanalysis',
      timezone: om?.timezone || 'UTC',
      days: safeDays,
      points: series,
    };
  });

  return { ...value, cached };
}
