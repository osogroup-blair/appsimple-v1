import { Request, Response } from 'express';
import prisma from '../db/client';
import axios from 'axios';
import { interpolateJSON } from '../utils/prop-interpolator';

export const toolsController = {
  async listTools(req: Request, res: Response) {
    try {
      const { category, toolType, search } = req.query;
      const whereClause: any = {};
      
      if (category) whereClause.category = category as string;
      if (toolType) whereClause.toolType = toolType as string;
      if (search) {
        whereClause.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { displayName: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      const tools = await prisma.aiTool.findMany({
        where: whereClause,
        orderBy: [{ isBuiltIn: 'desc' }, { name: 'asc' }],
        include: {
          connector: { select: { id: true, name: true, provider: true } }
        }
      });
      res.json(tools);
    } catch (error) {
       console.error('[listTools]', error);
       res.status(500).json({ error: 'Failed to fetch AI Tools.' });
    }
  },

  async getTool(req: Request, res: Response) {
    try {
      const tool = await prisma.aiTool.findUnique({
        where: { id: req.params.id },
        include: { connector: true }
      });
      if (!tool) return res.status(404).json({ error: 'Tool not found.' });
      res.json(tool);
    } catch (error) {
       res.status(500).json({ error: 'Failed to fetch AI Tool.' });
    }
  },

  async createTool(req: Request, res: Response) {
    try {
      const data = req.body;
      const tool = await prisma.aiTool.create({
        data: {
          name: data.name,
          displayName: data.displayName,
          description: data.description,
          category: data.category || 'CUSTOM',
          toolType: data.toolType || 'HTTP_PROXY',
          connectorId: data.connectorId || null,
          workflowId: data.workflowId || null,
          httpMethod: data.httpMethod || 'GET',
          endpointPath: data.endpointPath,
          inputSchema: data.inputSchema || { type: 'object', properties: {} },
          outputMapping: data.outputMapping,
          isMutation: !!data.isMutation,
          isActive: data.isActive !== false,
          isBuiltIn: false
        }
      });
      res.json(tool);
    } catch (error: any) {
      if (error.code === 'P2002') return res.status(400).json({ error: 'Tool name must be unique.' });
      res.status(500).json({ error: 'Failed to create tool.' });
    }
  },

  async updateTool(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const data = req.body;
      
      const existing = await prisma.aiTool.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Tool not found.' });

      // Built-in tools have restricted editing
      const updateData: any = {};
      
      if (existing.isBuiltIn) {
         updateData.isActive = data.isActive; // Can only toggle active state safely
      } else {
         updateData.name = data.name;
         updateData.displayName = data.displayName;
         updateData.description = data.description;
         updateData.category = data.category;
         updateData.toolType = data.toolType;
         updateData.connectorId = data.connectorId;
         updateData.workflowId = data.workflowId;
         updateData.httpMethod = data.httpMethod;
         updateData.endpointPath = data.endpointPath;
         updateData.inputSchema = data.inputSchema;
         updateData.outputMapping = data.outputMapping;
         updateData.isMutation = !!data.isMutation;
         updateData.isActive = data.isActive;
      }

      const tool = await prisma.aiTool.update({
        where: { id },
        data: updateData,
        include: { connector: true }
      });
      res.json(tool);
    } catch (error: any) {
      if (error.code === 'P2002') return res.status(400).json({ error: 'Tool name must be unique.' });
      res.status(500).json({ error: 'Failed to update tool.' });
    }
  },

  async deleteTool(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const existing = await prisma.aiTool.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Tool not found.' });
      
      if (existing.isBuiltIn) {
         return res.status(403).json({ error: 'Cannot delete built-in system tools.' });
      }

      await prisma.aiTool.delete({ where: { id } });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete tool.' });
    }
  },

  async testTool(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const { testPayload, environment } = req.body; 
      
      const tool = await prisma.aiTool.findUnique({
        where: { id },
        include: { connector: { include: { environments: true } } }
      });
      
      if (!tool) return res.status(404).json({ error: 'Tool not found.' });
      if (tool.toolType !== 'HTTP_PROXY' && tool.toolType !== 'CONNECTOR') {
         return res.status(400).json({ error: 'Only HTTP_PROXY / CONNECTOR tools can be tested.' });
      }
      if (!tool.connector) return res.status(400).json({ error: 'Tool has no connector linked.' });

      const envConfig = tool.connector.environments.find(e => e.environment === (environment || 'DEVELOPMENT'));
      if (!envConfig) {
         return res.status(400).json({ error: `Environment mapping for '${environment || 'DEVELOPMENT'}' missing on connector.` });
      }

      // Merge test params with the URL
      // If the tool has endpointPath "/api/v1/users/{{userId}}" and testPayload has userId: '123'
      const filledPath = interpolateJSON({ path: tool.endpointPath || '' }, testPayload || {}).path;
      const url = `${envConfig.baseUrl}${filledPath}`;
      
      const headers: any = {
        'Content-Type': 'application/json',
      };
      
      if (envConfig.staticHeaders) {
         Object.assign(headers, typeof envConfig.staticHeaders === 'string' ? JSON.parse(envConfig.staticHeaders) : envConfig.staticHeaders);
      }
      
      // We purposefully do not mock Vault secrets resolving physically in this endpoint for simplicity
      // but if a bearer is required, we use a mock one if not supplied via headers.
      
      const start = Date.now();
      try {
         const response = await axios({
            method: tool.httpMethod as string,
            url,
            headers,
            data: (tool.httpMethod !== 'GET' && tool.httpMethod !== 'DELETE') ? testPayload : undefined,
            params: (tool.httpMethod === 'GET' || tool.httpMethod === 'DELETE') ? testPayload : undefined,
            timeout: 5000
         });
         
         const latency = Date.now() - start;
         return res.json({
            success: true,
            statusCode: response.status,
            latencyMs: latency,
            data: response.data
         });
      } catch (err: any) {
         const latency = Date.now() - start;
         return res.status(500).json({
            success: false,
            error: err.message,
            statusCode: err.response?.status,
            latencyMs: latency,
            data: err.response?.data || null
         });
      }

    } catch (error: any) {
       console.error('[testTool]', error);
       res.status(500).json({ error: 'Tool test failed.' });
    }
  },

  async getAgentGrants(req: Request, res: Response) {
    try {
      const { agentId } = req.params;
      const grants = await prisma.aiToolGrant.findMany({
        where: { agentId },
        select: { toolId: true, tool: { select: { name: true } } }
      });
      res.json(grants.map(g => g.tool.name));
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch agent tool grants.' });
    }
  },

  async setAgentGrants(req: Request, res: Response) {
    try {
      const { agentId } = req.params;
      const { toolNames } = req.body; // array of AiTool.name strings
      
      const tools = await prisma.aiTool.findMany({
        where: { name: { in: toolNames } }
      });

      // Transaction to replace grants
      await prisma.$transaction(async (tx) => {
        await tx.aiToolGrant.deleteMany({ where: { agentId } });
        if (tools.length > 0) {
          await tx.aiToolGrant.createMany({
            data: tools.map(t => ({
              agentId,
              toolId: t.id
            }))
          });
        }
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error('[setAgentGrants]', error);
      res.status(500).json({ error: 'Failed to update agent tool grants.' });
    }
  }
};
