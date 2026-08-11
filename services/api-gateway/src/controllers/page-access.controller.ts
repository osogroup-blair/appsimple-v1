import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';

/**
 * Page Access RBAC Controller
 * 
 * Manages PageAccessRule records that control which roles can access
 * which pages within modules. Works alongside the existing module-level
 * access control (AppConfig + Plan entitlements).
 */

// ─── List Rules ────────────────────────────────────────────────

export const listPageAccessRules = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { roleId, moduleId, appId } = req.query;

    const where: any = {};
    if (roleId) where.roleId = roleId;
    if (moduleId) where.moduleId = moduleId;
    if (appId) where.appId = appId;

    const rules = await (prisma as any).pageAccessRule.findMany({
      where,
      include: {
        role: { select: { id: true, name: true } }
      },
      orderBy: [{ moduleId: 'asc' }, { pageId: 'asc' }]
    });

    return res.json({ success: true, data: rules });
  } catch (error) {
    next(error);
  }
};

// ─── Set Rules (Bulk Replace per Role) ─────────────────────────

export const setPageAccessRules = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { roleId } = req.params;
    const { rules } = req.body; // Array of { moduleId, pageId, access, appId? }

    if (!Array.isArray(rules)) {
      return res.status(400).json({ success: false, error: 'rules must be an array' });
    }

    // Verify role exists
    const role = await prisma.role.findUnique({ where: { id: roleId as string } });
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }

    // Delete existing rules for this role and recreate
    await (prisma as any).pageAccessRule.deleteMany({ where: { roleId } });

    const created = await Promise.all(
      rules.map((r: any) =>
        (prisma as any).pageAccessRule.create({
          data: {
            roleId,
            moduleId: r.moduleId,
            pageId: r.pageId,
            access: r.access || 'ALLOW',
            appId: r.appId || null,
          }
        })
      )
    );

    return res.json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

// ─── Add Single Rule ───────────────────────────────────────────

export const addPageAccessRule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { roleId, moduleId, pageId, access, appId } = req.body;

    if (!roleId || !moduleId || !pageId) {
      return res.status(400).json({ success: false, error: 'roleId, moduleId, and pageId are required' });
    }

    // Upsert: if rule exists for this role+module+page, update it
    const rule = await (prisma as any).pageAccessRule.upsert({
      where: {
        roleId_moduleId_pageId: { roleId, moduleId, pageId }
      },
      update: { access: access || 'ALLOW', appId: appId || null },
      create: {
        roleId,
        moduleId,
        pageId,
        access: access || 'ALLOW',
        appId: appId || null,
      },
      include: { role: { select: { id: true, name: true } } }
    });

    return res.json({ success: true, data: rule });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Rule ───────────────────────────────────────────────

export const deletePageAccessRule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    await (prisma as any).pageAccessRule.delete({ where: { id } });

    return res.json({ success: true, data: { id } });
  } catch (error) {
    next(error);
  }
};

// ─── Resolve Page Access for a User ────────────────────────────

/**
 * GET /platform/access/resolve
 * 
 * Given a user's role, returns all page access rules resolved against
 * the module manifest. This is consumed by the frontend to filter nav items.
 * 
 * Returns: { [moduleId]: { [pageId]: "ALLOW" | "DENY" | "HIDDEN" } }
 */
export const resolveUserPageAccess = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const roleId = user.roleId;
    if (!roleId) {
      return res.status(400).json({ success: false, error: 'User has no role assigned' });
    }

    // Fetch all page access rules for this role
    const rules = await (prisma as any).pageAccessRule.findMany({
      where: { roleId },
      orderBy: [{ moduleId: 'asc' }, { pageId: 'asc' }]
    });

    // Build lookup: { moduleId: { pageId: access } }
    const accessMap: Record<string, Record<string, string>> = {};
    for (const rule of rules) {
      if (!accessMap[rule.moduleId]) accessMap[rule.moduleId] = {};
      accessMap[rule.moduleId][rule.pageId] = rule.access;
    }

    return res.json({ success: true, data: accessMap });
  } catch (error) {
    next(error);
  }
};
