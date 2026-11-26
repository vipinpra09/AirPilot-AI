import { z } from 'zod';

export const coordinatesQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  locationName: z.string().trim().min(1).max(200).optional(),
  hours: z.coerce.number().int().min(1).max(72).optional(),
  days: z.coerce.number().int().min(1).max(7).optional(),
});

export const locationSearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(120),
});
