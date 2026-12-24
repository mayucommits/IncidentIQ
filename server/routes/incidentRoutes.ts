import { Router, Request, Response, NextFunction } from 'express';
import * as controller from '../controllers/incidentController';
import * as rules from '../middleware/incidentValidation';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';

export const incidentRoutes = Router();
incidentRoutes.get(
  '/',
  (req: Request, _res: Response, next: NextFunction) => {
    const allowed = ['q', 'service', 'severity', 'status', 'page', 'limit'];
    next(
      Object.keys(req.query).some((key) => !allowed.includes(key))
        ? new AppError(422, 'Unknown search parameter')
        : undefined,
    );
  },
  rules.listRules,
  validate,
  controller.list,
);
incidentRoutes.post('/', rules.createRules, validate, controller.create);
incidentRoutes.use('/:id', rules.incidentId, validate);
incidentRoutes.get('/:id', controller.get);
incidentRoutes.put('/:id', rules.updateRules, validate, controller.update);
incidentRoutes.delete('/:id', controller.remove);
incidentRoutes.post('/:id/timeline', rules.timelineRules, validate, controller.timeline);
incidentRoutes.put('/:id/root-cause', rules.rootCauseRules, validate, controller.rootCause);
incidentRoutes.post('/:id/actions', rules.addActionRules, validate, controller.addAction);
incidentRoutes.patch(
  '/:id/actions/:actionId',
  rules.actionId,
  rules.updateActionRules,
  validate,
  controller.updateAction,
);
incidentRoutes.get('/:id/postmortem', controller.postmortem);
