import { z } from 'zod';

export const createActionSchema = z.object({
  action_type: z.enum([
    'public_transit_commute',
    'carpool_commute',
    'cycling_commute',
    'walking_commute',
    'ev_commute',
    'work_from_home',
    'hepa_purifier_schedule',
    'window_ventilation_timing',
    'n95_mask_protection',
    'clean_cooking_ventilation',
    'avoid_waste_burning',
  ]),
  title: z.string().trim().min(2).max(160),
  distance_km: z.coerce.number().min(0).max(2000).optional().default(0),
  replaced_mode: z.enum(['petrol_car', 'diesel_car', 'two_wheeler', 'none']).optional().default('petrol_car'),
  exposure_notes: z.string().trim().max(500).optional().nullable(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
