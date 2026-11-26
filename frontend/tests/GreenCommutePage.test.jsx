import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LocationProvider } from '../src/contexts/LocationContext';
import GreenCommutePage from '../src/pages/GreenCommutePage';

vi.mock('../src/lib/apiClient', () => ({
  apiRequest: vi.fn(async () => ({
    distanceKm: 10,
    aqiReference: 280,
    tradeOffSummary: 'Air quality is Poor (AQI > 200). Prefer enclosed transit over walking/cycling.',
    options: [
      {
        mode: 'public_transit',
        label: 'Metro / Urban Bus Transit',
        emissionsKgCo2e: 0.41,
        co2eAvoidedVsPetrolCarKg: 1.3,
        exposureRisk: 'moderate',
        recommended: true,
        exposureNote: 'Prefer air-conditioned enclosed metro/bus.',
      },
      {
        mode: 'walk',
        label: 'Walking',
        emissionsKgCo2e: 0,
        co2eAvoidedVsPetrolCarKg: 1.71,
        exposureRisk: 'high',
        recommended: false,
        exposureNote: 'Not recommended at current AQI (>200).',
      },
    ],
    aiAdvice: null,
  })),
}));

describe('GreenCommutePage', () => {
  it('displays exposure risk trade-offs and emission savings transparently', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <LocationProvider>
          <MemoryRouter>
            <GreenCommutePage />
          </MemoryRouter>
        </LocationProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Metro / Urban Bus Transit')).toBeInTheDocument();
    });

    expect(screen.getByText('1.3 kg')).toBeInTheDocument();
    expect(screen.getByText(/Not recommended at current AQI/i)).toBeInTheDocument();
  });
});
