import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LocationProvider } from '../src/contexts/LocationContext';
import DashboardPage from '../src/pages/DashboardPage';

vi.mock('../src/lib/apiClient', () => ({
  apiRequest: vi.fn(async (path) => {
    if (path.startsWith('/air-quality/current')) {
      return {
        location: { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 },
        primary: {
          aqi: 245,
          standard: 'CPCB_INDIA',
          category: { label: 'Poor', healthImpact: 'May cause breathing discomfort on prolonged exposure.' },
          dominantPollutant: { label: 'PM2.5', subIndex: 245 },
          pollutants: { pm25: 103.5, pm10: 190, no2: 45, so2: 12, co: 1.2, o3: null },
          subIndices: { pm25: { subIndex: 245 } },
          dataType: 'fallback_modeled',
          sourceName: 'Open-Meteo CAMS Air Quality Model',
          measuredAt: new Date().toISOString(),
          freshness: { label: 'Updated just now', isStale: false },
          isOfficialCpcbSufficient: true,
        },
        fallbackUsed: true,
        fallbackReason: 'Showing modeled CAMS data.',
      };
    }
    if (path.startsWith('/weather/current')) {
      return {
        temperatureC: 19,
        humidityPct: 68,
        windSpeedKmh: 5,
        windDirectionDeg: 310,
        windCardinal: 'NW',
        dispersionHint: 'Low wind speed can trap surface pollutants.',
      };
    }
    return { points: [] };
  }),
}));

describe('DashboardPage', () => {
  it('renders CPCB AQI hero, pollutant readings, missing data safely, and weather strip', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <LocationProvider>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </LocationProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('245')).toBeInTheDocument();
    });

    expect(screen.getByText('Poor')).toBeInTheDocument();
    expect(screen.getByText('Indian CPCB National Air Quality Index')).toBeInTheDocument();
    expect(screen.getByText('Standard: Indian CPCB NAQI')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument(); // O3 is null -> never invented
    expect(screen.getByText('19 °C')).toBeInTheDocument();
  });
});
