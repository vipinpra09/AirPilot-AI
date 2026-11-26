import crypto from 'node:crypto';
import { memoryStore } from './memoryStore.js';

export async function listCommunityReports(db, { category = 'all', page = 1, limit = 20, currentUserId = null }) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  if (!db) {
    const filtered = memoryStore.communityReports.filter(
      (r) => r.moderation_status === 'published' && (category === 'all' || r.category === category)
    );
    const paged = filtered.slice(from, to + 1).map((row) => ({
      id: row.id,
      authorDisplayName: row.is_anonymous ? 'Anonymous Neighbor' : row.author_display_name,
      isAnonymous: row.is_anonymous,
      isOwner: Boolean(currentUserId && row.user_id === currentUserId),
      category: row.category,
      severity: row.severity,
      title: row.title,
      description: row.description,
      location_name: row.location_name,
      latitude: row.latitude,
      longitude: row.longitude,
      image_url: row.image_url,
      created_at: row.created_at,
    }));
    return { items: paged, total: filtered.length };
  }

  let query = db
    .from('community_reports')
    .select(
      'id, user_id, author_display_name, is_anonymous, category, severity, title, description, location_name, latitude, longitude, image_url, moderation_status, created_at',
      { count: 'exact' }
    )
    .eq('moderation_status', 'published')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  const sanitized = (data || []).map((row) => ({
    id: row.id,
    authorDisplayName: row.is_anonymous ? 'Anonymous Neighbor' : row.author_display_name,
    isAnonymous: row.is_anonymous,
    isOwner: Boolean(currentUserId && row.user_id === currentUserId),
    category: row.category,
    severity: row.severity,
    title: row.title,
    description: row.description,
    location_name: row.location_name,
    latitude: row.latitude,
    longitude: row.longitude,
    image_url: row.image_url,
    created_at: row.created_at,
  }));

  return {
    items: sanitized,
    total: count || 0,
  };
}

export async function insertCommunityReport(db, userId, reportRecord) {
  if (!db) {
    const created = {
      id: crypto.randomUUID(),
      ...reportRecord,
      user_id: userId,
      moderation_status: 'published',
      created_at: new Date().toISOString(),
    };
    memoryStore.communityReports.unshift(created);
    return {
      id: created.id,
      authorDisplayName: created.is_anonymous ? 'Anonymous Neighbor' : created.author_display_name,
      isAnonymous: created.is_anonymous,
      isOwner: true,
      category: created.category,
      severity: created.severity,
      title: created.title,
      description: created.description,
      location_name: created.location_name,
      latitude: created.latitude,
      longitude: created.longitude,
      image_url: created.image_url,
      created_at: created.created_at,
    };
  }

  const { data, error } = await db
    .from('community_reports')
    .insert({
      ...reportRecord,
      user_id: userId,
    })
    .select(
      'id, author_display_name, is_anonymous, category, severity, title, description, location_name, latitude, longitude, image_url, created_at'
    )
    .single();

  if (error) throw error;
  return {
    ...data,
    authorDisplayName: data.is_anonymous ? 'Anonymous Neighbor' : data.author_display_name,
    isOwner: true,
  };
}

export async function deleteCommunityReport(db, userId, reportId) {
  if (!db) {
    const idx = memoryStore.communityReports.findIndex((r) => r.id === reportId && r.user_id === userId);
    if (idx === -1) return null;
    memoryStore.communityReports.splice(idx, 1);
    return { id: reportId };
  }

  const { data, error } = await db
    .from('community_reports')
    .delete()
    .eq('id', reportId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  return data;
}
