import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';

export const aiFeedbackController = {
  submitFeedback: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { messageId, agentId, rating, comment } = req.body;

      if (!messageId || typeof rating !== 'number') {
        return res.status(400).json({ status: 'ERROR', message: 'messageId and rating are required parameters.' });
      }

      // We use upsert so a user can change their vote from Thumbs Down to Thumbs Up
      const feedback = await prisma.aiFeedback.upsert({
        where: { messageId },
        create: {
          messageId,
          agentId: agentId || null,
          rating,
          comment
        },
        update: {
          rating,
          comment
        }
      });

      return res.status(200).json({ success: true, feedback });
    } catch (error) {
      console.error('[AI Feedback Error]', error);
      next(error);
    }
  }
};
