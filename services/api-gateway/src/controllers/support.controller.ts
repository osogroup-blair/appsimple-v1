import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../db/client';
import { getIO, WS_EVENTS } from '../ws/index';
import { FileStorageService } from '../services/file-storage.service';
import { TriageService } from '../services/triage.service';

const createTicketSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  description: z.string().min(1, 'Description is required'),
  type: z.enum(['BUG', 'SUPPORT', 'FEATURE_REQUEST']).optional().default('BUG'),
  severity: z.enum(['COSMETIC', 'DEGRADED', 'BROKEN', 'BLOCKING']).optional(),
  source: z.enum(['MANUAL', 'WIDGET', 'AUTOMATED_TEST', 'AI_CHAT']).optional().default('MANUAL'),
  affectedRoute: z.string().optional(),
  
  // Arrays
  reproSteps: z.array(z.object({
    action: z.string(),
    expected: z.string().optional(),
    actual: z.string().optional()
  })).optional(),
  screenshots: z.array(z.string()).optional(), // base64 strings
  
  // Diagnostic metadata
  consoleErrors: z.array(z.object({
    message: z.string().optional(),
    stack: z.string().optional()
  })).or(z.array(z.any())).optional(),
  networkFailures: z.array(z.object({
    url: z.string().optional(),
    status: z.number().optional()
  })).or(z.array(z.any())).optional(),
  viewport: z.string().optional(),
  componentStack: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export const createTicket = async (req: Request, res: Response) => {
  try {
    const parsed = createTicketSchema.parse(req.body);
    
    // Extracted safely via our global tenantEnforcementMiddleware boundary
    const tenantId = (req as any).tenantId;
    if (!tenantId) {
      return res.status(400).json({ error: 'Missing tenant boundary ID (X-Tenant-ID)' });
    }

    // Extracted safely from Bearer token
    const user = (req as any).user;
    if (!user || !user.id) {
      return res.status(401).json({ error: 'Unauthorized: Missing user identity' });
    }

    let resolvedTenantId = tenantId;
    if (resolvedTenantId === 'TEMPLATE_APP_DEV_MODE_ID_PLACEHOLDER') {
       const surrogate = await prisma.tenant.findFirst();
       if (surrogate) resolvedTenantId = surrogate.id;
    }

    // Pack diagnostic data into metadata
    const packedMetadata = {
      ...parsed.metadata,
      consoleErrors: parsed.consoleErrors,
      networkFailures: parsed.networkFailures,
      viewport: parsed.viewport,
      componentStack: parsed.componentStack
    };

    // Process screenshots concurrently
    const uploadedScreenshots: { filePath: string }[] = [];
    if (parsed.screenshots?.length) {
      for (const base64 of parsed.screenshots) {
        try {
          const filePath = await FileStorageService.saveBase64Image(base64);
          uploadedScreenshots.push({ filePath });
        } catch (e) {
          console.error('[Support] Failed to save screenshot snippet', e);
        }
      }
    }

    const ticket = await prisma.ticket.create({
      data: {
        tenantId: resolvedTenantId,
        applicationId: (req as any).applicationId || null,
        reporterId: user.id,
        subject: parsed.subject,
        description: parsed.description,
        type: parsed.type,
        severity: parsed.severity,
        source: parsed.source,
        affectedRoute: parsed.affectedRoute,
        status: 'OPEN',
        priority: 'MEDIUM', // Default, triage might upgrade it
        metadata: packedMetadata,
        
        reproSteps: {
          create: parsed.reproSteps?.map((step, index) => ({
             stepNumber: index + 1,
             action: step.action,
             expected: step.expected,
             actual: step.actual
          })) || []
        },
        screenshots: {
          create: uploadedScreenshots
        }
      },
      include: {
        reproSteps: true,
        screenshots: true,
        reporter: { select: { id: true, email: true, firstName: true, lastName: true } }
      }
    });

    try { getIO().to('admin').emit(WS_EVENTS.TICKET_CREATED, ticket); } catch {}

    // AI Triage Hook (Fire and Forget)
    TriageService.triageTicket(ticket.id).catch(err => {
      console.error('[Support] AI Triage Background Process failed:', err);
    });

    return res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation Error', details: error.issues });
    }
    console.error('[Support] Create Ticket failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getTickets = async (req: Request, res: Response) => {
  try {
    const { status, tenantId, appId } = req.query;
    
    const where: any = {};
    if (status && status !== 'ALL') where.status = typeof status === 'string' ? status.toUpperCase() : undefined;
    if (tenantId && tenantId !== 'ALL') where.tenantId = tenantId;
    if (appId && appId !== 'ALL') where.applicationId = appId;

    // Strict row-level security for physical application integration
    const applicationId = (req as any).applicationId;
    if (applicationId) {
      where.OR = [
        { applicationId },
        { applicationId: null } // Include Global omni-tickets conditionally
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        reporter: {
          select: { id: true, email: true, firstName: true, lastName: true }
        },
        tenant: {
          select: { id: true, name: true }
        },
        triageResult: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ success: true, data: tickets });
  } catch (error) {
    console.error('[Support] Get Tickets failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getTicketDetail = async (req: Request, res: Response) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id as string },
      include: {
        reporter: { select: { id: true, email: true, firstName: true, lastName: true } },
        tenant: { select: { id: true, name: true } },
        application: { select: { id: true, name: true, baseDomain: true } },
        triageResult: true,
        fixAttempts: { orderBy: { startedAt: 'desc' } },
        screenshots: true,
        reproSteps: { orderBy: { stepNumber: 'asc' } },
        comments: { orderBy: { createdAt: 'asc' } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } }
      }
    });
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
    return res.json({ success: true, data: ticket });
  } catch(error) {
    console.error('[Support] Get Ticket Detail failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateTicketStatus = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { status, priority } = req.body;

    const updateData: any = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;

    const ticket = await prisma.ticket.update({
      where: { id },
      data: updateData
    });
    
    try { getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, ticket); } catch {}
    
    return res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('[Support] Update Ticket failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateTicket = async (req: Request, res: Response) => {
  try {
    const ticket = await prisma.ticket.update({
      where: { id: req.params.id as string },
      data: req.body
    });
    try { getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, ticket); } catch {}
    return res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('[Support] Update Ticket fully failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createFixAttempt = async (req: Request, res: Response) => {
  try {
    const attempt = await prisma.fixAttempt.create({
      data: {
        ticketId: req.params.id,
        ...req.body
      }
    });
    return res.status(201).json({ success: true, data: attempt });
  } catch (error) {
    console.error('[Support] Create fix attempt failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const approveFixAttempt = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const attempt = await prisma.fixAttempt.update({
      where: { id: req.params.id as string },
      data: { status: 'APPROVED', reviewedBy: user?.id }
    });
    return res.json({ success: true, data: attempt });
  } catch (error) {
    console.error('[Support] Approve fix attempt failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const rejectFixAttempt = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const attempt = await prisma.fixAttempt.update({
      where: { id: req.params.id as string },
      data: { status: 'REJECTED', reviewedBy: user?.id, reviewNote: req.body.note }
    });
    return res.json({ success: true, data: attempt });
  } catch (error) {
    console.error('[Support] Reject fix attempt failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const addComment = async (req: Request, res: Response) => {
  try {
    const { content, isAiAgent } = req.body;
    const ticketId = req.params.id as string;
    const author = (req as any).user;

    const comment = await prisma.ticketComment.create({
      data: {
        ticketId,
        authorId: isAiAgent ? null : author?.id,
        authorName: isAiAgent ? 'AI Agent' : (author?.firstName ? `${author.firstName} ${author.lastName}` : author?.email),
        isAiAgent: Boolean(isAiAgent),
        content
      }
    });

    getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, { id: ticketId, _commentAdded: true });
    return res.status(201).json({ success: true, data: comment });
  } catch (error) {
    console.error('[Support] Add Comment failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const assignTicket = async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.id as string;
    const { assignedUserId, assignedAgentId } = req.body;

    const updateData: any = {};
    if (assignedUserId !== undefined) updateData.assignedUserId = assignedUserId;
    if (assignedAgentId !== undefined) updateData.assignedAgentId = assignedAgentId;

    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: updateData
    });

    getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, ticket);
    return res.status(200).json({ success: true, data: ticket });
  } catch (error) {
    console.error('[Support] Assign Ticket failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteTicket = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    
    // Cascade delete all related records
    await prisma.$transaction([
      prisma.ticketComment.deleteMany({ where: { ticketId: id } }),
      prisma.triageResult.deleteMany({ where: { ticketId: id } }),
      prisma.fixAttempt.deleteMany({ where: { ticketId: id } }),
      prisma.bugReproStep.deleteMany({ where: { ticketId: id } }),
      prisma.bugScreenshot.deleteMany({ where: { ticketId: id } }),
      prisma.ticket.delete({ where: { id } })
    ]);

    try { getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, { id, _deleted: true }); } catch {}
    
    return res.json({ success: true, message: 'Ticket deleted' });
  } catch (error) {
    console.error('[Support] Delete Ticket failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getMetrics = async (req: Request, res: Response) => {
  try {
    const [totalActive, needsReview, configAiActive, codeAiActive, recentResolved] = await Promise.all([
      prisma.ticket.count({ where: { status: { notIn: ['CLOSED', 'RESOLVED'] } } }),
      prisma.ticket.count({ where: { status: 'NEEDS_REVIEW' } }),
      prisma.ticket.count({ where: { fixTrack: 'CONFIG_AUTO', status: { notIn: ['CLOSED', 'RESOLVED'] } } }),
      prisma.ticket.count({ where: { fixTrack: 'CODE_MANUAL', status: { notIn: ['CLOSED', 'RESOLVED'] } } }),
      prisma.ticket.count({ where: { status: 'RESOLVED', updatedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } })
    ]);

    const metrics = {
      totalActive,
      needsReview,
      configAiActive,
      codeAiActive,
      weeklyVelocity: recentResolved
    };

    return res.status(200).json({ success: true, data: metrics });
  } catch (error) {
    console.error('[Support] Get Metrics failed', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};
