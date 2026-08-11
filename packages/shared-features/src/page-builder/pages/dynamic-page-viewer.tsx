import { useLocation, Navigate, matchPath } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { Helmet } from "react-helmet-async";
import { EmptyState } from '../../core/states/empty-state';
import { LivePageRenderer } from "./cms-page-preview";
import { APP_ID } from '../../config/env';

import { LiveProvider, LiveError, LivePreview } from "react-live";
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { buildScopeFromDependencies } from "../config/library-registry";
import { buildRuntimeActionScope } from "../config/runtime-action-factory";
import { BUILDER_RUNTIME_ACTIONS } from "../config/builder-actions";
import { useRealtime } from '../..';

function AdvancedLivePageRenderer({ content, viewData, onDataMutated }: { content: any; viewData: any, onDataMutated?: () => void }) {
  if (!content || !content.page_code || (!content.page_code.source && !content.page_code.transformSource)) {
    return <div className="p-8 text-center text-red-500 bg-red-50 border border-red-200 m-4 rounded">Invalid Advanced Builder Payload. No page_code found.</div>;
  }

  // Phase 1: If real viewData from the backend is empty, fallback to the IDE's mock_payload for demonstration
  const injectData = viewData && Object.keys(viewData).length > 0 ? viewData : (content.page_data?.mock_payload || {});

  // Build scope from the library registry, including any toggled-on dependencies
  const pageScope = buildScopeFromDependencies(content.page_code.dependencies || {});

  // Build runtime action functions from configured page actions (admin-only in Phase 1)
  const runtimeConfigs = content.page_agent_meta?.runtimeActions || {};
  const enabledRuntimeIds = Object.entries(runtimeConfigs)
    .filter(([, c]: [string, any]) => c.enabled)
    .map(([id]) => id);
  const runtimeScope = buildRuntimeActionScope(enabledRuntimeIds, runtimeConfigs, undefined, onDataMutated);

  let executableCode: string;

  // Prefer dual-source (split editor) format
  if (content.page_code.transformSource || content.page_code.returnSource) {
    executableCode = [
      'function AdvancedPage({ data }) {',
      content.page_code.transformSource || '',
      '  return (',
      content.page_code.returnSource || '    <div />',
      '  );',
      '}',
      'render(<AdvancedPage data={injectData} />);'
    ].join('\n');
  } else {
    // Legacy fallback — single source field
    const source = content.page_code.source;
    const match = source.match(/export default function (\w+)/);
    const componentName = match ? match[1] : "AdvancedPage";
    executableCode = source.replace(/export default function \w+/, `function ${componentName}`) + `\nrender(<${componentName} data={injectData} />);`;
  }

  return (
    <LiveProvider 
      code={executableCode} 
      scope={{ ...pageScope, ...runtimeScope, injectData }} 
      noInline={true}
    >
      <div className="advanced-builder-render-root min-h-full">
        <LivePreview className="w-full h-full" />
      </div>
      <LiveError className="text-red-500 bg-red-50 p-4 font-mono text-sm border-t border-red-200 m-0" />
    </LiveProvider>
  );
}

export function DynamicPageViewer() {
  const location = useLocation();
  const queryClient = useQueryClient();

  useRealtime({
    DATA_CHANGED: () => {
      // AI or background tools changed data in the server. Refresh the dynamic page.
      queryClient.invalidateQueries({ queryKey: ["cms_view"] });
    }
  });

  const { data: routeData, isLoading: routeLoading, error } = useQuery({
    queryKey: ["public-cms-data"],
    queryFn: async () => {
      // Pass the specific app source so the public endpoint knows which app to target in addition to tenant
      const res = await fetch("/api/public/cms", {
        headers: { "x-tenant-id": "tenant-acme", "x-app-source": APP_ID }
      });
      if (!res.ok) throw new Error("Failed to load CMS data");
      return res.json();
    },
    staleTime: 60 * 1000, // cache for 1 minute
  });

  const matchedContext = useMemo(() => {
    if (!routeData?.sitemap) return null;
    for (const node of routeData.sitemap) {
      // Use matchPath to support variables like /products/:id
      const match = matchPath({ path: node.path, end: true }, location.pathname);
      if (match) return { node, params: match.params };
    }
    return null;
  }, [routeData, location.pathname]);

  // Direct slug-match fallback: if no SitemapNode maps to this URL,
  // try matching directly against page slugs in the DB.
  // This enables CRM pages (and any page without a SitemapNode) to render.
  const directSlugMatch = useMemo(() => {
    if (matchedContext || !routeData?.pages) return null;
    for (const page of routeData.pages) {
      if (page.status !== 'LIVE' && page.status !== 'PUBLISHED') continue;
      const match = matchPath({ path: page.slug, end: true }, location.pathname);
      if (match) return { page, params: match.params };
    }
    return null;
  }, [matchedContext, routeData, location.pathname]);

  const matchingPage = useMemo(() => {
    // Priority 1: Sitemap-based match
    if (matchedContext && routeData?.pages) {
      return routeData.pages.find((p: any) => p.id === matchedContext.node.pageId && (p.status === 'LIVE' || p.status === 'PUBLISHED')) || null;
    }
    // Priority 2: Direct slug match (for pages without SitemapNode entries)
    if (directSlugMatch) {
      return directSlugMatch.page;
    }
    return null;
  }, [matchedContext, directSlugMatch, routeData]);

  const resolvedParams = matchedContext?.params || directSlugMatch?.params || {};


  const pageId = matchingPage?.id;
  const hasViewConfig = !!matchingPage?.viewConfig || !!(matchingPage?.content?.page_data?.queries?.length > 0);



  // Phase 5: Fetch dynamic view data if the page requests it
  const { data: viewData, isLoading: viewLoading } = useQuery({
    queryKey: ["cms_view", pageId, resolvedParams],
    enabled: !!pageId && hasViewConfig,
    queryFn: async () => {
      // Build query string from route params
      const urlParams = new URLSearchParams(resolvedParams as any).toString();
      const res = await fetch(`/api/public/cms/page/${pageId}/data?${urlParams}`, {
        headers: { "x-tenant-id": "tenant-acme", "x-app-source": APP_ID }
      });
      if (!res.ok) return {};
      return res.json();
    }
  });

  // ─── Register chat context for page-level AI assistant ──────────────────────
  const pageMeta = matchingPage?.content?.page_agent_meta;
  // Stable JSON snapshot of viewData for memoization
  const viewDataJson = useMemo(() => viewData ? JSON.stringify(viewData) : '', [viewData]);

  const contextData = useMemo(() => {
    if (!matchingPage) return {};
    const parsedViewData = viewDataJson ? JSON.parse(viewDataJson) : null;
    // For advanced pages, data lives in content.page_data.mock_payload
    const advancedPayload = matchingPage.content?.page_data?.mock_payload;
    const advancedQueries = matchingPage.content?.page_data?.queries;
    // Use whichever data source is available
    const pageData = parsedViewData || advancedPayload;
    return {
      pageId: matchingPage.id,
      platformObjects: [
        {
          id: matchingPage.id,
          type: matchingPage.component === 'advanced' ? 'AdvancedPage' : 'CmsPage',
          title: matchingPage.title || matchingPage.metaTitle || 'Untitled',
          slug: matchingPage.slug,
          component: matchingPage.component,
          blockCount: matchingPage.content?.blocks?.length || 0,
        },
        // Dynamic view data — from API (CMS) or mock_payload (advanced)
        ...(pageData && Object.keys(pageData).length > 0 ? [{
          id: `${matchingPage.id}_viewData`,
          type: 'PageViewData',
          ...pageData,
        }] : []),
        // Query definitions (advanced pages)
        ...(advancedQueries && advancedQueries.length > 0 ? [{
          id: `${matchingPage.id}_queries`,
          type: 'QueryDefinitions',
          queries: advancedQueries,
        }] : []),
      ],
      uiState: {
        route: location.pathname,
        routeParams: resolvedParams,
        pageType: matchingPage.component === 'advanced' ? 'Advanced IDE' : 'CMS Builder',
        isPortal: true,
        hasViewData: !!(pageData && Object.keys(pageData).length > 0),
        viewDataKeys: pageData ? Object.keys(pageData) : [],
      },
      actions: [
        ...(pageMeta?.runtimeActions ? Object.entries(pageMeta.runtimeActions)
            .filter(([, config]: any) => config.enabled)
            .map(([id]) => {
               const def = BUILDER_RUNTIME_ACTIONS.find(a => a.id === id);
               return { id, label: def?.label || id, description: def?.description || 'Page action' };
            }) : []),
        ...(pageMeta?.actionBindings ? Object.entries(pageMeta.actionBindings)
            .filter(([, config]: any) => config.enabled)
            .map(([id, config]: any) => {
               return { id, label: `UI: ${id}`, description: config.description || 'UI Bound Action' };
            }) : [])
      ],
      agentMeta: pageMeta ? {
        systemInstructions: pageMeta.systemInstructions,
        contextHints: pageMeta.contextHints,
        allowedActions: pageMeta.allowedActions,
        agentOverrideId: pageMeta.agentOverrideId,
        actionBindings: pageMeta.actionBindings,
        runtimeActions: pageMeta.runtimeActions,
      } : undefined,
    };
  }, [matchingPage, viewDataJson, location.pathname, resolvedParams, pageMeta]);

  useRegisterChatContext(contextData);


  let content;

  if (routeLoading || viewLoading) {
    content = (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
          <p className="text-muted-foreground font-medium">Resolving route & view data...</p>
        </div>
      </div>
    );
  } else if (error || (routeData && !routeData.sitemap)) {
    content = (
      <div className="min-h-[70vh] flex items-center justify-center">
        <EmptyState title="Routing Error" description="Unable to connect to the routing service." />
      </div>
    );
  } else if (!matchedContext && !directSlugMatch) {
    content = (
      <div className="min-h-[70vh] flex items-center justify-center">
        <EmptyState 
          title="Page Not Found" 
          description="The route you requested does not exist." 
        />
      </div>
    );
  } else if (matchedContext && !matchedContext.node.isPublic) {
    return <Navigate to={`/auth/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  } else if (!matchingPage) {
    content = (
      <div className="min-h-[70vh] flex items-center justify-center">
        <EmptyState 
          title="Content Unavailable" 
          description={`The page for '${matchedContext?.node?.label || location.pathname}' is currently unpublished or unconfigured.`} 
        />
      </div>
    );

  } else {
    if (matchingPage.component === "advanced") {
      content = <AdvancedLivePageRenderer content={matchingPage.content || {}} viewData={viewData || {}} onDataMutated={() => queryClient.invalidateQueries({ queryKey: ["cms_view"] })} />;
    } else {
      content = <LivePageRenderer content={matchingPage.content || { blocks: [] }} viewData={viewData || {}} />;
    }
  }

  const integrationHooks = routeData?.integrationsConfig;

  return (
     <>
        {integrationHooks && (
          <Helmet>
            {integrationHooks.gtmContainerId && (
              <script>{`
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${integrationHooks.gtmContainerId}');
              `}</script>
            )}
            {integrationHooks.ga4MeasurementId && (
               <script async src={`https://www.googletagmanager.com/gtag/js?id=${integrationHooks.ga4MeasurementId}`}></script>
            )}
            {integrationHooks.ga4MeasurementId && (
               <script>{`
                 window.dataLayer = window.dataLayer || [];
                 function gtag(){dataLayer.push(arguments);}
                 gtag('js', new Date());
                 gtag('config', '${integrationHooks.ga4MeasurementId}');
               `}</script>
            )}
            {integrationHooks.metaPixelId && (
              <script>{`
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${integrationHooks.metaPixelId}');
                fbq('track', 'PageView');
              `}</script>
            )}
          </Helmet>
        )}
        
        {matchingPage && (
           <Helmet>
             {matchingPage.metaTitle && <title>{matchingPage.metaTitle}</title>}
             {matchingPage.metaDesc && <meta name="description" content={matchingPage.metaDesc} />}
             {matchingPage.canonicalUrl && <link rel="canonical" href={matchingPage.canonicalUrl} />}
             {matchingPage.metaImage && <meta property="og:image" content={matchingPage.metaImage} />}
           </Helmet>
        )}

        {/* Dynamic Render Context — header is now in PortalShell */}
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 relative isolate">
           {content}
        </div>
     </>
  );
}

