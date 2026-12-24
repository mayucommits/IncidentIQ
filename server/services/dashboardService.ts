import { Types } from 'mongoose';
import { Incident } from '../models/Incident';

export async function dashboardStats(userId: string) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);
  const [result] = await Incident.aggregate([
    { $match: { createdBy: new Types.ObjectId(userId) } },
    {
      $facet: {
        statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        severities: [{ $group: { _id: '$severity', count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        services: [
          { $group: { _id: '$service', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: 5 },
        ],
        mttr: [
          {
            $match: {
              status: 'Resolved',
              startedAt: { $type: 'date' },
              resolvedAt: { $type: 'date' },
              $expr: { $gte: ['$resolvedAt', '$startedAt'] },
            },
          },
          {
            $group: {
              _id: null,
              minutes: { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$startedAt'] }, 60000] } },
              count: { $sum: 1 },
            },
          },
        ],
        actions: [
          { $unwind: '$actionItems' },
          { $match: { 'actionItems.completed': false } },
          { $count: 'count' },
        ],
        trend: [
          { $match: { startedAt: { $gte: since } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt', timezone: 'UTC' } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        recent: [
          { $sort: { startedAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              title: 1,
              service: 1,
              severity: 1,
              status: 1,
              startedAt: 1,
              resolvedAt: 1,
              actionItems: 1,
            },
          },
        ],
      },
    },
  ]);
  const counts: Record<string, number> = { Open: 0, Investigating: 0, Resolved: 0 };
  for (const row of result.statuses) counts[row._id] = row.count;
  return {
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    counts,
    mttrMinutes: result.mttr[0]?.minutes ?? null,
    mttrSamples: result.mttr[0]?.count ?? 0,
    pendingActions: result.actions[0]?.count ?? 0,
    severities: result.severities,
    services: result.services,
    trend: result.trend,
    recent: result.recent,
  };
}
