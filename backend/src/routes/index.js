import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import airQualityRoutes from './airQualityRoutes.js';
import weatherRoutes from './weatherRoutes.js';
import locationRoutes from './locationRoutes.js';
import aiRoutes from './aiRoutes.js';
import profileRoutes from './profileRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import impactRoutes from './impactRoutes.js';
import communityRoutes from './communityRoutes.js';
import { postFamilyMember, deleteFamilyMemberHandler } from '../controllers/profileController.js';
import { validate } from '../middleware/validate.js';
import { createFamilyMemberSchema } from '../validators/profileValidators.js';
import { uuidParamSchema } from '../validators/aiValidators.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/air-quality', airQualityRoutes);
router.use('/weather', weatherRoutes);
router.use('/locations', locationRoutes);
router.use('/ai', aiRoutes);
router.use('/profile', profileRoutes);
router.post('/family-members', validate(createFamilyMemberSchema), postFamilyMember);
router.delete('/family-members/:id', validate(uuidParamSchema, 'params'), deleteFamilyMemberHandler);
router.use('/recommendations', recommendationRoutes);
router.use('/', impactRoutes);
router.use('/community', communityRoutes);

export default router;
