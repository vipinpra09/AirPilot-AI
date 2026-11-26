import crypto from 'node:crypto';
import { memoryStore } from './memoryStore.js';

export async function getUserProfile(db, userId) {
  if (!db) {
    return memoryStore.profiles.get(userId) || null;
  }

  const { data, error } = await db
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function upsertUserProfile(db, userId, updates) {
  const payload = {
    ...updates,
    user_id: userId,
  };

  if (!db) {
    const existing = memoryStore.profiles.get(userId) || {
      id: crypto.randomUUID(),
      user_id: userId,
      full_name: '',
      household_size: 1,
      has_children: false,
      has_older_adults: false,
      has_outdoor_workers: false,
      exercise_habit: 'moderate',
      preferred_commute: 'public_transit',
      has_hepa_purifier: false,
      purifier_count: 0,
      environmental_sensitivities: [],
      daily_schedule: {
        morningWindow: '06:30-09:00',
        commuteOut: '08:30',
        commuteReturn: '18:30',
        exerciseWindow: '07:00',
      },
      onboarding_completed: false,
      aqi_standard_preference: 'CPCB_INDIA',
      created_at: new Date().toISOString(),
    };
    const updated = { ...existing, ...payload, updated_at: new Date().toISOString() };
    memoryStore.profiles.set(userId, updated);
    return updated;
  }

  const { data, error } = await db
    .from('user_profiles')
    .upsert(payload, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function listFamilyMembers(db, userId) {
  if (!db) {
    return memoryStore.familyMembers.get(userId) || [];
  }

  const { data, error } = await db
    .from('family_members')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createFamilyMember(db, userId, member) {
  if (!db) {
    const created = {
      id: crypto.randomUUID(),
      user_id: userId,
      ...member,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const current = memoryStore.familyMembers.get(userId) || [];
    memoryStore.familyMembers.set(userId, [...current, created]);
    return created;
  }

  const { data, error } = await db
    .from('family_members')
    .insert({
      ...member,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteFamilyMember(db, userId, memberId) {
  if (!db) {
    const current = memoryStore.familyMembers.get(userId) || [];
    const target = current.find((m) => m.id === memberId);
    if (!target) return null;
    memoryStore.familyMembers.set(
      userId,
      current.filter((m) => m.id !== memberId)
    );
    return { id: memberId };
  }

  const { data, error } = await db
    .from('family_members')
    .delete()
    .eq('id', memberId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  return data;
}
