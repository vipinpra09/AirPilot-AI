import { Router } from 'express';
import { impactSummary, listActions, postAction } from '../controllers/impactController.js';
import { validate } from '../middleware/validate.js';
import { createActionSchema, paginationQuerySchema } from '../validators/actionValidators.js';

const router = Router();

router.get('/actions', validate(paginationQuerySchema, 'query'), listActions);
router.post('/actions', validate(createActionSchema), postAction);
router.get('/impact/summary', impactSummary);

export default router;
