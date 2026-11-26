import crypto from 'node:crypto';
import { memoryStore } from './memoryStore.js';

export async function createUserAction(db, userId, actionRecord) {
  if (!db) {
    const created = {
      id: crypto.randomUUID(),
      ...actionRecord,
      user_id: userId,
      performed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    const current = memoryStore.actions.get(userId) || [];
    memoryStore.actions.set(userId, [created, ...current]);
    return created;
  }

  const { data, error } = await db
    .from('user_actions')
    .insert({
      ...actionRecord,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function insertImpactRecord(db, userId, impactRecord) {
  if (!db) {
    return {
      id: crypto.randomUUID(),
      ...impactRecord,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
  }

  const { data, error } = await db
    .from('impact_records')
    .insert({
      ...impactRecord,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function listUserActions(db, userId, { page = 1, limit = 20 } = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  if (!db) {
    const all = memoryStore.actions.get(userId) || [];
    return {
      items: all.slice(from, to + 1),
      total: all.length,
    };
  }

  const { data, error, count } = await db
    .from('user_actions')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('performed_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return {
    items: data || [],
    total: count || 0,
  };
}

export async function listAllUserActionsLast30Days(db, userId) {
  const sinceMs = Date.now() - 30 * 86400_000;

  if (!db) {
    const all = memoryStore.actions.get(userId) || [];
    return all.filter((a) => new Date(a.performed_at).getTime() >= sinceMs).reverse();
  }

  const since = new Date(sinceMs).toISOString();
  const { data, error } = await db
    .from('user_actions')
    .select('*')
    .eq('user_id', userId)
    .gte('performed_at', since)
    .order('performed_at', { ascending: true });

  if (error) throw error;
  return data || [];
}
