import prisma from '../db/client';
import { llmExecutionService } from './llm-execution.service';

export class PlatformAgentsService {
  
  /**
   * Data Seeder Agent
   * Fetches newly compiled SpokeTemplates for the app, queries Gemini for realistic mock data,
   * and injects it into the respective dynamic database tables.
   */
  static async executeDataSeeder(applicationId: string, tenantId: string | null, onProgress: (msg: string, percent: number) => void) {
    try {
      onProgress('Data Seeder: Analyzing compiled templates...', 86);
      
      const templates = await prisma.spokeTemplate.findMany({
        where: { applicationId, tenantId }
      });

      if (templates.length === 0) return;

      const tenantPrefix = tenantId ? `spk_${tenantId}_`.replace(/-/g, '_') : `spk_${applicationId}_`.replace(/-/g, '_');

      for (let i = 0; i < templates.length; i++) {
        const template = templates[i];
        const tableName = `${tenantPrefix}${template.name.replace(/[^a-zA-Z0-9_]/g, '')}`;
        
        onProgress(`Data Seeder: Generating records for [${template.name}]...`, 86 + Math.floor((i / templates.length) * 3));

        const schemaDef = template.schema as any[];
        if (!schemaDef || schemaDef.length === 0) continue;

        // Construct schema for LLM
        const promptSchema: any = { type: 'array', items: { type: 'object', properties: {}, required: [] } };
        for (const field of schemaDef) {
           if (field.name === 'id') continue; // Database generates ID
           let jsonType = 'string';
           if (field.type === 'Float' || field.type === 'Int' || field.type === 'number') jsonType = 'number';
           if (field.type === 'Boolean' || field.type === 'boolean') jsonType = 'boolean';
           
           promptSchema.items.properties[field.name] = { type: jsonType };
           if (field.required) promptSchema.items.required.push(field.name);
        }

        const systemPrompt = `You are an expert Data Seeder Agent. Generate realistic, context-aware dummy data for a database table named "${template.name}". Description: ${template.description || 'N/A'}. Output exactly 5 records as a JSON array matching the requested schema. Do not include nested relational objects unless specified as primitive fields.`;
        
        const aiResponse = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, "Generate 5 records.", { outputSchema: JSON.stringify(promptSchema) });
        
        try {
          const records = JSON.parse(aiResponse);
          if (Array.isArray(records) && records.length > 0) {
            // Check if model exists dynamically
            if ((prisma as any)[tableName]) {
              await (prisma as any)[tableName].createMany({
                data: records,
                skipDuplicates: true
              });
            } else if ((prisma as any)[template.name]) { // Fallback if not namespaced
              await (prisma as any)[template.name].createMany({
                data: records,
                skipDuplicates: true
              });
            } else {
              console.warn(`[Data Seeder] Dynamic Prisma model not found for ${tableName} or ${template.name}`);
            }
          }
        } catch (e) {
          console.error(`[Data Seeder] Failed to parse or insert data for ${template.name}`, e);
        }
      }
      onProgress('Data Seeder: Completed.', 89);
    } catch (err: any) {
      console.error('[Data Seeder Agent] Error:', err);
    }
  }

  /**
   * Phase-scoped Data Seeder Agent
   * Only seeds specific template names for a phase
   */
  static async executeDataSeederForPhase(applicationId: string, tenantId: string | null, templateNames: string[], onProgress: (msg: string, percent: number) => void) {
    try {
      onProgress('Data Seeder: Analyzing compiled templates for phase...', 40);
      
      const templates = await prisma.spokeTemplate.findMany({
        where: { applicationId, tenantId, name: { in: templateNames } }
      });

      if (templates.length === 0) return;

      const tenantPrefix = tenantId ? `spk_${tenantId}_`.replace(/-/g, '_') : `spk_${applicationId}_`.replace(/-/g, '_');

      for (let i = 0; i < templates.length; i++) {
        const template = templates[i];
        const tableName = `${tenantPrefix}${template.name.replace(/[^a-zA-Z0-9_]/g, '')}`;
        
        onProgress(`Data Seeder: Generating records for [${template.name}]...`, 40 + Math.floor((i / templates.length) * 10));

        const schemaDef = template.schema as any[];
        if (!schemaDef || schemaDef.length === 0) continue;

        // Construct schema for LLM
        const promptSchema: any = { type: 'array', items: { type: 'object', properties: {}, required: [] } };
        for (const field of schemaDef) {
           if (field.name === 'id') continue; 
           let jsonType = 'string';
           if (field.type === 'Float' || field.type === 'Int' || field.type === 'number') jsonType = 'number';
           if (field.type === 'Boolean' || field.type === 'boolean') jsonType = 'boolean';
           
           promptSchema.items.properties[field.name] = { type: jsonType };
           if (field.required) promptSchema.items.required.push(field.name);
        }

        const systemPrompt = `You are an expert Data Seeder Agent. Generate realistic, context-aware dummy data for a database table named "${template.name}". Description: ${template.description || 'N/A'}. Output exactly 5 records as a JSON array matching the requested schema. Do not include nested relational objects unless specified as primitive fields.`;
        
        const aiResponse = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, "Generate 5 records.", { outputSchema: JSON.stringify(promptSchema) });
        
        try {
          const records = JSON.parse(aiResponse);
          if (Array.isArray(records) && records.length > 0) {
            if ((prisma as any)[tableName]) {
              await (prisma as any)[tableName].createMany({
                data: records,
                skipDuplicates: true
              });
            } else if ((prisma as any)[template.name]) { 
              await (prisma as any)[template.name].createMany({
                data: records,
                skipDuplicates: true
              });
            }
          }
        } catch (e) {
          console.error(`[Data Seeder] Failed to parse or insert data for ${template.name}`, e);
        }
      }
      onProgress('Data Seeder: Completed.', 50);
    } catch (err: any) {
      console.error('[Data Seeder Agent] Error:', err);
    }
  }

  /**
   * Advanced Page Builder Agent
   * Fetches empty Pages, queries Gemini for Split Architecture code, and saves
   * it directly to the Page database model for dynamic runtime rendering.
   */
  static async executePageBuilder(applicationId: string, tenantId: string | null, onProgress: (msg: string, percent: number) => void) {
    try {
      onProgress('Page Builder: Analyzing pending pages...', 90);

      // Find pages that are DRAFT or don't have valid content yet
      const pages = await prisma.page.findMany({
        where: { 
           applicationId,
           OR: [
             { status: 'DRAFT' },
             { content: { equals: null } }
           ]
        }
      });

      if (pages.length === 0) return;

      // Get Blueprint Models Context
      const appRecord = await prisma.application.findUnique({
         where: { id: applicationId },
         include: { activeBlueprintVersion: { include: { sections: true } } }
      });
      const boSection = appRecord?.activeBlueprintVersion?.sections.find((s: any) => s.sectionKey === 'business_objects');
      const availableModels = boSection && Array.isArray(boSection.data) 
         ? boSection.data.map((d: any) => d.name).join(', ')
         : 'None';

      const systemPrompt = `You are an expert React Advanced Page Engineer building for the AppSimple platform. 
CRITICAL CONSTRAINTS:
1. You MUST generate an AgentFirstPageData structure.
2. The code MUST heavily utilize components from '@appsimple/ui' (e.g. Card, Button, Input, Table, Badge, Separator, Select, Dialog) and standard HTML tags for layout (div, span, h1-h6) styled with TailwindCSS. DO NOT use fictional components like <UI.Flex>, <UI.Grid>, or <UI.Heading>.
3. DO NOT hardcode raw HTML elements (like <table> or <button>) when an @appsimple/ui equivalent exists.
4. The code is executed dynamically via 'react-live' inside a wrapper function:
   function AdvancedPage({ data }) {
      [YOUR transformSource GOES HERE]
      return (
      [YOUR returnSource GOES HERE]
      );
   }
5. CRITICAL: 'transformSource' MUST ONLY contain raw React hooks. You MUST prefix all hooks with 'React.' (e.g., React.useState, React.useEffect). DO NOT use 'import' or 'export'. Do not wrap it in a function.
6. CRITICAL: 'returnSource' MUST ONLY contain raw JSX. You MUST prefix all AppSimple UI components with 'UI.' (e.g. <UI.Card>, <UI.Button>, <UI.Table>). Standard HTML tags (div, span) should NOT be prefixed. DO NOT use 'import', 'export', or define functions inside it. DO NOT include the 'return' keyword itself.
7. Any required libraries or UI components are already globally scoped. Do not import them. Icons MUST be prefixed with 'Lucide.' (e.g., <Lucide.Search />, <Lucide.Plus />). Do NOT use UI for icons.
8. LIVE DATA FETCHING: You MUST generate a "view_config" block to pull live data from the database. The 'data' prop injected into your component will contain the results of this view_config (e.g. data.getRecords).
AVAILABLE DATA MODELS: ${availableModels}`;

      const schema = `{ "page_code": { "engine": "react", "source": "export default function Output() { return <div/>; }", "transformSource": "", "returnSource": "", "dependencies": {} }, "page_data": { "schema": {}, "dynamic_bindings": [], "mock_payload": {}, "queries": [] }, "page_config": { "seo": { "title": "...", "description": "..." }, "security": { "public": false, "roles": [] } }, "view_config": { "getRecords": { "model": "ModelName", "action": "findMany", "take": 50 } } }`;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        onProgress(`Page Builder: Generating Split-Architecture for [${page.slug}]...`, 91 + Math.floor((i / pages.length) * 4));

        const prompt = `Generate an advanced page layout for: ${page.title}. Slug: ${page.slug}. This page needs to be a fully functional layout matching its name and standard business practices. Ensure it imports and uses @appsimple/ui components.`;

        const aiResponse = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, prompt, { outputSchema: schema });
        
        try {
          const rawPayload = JSON.parse(aiResponse);
          const { view_config, ...finalContent } = rawPayload;
          
          await prisma.page.update({
            where: { id: page.id },
            data: {
              component: 'advanced', // Force advanced builder format
              status: 'LIVE', // Auto-publish for the user
              content: finalContent,
              viewConfig: view_config || null
            }
          });
        } catch (e) {
          console.error(`[Page Builder] Failed to parse or update page ${page.slug}`, e);
        }
      }
      onProgress('Page Builder: Completed.', 95);
    } catch (err: any) {
      console.error('[Page Builder Agent] Error:', err);
    }
  }

  /**
   * Phase-scoped Page Builder Agent
   */
  static async executePageBuilderForPhase(applicationId: string, tenantId: string | null, slugs: string[], allModelNames: string[], onProgress: (msg: string, percent: number) => void) {
    try {
      onProgress('Page Builder: Analyzing phase pages...', 70);

      const pages = await prisma.page.findMany({
        where: { 
           applicationId,
           slug: { in: slugs },
           OR: [
             { status: 'DRAFT' },
             { content: { equals: null } }
           ]
        }
      });

      if (pages.length === 0) return;

      const availableModels = allModelNames.length > 0 ? allModelNames.join(', ') : 'None';

      const systemPrompt = `You are an expert React Advanced Page Engineer building for the AppSimple platform. 
CRITICAL CONSTRAINTS:
1. You MUST generate an AgentFirstPageData structure.
2. The code MUST heavily utilize components from '@appsimple/ui' (e.g. Card, Button, Input, Table, Badge, Separator, Select, Dialog) and standard HTML tags for layout (div, span, h1-h6) styled with TailwindCSS. DO NOT use fictional components like <UI.Flex>, <UI.Grid>, or <UI.Heading>.
3. DO NOT hardcode raw HTML elements (like <table> or <button>) when an @appsimple/ui equivalent exists.
4. The code is executed dynamically via 'react-live' inside a wrapper function:
   function AdvancedPage({ data }) {
      [YOUR transformSource GOES HERE]
      return (
      [YOUR returnSource GOES HERE]
      );
   }
5. CRITICAL: 'transformSource' MUST ONLY contain raw React hooks. You MUST prefix all hooks with 'React.' (e.g., React.useState, React.useEffect). DO NOT use 'import' or 'export'. Do not wrap it in a function.
6. CRITICAL: 'returnSource' MUST ONLY contain raw JSX. You MUST prefix all AppSimple UI components with 'UI.' (e.g. <UI.Card>, <UI.Button>, <UI.Table>). Standard HTML tags (div, span) should NOT be prefixed. DO NOT use 'import', 'export', or define functions inside it. DO NOT include the 'return' keyword itself.
7. Any required libraries or UI components are already globally scoped. Do not import them. Icons MUST be prefixed with 'Lucide.' (e.g., <Lucide.Search />, <Lucide.Plus />). Do NOT use UI for icons.
8. LIVE DATA FETCHING: You MUST generate a "view_config" block to pull live data from the database. The 'data' prop injected into your component will contain the results of this view_config (e.g. data.getRecords).
AVAILABLE DATA MODELS: ${availableModels}`;

      const schema = `{ "page_code": { "engine": "react", "source": "export default function Output() { return <div/>; }", "transformSource": "", "returnSource": "", "dependencies": {} }, "page_data": { "schema": {}, "dynamic_bindings": [], "mock_payload": {}, "queries": [] }, "page_config": { "seo": { "title": "...", "description": "..." }, "security": { "public": false, "roles": [] } }, "view_config": { "getRecords": { "model": "ModelName", "action": "findMany", "take": 50 } } }`;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        onProgress(`Page Builder: Generating Split-Architecture for [${page.slug}]...`, 70 + Math.floor((i / pages.length) * 10));

        const prompt = `Generate an advanced page layout for: ${page.title}. Slug: ${page.slug}. This page needs to be a fully functional layout matching its name and standard business practices. Ensure it imports and uses @appsimple/ui components.`;

        const aiResponse = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, prompt, { outputSchema: schema });
        
        try {
          const rawPayload = JSON.parse(aiResponse);
          const { view_config, ...finalContent } = rawPayload;
          
          await prisma.page.update({
            where: { id: page.id },
            data: {
              component: 'advanced',
              status: 'LIVE',
              content: finalContent,
              viewConfig: view_config || null
            }
          });
        } catch (e) {
          console.error(`[Page Builder] Failed to parse or update page ${page.slug}`, e);
        }
      }
      onProgress('Page Builder: Completed.', 80);
    } catch (err: any) {
      console.error('[Page Builder Agent] Error:', err);
    }
  }
}
