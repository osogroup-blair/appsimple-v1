import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { telemetryService } from '../services/telemetry.service';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const sourceApp = req.headers['x-app-source'] || 'unknown';
  telemetryService.ingest({
    severity: err instanceof ZodError ? 'WARN' : 'ERROR',
    source: sourceApp as string,
    message: `${req.method} ${req.originalUrl} — ${err.message}`,
    metadata: { stack: err.stack, method: req.method, path: req.originalUrl }
  }, (req as any).user?.id).catch(() => {});

  console.error(`[Error] ${req.method} ${req.url}:`, err.message);

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: err.issues,
    });
  }

  // Handle expected operational errors vs unhandled bugs
  return res.status(500).json({
    success: false,
    error: err.message || 'An internal server error occurred',
  });
};
