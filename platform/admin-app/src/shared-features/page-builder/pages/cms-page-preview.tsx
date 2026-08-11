import { useParams, useSearchParams, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useModelData } from "../api/data";
import { CmsBlockRegistry } from "../registry/block-registry";
// FrontendShell is app-local; inline fallback
import React from 'react';
const FrontendShell = ({ children }: { children: React.ReactNode }) => <>{children}</>;
import { EmptyState } from '../../core/states/empty-state';
import { useAuth } from '../../core/providers/auth-provider';
import { interpolateProps } from "../utils/prop-interpolator";
import { PageStateProvider, usePageState } from "../contexts/page-state-context";

function InnerPageRenderer({ content, viewData = {} }: { content: any; viewData?: any }) {
  const { user } = useAuth();
  
  if (!content || !content.blocks || !Array.isArray(content.blocks)) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center p-8">
        <EmptyState title="Blank Page" description="This page has no components configured." />
      </div>
    );
  }

  const renderNode = (block: any): React.ReactNode => {
    // Phase 10.2: Granular RBAC Boundary Enforced Graphically
    if (block.visibilityRoles && block.visibilityRoles.length > 0) {
      const userRoles = user?.appRoles || [];
      const hasAccess = block.visibilityRoles.some((role: string) => 
        userRoles.some((ur: any) => ur.roleId === role || ur === role)
      );
      
      // If the authenticated session lacks all matching application scopes, drop this component subtree immediately.
      if (!hasAccess) return null;
    }

    const componentDef = CmsBlockRegistry[block.type];
    
    if (!componentDef) {
      return (
        <div key={block.id} className="p-4 border border-destructive bg-destructive/10 text-destructive text-center text-sm">
          Missing Component Definition: <b>{block.type}</b>
        </div>
      );
    }

    const RenderableComponent = componentDef.component;
    
    // Phase 14: Global Canvas State Fusion
    // Merge the runtime global interacting 'state' with the static 'viewData' mapped from the backend blueprint resolving URL queries
    const { state } = usePageState();
    const mergedContext = { ...viewData, state };
    const dynamicallyBoundProps = interpolateProps(block.props, mergedContext);

    const childrenMap = block.children && block.children.length > 0 
       ? block.children.map((child: any) => renderNode(child)) 
       : null;

    if (childrenMap) {
       return <RenderableComponent key={block.id} {...dynamicallyBoundProps}>{childrenMap}</RenderableComponent>;
    }

    return <RenderableComponent key={block.id} {...dynamicallyBoundProps} />;
  };

  return (
    <div className="flex flex-col w-full h-full min-h-screen">
      {content.blocks.map((block: any) => renderNode(block))}
    </div>
  );
}

export function LivePageRenderer(props: { content: any; viewData?: any }) {
  return (
    <PageStateProvider>
      <InnerPageRenderer {...props} />
    </PageStateProvider>
  );
}

export function CmsPagePreview() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  // Notice we use the data hook here so that we can fetch DRAFT pages too
  const { data: pages, isLoading: pagesLoading } = useModelData("page");
  const page = pages?.find((p: any) => p.id === id);

  const hasViewConfig = !!page?.viewConfig;

  // Fetch dynamic view data if the page requests it
  const { data: viewData, isLoading: viewLoading } = useQuery({
    queryKey: ["cms_view_preview", id, searchParams.toString()],
    enabled: !!id && hasViewConfig,
    queryFn: async () => {
      // NOTE: the simple-app should have a slightly different context URL if public API
      const resp = await fetch(`/api/public/cms/page/${id}/data?${searchParams.toString()}`);
      if (!resp.ok) return {};
      return resp.json();
    }
  });

  if (authLoading || pagesLoading || viewLoading) {
    return <div className="min-h-screen flex flex-col items-center justify-center animate-pulse text-muted-foreground font-medium">Loading Preview Dashboard...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  if (!page) {
    return (
      <FrontendShell>
        <div className="min-h-[70vh] flex items-center justify-center">
          <EmptyState title="Preview Error" description="The requested page draft could not be found." />
        </div>
      </FrontendShell>
    );
  }

  return (
    <div className="relative min-h-screen">
      <div className="fixed top-0 left-0 w-full h-10 bg-yellow-500 text-yellow-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center z-50 shadow-md">
        Draft Preview Mode: {page.title} ({page.status === 'LIVE' ? "Published" : page.status})
      </div>
      
      {/* Push layout down by 40px to account for the preview banner */}
      <div className="pt-10">
        <FrontendShell>
          <LivePageRenderer content={page.content} viewData={viewData || {}} />
        </FrontendShell>
      </div>
    </div>
  );
}
