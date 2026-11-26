import { Router } from 'express';
import {
  deleteAiConversation,
  getAiConversationDetail,
  listAiConversations,
  postAiChat,
  postAiCommuteAdvice,
  postAiDailyPlan,
  postAiExplainAqi,
  postAiIndoorGuidance,
} from '../controllers/aiController.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  chatRequestSchema,
  commuteAdviceRequestSchema,
  dailyPlanRequestSchema,
  explainAqiRequestSchema,
  uuidParamSchema,
} from '../validators/aiValidators.js';

const router = Router();

router.post('/chat', aiRateLimiter, validate(chatRequestSchema), postAiChat);
router.get('/conversations', listAiConversations);
router.get('/conversations/:id/messages', validate(uuidParamSchema, 'params'), getAiConversationDetail);
router.delete('/conversations/:id', validate(uuidParamSchema, 'params'), deleteAiConversation);

router.post('/daily-plan', aiRateLimiter, validate(dailyPlanRequestSchema), postAiDailyPlan);
router.post('/explain-aqi', aiRateLimiter, validate(explainAqiRequestSchema), postAiExplainAqi);
router.post('/indoor-guidance', aiRateLimiter, validate(explainAqiRequestSchema), postAiIndoorGuidance);
router.post('/commute-advice', aiRateLimiter, validate(commuteAdviceRequestSchema), postAiCommuteAdvice);

export default router;
