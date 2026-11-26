import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LocationProvider } from '../src/contexts/LocationContext';
import PollutionMapPage from '../src/pages/PollutionMapPage';

vi.mock('../src/lib/apiClient', () => ({
  apiRequest: vi.fn(async (path) => {
    if (path.startsWith('/air-quality/current')) {
      return {
        location: { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 },
        primary: { aqi: 185 },
        nearbyStations: [
          {
            stationId: '13',
            name: 'DTU Delhi',
            provider: 'CPCB',
            latitude: 28.744,
            longitude: 77.12,
            pollutants: { pm25: 120 },
            cpcb: { aqi: 300 },
          },
          {
            stationId: 'bad-station',
            name: 'Station Missing Coords',
            provider: 'CPCB',
            latitude: null,
            longitude: undefined,
            pollutants: { pm25: null },
            cpcb: { aqi: null },
          },
        ],
      };
    }
    if (path.startsWith('/community/reports')) {
      return {
        items: [
          {
            id: 'rep-1',
            title: 'Smoke near ring road',
            location_name: 'Rohini Sector 18',
            severity: 'high',
            latitude: 28.73,
            longitude: 77.13,
            description: 'Heavy smoke observed near construction site.',
          },
          {
            id: 'rep-invalid',
            title: 'Unlocated report',
            location_name: 'Delhi',
            severity: 'low',
            latitude: 'not-a-number',
            longitude: null,
            description: 'Missing coordinates.',
          },
        ],
      };
    }
    return {};
  }),
  getClientId: () => 'test-client-id',
}));

describe('PollutionMapPage', () => {
  it('renders map, stations, and reports inside StrictMode even when some markers lack valid coordinates', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <LocationProvider>
            <MemoryRouter>
              <PollutionMapPage />
            </MemoryRouter>
          </LocationProvider>
        </QueryClientProvider>
      </StrictMode>
    );

    expect(await screen.findByText(/Interactive Pollution & Community Map/i)).toBeInTheDocument();
    expect(screen.getByText(/DTU Delhi/i)).toBeInTheDocument();
    expect(screen.getByText(/Smoke near ring road/i)).toBeInTheDocument();
    expect(screen.getByText(/Selected Location \(Primary CPCB AQI: 185\)/i)).toBeInTheDocument();
  });
});
