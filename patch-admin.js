const fs = require('fs');
const file = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let code = fs.readFileSync(file, 'utf8');

// Patch listModels
code = code.replace(
  /const publicModels = rawModels[\s\S]*?return res\.status\(200\)\.json\(\{ success: true, data: publicModels \}\);/m,
  `const publicModels = rawModels
      .filter(m => allowedModelNames.has(m.name))
      .map(model => {
         const bo = blueprintMetadataMap.get(model.name);
         return {
           name: model.name,
           blueprintName: bo.name,
           apps: [applicationId],
           tags: [],
           isFoundation: !!bo.is_existing,
           description: bo.description || null,
           taxonomyCategory: bo.is_existing ? 'FOUNDATION' : 'APP',
           fields: model.fields
         };
      });

    const spokeTemplates = await prisma.spokeTemplate.findMany({ where: { applicationId } });
    for (const template of spokeTemplates) {
      publicModels.push({
        name: template.name,
        blueprintName: template.name,
        apps: [applicationId],
        tags: [],
        isFoundation: false,
        description: template.description || null,
        taxonomyCategory: 'APP',
        fields: Array.isArray(template.schema) ? template.schema.map((f: any) => ({
          name: f.name,
          type: f.type,
          isRequired: f.required,
          isList: false,
          isId: f.name === 'id' || f.name === 'object_id'
        })) : []
      });
    }

    return res.status(200).json({ success: true, data: publicModels });`
);

// Patch getSchema
code = code.replace(
  /const publicModels = rawModels\s*\.filter\(m => allowedModelNames\.has\(m\.name\)\)[\s\S]*?return res\.status\(200\)\.json\(\{ success: true, data: publicModels \}\);/g,
  `const publicModels = rawModels
      .filter(m => allowedModelNames.has(m.name))
      .map(model => {
         const bo = blueprintMetadataMap.get(model.name);
         return {
           ...model,
           blueprintName: bo.name,
           taxonomyCategory: bo.is_existing ? 'FOUNDATION' : 'APP',
           metadata: {
             apps: [applicationId],
             isFoundation: !!bo.is_existing,
             tags: [],
             description: bo.description || null,
             ownerTeam: null,
           }
         };
      });

    const spokeTemplates = await prisma.spokeTemplate.findMany({ where: { applicationId } });
    for (const template of spokeTemplates) {
      publicModels.push({
        name: template.name,
        blueprintName: template.name,
        taxonomyCategory: 'APP',
        fields: Array.isArray(template.schema) ? template.schema.map((f: any) => ({
          name: f.name,
          type: f.type,
          isRequired: f.required,
          isList: false,
          isId: f.name === 'id' || f.name === 'object_id'
        })) : [],
        metadata: {
          apps: [applicationId],
          isFoundation: false,
          tags: [],
          description: template.description || null,
          ownerTeam: null,
        }
      });
    }

    return res.status(200).json({ success: true, data: publicModels });`
);

// Patch getModelData
code = code.replace(
  /const prismaModel = await federationRouter\.getModelDelegate\(model, \(req as any\)\.tenantDb\);/,
  `if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
        const queryOptions: any = {
           where: { applicationId, kind: rawModelParam },
           take: Math.min(limitParam || 50, 200),
           orderBy: { createdAt: sortDir || 'desc' }
        };
        const records = await prisma.spokeObjectStore.findMany(queryOptions);
        const data = records.map(r => ({ id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, ...(r.envelope as any) }));
        return res.status(200).json({ success: true, data });
      }
    }
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);`
);

// Patch queryModelData
code = code.replace(
  /const prismaModel = await federationRouter\.getModelDelegate\(model, \(req as any\)\.tenantDb\);(?!\s*if\s*\()/,
  `if (applicationId) {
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
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);`
);

// Patch createModelRecord
code = code.replace(
  /const prismaModel = await federationRouter\.getModelDelegate\(model, \(req as any\)\.tenantDb\);(?!\s*if\s*\()/,
  `if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         const { id: _id, createdAt: _ca, updatedAt: _ua, ...envelopeBody } = req.body;
         const record = await prisma.spokeObjectStore.create({
            data: {
               kind: rawModelParam,
               applicationId,
               tenantId: req.tenantScope ? req.tenantScope(model)?.tenantId : null,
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
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);`
);

// Patch updateModelRecord
code = code.replace(
  /const prismaModel = await federationRouter\.getModelDelegate\(model, \(req as any\)\.tenantDb\);(?!\s*if\s*\()/,
  `if (applicationId) {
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
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);`
);

// Patch deleteModelRecord
code = code.replace(
  /const prismaModel = await federationRouter\.getModelDelegate\(model, \(req as any\)\.tenantDb\);(?!\s*if\s*\()/,
  `if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         await prisma.spokeObjectStore.delete({ where: { id } });
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(200).json({ success: true, data: { id } });
      }
    }
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);`
);

fs.writeFileSync(file, code);
console.log('admin.controller.ts patched');
