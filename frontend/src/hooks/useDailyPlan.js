import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../lib/apiClient';

export function useTodayRecommendations(location) {
  const lat = location?.latitude;
  const lon = location?.longitude;
  const name = location?.name || '';

  return useQuery({
    queryKey: ['recommendations', 'today', lat, lon],
    queryFn: () =>
      apiRequest(
        `/recommendations/today?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&locationName=${encodeURIComponent(name)}`
      ),
    enabled: typeof lat === 'number' && typeof lon === 'number',
  });
}

export function useGenerateDailyPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ location, forceRegenerate = true }) =>
      apiRequest('/ai/daily-plan', {
        method: 'POST',
        body: {
          lat: location.latitude,
          lon: location.longitude,
          locationName: location.name,
          forceRegenerate,
        },
      }),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: ['recommendations', 'today', variables.location.latitude, variables.location.longitude],
      });
    },
  });
}
