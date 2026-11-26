import { searchLocations } from '../services/geocodingService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function searchLocationsHandler(req, res, next) {
  try {
    const results = await searchLocations(req.query.q);
    return sendSuccess(res, { results });
  } catch (err) {
    return next(err);
  }
}
