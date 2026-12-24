import { body, param, query } from 'express-validator';
import { SEVERITIES, STATUSES } from '../models/Incident';

const text = (field: string, max: number, min = 1) =>
  body(field).isString().bail().trim().isLength({ min, max });
const date = (field: string) =>
  body(field)
    .isString()
    .bail()
    .isISO8601({ strict: true })
    .bail()
    .custom((value) => new Date(value).getTime() <= Date.now())
    .withMessage('Timestamp must not be in the future');
export const incidentId = [param('id').isMongoId().withMessage('Invalid incident ID')];
export const actionId = [param('actionId').isMongoId().withMessage('Invalid action ID')];
export const createRules = [
  text('title', 160, 3),
  text('description', 10000),
  text('service', 80),
  body('severity').isIn(SEVERITIES),
  body('status').optional().isIn(STATUSES),
  date('startedAt'),
  date('resolvedAt').optional({ values: 'null' }),
];
export const updateRules = [
  text('title', 160, 3).optional(),
  text('description', 10000).optional(),
  text('service', 80).optional(),
  body('severity').optional().isIn(SEVERITIES),
  body('status').optional().isIn(STATUSES),
  date('startedAt').optional(),
  date('resolvedAt').optional({ values: 'null' }),
];
export const listRules = [
  query('q').optional().isString().bail().trim().isLength({ max: 100 }),
  query('service').optional().isString().bail().trim().isLength({ max: 80 }),
  query('severity').optional().isIn(SEVERITIES),
  query('status').optional().isIn(STATUSES),
  query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];
export const timelineRules = [text('message', 2000), date('timestamp')];
export const rootCauseRules = [
  text('rootCause', 10000, 0),
  text('impact', 10000, 0),
  text('resolution', 10000, 0),
];
export const addActionRules = [text('task', 500), text('owner', 80)];
export const updateActionRules = [body('completed').isBoolean({ strict: true })];
