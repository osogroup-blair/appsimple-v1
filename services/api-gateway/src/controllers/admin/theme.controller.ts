import { Request, Response, NextFunction } from 'express';
import prisma from '../../db/client';

export const getTheme = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { applicationId, tenantId } = req.query;

    const where: any = {};
    if (applicationId) where.applicationId = applicationId as string;
    else if (tenantId) where.tenantId = tenantId as string;
    else return res.status(400).json({ success: false, error: 'Must provide applicationId or tenantId' });

    let theme = await prisma.themeConfig.findUnique({ where });
    if (!theme) {
       // Return default placeholder
       return res.status(200).json({ success: true, data: { primaryColor: '#000000', fontFamily: 'Inter', borderRadius: '0.5rem' } });
    }

    return res.status(200).json({ success: true, data: theme });
  } catch (err) { next(err); }
};

export const updateTheme = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { applicationId, tenantId } = req.query;
    const { primaryColor, accentColor, fontFamily, borderRadius } = req.body;

    const where: any = {};
    if (applicationId) where.applicationId = applicationId as string;
    else if (tenantId) where.tenantId = tenantId as string;
    else return res.status(400).json({ success: false, error: 'Must provide applicationId or tenantId' });

    const theme = await prisma.themeConfig.upsert({
      where,
      update: { primaryColor, accentColor, fontFamily, borderRadius },
      create: { 
        ...where,
        primaryColor: primaryColor || '#000000', 
        accentColor, 
        fontFamily: fontFamily || 'Inter', 
        borderRadius: borderRadius || '0.5rem' 
      }
    });

    return res.status(200).json({ success: true, data: theme });
  } catch (err) { next(err); }
};
