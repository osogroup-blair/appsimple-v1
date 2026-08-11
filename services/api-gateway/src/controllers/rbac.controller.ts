import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { Prisma } from '@prisma/client';

export const getPermissions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staticPermissions = await prisma.permission.findMany({
      orderBy: { action: 'asc' }
    });

    // Generate dynamic matrix for all CMS models
    const models = Prisma.dmmf.datamodel.models;
    const dynamicPermissions: any[] = [];
    
    models.forEach(model => {
      // Don't generate dynamic CMS routes for internal system tables to avoid clutter
      if (['SystemLog', 'LoggingRule', 'RolePermission', 'Permission'].includes(model.name)) return;

      dynamicPermissions.push(
        { id: `virtual-r-${model.name}`, action: `read:data:${model.name}`, createdAt: new Date() },
        { id: `virtual-w-${model.name}`, action: `write:data:${model.name}`, createdAt: new Date() },
        { id: `virtual-d-${model.name}`, action: `delete:data:${model.name}`, createdAt: new Date() }
      );
    });

    // --- Dynamic SpokeObject Permissions ---
    const spokeKinds = await prisma.spokeObjectStore.findMany({
      select: { kind: true },
      distinct: ['kind']
    });

    spokeKinds.forEach(sk => {
      const kind = sk.kind;
      dynamicPermissions.push(
        { id: `virtual-r-spoke-${kind}`, action: `read:spoke:${kind}`, createdAt: new Date() },
        { id: `virtual-w-spoke-${kind}`, action: `write:spoke:${kind}`, createdAt: new Date() },
        { id: `virtual-d-spoke-${kind}`, action: `delete:spoke:${kind}`, createdAt: new Date() }
      );
    });

    // Merge, dedupe in case a dynamic str was already seeded statically
    const allActions = new Set(staticPermissions.map(p => p.action));
    const finalPermissions = [...staticPermissions];

    for (const dp of dynamicPermissions) {
      if (!allActions.has(dp.action)) {
        finalPermissions.push(dp);
        allActions.add(dp.action);
      }
    }

    // Return sorted alphabetically
    finalPermissions.sort((a, b) => a.action.localeCompare(b.action));

    return res.status(200).json({ success: true, data: finalPermissions });
  } catch (error) {
    next(error);
  }
};
export const getRoles = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const applicationId = (req as any).applicationId;
    const where: any = {};
    if (applicationId) {
      where.OR = [
        { applicationId },
        { applicationId: null }
      ];
    }

    const roles = await prisma.role.findMany({
      where,
      include: {
        permissions: {
          include: { permission: true }
        },
        application: true
      }
    });

    const formattedRoles = roles.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      applicationId: r.applicationId,
      applicationName: r.application?.name,
      permissions: r.permissions.map(rp => rp.permission.action)
    }));

    return res.status(200).json({ success: true, data: formattedRoles });
  } catch (error) {
    next(error);
  }
};

export const createRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, permissions, applicationId } = req.body; // permissions is array of action strings
    
    // First ensure permissions exist or create them
    const permRecords = await Promise.all(permissions.map(async (action: string) => {
      let p = await prisma.permission.findUnique({ where: { action } });
      if (!p) {
        p = await prisma.permission.create({ data: { action } });
      }
      return p;
    }));

    const role = await prisma.role.create({
      data: {
        name,
        description,
        applicationId: applicationId || null,
        permissions: {
          create: permRecords.map(p => ({
            permission: { connect: { id: p.id } }
          }))
        }
      }
    });

    const initiatorId = (req as any).user?.id;


    return res.status(201).json({ success: true, data: role });
  } catch (error) {
    next(error);
  }
};

export const updateRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const { name, description, permissions, applicationId } = req.body;

    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }

    if (role.name === 'Admin') {
      return res.status(403).json({ success: false, error: 'Cannot modify the root Admin role' });
    }

    // Handle nested permissions
    let permissionUpdateOps = {};
    if (permissions && Array.isArray(permissions)) {
      // Create any missing permissions first
      const permRecords = await Promise.all(permissions.map(async (action: string) => {
        let p = await prisma.permission.findUnique({ where: { action } });
        if (!p) {
          p = await prisma.permission.create({ data: { action } });
        }
        return p;
      }));

      // In Prisma, to sync a one-to-many list we must delete old link table references then recreate
      await prisma.rolePermission.deleteMany({
        where: { roleId: id }
      });

      permissionUpdateOps = {
        permissions: {
          create: permRecords.map(p => ({
            permission: { connect: { id: p.id } }
          }))
        }
      };
    }

    const updatedRole = await prisma.role.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(applicationId !== undefined && { applicationId: applicationId || null }),
        ...permissionUpdateOps
      }
    });

    return res.status(200).json({ success: true, data: updatedRole });
  } catch (error) {
    next(error);
  }
};

export const deleteRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found' });
    }

    if (role.name === 'Admin') {
      return res.status(403).json({ success: false, error: 'Cannot delete the root Admin role' });
    }

    await prisma.role.delete({ where: { id } });

    return res.status(200).json({ success: true, data: { id } });
  } catch (error) {
    next(error);
  }
};

export const assignRoleToUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, roleId } = req.body;
    const user = await prisma.user.update({
      where: { id: userId },
      data: { roleId }
    });

    const initiatorId = (req as any).user?.id;


    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};
