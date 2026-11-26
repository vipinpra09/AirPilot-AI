import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/apiClient';

export function useCurrentAirQuality(location) {
  const lat = location?.latitude;
  const lon = location?.longitude;
  const name = location?.name || '';

  return useQuery({
    queryKey: ['air-quality', 'current', lat, lon],
    queryFn: () =>
      apiRequest(
        `/air-quality/current?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&locationName=${encodeURIComponent(name)}`
      ),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}

export function useAirQualityForecast(location, hours = 48) {
  const lat = location?.latitude;
  const lon = location?.longitude;

  return useQuery({
    queryKey: ['air-quality', 'forecast', lat, lon, hours],
    queryFn: () =>
      apiRequest(`/air-quality/forecast?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&hours=${hours}`),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}

export function useAirQualityHistory(location, days = 3) {
  const lat = location?.latitude;
  const lon = location?.longitude;

  return useQuery({
    queryKey: ['air-quality', 'history', lat, lon, days],
    queryFn: () =>
      apiRequest(`/air-quality/history?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&days=${days}`),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}

export function useLocationSearch(debouncedQuery) {
  return useQuery({
    queryKey: ['locations', 'search', debouncedQuery],
    queryFn: () => apiRequest(`/locations/search?q=${encodeURIComponent(debouncedQuery)}`),
    enabled: Boolean(debouncedQuery && debouncedQuery.trim().length >= 2),
    staleTime: 600_000,
  });
}
