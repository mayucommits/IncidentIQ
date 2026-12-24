import { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../utils/AppError';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof AppError) {
    res
      .status(error.statusCode)
      .json({
        success: false,
        message: error.message,
        ...(error.details ? { errors: error.details } : {}),
      });
    return;
  }
  if (error instanceof mongoose.Error.VersionError) {
    res
      .status(409)
      .json({
        success: false,
        message: 'This incident changed during your update. Reload and try again.',
      });
    return;
  }
  if (typeof error === 'object' && error !== null) {
    if ('code' in error && error.code === 11000) {
      res.status(409).json({ success: false, message: 'Email is already registered' });
      return;
    }
    if ('type' in error && error.type === 'entity.parse.failed') {
      res.status(400).json({ success: false, message: 'Invalid JSON body' });
      return;
    }
    if ('type' in error && error.type === 'entity.too.large') {
      res.status(413).json({ success: false, message: 'Request body is too large' });
      return;
    }
  }
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    res.status(422).json({ success: false, message: 'Invalid data' });
    return;
  }
  // Never log request bodies, passwords, tokens, or connection strings.
  console.error('Unhandled request error:', error instanceof Error ? error.name : 'UnknownError');
  res.status(500).json({ success: false, message: 'Internal server error' });
};
