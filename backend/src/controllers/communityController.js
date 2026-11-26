import {
  createCommunityReport,
  getCommunityFeed,
  removeCommunityReport,
} from '../services/communityService.js';
import { summarizeCommunityReportsWithFallback } from '../services/geminiService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listReports(req, res, next) {
  try {
    const { category, page, limit, locationName } = req.query;
    const feed = await getCommunityFeed(req.db, {
      category,
      page,
      limit,
      currentClientId: req.clientId,
    });
    const summary = await summarizeCommunityReportsWithFallback({
      reports: feed.items,
      locationName,
    });

    return sendSuccess(
      res,
      {
        ...feed,
        aiSummary: summary,
      },
      200,
      { page, limit, total: feed.total }
    );
  } catch (err) {
    return next(err);
  }
}

export async function postReport(req, res, next) {
  try {
    const report = await createCommunityReport(req.db, req.clientId, req.body, req.file || null);
    return sendSuccess(res, { report }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteReport(req, res, next) {
  try {
    await removeCommunityReport(req.db, req.clientId, req.params.id);
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return next(err);
  }
}
