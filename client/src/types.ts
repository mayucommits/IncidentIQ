export type Severity = 'SEV1' | 'SEV2' | 'SEV3';
export type Status = 'Open' | 'Investigating' | 'Resolved';
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}
export interface Action {
  _id: string;
  task: string;
  owner: string;
  completed: boolean;
  createdAt: string;
}
export interface Incident {
  _id: string;
  title: string;
  description: string;
  service: string;
  severity: Severity;
  status: Status;
  startedAt: string;
  resolvedAt: string | null;
  createdBy: string;
  createdAt: string;
  rootCause: string;
  impact: string;
  resolution: string;
  actionItems: Action[];
  timeline: { _id: string; message: string; timestamp: string; createdBy: string }[];
}
export interface IncidentList {
  items: Incident[];
  total: number;
  page: number;
  pages: number;
  services: string[];
}
export interface Stats {
  total: number;
  counts: Record<Status, number>;
  mttrMinutes: number | null;
  mttrSamples: number;
  pendingActions: number;
  severities: { _id: Severity; count: number }[];
  services: { _id: string; count: number }[];
  trend: { _id: string; count: number }[];
  recent: Incident[];
}
export interface ActionList {
  items: { incidentId: string; title: string; action: Action }[];
  total: number;
  pages: number;
}
