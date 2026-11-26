import { z } from 'zod';

export const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  message: z.string().trim().min(1).max(1500),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  locationName: z.string().trim().min(1).max(200).optional(),
});

export const dailyPlanRequestSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  locationName: z.string().trim().min(1).max(200).optional(),
  forceRegenerate: z.boolean().optional().default(false),
});

export const explainAqiRequestSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  locationName: z.string().trim().min(1).max(200).optional(),
});

export const commuteAdviceRequestSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  locationName: z.string().trim().min(1).max(200).optional(),
  distanceKm: z.coerce.number().min(0.2).max(250).default(8),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});
