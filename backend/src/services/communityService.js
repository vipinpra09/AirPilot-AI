import crypto from 'node:crypto';
import {
  deleteCommunityReport,
  insertCommunityReport,
  listCommunityReports,
} from '../repositories/communityRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Inspect magic bytes to ensure uploaded file truly matches an allowed image format.
 */
export function verifyImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export async function getCommunityFeed(db, { category, page, limit, currentClientId }) {
  const result = await listCommunityReports(db, {
    category,
    page,
    limit,
    currentUserId: currentClientId,
  });
  return {
    ...result,
    disclaimer:
      'User-submitted community reports represent neighborhood observations and are NOT official CPCB or OpenAQ instrument measurements.',
  };
}

export async function createCommunityReport(db, clientId, payload, file = null) {
  let imageUrl = null;

  if (file) {
    const ext = MIME_TO_EXT[file.mimetype];
    if (!ext || !verifyImageMagicBytes(file.buffer, file.mimetype)) {
      throw new AppError(
        'Uploaded file failed image signature verification. Only valid JPEG, PNG, and WebP files are accepted.',
        400,
        'INVALID_IMAGE_SIGNATURE'
      );
    }

    if (db) {
      const objectPath = `${clientId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await db.storage
        .from('community-reports')
        .upload(objectPath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (uploadError) {
        throw new AppError('Failed to upload report image.', 500, 'STORAGE_UPLOAD_FAILED');
      }

      const { data: publicUrlData } = db.storage.from('community-reports').getPublicUrl(objectPath);
      imageUrl = publicUrlData?.publicUrl || null;
    } else {
      // Fallback inline data URI only for local in-memory mode (already magic-byte & size validated)
      imageUrl = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    }
  }

  const displayName = payload.is_anonymous ? 'Anonymous Neighbor' : 'Community Member';

  return insertCommunityReport(db, clientId, {
    author_display_name: displayName,
    is_anonymous: Boolean(payload.is_anonymous),
    category: payload.category,
    severity: payload.severity,
    title: sanitizePlainText(payload.title, 160),
    description: sanitizePlainText(payload.description, 1200),
    location_name: sanitizePlainText(payload.location_name, 200),
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    image_url: imageUrl,
  });
}

export async function removeCommunityReport(db, clientId, reportId) {
  const deleted = await deleteCommunityReport(db, clientId, reportId);
  if (!deleted) {
    throw new AppError('Community report not found or unauthorized.', 404, 'REPORT_NOT_FOUND');
  }
  return deleted;
}
