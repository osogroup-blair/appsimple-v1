const fs = require('fs');
const file = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let code = fs.readFileSync(file, 'utf8');

const startMarker = 'export const getModelData = async';
const endMarker = '// ─── SYSTEM SETTINGS ─────────────────────────────────────────────────────────';

const startIndex = code.indexOf(startMarker);
const endIndex = code.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
  console.error("Could not find markers");
  process.exit(1);
}

const replacement = `export const getModelData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const includeParam = req.query.include as string | undefined;
    const searchParam = req.query.search as string | undefined;
    const limitParam = parseInt(req.query.limit as string) || 50;
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortDir = (req.query.sortDir as string || 'desc') as 'asc' | 'desc';

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
        const queryOptions: any = {
           where: { applicationId, kind: rawModelParam },
           take: Math.min(limitParam, 200),
           orderBy: { createdAt: sortDir }
        };
        const records = await prisma.spokeObjectStore.findMany(queryOptions);
        const data = records.map(r => ({ id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, ...(r.envelope as any) }));
        return res.status(200).json({ success: true, data });
      }
    }

    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    let data;
    if (model.toLowerCase() === 'page') {
      const appSource = req.headers['x-app-source'] as string;
      if (appSource) {
         data = await (prisma as any).$queryRawUnsafe(\`SELECT * FROM "Page" WHERE "applicationId" = $1 LIMIT 50\`, appSource);
      } else {
         data = await (prisma as any).$queryRawUnsafe(\`SELECT * FROM "Page" LIMIT 50\`);
      }
    } else {
      const queryOptions: any = { take: Math.min(limitParam, 200) };
      const include = buildSafeInclude(model, includeParam);
      if (include) queryOptions.include = include;

      if (searchParam) {
        const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
        if (dmmfModel) {
          const stringFields = dmmfModel.fields.filter(f => f.type === 'String' && f.kind === 'scalar').map(f => f.name);
          const searchableFields = stringFields.filter(f => !['id', 'ownerId', 'companyId', 'contactId', 'dealId', 'userId', 'password'].includes(f));
          if (searchableFields.length > 0) {
            queryOptions.where = {
              OR: searchableFields.map(field => ({ [field]: { contains: searchParam, mode: 'insensitive' } }))
            };
          }
        }
      }

      const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
      if (dmmfModel && dmmfModel.fields.some(f => f.name === sortBy)) {
        queryOptions.orderBy = { [sortBy]: sortDir };
      } else if (dmmfModel && sortBy === 'createdAt') {
        if (dmmfModel.fields.some(f => f.name === 'grantedAt')) queryOptions.orderBy = { grantedAt: sortDir };
        else if (dmmfModel.fields.some(f => f.name === 'timestamp')) queryOptions.orderBy = { timestamp: sortDir };
        else if (dmmfModel.fields.some(f => f.name === 'updatedAt')) queryOptions.orderBy = { updatedAt: sortDir };
      }

      if ((req as any).tenantScope) {
        queryOptions.where = { ...(queryOptions.where || {}), ...(req as any).tenantScope(model) };
      }

      data = await prismaModel.findMany(queryOptions);
    }
    
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

export const queryModelData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const { operation, where, include: includeBody, orderBy, take, skip } = req.body;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
        const queryOptions: any = {
           where: { applicationId, kind: rawModelParam },
           take: Math.min(take || 50, 200),
           skip: skip || 0
        };
        if (operation === 'count') {
          const count = await prisma.spokeObjectStore.count({ where: queryOptions.where });
          return res.status(200).json({ success: true, data: count });
        }
        const records = await prisma.spokeObjectStore.findMany(queryOptions);
        const data = records.map(r => ({ id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, ...(r.envelope as any) }));
        if (operation === 'findOne' || operation === 'findFirst' || operation === 'findUnique') {
           return res.status(200).json({ success: true, data: data[0] || null });
        }
        return res.status(200).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);

    let safeInclude: Record<string, any> | undefined;
    if (typeof includeBody === 'string') {
      safeInclude = buildSafeInclude(model, includeBody);
    } else if (typeof includeBody === 'object' && includeBody !== null) {
      const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
      if (dmmfModel) {
        const relationFields = new Set(dmmfModel.fields.filter(f => f.kind === 'object').map(f => f.name));
        safeInclude = {};
        for (const [key, val] of Object.entries(includeBody)) {
          if (relationFields.has(key)) safeInclude[key] = val;
        }
        if (Object.keys(safeInclude).length === 0) safeInclude = undefined;
      }
    }

    const queryOptions: any = { where: { ...where, ...((req as any).tenantScope ? (req as any).tenantScope(model) : {}) } };
    if (safeInclude) queryOptions.include = safeInclude;
    if (orderBy) queryOptions.orderBy = orderBy;
    if (take) queryOptions.take = Math.min(take, 200);
    if (skip) queryOptions.skip = skip;

    let data;
    if (operation === 'findOne' || operation === 'findFirst') {
      data = await prismaModel.findFirst(queryOptions);
    } else if (operation === 'findUnique') {
      data = await prismaModel.findUnique(queryOptions);
    } else if (operation === 'count') {
      data = await prismaModel.count({ where });
    } else {
      data = await prismaModel.findMany(queryOptions);
    }
    
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// ─── INLINE CRUD FOR DATA EXPLORER ───────────────────────────────────────────
export const createModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         const { id: _id, createdAt: _ca, updatedAt: _ua, ...envelopeBody } = req.body;
         const record = await prisma.spokeObjectStore.create({
            data: {
               kind: rawModelParam,
               applicationId,
               tenantId: (req as any).tenantScope ? (req as any).tenantScope(model)?.tenantId : null,
               envelope: envelopeBody,
               createdBy: initiatorId,
               id: _id || undefined
            }
         });
         const data = { id: record.id, createdAt: record.createdAt, updatedAt: record.updatedAt, ...(record.envelope as any) };
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(201).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const { id: _id, createdAt: _ca, updatedAt: _ua, ...body } = req.body;
    let record;

    if (model.toLowerCase() === 'page') {
      body.id = _id || require('crypto').randomUUID();
      body.createdAt = new Date();
      let appSource = req.headers['x-app-source'] as string;
      if (appSource && appSource.includes(',')) appSource = appSource.split(',')[0].trim();
      
      if (appSource) {
         const activeApp = await prisma.application.findUnique({ where: { id: appSource } });
         if (!activeApp) {
           return res.status(400).json({ error: \`Network boundary misconfiguration\` });
         }
         body.applicationId = appSource;
      }
    } else if (model.toLowerCase() === 'sitemapnode') {
      body.id = _id || require('crypto').randomUUID();
      body.createdAt = new Date();
      body.orderIndex = body.orderIndex || 0;
    } else if (_id) {
      body.id = _id;
      if (model.toLowerCase() === 'aiagent') {
        body.createdAt = new Date();
      }
    }

    if ((req as any).tenantScope) {
      const scopeObj = (req as any).tenantScope(model);
      if (scopeObj?.tenantId) body.tenantId = scopeObj.tenantId;
      if (scopeObj?.tenantIds && scopeObj.tenantIds.has) {
        body.tenantIds = [scopeObj.tenantIds.has];
      }
      if (scopeObj?.applicationId) body.applicationId = scopeObj.applicationId;
      if (scopeObj?.applicationIds && scopeObj.applicationIds.has) {
        body.applicationIds = [scopeObj.applicationIds.has];
      }
    }

    if (model.toLowerCase() === 'page' && 'viewConfig' in body) {
      const vc = body.viewConfig;
      delete body.viewConfig;
      
      record = await prismaModel.create({ data: body });
      
      if (vc) {
        await (prisma as any).$executeRawUnsafe(\`UPDATE "Page" SET "viewConfig" = $1::jsonb WHERE id = $2\`, JSON.stringify(vc), record.id);
      }
    } else {
      record = await prismaModel.create({ data: body });
    }

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'CREATE', record); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(201).json({ success: true, data: record });
  } catch (error) { next(error); }
};

export const updateModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const id = req.params.id as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         const { id: _id, createdAt: _ca, updatedAt: _ua, ...envelopeBody } = req.body;
         const existing = await prisma.spokeObjectStore.findFirst({ where: { id, applicationId, kind: rawModelParam } });
         if (!existing) return res.status(404).json({ success: false, error: 'Record not found' });
         const newEnvelope = { ...(existing.envelope as any), ...envelopeBody };
         const record = await prisma.spokeObjectStore.update({
            where: { id },
            data: { envelope: newEnvelope }
         });
         const data = { id: record.id, createdAt: record.createdAt, updatedAt: record.updatedAt, ...(record.envelope as any) };
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(200).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const { id: _id, createdAt: _ca, updatedAt: _ua, ...body } = req.body;
    let record;

    if (model.toLowerCase() === 'page' && 'viewConfig' in body) {
      const vc = body.viewConfig;
      delete body.viewConfig;
      
      record = await prismaModel.update({ where: { id }, data: body });
      
      if (vc) {
        await (prisma as any).$executeRawUnsafe(\`UPDATE "Page" SET "viewConfig" = $1::jsonb WHERE id = $2\`, JSON.stringify(vc), id);
      } else {
        await (prisma as any).$executeRawUnsafe(\`UPDATE "Page" SET "viewConfig" = NULL WHERE id = $1\`, id);
      }
    } else {
      const scope = (req as any).tenantScope ? (req as any).tenantScope(model) : {};
      record = await prismaModel.update({ where: { id, ...scope }, data: body });
    }

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'UPDATE', record); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(200).json({ success: true, data: record });
  } catch (error) { next(error); }
};

export const deleteModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const id = req.params.id as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         await prisma.spokeObjectStore.delete({ where: { id } });
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(200).json({ success: true, data: { id } });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const scope = (req as any).tenantScope ? (req as any).tenantScope(model) : {};
    await prismaModel.delete({ where: { id, ...scope } });

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'DELETE', { id }); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(200).json({ success: true, data: { id } });
  } catch (error) { next(error); }
};

`;

code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
fs.writeFileSync(file, code);
console.log('admin.controller.ts thoroughly fixed');
