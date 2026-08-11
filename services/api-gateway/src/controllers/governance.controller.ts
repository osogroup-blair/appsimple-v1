import { Request, Response } from 'express';
import prisma from '../db/client';
import { executePublishVersion } from './blueprint.controller';

// ─── List Change Requests ────────────────────────────────────
export async function listChangeRequests(req: Request, res: Response) {
  try {
    const { status, applicationId } = req.query;
    const where: any = {};
    if (status) where.status = status;
    if (applicationId) where.applicationId = applicationId;

    const requests = await prisma.changeRequest.findMany({
      where,
      include: {
        application: { select: { id: true, name: true } },
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(requests);
  } catch (err: any) {
    console.error('[Governance] listChangeRequests error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get Single Change Request ───────────────────────────────
export async function getChangeRequest(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const request = await prisma.changeRequest.findUnique({
      where: { id },
      include: {
        application: { select: { id: true, name: true } },
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
        draftVersion: { include: { sections: true } }
      },
    });

    if (!request) {
      return res.status(404).json({ error: 'ChangeRequest not found' });
    }

    res.json(request);
  } catch (err: any) {
    console.error('[Governance] getChangeRequest error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Approve Change Request ──────────────────────────────────
export async function approveChangeRequest(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const reviewerId = (req as any).user?.userId || null;

    const changeRequest = await prisma.changeRequest.findUnique({
      where: { id },
      include: { draftVersion: true }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'ChangeRequest not found' });
    }

    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({ error: `ChangeRequest is already ${changeRequest.status}` });
    }

    // Call executePublishVersion as the Hub Admin (mocking user context)
    const publishResult = await executePublishVersion(
      changeRequest.draftVersion.blueprintId,
      changeRequest.draftVersionId,
      `v${changeRequest.draftVersion.version} (Approved by Admin)`,
      reviewerId
    );

    const updated = await prisma.changeRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        reviewedById: reviewerId,
        reviewedAt: new Date()
      }
    });

    res.json({ success: true, request: updated, publishResult });
  } catch (err: any) {
    console.error('[Governance] approveChangeRequest error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Reject Change Request ───────────────────────────────────
export async function rejectChangeRequest(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const reviewerId = (req as any).user?.userId || null;

    const changeRequest = await prisma.changeRequest.findUnique({
      where: { id }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'ChangeRequest not found' });
    }

    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({ error: `ChangeRequest is already ${changeRequest.status}` });
    }

    const updated = await prisma.changeRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        reviewedById: reviewerId,
        reviewedAt: new Date()
      }
    });

    res.json({ success: true, request: updated });
  } catch (err: any) {
    console.error('[Governance] rejectChangeRequest error:', err);
    res.status(500).json({ error: err.message });
  }
}
