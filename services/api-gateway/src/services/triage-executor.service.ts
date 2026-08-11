import prisma from '../db/client';
import { getIO, WS_EVENTS } from '../ws/index';
import { executeTool } from './ai-tools/tool-registry';

export class TriageExecutorService {
  static async execute(ticketId: string) {
    try {
      // 1. Fetch ticket and triage result
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { triageResult: true }
      });

      if (!ticket || !ticket.triageResult) {
        throw new Error('Ticket or TriageResult not found');
      }

      const { suggestedTool, suggestedAction } = ticket.triageResult;
      
      if (!suggestedTool || !suggestedAction) {
        throw new Error('No suggested tool or action classified for CONFIG_AUTO fix');
      }

      // 1.5 Fetch the proper agent and user identity
      const remediatorAgent = await prisma.aiAgent.findUnique({
        where: { id: 'support-config-remediator' }
      });
      const ideUser = await prisma.user.findUnique({
        where: { email: 'ide-agent@system.local' },
        include: { role: true }
      });

      // 2. Mark Fix Attempt in progress
      const fixAttempt = await prisma.fixAttempt.create({
        data: {
          ticketId: ticket.id,
          track: 'CONFIG_AUTO',
          status: 'EXECUTING',
          toolInvoked: suggestedTool,
          actionTaken: suggestedAction,
          riskLevel: ticket.triageResult.riskLevel,
        }
      });

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { 
          status: 'FIX_IN_PROGRESS',
          assignedAgentId: remediatorAgent?.id || 'support-config-remediator'
        }
      });
      getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, { id: ticket.id, status: 'FIX_IN_PROGRESS', _assigned: true });

      // 3. Emulate execution via tool registry (as "admin")
      const adminIdentity = { 
        id: ideUser?.id || 'SYSTEM_TRIAGE_AUTO', 
        role: ideUser?.role?.name || 'Super Admin', 
        tenantId: ticket.tenantId 
      };
      const { result } = await executeTool(suggestedTool, suggestedAction, adminIdentity, null as any, undefined);
      
      let success = false;
      try {
        const parsed = JSON.parse(result);
        success = parsed?.success !== false && parsed?.error === undefined;
      } catch {
        success = !result.includes('"error":') && !result.includes('"Failed"');
      }

      // 4. Record result
      await prisma.fixAttempt.update({
        where: { id: fixAttempt.id },
        data: {
          status: success ? 'PASSED' : 'FAILED',
          testResult: success ? 'PASS' : 'FAIL',
          fixSummary: typeof result === 'string' ? result : JSON.stringify(result),
          completedAt: new Date()
        }
      });

      // 5. Update Ticket
      const nextStatus = success ? 'RESOLVED' : 'NEEDS_REVIEW';
      const updatedTicket = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: nextStatus },
        include: { fixAttempts: true }
      });

      getIO().to('admin').emit(WS_EVENTS.TICKET_FIX_COMPLETED, updatedTicket);

      // 6. Post autonomous resolution comment
      if (success) {
        try {
          await prisma.ticketComment.create({
            data: {
              ticketId: ticket.id,
              authorName: remediatorAgent?.name || 'Config Remediation Agent',
              isAiAgent: true,
              commentType: 'AI_EXECUTION',
              content: `I have autonomously resolved this issue by executing the \`${suggestedTool}\` platform framework tool.\n\n**Execution Output:**\n${typeof result === 'string' ? result : JSON.stringify(result, null, 2)}`
            }
          });
          getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, { id: ticket.id, _commentAdded: true });
        } catch (commentErr) {}
      } else {
        try {
          await prisma.ticketComment.create({
            data: {
              ticketId: ticket.id,
              authorName: remediatorAgent?.name || 'Config Remediation Agent',
              isAiAgent: true,
              commentType: 'SYSTEM_ERROR',
              content: `I attempted to autonomously resolve this issue but the execution failed.\n\n**Execution Output:**\n${typeof result === 'string' ? result : JSON.stringify(result, null, 2)}`
            }
          });
        } catch(commentErr) {}
      }

    } catch (e: any) {
      console.error('[TriageExecutor] Failed to execute config auto-fix:', e);
      // Failsafe
      await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: 'NEEDS_REVIEW' }
      });
      try {
        await prisma.ticketComment.create({
          data: {
             ticketId: ticketId,
             authorName: 'System Executor',
             isAiAgent: true,
             commentType: 'SYSTEM_ERROR',
             content: `Executor failed: ${e.message}\n${e.stack}`
          }
        });
      } catch (logE) {}
      getIO().to('admin').emit(WS_EVENTS.TICKET_UPDATED, { id: ticketId, status: 'NEEDS_REVIEW' });
    }
  }
}
