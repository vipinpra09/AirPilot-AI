import { Router } from 'express';
import { searchLocationsHandler } from '../controllers/locationController.js';
import { validate } from '../middleware/validate.js';
import { locationSearchQuerySchema } from '../validators/airQualityValidators.js';

const router = Router();

router.get('/search', validate(locationSearchQuerySchema, 'query'), searchLocationsHandler);

export default router;
