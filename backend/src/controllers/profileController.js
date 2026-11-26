import {
  addFamilyMember,
  getFullProfile,
  removeFamilyMember,
  updateProfileSettings,
} from '../services/profileService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getProfile(req, res, next) {
  try {
    const data = await getFullProfile(req.db, req.clientId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function putProfile(req, res, next) {
  try {
    const profile = await updateProfileSettings(req.db, req.clientId, req.body);
    return sendSuccess(res, { profile });
  } catch (err) {
    return next(err);
  }
}

export async function postFamilyMember(req, res, next) {
  try {
    const member = await addFamilyMember(req.db, req.clientId, req.body);
    return sendSuccess(res, { member }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteFamilyMemberHandler(req, res, next) {
  try {
    await removeFamilyMember(req.db, req.clientId, req.params.id);
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return next(err);
  }
}
