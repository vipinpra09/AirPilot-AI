import {
  createFamilyMember,
  deleteFamilyMember,
  getUserProfile,
  listFamilyMembers,
  upsertUserProfile,
} from '../repositories/profileRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizePlainText } from '../utils/sanitize.js';

export async function getFullProfile(db, clientId) {
  const [profile, familyMembers] = await Promise.all([
    getUserProfile(db, clientId),
    listFamilyMembers(db, clientId),
  ]);

  if (!profile) {
    const created = await upsertUserProfile(db, clientId, {
      full_name: 'AirPilot Household',
    });
    return { profile: created, familyMembers };
  }

  return { profile, familyMembers };
}

export async function updateProfileSettings(db, clientId, updates) {
  const cleaned = { ...updates };
  if (cleaned.full_name !== undefined) {
    cleaned.full_name = sanitizePlainText(cleaned.full_name, 120);
  }
  if (cleaned.preferred_location_name !== undefined && cleaned.preferred_location_name !== null) {
    cleaned.preferred_location_name = sanitizePlainText(cleaned.preferred_location_name, 200);
  }
  if (Array.isArray(cleaned.environmental_sensitivities)) {
    cleaned.environmental_sensitivities = cleaned.environmental_sensitivities
      .map((s) => sanitizePlainText(s, 60))
      .filter(Boolean);
  }

  return upsertUserProfile(db, clientId, cleaned);
}

export async function addFamilyMember(db, clientId, payload) {
  const cleaned = {
    ...payload,
    display_label: sanitizePlainText(payload.display_label, 80),
    sensitivity_notes: payload.sensitivity_notes ? sanitizePlainText(payload.sensitivity_notes, 240) : null,
  };
  return createFamilyMember(db, clientId, cleaned);
}

export async function removeFamilyMember(db, clientId, memberId) {
  const deleted = await deleteFamilyMember(db, clientId, memberId);
  if (!deleted) {
    throw new AppError('Family member not found.', 404, 'FAMILY_MEMBER_NOT_FOUND');
  }
  return deleted;
}
