import { Types } from 'mongoose';
import { Incident, IncidentStatus, Severity } from '../models/Incident';
import { AppError } from '../utils/AppError';

export interface IncidentInput {
  title?: string;
  description?: string;
  service?: string;
  severity?: Severity;
  status?: IncidentStatus;
  startedAt?: string;
  resolvedAt?: string | null;
}
export interface ListInput {
  q?: string;
  service?: string;
  severity?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export async function ownedIncident(id: string, userId: string) {
  const incident = await Incident.findOne({ _id: id, createdBy: userId });
  if (!incident) throw new AppError(404, 'Incident not found');
  return incident;
}
function lifecycle(startedAt: Date, status: IncidentStatus, resolvedAt: Date | null) {
  if (startedAt.getTime() > Date.now())
    throw new AppError(422, 'Start time must not be in the future');
  if (
    status === 'Resolved' &&
    (!resolvedAt || resolvedAt < startedAt || resolvedAt.getTime() > Date.now())
  ) {
    throw new AppError(422, 'Resolved incidents need a resolution time between the start and now');
  }
  if (status !== 'Resolved' && resolvedAt)
    throw new AppError(422, 'Only resolved incidents can have a resolution time');
}
export async function createIncident(input: IncidentInput, userId: string) {
  const startedAt = new Date(input.startedAt!);
  const status = input.status || 'Open';
  const resolvedAt = input.resolvedAt ? new Date(input.resolvedAt) : null;
  lifecycle(startedAt, status, resolvedAt);
  return Incident.create({
    ...input,
    startedAt,
    status,
    resolvedAt,
    createdBy: userId,
    timeline: [{ message: 'Incident documented', timestamp: startedAt, createdBy: userId }],
  });
}
export async function updateIncident(id: string, input: IncidentInput, userId: string) {
  const incident = await ownedIncident(id, userId);
  const startedAt = input.startedAt ? new Date(input.startedAt) : incident.startedAt;
  const status = input.status || incident.status;
  const resolvedAt =
    status !== 'Resolved'
      ? null
      : input.resolvedAt === undefined
        ? incident.resolvedAt
        : input.resolvedAt
          ? new Date(input.resolvedAt)
          : null;
  if (status !== 'Resolved' && input.resolvedAt)
    throw new AppError(422, 'Only resolved incidents can have a resolution time');
  lifecycle(startedAt, status, resolvedAt);
  if (incident.timeline.some((entry) => entry.timestamp < startedAt))
    throw new AppError(422, 'Start time cannot be after an existing timeline entry');
  incident.set({ ...input, startedAt, status, resolvedAt });
  await incident.save();
  return incident;
}
export async function listIncidents(input: ListInput, userId: string) {
  const filter: Record<string, unknown> = { createdBy: userId };
  if (input.status) filter.status = input.status;
  if (input.severity) filter.severity = input.severity;
  if (input.service) filter.service = input.service;
  if (input.q) {
    const literal = input.q.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: literal, $options: 'i' } },
      { service: { $regex: literal, $options: 'i' } },
    ];
  }
  const page = input.page || 1,
    limit = input.limit || 10;
  const [items, total, services] = await Promise.all([
    Incident.find(filter)
      .select('-timeline -rootCause -impact -resolution -description')
      .sort({ startedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
    Incident.distinct('service', { createdBy: userId }),
  ]);
  return { items, total, page, pages: Math.ceil(total / limit), services: services.sort() };
}
export async function addTimeline(
  id: string,
  input: { message: string; timestamp: string },
  userId: string,
) {
  const incident = await ownedIncident(id, userId);
  const timestamp = new Date(input.timestamp);
  if (timestamp < incident.startedAt)
    throw new AppError(422, 'Timeline entries cannot precede the incident start');
  if (incident.timeline.length >= 200)
    throw new AppError(422, 'Maximum 200 timeline entries per incident');
  incident.timeline.push({
    _id: new Types.ObjectId(),
    message: input.message,
    timestamp,
    createdBy: new Types.ObjectId(userId),
  });
  incident.timeline.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  return incident.save();
}
export async function saveRootCause(
  id: string,
  input: { rootCause: string; impact: string; resolution: string },
  userId: string,
) {
  const incident = await ownedIncident(id, userId);
  incident.set(input);
  return incident.save();
}
export async function addAction(
  id: string,
  input: { task: string; owner: string },
  userId: string,
) {
  const incident = await ownedIncident(id, userId);
  if (incident.actionItems.length >= 100)
    throw new AppError(422, 'Maximum 100 action items per incident');
  incident.actionItems.push({
    ...input,
    _id: new Types.ObjectId(),
    completed: false,
    createdAt: new Date(),
  });
  return incident.save();
}
export async function updateAction(
  id: string,
  actionId: string,
  completed: boolean,
  userId: string,
) {
  const incident = await ownedIncident(id, userId);
  const action = incident.actionItems.find((item) => item._id.toString() === actionId);
  if (!action) throw new AppError(404, 'Action item not found');
  action.completed = completed;
  return incident.save();
}
export async function deleteIncident(id: string, userId: string) {
  const result = await Incident.deleteOne({ _id: id, createdBy: userId });
  if (!result.deletedCount) throw new AppError(404, 'Incident not found');
}
