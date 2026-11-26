import { Router } from 'express';
import {
  currentAirQuality,
  forecastAirQuality,
  historyAirQuality,
} from '../controllers/airQualityController.js';
import { validate } from '../middleware/validate.js';
import { coordinatesQuerySchema } from '../validators/airQualityValidators.js';

const router = Router();

router.get('/current', validate(coordinatesQuerySchema, 'query'), currentAirQuality);
router.get('/forecast', validate(coordinatesQuerySchema, 'query'), forecastAirQuality);
router.get('/history', validate(coordinatesQuerySchema, 'query'), historyAirQuality);

export default router;
