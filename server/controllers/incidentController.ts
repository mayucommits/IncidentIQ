import { RequestHandler } from 'express';
import { matchedData } from 'express-validator';
import * as service from '../services/incidentService';
import { dashboardStats } from '../services/dashboardService';
import { generatePostmortem } from '../services/postmortemService';

export const create: RequestHandler = async (req, res) => {
  res
    .status(201)
    .json({
      success: true,
      data: await service.createIncident(
        matchedData(req, { locations: ['body'] }),
        res.locals.user.id,
      ),
    });
};
export const list: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.listIncidents(
      matchedData(req, { locations: ['query'] }),
      res.locals.user.id,
    ),
  });
};
export const get: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.ownedIncident(String(req.params.id), res.locals.user.id),
  });
};
export const update: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.updateIncident(
      String(req.params.id),
      matchedData(req, { locations: ['body'] }),
      res.locals.user.id,
    ),
  });
};
export const remove: RequestHandler = async (req, res) => {
  await service.deleteIncident(String(req.params.id), res.locals.user.id);
  res.status(204).end();
};
export const timeline: RequestHandler = async (req, res) => {
  res
    .status(201)
    .json({
      success: true,
      data: await service.addTimeline(
        String(req.params.id),
        matchedData(req, { locations: ['body'] }),
        res.locals.user.id,
      ),
    });
};
export const rootCause: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.saveRootCause(
      String(req.params.id),
      matchedData(req, { locations: ['body'] }),
      res.locals.user.id,
    ),
  });
};
export const addAction: RequestHandler = async (req, res) => {
  res
    .status(201)
    .json({
      success: true,
      data: await service.addAction(
        String(req.params.id),
        matchedData(req, { locations: ['body'] }),
        res.locals.user.id,
      ),
    });
};
export const updateAction: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.updateAction(
      String(req.params.id),
      String(req.params.actionId),
      matchedData(req).completed,
      res.locals.user.id,
    ),
  });
};
export const dashboard: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await dashboardStats(res.locals.user.id) });
};
export const postmortem: RequestHandler = async (req, res) => {
  const incident = await service.ownedIncident(String(req.params.id), res.locals.user.id);
  res.json({ success: true, data: { markdown: generatePostmortem(incident) } });
};
