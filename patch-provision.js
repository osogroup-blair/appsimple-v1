const fs = require('fs');
const file = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/services/phase-provision.service.ts';
let code = fs.readFileSync(file, 'utf8');

// Patch the seed data generation to use SpokeObjectStore instead of dynamicModel
code = code.replace(
  /\/\/ Attempt dynamic Prisma model insert[\s\S]*?if \(dynamicModel\) \{[\s\S]*?await dynamicModel\.createMany\(\{ data: records, skipDuplicates: true \}\);[\s\S]*?\}/,
  `// Insert seed data into SpokeObjectStore
      for (const record of records) {
        await prisma.spokeObjectStore.create({
          data: {
            kind: boName,
            applicationId,
            tenantId: tenantId ?? null,
            envelope: record,
            createdBy: 'SYSTEM_SEED',
          }
        });
      }`
);

// Add StudioCollection and StudioRequest provisioning right after SpokeTemplate upsert
// It should be around line 133, after `const templateId = spokeTemplate.id;`
code = code.replace(
  /const templateId = spokeTemplate\.id;/,
  `const templateId = spokeTemplate.id;

  // ── Auto-provision Studio API Collection for Developer Studio ──
  let collection = await prisma.studioCollection.findFirst({
    where: { name: boName, applicationId }
  });
  
  if (!collection) {
    const count = await prisma.studioCollection.count({ where: { applicationId } });
    collection = await prisma.studioCollection.create({
      data: {
        name: boName,
        description: \`API Endpoints for \${boName}\`,
        orderIndex: count,
        applicationId
      }
    });
  }

  const endpoints = [
    { name: 'List Records', method: 'GET', url: \`{{baseUrl}}/api/admin/data/\${boName}\` },
    { name: 'Create Record', method: 'POST', url: \`{{baseUrl}}/api/admin/data/\${boName}\`, body: "{}" },
    { name: 'Get Record', method: 'GET', url: \`{{baseUrl}}/api/admin/data/\${boName}/{{id}}\` },
    { name: 'Update Record', method: 'PATCH', url: \`{{baseUrl}}/api/admin/data/\${boName}/{{id}}\`, body: "{}" },
    { name: 'Delete Record', method: 'DELETE', url: \`{{baseUrl}}/api/admin/data/\${boName}/{{id}}\` }
  ];

  for (let i = 0; i < endpoints.length; i++) {
    const ep = endpoints[i];
    const existingReq = await prisma.studioRequest.findFirst({
      where: { collectionId: collection.id, name: ep.name, method: ep.method }
    });
    
    if (!existingReq) {
      await prisma.studioRequest.create({
        data: {
          collectionId: collection.id,
          name: ep.name,
          method: ep.method,
          url: ep.url,
          body: ep.body || null,
          orderIndex: i
        }
      });
    } else {
      await prisma.studioRequest.update({
        where: { id: existingReq.id },
        data: { url: ep.url, body: ep.body || null }
      });
    }
  }`
);

fs.writeFileSync(file, code);
console.log('phase-provision.service.ts patched');
