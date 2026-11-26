import { z } from 'zod';

export const listCommunityReportsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  locationName: z.string().trim().max(120).optional(),
  category: z
    .enum([
      'all',
      'smoke_haze',
      'waste_burning',
      'construction_dust',
      'traffic_congestion',
      'industrial_odor',
      'clean_air_zone',
      'other',
    ])
    .optional()
    .default('all'),
  page: z.coerce.number().int().min(1).max(200).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const createCommunityReportSchema = z.object({
  category: z.enum([
    'smoke_haze',
    'waste_burning',
    'construction_dust',
    'traffic_congestion',
    'industrial_odor',
    'clean_air_zone',
    'other',
  ]),
  severity: z.enum(['low', 'moderate', 'high', 'critical']).default('moderate'),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(1200),
  location_name: z.string().trim().min(2).max(200),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  is_anonymous: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => (typeof v === 'string' ? v === 'true' : v))
    .optional()
    .default(true),
});
