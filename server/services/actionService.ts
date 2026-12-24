import { Types } from 'mongoose';
import { Incident } from '../models/Incident';

export async function listActions(userId: string, input: { view?: string; page?: number }) {
  const page = input.page || 1;
  const [result] = await Incident.aggregate([
    { $match: { createdBy: new Types.ObjectId(userId) } },
    { $unwind: '$actionItems' },
    ...(input.view === 'open' || input.view === 'completed'
      ? [{ $match: { 'actionItems.completed': input.view === 'completed' } }]
      : []),
    { $sort: { 'actionItems.completed': 1, 'actionItems.createdAt': -1, 'actionItems._id': 1 } },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * 20 },
          { $limit: 20 },
          { $project: { _id: 0, incidentId: '$_id', title: 1, action: '$actionItems' } },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);
  const total = result.total[0]?.count || 0;
  return { items: result.items, total, pages: Math.ceil(total / 20) };
}
