import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import prisma from '../db/client';

const execAsync = promisify(exec);

export const FOUNDATIONAL_MODELS = [
  "SystemLog", "LoggingRule", "VerificationToken", "ModelMetadata", "StudioCollection",
  "StudioRequest", "StudioEnvironment", "IntegrationsConfig", "IdentityProvider", "SecurityPolicy",
  "Experiment", "ExperimentVariant", "SitemapNode", "ApiSchema", "MockRoute", "AppDomain", 
  "AppFeature", "ApiDependency", "TestScript", "CollectionVariable", "TestResult", "AiAgent", 
  "AiTool", "AiToolGrant", "AiSkill", "AiAgentSkill", "AiSkillTool", "PageAgentRoute", 
  "AiWorkflowStep", "AiWorkflowConfig", "AiExecutionTrace", "IntegrationConnector", 
  "EnvironmentMapping", "DataSyncRule", "SyncEventLog", "DataSourceConnection", "AiProviderConfig", 
  "AiWorkflow", "AiWorkflowVersion", "AiExecutionLog", "AiNodeExecutionState", "AuditLog", 
  "KnowledgeEmbedding", "KnowledgeDocument", "AiChatSession", "AiChatMessage", "AiInvocationLog", 
  "AiTestChatMessage", "Blueprint", "BlueprintVersion", "BlueprintSection",
  "DeploymentRun", "DeploymentUnit", "DeploymentLlmCall", "AppStateMachine"
];
export const BUSINESS_MODELS = [
  "Role", "Permission", "RolePermission", "User", "SystemSetting", "NotificationTemplate", 
  "NotificationLog", "UserApplicationRole", "Application", "ThemeConfig", "AuthBranding", 
  "Tenant", "TenantSubscription", "Page", "PageRevision", "Product", "Order", "OrderItem", 
  "Ticket", "TicketComment", "TriageResult", "FixAttempt", "BugScreenshot", "BugReproStep",
  "FeatureFlag", "Plan", "FeatureEntitlement", "Subscription", "PageAccessRule"
];
export const SYSTEM_MODELS = [...FOUNDATIONAL_MODELS, ...BUSINESS_MODELS];
export const SYSTEM_ENUMS = ["ApplicationType", "CommentType", "LogSeverity", "NotificationChannel", "DeliveryStatus", "TokenType", "IdpProtocol", "PageStatus", "TicketStatus", "TicketPriority", "TicketType", "BugSeverity", "BugCategory", "TicketSource", "FixTrack", "DomainCategory", "LifecycleState", "AiProviderType", "SpokeLifecycle", "SpokeVisibility", "TenantIsolationTier", "BlueprintVersionStatus", "FlagScope", "SubscriptionStatus", "PageAccess"];

export const SchemaCompilerService = {
  collectModelsFromVersion(app: any, version: any) {
    const unifiedModels: any[] = [];
    if (!version) return unifiedModels;

    const sec = version.sections.find((s: any) => s.sectionKey === 'business_objects');
    if (!sec || !Array.isArray(sec.data)) return unifiedModels;

    const tenantPrefix = `spk_${(app as any).tenantId || app.id}_`.replace(/-/g, '_');

    for (const bo of sec.data as any[]) {
      const isFoundationCore = bo.is_existing || SYSTEM_MODELS.includes(bo.name) || bo.is_dto === false;
      const actualName = (bo.platform_model_ref || bo.name).replace(/[^a-zA-Z0-9_]/g, '');
      const scopedName = isFoundationCore ? actualName : `${tenantPrefix}${actualName}`;

      const fields: any[] = [];

      if (Array.isArray(bo.attributes)) {
        for (const attr of bo.attributes) {
          let typeStr = 'String';
          if (attr.type === 'number') typeStr = 'Float';
          else if (attr.type === 'boolean') typeStr = 'Boolean';
          else if (attr.type === 'datetime' || attr.type === 'date') typeStr = 'DateTime';

          fields.push({
            name: attr.name,
            type: typeStr,
            isOptional: !attr.required,
            isPrimary: attr.name === 'id',
            isUnique: false,
          });
        }
      }

      if (Array.isArray(bo.relationships)) {
        for (const rel of bo.relationships) {
          const relName = rel.name || rel.target_object_ref.toLowerCase() + '_rel';
          let targetModelName = rel.target_object_ref.replace(/[^a-zA-Z0-9_]/g, '');

          if (!SYSTEM_MODELS.includes(targetModelName)) {
            targetModelName = `${tenantPrefix}${targetModelName}`;
          }

          fields.push({
            name: relName,
            type: 'Relation',
            relationTarget: targetModelName,
            isOptional: !rel.required,
            isList: rel.relationship_type === 'has_many',
          });

          if (rel.relationship_type === 'belongs_to' || rel.relationship_type === 'references') {
            fields.push({
              name: `${relName}Id`,
              type: 'String',
              isOptional: !rel.required,
            });
          }
        }
      }

      if (!fields.find(f => f.name === 'id')) {
        fields.push({
          name: 'id',
          type: 'String',
          isPrimary: true,
          defaultValue: 'uuid()',
        });
      }

      if (!unifiedModels.find(m => m.name === scopedName)) {
        unifiedModels.push({
          name: scopedName,
          description: bo.description,
          isExisting: !!isFoundationCore,
          apps: [app.id],
          fields
        });
      }
    }

    return unifiedModels;
  },

  async compileBlueprintVersionSchemas(applicationId: string, versionId: string, onProgress?: (msg: string, percent: number) => void) {
    console.log(`[Schema Compiler] Compiling activation candidate ${versionId} for ${applicationId}...`);
    onProgress?.('Aggregating activation blueprint...', 70);

    const apps = await prisma.application.findMany({
      where: {
        OR: [
          { id: applicationId },
          { activeBlueprintVersionId: { not: null } }
        ]
      },
      include: {
        activeBlueprintVersion: { include: { sections: true } }
      }
    });

    const targetVersion = await prisma.blueprintVersion.findUnique({
      where: { id: versionId },
      include: { sections: true }
    });
    if (!targetVersion) throw new Error('Activation candidate version not found');

    const unifiedModels: any[] = [];
    for (const app of apps) {
      const version = app.id === applicationId ? targetVersion : app.activeBlueprintVersion;
      for (const model of this.collectModelsFromVersion(app, version)) {
        if (!unifiedModels.find(m => m.name === model.name)) unifiedModels.push(model);
      }
    }

    console.log(`[Schema Compiler] Writing ${unifiedModels.length} activation models to dynamic AST.`);
    onProgress?.(`Compiling ${unifiedModels.length} data models...`, 72);
    return this.compileSchema(unifiedModels, onProgress);
  },

  async compileBlueprintSchemas(onProgress?: (msg: string, percent: number) => void) {
    console.log('[Schema Compiler] Aggregating all active blueprints across all tenants...');
    onProgress?.('Aggregating active blueprints...', 70);
    
    const apps = await prisma.application.findMany({
      where: { activeBlueprintVersionId: { not: null } },
      include: {
        activeBlueprintVersion: {
          include: { sections: true }
        }
      }
    });

    const unifiedModels: any[] = [];
    
    for (const app of apps) {
      for (const model of this.collectModelsFromVersion(app, app.activeBlueprintVersion)) {
        if (!unifiedModels.find(m => m.name === model.name)) {
          unifiedModels.push(model);
        }
      }
    }

    console.log(`[Schema Compiler] Writing ${unifiedModels.length} siloed tables to dynamic AST.`);
    onProgress?.(`Compiling ${unifiedModels.length} data models...`, 72);
    return this.compileSchema(unifiedModels, onProgress);
  },

  async compileSchema(draftModels: any[], onProgress?: (msg: string, percent: number) => void) {
    const rootDir = path.join(__dirname, '../../');
    const schemaPath = path.join(rootDir, 'prisma/schema.prisma');
    
    // 1. Read existing schema
    const existingSchema = fs.readFileSync(schemaPath, 'utf-8');

    // 2. Extract header (generator and datasource)
    const headerRegex = /(generator[\s\S]*?})\s*(datasource[\s\S]*?})/g;
    const headerMatch = headerRegex.exec(existingSchema);
    const header = headerMatch ? headerMatch[0] : '';

    // 3. Extract System Blocks
    let systemBlocks = '';
    const builtinTypes = ['String', 'Int', 'Float', 'Boolean', 'DateTime', 'Json', 'Bytes', 'Decimal'];
    const allowedTypes = new Set([...SYSTEM_MODELS, ...SYSTEM_ENUMS, ...builtinTypes]);

    for (const blockName of [...SYSTEM_MODELS, ...SYSTEM_ENUMS]) {
      const blockType = SYSTEM_ENUMS.includes(blockName) ? 'enum' : 'model';
      // Safe regex for Prisma non-nested blocks
      const blockRegex = new RegExp(`^${blockType}\\s+${blockName}\\s+\\{[\\s\\S]*?^\\}`, 'gm');
      const match = existingSchema.match(blockRegex);
      if (match) {
        let block = match[0];
        if (blockType === 'model') {
          // Strip relations pointing to unknown dynamic models to prevent validation errors
          const lines = block.split('\n');
          const cleanedLines = lines.filter(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('//') || trimmed.startsWith('@@') || trimmed.startsWith('}')) return true;
            if (trimmed === '' || trimmed.startsWith('model ')) return true;
            
            const parts = trimmed.split(/\s+/);
            if (parts.length >= 2) {
               const typePart = parts[1].replace('?', '').replace('[]', '');
               if (!allowedTypes.has(typePart)) {
                  return false; // Exclude fields pointing to dynamic models (Prisma format adds them back later)
               }
            }
            return true;
          });
          block = cleanedLines.join('\n');
        }
        systemBlocks += `\n${block}\n`;
      }
    }

    // 4. Translate draftModels
    let dynamicBlocks = '';
    for (const model of draftModels) {
      if (model.isExisting && SYSTEM_MODELS.includes(model.name)) {
        continue; // Protect against accidentally overriding a system target
      }
      
      dynamicBlocks += `\nmodel ${model.name} {\n`;
      for (const field of model.fields) {
        let typeStr = field.type;
        if (field.type === 'Relation') {
          typeStr = field.relationTarget;
        }

        const isList = field.isList ? '[]' : '';
        const isOptional = field.isOptional && !field.isList ? '?' : '';
        let fieldDef = `  ${field.name} ${typeStr}${isList}${isOptional}`;
        
        const attrs = [];
        if (field.isPrimary) attrs.push('@id');
        if (field.isUnique) attrs.push('@unique');
        if (field.isUpdatedAt) attrs.push('@updatedAt');
        
        if (field.defaultValue) {
          const val = field.defaultValue;
          if (val === 'uuid()' || val === 'cuid()' || val === 'now()' || val === 'autoincrement()' || val === 'true' || val === 'false') {
            attrs.push(`@default(${val})`);
          } else if (field.type === 'String' && typeStr === 'String') {
            attrs.push(`@default("${val}")`);
          } else {
            // Numbers, floats
            attrs.push(`@default(${val})`);
          }
        }

        if (attrs.length > 0) {
          fieldDef += ` ${attrs.join(' ')}`;
        }
        dynamicBlocks += `${fieldDef}\n`;
      }
      dynamicBlocks += `}\n`;
    }

    // 5. Build and Write New Schema
    const newSchema = `${header}\n${systemBlocks}\n${dynamicBlocks}`;
    fs.writeFileSync(schemaPath, newSchema, 'utf-8');

    // 6. Execute CLI Pipeline
    try {
      // Prisma Format fixes missing scalar relations automatically
      onProgress?.('Formatting generated schema...', 75);
      await execAsync('npx prisma format', { cwd: rootDir });
      
      // A. Push schema direct to Primary Gateway database
      onProgress?.('Pushing to primary database...', 80);
      await execAsync('npx prisma db push --accept-data-loss', { cwd: rootDir });

      // B. Multi-Target Federated Schema Distributor
      const connectionIds = new Set<string>();
      for (const m of draftModels) {
         if (m.dataSourceId) {
            connectionIds.add(m.dataSourceId);
         }
      }
      
      for (const cid of connectionIds) {
         const conn = await prisma.dataSourceConnection.findUnique({ where: { id: cid } });
         if (conn?.connectionUrl && conn.isActive) {
            console.log(`[Storage Distribution] Pushing Federated schemas to external storage node: ${conn.name}`);
            try {
              await execAsync('npx prisma db push --accept-data-loss', { 
                 cwd: rootDir, 
                 env: { ...process.env, DATABASE_URL: conn.connectionUrl } 
              });
            } catch (federateErr: any) {
              console.error(`[Storage Distribution] FATAL ERROR on ${conn.name}: ${federateErr.message}`);
              throw new Error(`Failed to map layout to external storage node '${conn.name}'. Connection was refused or rejected.`);
            }
         }
      }

      // Deferred: Prisma generate will be called asynchronously by the controller after the HTTP response

      // C. Tenant-Aware Schema Distribution
      // Push schema changes to all DEDICATED tier tenant databases
      try {
        const dedicatedTenants = await (prisma.tenant as any).findMany({
          where: { isolationTier: 'DEDICATED', databaseUrl: { not: null } },
          select: { id: true, name: true, databaseUrl: true },
        });

        const tenantResults: { tenantId: string; tenantName: string; success: boolean; error?: string }[] = [];

        for (const t of dedicatedTenants) {
          try {
            console.log(`[Schema Distribution] Pushing schema to dedicated tenant DB: ${t.name}`);
            onProgress?.(`Pushing to tenant DB: ${t.name}...`, 85);
            await execAsync('npx prisma db push --accept-data-loss', {
              cwd: rootDir,
              env: { ...process.env, DATABASE_URL: t.databaseUrl },
            });
            tenantResults.push({ tenantId: t.id, tenantName: t.name, success: true });
          } catch (tenantErr: any) {
            console.error(`[Schema Distribution] Failed for tenant ${t.name}: ${tenantErr.message}`);
            tenantResults.push({ tenantId: t.id, tenantName: t.name, success: false, error: tenantErr.message });
          }
        }

        if (tenantResults.length > 0) {
          console.log(`[Schema Distribution] Tenant distribution complete:`, 
            `${tenantResults.filter(r => r.success).length}/${tenantResults.length} succeeded`);
        }
      } catch (tenantDistErr) {
        // Non-fatal — shared DB schema is already pushed
        console.warn('[Schema Distribution] Tenant distribution phase failed:', tenantDistErr);
      }

      // After generation, sync the ModelMetadata arrays natively!
      for (const model of draftModels) {
        if (!SYSTEM_MODELS.includes(model.name)) {
          let dataPayload: any = { apps: model.apps || [] };
          if (model.dataSourceId) {
            dataPayload.dataSourceId = model.dataSourceId;
          } else {
            // Nullify if they explicitly unmapped it back to primary
            dataPayload.dataSourceId = null; 
          }

          await prisma.modelMetadata.upsert({
            where: { modelName: model.name },
            update: dataPayload,
            create: { modelName: model.name, isFoundation: false, ...dataPayload }
          });
        }
      }
    } catch (error: any) {
      console.error("Schema Compilation Pipeline Failed:", error);
      throw new Error(`Schema Compilation Failed: ${error.message}`);
    }

    return { 
      message: "Schema compiled successfully. Server requires reboot.",
      timestamp: Date.now(),
      requiresReboot: true
    };
  }
};
