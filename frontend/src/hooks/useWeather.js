import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/apiClient';

export function useCurrentWeather(location) {
  const lat = location?.latitude;
  const lon = location?.longitude;

  return useQuery({
    queryKey: ['weather', 'current', lat, lon],
    queryFn: () => apiRequest(`/weather/current?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}

export function useWeatherForecast(location, hours = 24) {
  const lat = location?.latitude;
  const lon = location?.longitude;

  return useQuery({
    queryKey: ['weather', 'forecast', lat, lon, hours],
    queryFn: () =>
      apiRequest(`/weather/forecast?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&hours=${hours}`),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}
