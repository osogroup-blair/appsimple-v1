import prisma from '../db/client';
import { llmExecutionService } from './llm-execution.service';
import { getIO, WS_EVENTS } from '../ws/index';

// Database-driven Triage Service

const OUTPUT_SCHEMA = JSON.stringify({
    type: 'object',
    properties: {
        type: { type: 'string', enum: ['BUG', 'SUPPORT', 'FEATURE_REQUEST'] },
        category: { type: 'string' },
        severity: { type: 'string', enum: ['COSMETIC', 'DEGRADED', 'BROKEN', 'BLOCKING'] },
        fixTrack: { type: 'string', enum: ['CONFIG_AUTO', 'CODE_MANUAL'] },
        riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
        confidenceScore: { type: 'number' },
        reasoning: { type: 'string' },
        suggestedTool: { type: 'string' },
        suggestedAction: { type: 'object' }
    },
    required: ['type', 'category', 'severity', 'fixTrack', 'riskLevel', 'confidenceScore', 'reasoning']
}, null, 2);

export class TriageService {
  static async triageTicket(ticketId: string) {
    try {
      // 1. Mark as TRIAGING
      const ticket = await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: 'TRIAGING' },
        include: { reproSteps: true }
      });
      getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, ticket);

      // 2. Classify via LLM
      const prompt = `Analyze this ticket:
Subject: ${ticket.subject}
Description: ${ticket.description}
Steps: ${JSON.stringify(ticket.reproSteps)}
Metadata: ${JSON.stringify(ticket.metadata)}

Determine the classification JSON.
`;

      // Get the triage agent from DB
      const triageAgent = await prisma.aiAgent.findUnique({
        where: { id: 'support-triage-analyst' }
      });
      if (!triageAgent) {
        throw new Error('Support Triage Analyst agent not found in database.');
      }

      // 2. Classify via LLM (With exponential backoff for Socket Hang Ups)
      let resultString = '';
      let retries = 3;
      while (retries > 0) {
        try {
          resultString = await llmExecutionService.executePrompt(
             triageAgent.provider.toUpperCase() as 'OPENAI' | 'GEMINI' | 'ANTHROPIC',
             triageAgent.model,
             triageAgent.systemPrompt,
             prompt,
             { outputSchema: OUTPUT_SCHEMA }
          );
          break; // Success
        } catch (error) {
          retries--;
          console.error(`[TriageService] LLM API Error. Retries remaining: ${retries}`, error);
          if (retries === 0) throw new Error('AI Classification Service Unavailable from repeated network drops.');
          await new Promise(res => setTimeout(res, 2000));
        }
      }
      
      const result = JSON.parse(resultString) as any;

      // 3. Save Triage Result
      await prisma.triageResult.upsert({
        where: { ticketId: ticket.id },
        update: {
          classifiedType: result.type || 'BUG',
          classifiedSeverity: result.severity || 'DEGRADED',
          suggestedCategory: result.category || 'UI_RENDERING',
          fixTrack: result.fixTrack || 'CODE_MANUAL',
          riskLevel: result.riskLevel || 'LOW',
          confidenceScore: result.confidenceScore || 0.5,
          reasoning: result.reasoning || 'Default fallback parsed',
          suggestedTool: result.suggestedTool,
          suggestedAction: result.suggestedAction ? result.suggestedAction : null
        },
        create: {
          ticketId: ticket.id,
          classifiedType: result.type || 'BUG',
          classifiedSeverity: result.severity || 'DEGRADED',
          suggestedCategory: result.category || 'UI_RENDERING',
          fixTrack: result.fixTrack || 'CODE_MANUAL',
          riskLevel: result.riskLevel || 'LOW',
          confidenceScore: result.confidenceScore || 0.5,
          reasoning: result.reasoning || 'Default fallback parsed',
          suggestedTool: result.suggestedTool,
          suggestedAction: result.suggestedAction ? result.suggestedAction : null
        }
      });

      // 4. Update Ticket dynamically based on results
      let nextStatus = result.fixTrack === 'CONFIG_AUTO' ? 'ASSIGNED' : 'OPEN';
      if (result.type === 'FEATURE_REQUEST') {
         nextStatus = 'NEEDS_REVIEW';
      }
      const updatedTicket = await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          type: (result.type || 'BUG') as any,
          severity: (result.severity || 'DEGRADED') as any,
          category: (result.category || 'UI_RENDERING') as any,
          fixTrack: (result.fixTrack || 'CODE_MANUAL') as any,
          status: nextStatus as any
        },
        include: { triageResult: true }
      });

      try {
        const triageCommentContent = `I have triaged this ticket.\n\nTrack: ${result.fixTrack}\nRisk Level: ${result.riskLevel}\nConfidence: ${(result.confidenceScore * 100).toFixed(0)}%\n\nReasoning:\n${result.reasoning}`;
        
        // Dedup: Don't post if the last comment from this agent says the same thing
        const lastComment = await prisma.ticketComment.findFirst({
          where: { ticketId: ticket.id, authorName: triageAgent.name },
          orderBy: { createdAt: 'desc' }
        });
        if (!lastComment || lastComment.content !== triageCommentContent) {
          await prisma.ticketComment.create({
            data: {
              ticketId: ticket.id,
              authorName: triageAgent.name,
              isAiAgent: true,
              commentType: 'AI_TRIAGE',
              content: triageCommentContent
            }
          });
        }
      } catch (e) {
        console.error('[TriageService] Failed to insert AI thought comment', e);
      }

      getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, updatedTicket);

      // 5. Optionally trigger executor if risk is LOW
      if (result.type !== 'FEATURE_REQUEST') {
        if (result.fixTrack === 'CONFIG_AUTO' && result.riskLevel === 'LOW') {
            // Fire and forget auto-executor
            import('./triage-executor.service').then(m => m.TriageExecutorService.execute(ticket.id));
        } else if (result.fixTrack === 'CONFIG_AUTO') {
            // Medium / High risk automatically gets marked for Needs Review
            const reviewTicket = await prisma.ticket.update({
               where: { id: ticket.id },
               data: { status: 'NEEDS_REVIEW' },
               include: { triageResult: true }
            });
            getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, reviewTicket);
        }
      }


    } catch (e: any) {
      console.error('[TriageService] Triage failed for ticket', ticketId, e);
      // Revert status safely
      await prisma.ticket.update({ where: { id: ticketId }, data: { status: 'OPEN' } });
      try {
        await prisma.ticketComment.create({
          data: {
            ticketId: ticketId,
            authorName: 'System',
            isAiAgent: true,
            commentType: 'SYSTEM_ERROR',
            content: `Triage Background failure: ${e.message}`
          }
        });
      } catch (logErr) {}
    }
  }
}
