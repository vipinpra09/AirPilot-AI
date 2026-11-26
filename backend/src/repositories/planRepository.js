import crypto from 'node:crypto';
import { memoryStore } from './memoryStore.js';

export async function getTodaysPlan(db, userId, planDate) {
  if (!db) {
    const plans = memoryStore.dailyPlans.get(userId) || [];
    return [...plans].reverse().find((p) => p.plan_date === planDate) || null;
  }

  const { data, error } = await db
    .from('daily_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('plan_date', planDate)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveDailyPlan(db, userId, planRecord) {
  if (!db) {
    const saved = {
      id: crypto.randomUUID(),
      ...planRecord,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    const current = memoryStore.dailyPlans.get(userId) || [];
    memoryStore.dailyPlans.set(userId, [...current, saved]);
    return saved;
  }

  const { data, error } = await db
    .from('daily_plans')
    .insert({
      ...planRecord,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function saveRecommendations(db, userId, dailyPlanId, items) {
  if (!items || items.length === 0) return [];
  const rows = items.map((item) => ({
    daily_plan_id: dailyPlanId,
    user_id: userId,
    time_block: item.time_block,
    what_to_do: item.whatToDo,
    why_recommended: item.whyRecommended,
    expected_benefit: item.expectedBenefit,
    benefit_domain: item.benefitDomain,
  }));

  if (!db) {
    const withIds = rows.map((r) => ({ id: crypto.randomUUID(), ...r, created_at: new Date().toISOString() }));
    memoryStore.recommendations.set(dailyPlanId, withIds);
    return withIds;
  }

  const { data, error } = await db.from('recommendations').insert(rows).select('*');
  if (error) throw error;
  return data || [];
}

export async function listRecommendationsForPlan(db, userId, dailyPlanId) {
  if (!db) {
    return memoryStore.recommendations.get(dailyPlanId) || [];
  }

  const { data, error } = await db
    .from('recommendations')
    .select('*')
    .eq('user_id', userId)
    .eq('daily_plan_id', dailyPlanId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}
