import 'server-only';
import { escapeRegex } from '@/lib/escapeRegex';
import mongooseConnect from '@/lib/mongooseConnect';
import Feedback from '@/models/Feedback';

async function getFeedbackSummary() {
  // Only return counts for combinations of status, type and rating.
  const groups = await Feedback.aggregate([
    { $group: {
      _id: { status: '$status', type: '$type', rating: { $floor: { $add: [{ $ifNull: ['$rating', 5] }, 0.5] } } },
      count: { $sum: 1 },
      sum: { $sum: { $ifNull: ['$rating', 5] } },
    } },
  ]);
  const summary = {
    totalAll: 0, newCount: 0, readCount: 0, archivedCount: 0, avgRating: '5.0',
    ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    typeCounts: { experience: 0, suggestion: 0, 'feature-request': 0, bug: 0, general: 0 },
  };
  let sumRating = 0;
  for (const { _id, count, sum } of groups) {
    summary.totalAll += count;
    sumRating += sum;
    if (_id.status === 'new') summary.newCount += count;
    if (_id.status === 'read') summary.readCount += count;
    if (_id.status === 'archived') summary.archivedCount += count;
    summary.ratingCounts[Math.min(5, Math.max(1, _id.rating))] += count;
    const type = _id.type || 'experience';
    if (Object.hasOwn(summary.typeCounts, type)) summary.typeCounts[type] += count;
  }
  if (summary.totalAll) summary.avgRating = (sumRating / summary.totalAll).toFixed(1);
  return summary;
}

export async function getFeedbackPage(query = {}, skip = 0, limit = 25) {
  await mongooseConnect();
  const [items, summary, filteredTotal] = await Promise.all([
    Feedback.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    getFeedbackSummary(),
    Object.keys(query).length ? Feedback.countDocuments(query) : null,
  ]);
  return { items, summary, total: filteredTotal ?? summary.totalAll };
}

/** One page of feedback for the admin filters. */
export async function searchFeedback({ search = '', status = 'all', type = 'all', rating = 'all', page = 1, limit = 25 } = {}) {
  const query = {};

  if (status && status !== 'all') {
    query.status = status;
  }

  if (type && type !== 'all') {
    query.type = type;
  }

  if (rating && rating !== 'all') {
    query.rating = Number(rating);
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    query.$or = [
      { message: searchRegex },
      { suggestions: searchRegex },
      { name: searchRegex },
      { contact: searchRegex },
    ];
  }

  const { items, total, summary } = await getFeedbackPage(query, (page - 1) * limit, limit);
  return { items, total, totalPages: Math.ceil(total / limit) || 1, page, limit, summary };
}
