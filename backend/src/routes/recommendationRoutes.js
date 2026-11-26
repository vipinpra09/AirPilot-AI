import { Router } from 'express';
import { getRecommendationsToday } from '../controllers/recommendationController.js';

const router = Router();

router.get('/today', getRecommendationsToday);

export default router;
