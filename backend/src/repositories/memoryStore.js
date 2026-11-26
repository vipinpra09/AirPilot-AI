/**
 * In-memory workspace store used automatically when PostgreSQL/Supabase is not configured.
 * Allows every module (profiles, chat history, daily plans, impact tracker, community)
 * to operate end-to-end without authentication or external DB setup.
 */
export const memoryStore = {
  profiles: new Map(),
  familyMembers: new Map(),
  dailyPlans: new Map(),
  recommendations: new Map(),
  conversations: new Map(),
  messages: new Map(),
  actions: new Map(),
  communityReports: [],
};

export function resetMemoryStore() {
  memoryStore.profiles.clear();
  memoryStore.familyMembers.clear();
  memoryStore.dailyPlans.clear();
  memoryStore.recommendations.clear();
  memoryStore.conversations.clear();
  memoryStore.messages.clear();
  memoryStore.actions.clear();
  memoryStore.communityReports.length = 0;
}
