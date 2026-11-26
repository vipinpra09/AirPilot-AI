import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { environmentalCache } from '../utils/cache.js';
import { fetchWithTimeout } from '../utils/fetchWithTimeout.js';

/**
 * Search locations globally via Open-Meteo Geocoding API with Nominatim OSM fallback.
 */
export async function searchLocations(query) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `geo:search:${trimmed.toLowerCase()}`;
  const { value } = await environmentalCache.getOrSet(cacheKey, 3_600_000, async () => {
    try {
      const params = new URLSearchParams({
        name: trimmed,
        count: '8',
        language: 'en',
        format: 'json',
      });
      const res = await fetchWithTimeout(
        `${env.OPEN_METEO_GEOCODING_URL}?${params.toString()}`,
        {},
        env.EXTERNAL_API_TIMEOUT_MS
      );
      const results = Array.isArray(res?.results) ? res.results : [];
      if (results.length > 0) {
        return results.map((loc) => ({
          id: `om-${loc.id}`,
          name: loc.name,
          displayName: [loc.name, loc.admin1, loc.country].filter(Boolean).join(', '),
          city: loc.name,
          state: loc.admin1 || null,
          country: loc.country || 'Unknown',
          latitude: loc.latitude,
          longitude: loc.longitude,
          timezone: loc.timezone || 'auto',
          provider: 'open-meteo-geocoding',
        }));
      }
    } catch (err) {
      logger.warn('Open-Meteo geocoding failed, trying Nominatim fallback', { error: err.message });
    }

    // OpenStreetMap Nominatim fallback
    const nomParams = new URLSearchParams({
      q: trimmed,
      format: 'json',
      limit: '6',
      addressdetails: '1',
    });
    const nomRes = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?${nomParams.toString()}`,
      {
        headers: {
          'User-Agent': 'AirPilot-AI/1.0 (environmental-intelligence-app)',
        },
      },
      env.EXTERNAL_API_TIMEOUT_MS
    );

    return (Array.isArray(nomRes) ? nomRes : []).map((loc) => ({
      id: `osm-${loc.place_id}`,
      name: loc.name || loc.display_name.split(',')[0],
      displayName: loc.display_name,
      city: loc.address?.city || loc.address?.town || loc.address?.village || null,
      state: loc.address?.state || null,
      country: loc.address?.country || 'Unknown',
      latitude: Number(loc.lat),
      longitude: Number(loc.lon),
      timezone: 'auto',
      provider: 'openstreetmap-nominatim',
    }));
  });

  return value;
}
