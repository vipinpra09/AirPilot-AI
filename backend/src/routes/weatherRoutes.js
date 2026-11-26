import { Router } from 'express';
import { currentWeather, forecastWeather } from '../controllers/weatherController.js';
import { validate } from '../middleware/validate.js';
import { coordinatesQuerySchema } from '../validators/airQualityValidators.js';

const router = Router();

router.get('/current', validate(coordinatesQuerySchema, 'query'), currentWeather);
router.get('/forecast', validate(coordinatesQuerySchema, 'query'), forecastWeather);

export default router;
