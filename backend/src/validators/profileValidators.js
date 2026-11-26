import { z } from 'zod';

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  preferred_location_name: z.string().trim().min(1).max(200).optional().nullable(),
  preferred_latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  preferred_longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  household_size: z.coerce.number().int().min(1).max(30).optional(),
  has_children: z.boolean().optional(),
  has_older_adults: z.boolean().optional(),
  has_outdoor_workers: z.boolean().optional(),
  exercise_habit: z.enum(['sedentary', 'light', 'moderate', 'vigorous', 'outdoor_athlete']).optional(),
  preferred_commute: z
    .enum(['walk', 'cycle', 'public_transit', 'carpool', 'petrol_car', 'diesel_car', 'ev', 'two_wheeler', 'remote'])
    .optional(),
  has_hepa_purifier: z.boolean().optional(),
  purifier_count: z.coerce.number().int().min(0).max(20).optional(),
  environmental_sensitivities: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  daily_schedule: z
    .object({
      morningWindow: z.string().trim().max(40).optional(),
      commuteOut: z.string().trim().max(20).optional(),
      commuteReturn: z.string().trim().max(20).optional(),
      exerciseWindow: z.string().trim().max(40).optional(),
    })
    .optional(),
  onboarding_completed: z.boolean().optional(),
});

export const createFamilyMemberSchema = z.object({
  display_label: z.string().trim().min(1).max(80),
  age_group: z.enum(['child', 'teen', 'adult', 'older_adult']),
  activity_level: z.enum(['low', 'moderate', 'high', 'outdoor_worker']).default('moderate'),
  commute_mode: z
    .enum(['home', 'walk', 'cycle', 'public_transit', 'carpool', 'private_vehicle', 'school_or_transit'])
    .default('school_or_transit'),
  sensitivity_notes: z.string().trim().max(240).optional().nullable(),
});
