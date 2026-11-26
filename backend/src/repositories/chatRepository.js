import crypto from 'node:crypto';
import { memoryStore } from './memoryStore.js';

export async function listConversations(db, userId, limit = 25) {
  if (!db) {
    const list = (memoryStore.conversations.get(userId) || []).slice().sort((a, b) =>
      b.last_message_at.localeCompare(a.last_message_at)
    );
    return list.slice(0, limit);
  }

  const { data, error } = await db
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('last_message_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function getConversationById(db, userId, conversationId) {
  if (!db) {
    const list = memoryStore.conversations.get(userId) || [];
    return list.find((c) => c.id === conversationId) || null;
  }

  const { data, error } = await db
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createConversation(db, userId, { title, locationName }) {
  if (!db) {
    const convo = {
      id: crypto.randomUUID(),
      user_id: userId,
      title: String(title || 'New AirPilot Conversation').slice(0, 160),
      location_name: locationName || null,
      last_message_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    const current = memoryStore.conversations.get(userId) || [];
    memoryStore.conversations.set(userId, [...current, convo]);
    return convo;
  }

  const { data, error } = await db
    .from('conversations')
    .insert({
      user_id: userId,
      title: String(title || 'New AirPilot Conversation').slice(0, 160),
      location_name: locationName || null,
      last_message_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function touchConversation(db, userId, conversationId) {
  if (!db) {
    const list = memoryStore.conversations.get(userId) || [];
    const target = list.find((c) => c.id === conversationId);
    if (target) target.last_message_at = new Date().toISOString();
    return;
  }

  const { error } = await db
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function deleteConversation(db, userId, conversationId) {
  if (!db) {
    const list = memoryStore.conversations.get(userId) || [];
    const target = list.find((c) => c.id === conversationId);
    if (!target) return null;
    memoryStore.conversations.set(
      userId,
      list.filter((c) => c.id !== conversationId)
    );
    memoryStore.messages.delete(conversationId);
    return { id: conversationId };
  }

  const { data, error } = await db
    .from('conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function listMessages(db, userId, conversationId, limit = 50) {
  if (!db) {
    const msgs = memoryStore.messages.get(conversationId) || [];
    return msgs.filter((m) => m.user_id === userId).slice(0, limit);
  }

  const { data, error } = await db
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function insertMessage(db, userId, messagePayload) {
  if (!db) {
    const msg = {
      id: crypto.randomUUID(),
      ...messagePayload,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    const current = memoryStore.messages.get(messagePayload.conversation_id) || [];
    memoryStore.messages.set(messagePayload.conversation_id, [...current, msg]);
    return msg;
  }

  const { data, error } = await db
    .from('messages')
    .insert({
      ...messagePayload,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
