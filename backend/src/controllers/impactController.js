import {
  getImpactSummary,
  getUserActionsPaginated,
  logUserAction,
} from '../services/impactService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function postAction(req, res, next) {
  try {
    const action = await logUserAction(req.db, req.clientId, req.body);
    return sendSuccess(res, { action }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function listActions(req, res, next) {
  try {
    const { page, limit } = req.query;
    const result = await getUserActionsPaginated(req.db, req.clientId, { page, limit });
    return sendSuccess(res, result, 200, { page, limit, total: result.total });
  } catch (err) {
    return next(err);
  }
}

export async function impactSummary(req, res, next) {
  try {
    const summary = await getImpactSummary(req.db, req.clientId);
    return sendSuccess(res, summary);
  } catch (err) {
    return next(err);
  }
}
