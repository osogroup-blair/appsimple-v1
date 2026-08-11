import { Request, Response } from 'express';
import prisma from '../db/client';

export const aiSkillController = {
  listSkills: async (req: Request, res: Response) => {
    try {
      const skills = await prisma.aiSkill.findMany({
        orderBy: { createdAt: 'desc' },
        include: { tools: { include: { tool: true } } }
      });
      res.json(skills);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  createSkill: async (req: Request, res: Response) => {
    try {
      const { name, description, instructions, isActive, toolNames } = req.body;
      const skill = await prisma.aiSkill.create({
        data: {
          name,
          description,
          instructions,
          isActive: isActive ?? true
        }
      });

      if (toolNames && Array.isArray(toolNames)) {
        const tools = await prisma.aiTool.findMany({ where: { name: { in: toolNames } } });
        for (const tool of tools) {
          await prisma.aiSkillTool.create({
            data: { skillId: skill.id, toolId: tool.id }
          });
        }
      }

      res.status(201).json(skill);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  updateSkill: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, description, instructions, isActive, toolNames } = req.body;

      const skill = await prisma.aiSkill.update({
        where: { id },
        data: { name, description, instructions, isActive }
      });

      if (toolNames && Array.isArray(toolNames)) {
        // Clear old tools
        await prisma.aiSkillTool.deleteMany({ where: { skillId: id } });
        // Add new tools
        const tools = await prisma.aiTool.findMany({ where: { name: { in: toolNames } } });
        for (const tool of tools) {
          await prisma.aiSkillTool.create({
             data: { skillId: skill.id, toolId: tool.id }
          });
        }
      }

      res.json(skill);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  deleteSkill: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await prisma.aiSkill.delete({ where: { id } });
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  getAgentSkills: async (req: Request, res: Response) => {
    try {
      const { agentId } = req.params;
      const agentSkills = await prisma.aiAgentSkill.findMany({
        where: { agentId },
        include: { skill: true }
      });
      res.json(agentSkills.map(as => as.skill.name));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  assignAgentSkills: async (req: Request, res: Response) => {
    try {
      const { agentId } = req.params;
      const { skillNames } = req.body; // Array of skill names

      // Delete existing assignments mapping to this agent
      await prisma.aiAgentSkill.deleteMany({ where: { agentId } });

      if (skillNames && Array.isArray(skillNames)) {
        const skills = await prisma.aiSkill.findMany({ where: { name: { in: skillNames } } });
        for (const skill of skills) {
           await prisma.aiAgentSkill.create({
              data: { agentId, skillId: skill.id }
           });
        }
      }

      res.json({ success: true, message: 'Skills assigned' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
