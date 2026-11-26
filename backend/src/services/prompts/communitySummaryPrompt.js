import { Type } from '@google/genai';
import { z } from 'zod';

export const communitySummaryZodSchema = z.object({
  overview: z.string().min(10).max(500),
  commonThemes: z.array(z.string().min(3).max(160)).min(1).max(4),
  verificationNotice: z.string().min(10).max(300),
});

export const communitySummaryResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overview: { type: Type.STRING },
    commonThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
    verificationNotice: { type: Type.STRING },
  },
  required: ['overview', 'commonThemes', 'verificationNotice'],
};

export const COMMUNITY_SUMMARY_SYSTEM_INSTRUCTION = `You summarize neighborhood pollution observations submitted by community members.
Always distinguish unverified user-reported observations from official environmental station measurements.`;

export function buildCommunitySummaryPrompt({ reports = [], locationName }) {
  const compact = reports.slice(0, 15).map((r) => ({
    category: r.category,
    severity: r.severity,
    location: r.location_name,
    title: r.title,
  }));
  return `Summarize recent community reports near ${locationName || 'the selected area'}:
Reports: ${JSON.stringify(compact)}`;
}
