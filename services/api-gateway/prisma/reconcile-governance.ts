import { PrismaClient } from '@prisma/client';

export async function reconcileGovernance(prisma: PrismaClient) {
  console.log('--- Starting Platform Governance Reconciliation ---');

  // --- Phase A & B: Page Access Rules Fixes ---
  console.log('Fixing Phantom Page Access Rules & Seeding Corrected Rules...');

  const renameRule = async (oldModuleId: string, oldPageId: string, newModuleId: string, newPageId: string) => {
    const rules = await prisma.pageAccessRule.findMany({
      where: { moduleId: oldModuleId, pageId: oldPageId }
    });
    for (const rule of rules) {
      await prisma.pageAccessRule.update({
        where: { id: rule.id },
        data: { moduleId: newModuleId, pageId: newPageId }
      });
      console.log(`Renamed rule ${oldModuleId}/${oldPageId} to ${newModuleId}/${newPageId} for role ${rule.roleId}`);
    }
  };

  await renameRule('developer-tools', 'api-docs', 'developer-tools', 'api');

  const deletedWebhooks = await prisma.pageAccessRule.deleteMany({
    where: { moduleId: 'developer-tools', pageId: 'webhooks' }
  });
  if (deletedWebhooks.count > 0) console.log(`Deleted ${deletedWebhooks.count} webhooks phantom rules.`);

  await renameRule('identity', 'roles', 'identity', 'iam');
  await renameRule('settings', 'auth', 'settings', 'authentication');

  const deletedPortal = await prisma.pageAccessRule.deleteMany({
    where: { moduleId: 'portal' }
  });
  if (deletedPortal.count > 0) console.log(`Deleted ${deletedPortal.count} phantom 'portal' rules.`);

  const simpleAppAgentRole = await prisma.role.findUnique({ where: { name: 'Spoke Template Agent' } });
  const customerRole = await prisma.role.findUnique({ where: { name: 'Customer' } });
  const adminRole = await prisma.role.findUnique({ where: { name: 'Admin' } });

  if (simpleAppAgentRole) {
    const hiddenPages = [
      { moduleId: 'design-time', pageId: 'architecture' },
      { moduleId: 'design-time', pageId: 'strategy' },
      { moduleId: 'design-time', pageId: 'solution-intent' },
      { moduleId: 'design-time', pageId: 'explorer' },
      { moduleId: 'design-time', pageId: 'flow-modeler' },
      { moduleId: 'identity', pageId: 'iam' },
      { moduleId: 'identity', pageId: 'tenants' },
      { moduleId: 'platform-governance', pageId: 'flags' },
      { moduleId: 'platform-governance', pageId: 'plans' },
      { moduleId: 'platform-governance', pageId: 'subscriptions' },
      { moduleId: 'platform-governance', pageId: 'billing' },
      { moduleId: 'platform-governance', pageId: 'access' },
      { moduleId: 'settings', pageId: 'authentication' }
    ];

    for (const rule of hiddenPages) {
      const existing = await prisma.pageAccessRule.findFirst({
        where: { roleId: simpleAppAgentRole.id, moduleId: rule.moduleId, pageId: rule.pageId }
      });
      if (!existing) {
        await prisma.pageAccessRule.create({
          data: {
            roleId: simpleAppAgentRole.id,
            moduleId: rule.moduleId,
            pageId: rule.pageId,
            access: 'HIDDEN'
          }
        });
      } else {
        await prisma.pageAccessRule.update({
          where: { id: existing.id },
          data: { access: 'HIDDEN' }
        });
      }
    }
    console.log(`Seeded ${hiddenPages.length} HIDDEN rules for 'Spoke Template Agent' role.`);
  }

  if (customerRole) {
    const existing = await prisma.pageAccessRule.findFirst({
      where: { roleId: customerRole.id, moduleId: 'platform-governance', pageId: 'access' }
    });
    if (!existing) {
      await prisma.pageAccessRule.create({
        data: {
          roleId: customerRole.id,
          moduleId: 'platform-governance',
          pageId: 'access',
          access: 'HIDDEN'
        }
      });
    } else {
      await prisma.pageAccessRule.update({
        where: { id: existing.id },
        data: { access: 'HIDDEN' }
      });
    }
    console.log(`Seeded 'platform-governance/access' rule for 'Customer' role.`);
  }

  console.log('Linking Feature Flags to Modules...');
  
  const flagMappings = [
    { key: 'new_dashboard_v2', moduleId: 'core', pageId: 'dashboard' },
    { key: 'ai_copilot', moduleId: 'intelligence', pageId: null },
    { key: 'advanced_analytics', moduleId: 'core', pageId: 'dashboard' },
    { key: 'real_time_collab', moduleId: 'page-builder', pageId: 'pages' },
    { key: 'workflow_automation', moduleId: 'intelligence', pageId: 'workflows' },
    { key: 'enhanced_security', moduleId: 'settings', pageId: 'authentication' }
  ];

  for (const mapping of flagMappings) {
    const flag = await prisma.featureFlag.findUnique({ where: { key: mapping.key } });
    if (flag) {
      await prisma.featureFlag.update({
        where: { key: mapping.key },
        data: {
          moduleId: mapping.moduleId,
          pageId: mapping.pageId || undefined
        }
      });
      console.log(`Updated flag ${mapping.key} -> moduleId: ${mapping.moduleId}, pageId: ${mapping.pageId}`);
    }
  }

  console.log('Fixing User-Tenant Assignments...');

  const userAssignments = [
    { email: 'shadow@globex.com', tenantName: 'tenant-globex' },
    { email: 'wile.e@acme.com', tenantName: 'tenant-acme' }      
  ];

  for (const assignment of userAssignments) {
    const user = await prisma.user.findUnique({ where: { email: assignment.email } });
    let tenantId = assignment.tenantName;
    const exists = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!exists) {
      const parts = tenantId.split('-');
      if (parts.length > 1) {
        let keyword = parts[1];
        const search = await prisma.tenant.findFirst({ where: { id: { contains: keyword } } });
        if (search) tenantId = search.id;
      }
    }
    
    if (user && tenantId) {
      await prisma.user.update({
        where: { email: assignment.email },
        data: { tenantId }
      });
      console.log(`Assigned user ${assignment.email} to tenant ${tenantId}`);
    }
  }

  console.log('Addressing IAM Scope Fixes...');

  if (customerRole) {
    const perm = await prisma.permission.upsert({
      where: { action: 'access:app:spoke-template' },
      update: {},
      create: { action: 'access:app:spoke-template' }
    });

    try {
      const rpExists = await prisma.rolePermission.findFirst({
         where: { roleId: customerRole.id, permissionId: perm.id }
      });
      if (!rpExists) {
        await prisma.rolePermission.create({
          data: {
            roleId: customerRole.id,
            permissionId: perm.id
          }
        });
        console.log(`Added 'access:app:spoke-template' permission to Customer role`);
      }
    } catch (e) { }
  }

  if (adminRole) {
    const adminAllPerm = await prisma.permission.findUnique({ where: { action: 'admin:all' } });
    if (adminAllPerm) {
      await prisma.rolePermission.deleteMany({
        where: {
          roleId: adminRole.id,
          permissionId: adminAllPerm.id
        }
      });
      console.log(`Removed 'admin:all' permission from Admin role`);
    }
    
    const scopedActions = ['read:admin', 'read:logs', 'write:admin', 'write:roles'];
    for (const action of scopedActions) {
      const perm = await prisma.permission.upsert({
        where: { action },
        update: {},
        create: { action }
      });
      
      const rpExists = await prisma.rolePermission.findFirst({
        where: { roleId: adminRole.id, permissionId: perm.id }
      });
      if (!rpExists) {
        await prisma.rolePermission.create({
          data: {
            roleId: adminRole.id,
            permissionId: perm.id
          }
        });
      }
    }
    console.log(`Ensured scoped admin permissions for Admin role`);
  }

  console.log('--- Platform Governance Reconciliation Complete ---');
}

// Support running independently
if (require.main === module) {
  const prismaInstance = new PrismaClient();
  reconcileGovernance(prismaInstance)
    .then(() => prismaInstance.$disconnect())
    .catch(e => { console.error(e); prismaInstance.$disconnect(); process.exit(1); });
}
