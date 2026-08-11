import { Socket } from 'socket.io';
import prisma from '../../db/client';
import crypto from 'crypto';

export const createSpokePageTool = {
  definition: {
    name: 'create_spoke_page',
    description: 'Creates a new CMS page in the Spoke application.',
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "The title of the page." },
        slug: { type: "string", description: "The URL path, e.g., /contact." },
        pageType: { type: "string", enum: ["STANDARD", "ADVANCED"], description: "The structural layout type of the page." },
        content: { type: "object", description: "Initial scaffolded content blocks, if any." }
      },
      required: ["title", "slug", "pageType"]
    }
  },
  execute: async (args: any, context: any, socket?: Socket, sessionId?: string) => {
    try {
      const { title, slug, pageType, content } = args;

      const componentName = pageType === 'ADVANCED' ? 'AdvancedBuilder' : 'DynamicBuilder';
      
      let finalContent;
      if (pageType === 'ADVANCED') {
        finalContent = {
          version: '1.0.0',
          page_code: {
            engine: 'react-jsx',
            source: '',
            transformSource: content?.page_code?.transformSource || '  // Data transformation logic',
            returnSource: content?.page_code?.returnSource || '    <div className="p-8 text-center"><h1 className="text-2xl">Advanced Page</h1></div>',
            dependencies: content?.page_code?.dependencies || {
              '@appsimple/ui': '^1.0.0'
            }
          },
          page_data: {
            schema: content?.page_data?.schema || {},
            mock_payload: content?.page_data?.mock_payload || {},
            dynamic_bindings: content?.page_data?.dynamic_bindings || [],
            queries: content?.page_data?.queries || []
          },
          page_config: {
            seo: { metaTitle: title, metaDescription: '', canonicalUrl: '' },
            experiments: { active: false, allocations: [] },
            permissions: { visibilityRoles: [] },
            customCss: content?.page_config?.customCss || '',
            visualStyles: content?.page_config?.visualStyles || { padding: '16px', backgroundColor: '#ffffff', borderRadius: '8px' },
            testSpecs: { criteria: [] }
          },
          page_agent_meta: {
            systemInstructions: '',
            contextHints: {},
            allowedActions: ['builder_write_code', 'builder_add_query', 'builder_update_styles'],
            agentOverrideId: null,
            actionBindings: {}
          }
        };
      } else {
        finalContent = content || { layout: "default", blocks: [] };
      }

      // Ensure URL format
      const formattedSlug = slug.startsWith('/') ? slug.substring(1) : slug;
      const applicationId = context.applicationId || null;

      // Check for existing slug
      const existing = await (prisma as any).page.findFirst({ 
        where: { slug: formattedSlug, applicationId } 
      });
      if (existing) {
        return `Error: A page with slug '/${formattedSlug}' already exists in this application.`;
      }

      const page = await (prisma as any).page.create({
        data: {
          title,
          slug: formattedSlug,
          component: componentName,
          status: 'DRAFT',
          content: finalContent,
          applicationId
        }
      });

      // Let's create a sitemap node to make it accessible
      try {
        await (prisma as any).$executeRawUnsafe(
          `INSERT INTO "SitemapNode" ("id", "path", "label", "pageId", "isPublic", "orderIndex", "createdAt", "updatedAt") 
           VALUES ($1, $2, $3, $4, false, 99, NOW(), NOW())`,
          crypto.randomUUID(),
          `/${formattedSlug}`,
          title,
          page.id
        );
      } catch (err: any) {
        console.warn('Could not insert into SitemapNode:', err.message);
      }

      if (socket) {
        socket.emit('DATA_CHANGED', { action: 'CREATE', model: 'Page', id: page.id });
      }

      return `Successfully created Spoke Page [${title}] with type [${pageType}]. Path: /${formattedSlug}. View it in the CMS pages list.`;
    } catch (error: any) {
      return `Failed to create Spoke Page: ${error.message}`;
    }
  }
};
