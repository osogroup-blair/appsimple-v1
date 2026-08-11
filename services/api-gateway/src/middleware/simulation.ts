import { Request, Response, NextFunction } from 'express';

/**
 * Sandbox Chaos Engineering Middleware
 * Intercepts requests on dynamic endpoints to artificially inject latency 
 * or force HTTP fatal responses based on Developer API Canvas headers.
 */
export const simulationMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const simFailure = req.header('X-Simulate-Failure');
  const simLatency = req.header('X-Simulate-Latency');

  // Inject artificial thread blocking
  if (simLatency) {
    const ms = parseInt(simLatency, 10);
    if (!isNaN(ms) && ms > 0) {
      await new Promise(resolve => setTimeout(resolve, Math.min(ms, 15000))); // Max 15s delay barrier
    }
  }

  // Short-circuit the controller and trigger forced status rejection
  if (simFailure) {
    const code = parseInt(simFailure, 10);
    if (!isNaN(code) && code >= 400 && code <= 599) {
      return res.status(code).json({
        success: false,
        error: `Simulated Chaos Exception: Forced HTTP ${code} response payload via developer testing headers.`,
        _simulated: true,
        _timestamp: new Date().toISOString()
      });
    }
  }

  next();
};
