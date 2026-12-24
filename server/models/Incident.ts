import { Schema, model, Types } from 'mongoose';

export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'] as const;
export const STATUSES = ['Open', 'Investigating', 'Resolved'] as const;
export type Severity = (typeof SEVERITIES)[number];
export type IncidentStatus = (typeof STATUSES)[number];
export interface TimelineEntry {
  _id: Types.ObjectId;
  message: string;
  timestamp: Date;
  createdBy: Types.ObjectId;
}
export interface ActionItem {
  _id: Types.ObjectId;
  task: string;
  owner: string;
  completed: boolean;
  createdAt: Date;
}
export interface IncidentFields {
  title: string;
  description: string;
  service: string;
  severity: Severity;
  status: IncidentStatus;
  startedAt: Date;
  resolvedAt: Date | null;
  createdBy: Types.ObjectId;
  timeline: TimelineEntry[];
  rootCause: string;
  impact: string;
  resolution: string;
  actionItems: ActionItem[];
  createdAt: Date;
  updatedAt: Date;
}
const timelineSchema = new Schema<TimelineEntry>({
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  timestamp: { type: Date, required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
});
const actionSchema = new Schema<ActionItem>({
  task: { type: String, required: true, trim: true, maxlength: 500 },
  owner: { type: String, required: true, trim: true, maxlength: 80 },
  completed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
const schema = new Schema<IncidentFields>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'Open' },
    startedAt: { type: Date, required: true },
    resolvedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    timeline: {
      type: [timelineSchema],
      default: [],
      validate: { validator: (v: unknown[]) => v.length <= 200, message: 'Timeline limit reached' },
    },
    rootCause: { type: String, default: '', maxlength: 10000 },
    impact: { type: String, default: '', maxlength: 10000 },
    resolution: { type: String, default: '', maxlength: 10000 },
    actionItems: {
      type: [actionSchema],
      default: [],
      validate: {
        validator: (v: unknown[]) => v.length <= 100,
        message: 'Action item limit reached',
      },
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

schema.index({ createdBy: 1, startedAt: -1 });
schema.index({ createdBy: 1, status: 1 });
schema.pre('validate', function () {
  if (this.status === 'Resolved' && (!this.resolvedAt || this.resolvedAt < this.startedAt)) {
    this.invalidate('resolvedAt', 'Resolution must be at or after the start');
  }
  if (this.status !== 'Resolved' && this.resolvedAt)
    this.invalidate('resolvedAt', 'Unresolved incidents cannot have a resolution time');
});
export const Incident = model<IncidentFields>('Incident', schema);
