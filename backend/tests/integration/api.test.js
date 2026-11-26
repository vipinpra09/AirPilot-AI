import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { resetMemoryStore } from '../../src/repositories/memoryStore.js';
import { environmentalCache } from '../../src/utils/cache.js';

const app = createApp();

describe('AirPilot AI REST API Integration Tests (Open-Access Mode)', () => {
  afterEach(() => {
    environmentalCache.clear();
    resetMemoryStore();
    vi.restoreAllMocks();
  });

  it('GET /api/v1/health returns structured status without exposing secrets', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(JSON.stringify(res.body)).not.toContain('GEMINI_API_KEY');
  });

  it('validates coordinates and rejects out-of-range latitude/longitude with 400', async () => {
    const res = await request(app).get('/api/v1/air-quality/current?lat=140&lon=77');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('allows open-access profile, family members, actions, and impact summary scoped by X-Client-Id', async () => {
    const clientA = '11111111-1111-4111-8111-111111111111';
    const clientB = '22222222-2222-4222-8222-222222222222';

    const updateRes = await request(app)
      .put('/api/v1/profile')
      .set('X-Client-Id', clientA)
      .send({ full_name: 'Household A', household_size: 4, has_children: true });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.profile.full_name).toBe('Household A');

    // Client B stays isolated from Client A
    const profileB = await request(app).get('/api/v1/profile').set('X-Client-Id', clientB);
    expect(profileB.status).toBe(200);
    expect(profileB.body.data.profile.full_name).not.toBe('Household A');

    // Log sustainable commute action & verify impact summary
    const actionRes = await request(app)
      .post('/api/v1/actions')
      .set('X-Client-Id', clientA)
      .send({
        action_type: 'public_transit_commute',
        title: 'Metro commute',
        distance_km: 10,
        replaced_mode: 'petrol_car',
      });
    expect(actionRes.status).toBe(201);
    expect(actionRes.body.data.action.co2e_avoided_kg).toBe(1.3);

    const summaryRes = await request(app).get('/api/v1/impact/summary').set('X-Client-Id', clientA);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.weekly.co2eAvoidedKg).toBe(1.3);
  });

  it('supports open-access community report creation and listing', async () => {
    const clientId = '33333333-3333-4333-8333-333333333333';
    const postRes = await request(app)
      .post('/api/v1/community/reports')
      .set('X-Client-Id', clientId)
      .field('category', 'smoke_haze')
      .field('severity', 'high')
      .field('title', 'Heavy evening haze')
      .field('description', 'Visibility dropped near ring road.')
      .field('location_name', 'New Delhi')
      .field('latitude', '28.6139')
      .field('longitude', '77.2090')
      .field('is_anonymous', 'true');

    expect(postRes.status).toBe(201);
    expect(postRes.body.data.report.title).toBe('Heavy evening haze');

    const listRes = await request(app).get('/api/v1/community/reports');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items.length).toBe(1);
  });

  it('returns fallback_modeled CPCB AQI when Open-Meteo responds and preserves source identity', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes('air-quality-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            timezone: 'Asia/Kolkata',
            current: {
              time: new Date().toISOString(),
              pm2_5: 75,
              pm10: 130,
              nitrogen_dioxide: 42,
              sulphur_dioxide: 14,
              carbon_monoxide: 900,
              ozone: 60,
            },
          }),
        };
      }
      throw new Error('Unexpected URL in mock');
    });

    const res = await request(app).get('/api/v1/air-quality/current?lat=28.6139&lon=77.209&locationName=New%20Delhi');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.primary.standard).toBe('CPCB_INDIA');
    expect(res.body.data.primary.dataType).toBe('fallback_modeled');
    expect(res.body.data.primary.sourceName).toContain('Open-Meteo');
    expect(res.body.data.primary.aqi).toBe(150);
    expect(res.body.data.primary.category.label).toBe('Moderately Polluted');
  });

  it('returns 404 JSON on unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
