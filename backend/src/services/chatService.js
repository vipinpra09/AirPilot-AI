import {
  createConversation,
  deleteConversation,
  getConversationById,
  insertMessage,
  listConversations,
  listMessages,
  touchConversation,
} from '../repositories/chatRepository.js';
import { getUserProfile } from '../repositories/profileRepository.js';
import { getCurrentAirQuality } from './airQualityService.js';
import { getCurrentWeather } from './weatherService.js';
import { generateChatReplyWithFallback } from './geminiService.js';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizePlainText } from '../utils/sanitize.js';

export async function getUserConversations(db, userId) {
  return listConversations(db, userId, 30);
}

export async function getConversationMessages(db, userId, conversationId) {
  const convo = await getConversationById(db, userId, conversationId);
  if (!convo) {
    throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }
  const messages = await listMessages(db, userId, conversationId, 60);
  return { conversation: convo, messages };
}

export async function clearConversation(db, userId, conversationId) {
  const deleted = await deleteConversation(db, userId, conversationId);
  if (!deleted) {
    throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }
  return deleted;
}

export async function sendChatMessage(db, userId, { conversationId, message, lat, lon, locationName }) {
  let convo;
  if (conversationId) {
    convo = await getConversationById(db, userId, conversationId);
    if (!convo) {
      throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
    }
  } else {
    const cleanTitle = sanitizePlainText(message, 60) || 'AirPilot Conversation';
    convo = await createConversation(db, userId, {
      title: cleanTitle,
      locationName,
    });
  }

  const [history, aqData, weather, profile] = await Promise.all([
    listMessages(db, userId, convo.id, 12),
    getCurrentAirQuality({ lat, lon, locationName }),
    getCurrentWeather({ lat, lon }).catch(() => null),
    getUserProfile(db, userId).catch(() => null),
  ]);

  const cleanUserMessage = sanitizePlainText(message, 1500);
  const envSnapshot = {
    locationName: aqData.location.name,
    aqi: aqData.primary.aqi,
    category: aqData.primary.category?.label,
    sourceName: aqData.primary.sourceName,
    dataType: aqData.primary.dataType,
    measuredAt: aqData.primary.measuredAt,
  };

  const savedUserMsg = await insertMessage(db, userId, {
    conversation_id: convo.id,
    role: 'user',
    content: cleanUserMessage,
    environmental_context: envSnapshot,
  });

  const aiReply = await generateChatReplyWithFallback({
    userMessage: cleanUserMessage,
    history,
    aqData,
    weather,
    profile,
  });

  const savedAssistantMsg = await insertMessage(db, userId, {
    conversation_id: convo.id,
    role: 'assistant',
    content: aiReply.answerMarkdown,
    structured_response: {
      suggestedFollowUps: aiReply.suggestedFollowUps,
      dataConfidenceNote: aiReply.dataConfidenceNote,
      aiAvailable: aiReply.aiAvailable,
      generationMode: aiReply.generationMode,
    },
    environmental_context: envSnapshot,
  });

  await touchConversation(db, userId, convo.id);

  return {
    conversation: convo,
    userMessage: savedUserMsg,
    assistantMessage: savedAssistantMsg,
    reply: aiReply,
  };
}
