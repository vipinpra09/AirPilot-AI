import { Router } from 'express';
import multer from 'multer';
import { deleteReport, listReports, postReport } from '../controllers/communityController.js';
import { uploadRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { uuidParamSchema } from '../validators/aiValidators.js';
import {
  createCommunityReportSchema,
  listCommunityReportsQuerySchema,
} from '../validators/communityValidators.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, and WebP images are permitted.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }
    return cb(null, true);
  },
});

const router = Router();

router.get('/reports', validate(listCommunityReportsQuerySchema, 'query'), listReports);

router.post(
  '/reports',
  uploadRateLimiter,
  upload.single('image'),
  validate(createCommunityReportSchema),
  postReport
);

router.delete('/reports/:id', validate(uuidParamSchema, 'params'), deleteReport);

export default router;
