import { Router } from 'express';
import {
  deleteFamilyMemberHandler,
  getProfile,
  postFamilyMember,
  putProfile,
} from '../controllers/profileController.js';
import { validate } from '../middleware/validate.js';
import { uuidParamSchema } from '../validators/aiValidators.js';
import {
  createFamilyMemberSchema,
  updateProfileSchema,
} from '../validators/profileValidators.js';

const router = Router();

router.get('/', getProfile);
router.put('/', validate(updateProfileSchema), putProfile);
router.post('/family-members', validate(createFamilyMemberSchema), postFamilyMember);
router.delete('/family-members/:id', validate(uuidParamSchema, 'params'), deleteFamilyMemberHandler);

export default router;
