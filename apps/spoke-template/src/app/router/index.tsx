import { createBrowserRouter, Navigate, useLocation, Outlet } from "react-router-dom";
import { AppShell } from "../layouts/app-shell";
import { AuthShell } from "../layouts/auth-shell";
import { PortalShell } from "../layouts/portal-shell";
import { EmptyState, ModuleGate, useAuth, useHasPermission, SpokeAdminLandingPage } from "@appsimple/shared-features";

function ProtectedRoute({ 
  children, 
  requiredPermission
}: { 
  children: React.ReactNode; 
  requiredPermission?: string;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const hasPermission = useHasPermission(requiredPermission || "");
  const location = useLocation();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !hasPermission) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}


import { LoginPage } from '@appsimple/shared-features';

import { UnauthorizedPage } from "../../pages/unauthorized-page";
import { SpokeBlueprintLoader } from '../../features/design-time/components/spoke-blueprint-loader';

// Phase 1: Theming
import { BrandPage } from '../../features/theming/pages/brand-page';
import { ComponentsPage } from '../../features/theming/pages/components-page';

// Phase 2: Site Structure
import { CmsPagesList } from '@appsimple/shared-features/src/page-builder/pages/cms-pages-list';
import { CmsPageBuilder } from '@appsimple/shared-features/src/page-builder/pages/cms-page-builder';
import { AdvancedPageBuilder } from '@appsimple/shared-features/src/page-builder/pages/advanced-page-builder';
import { CmsSitemapBuilder } from '@appsimple/shared-features/src/page-builder/pages/cms-sitemap-builder';

// Phase 3: Dashboards
import { TicketsDashboardPage } from '@appsimple/shared-features/src/operations/dashboards/pages/tickets-dashboard-page';
import { LogsDashboardPage } from '@appsimple/shared-features/src/operations/dashboards/pages/logs-dashboard-page';
import { HealthDashboardPage } from '@appsimple/shared-features/src/operations/dashboards/pages/health-dashboard-page';
import { AiValidationDashboardPage } from '@appsimple/shared-features/src/operations/dashboards/pages/ai-validation-dashboard-page';

// Phase 4: Bindings
// Phase 4: Bindings
import { WorkflowTesterPage } from '@appsimple/shared-features/src/page-builder/bindings/pages/workflow-tester-page';

// Phase 5: Messaging
import { EmailTemplatesPage } from '../../features/messaging/pages/email-templates-page';
import { InAppAlertsPage } from '../../features/messaging/pages/in-app-alerts-page';

import { DynamicPageViewer } from '@appsimple/shared-features/src/page-builder/pages/dynamic-page-viewer';
import { CmsPagePreview } from '@appsimple/shared-features/src/page-builder/pages/cms-page-preview';

// Phase 6: AI Orchestration
import { PageActionsPage } from '@appsimple/shared-features/src/intelligence/pages/page-actions-page';
import { AdminPageManagementPage } from '@appsimple/shared-features/src/intelligence/pages/admin-page-management';
import { AiAgentsPage } from '@appsimple/shared-features/src/intelligence/pages/ai-agents-page';
import { AiSkillsPage } from '@appsimple/shared-features/src/intelligence/pages/ai-skills-page';
import { AiWorkflowsPage } from '@appsimple/shared-features/src/intelligence/pages/ai-workflows-page';

// Design Time
import { DesignTimeOverviewPage } from '@appsimple/shared-features/src/design-time/pages/design-time-overview-page';
import { BlueprintExplorerPage } from '@appsimple/shared-features/src/design-time/pages/blueprint-explorer-page';
import { ValueStreamDesignerPage } from '@appsimple/shared-features/src/design-time/pages/value-stream-designer-page';
import { BusinessObjectStudioPage } from '@appsimple/shared-features/src/design-time/pages/business-object-studio-page';
import { RequirementsTrackerPage } from '@appsimple/shared-features/src/design-time/pages/requirements-tracker-page';
import { ImportExportPage } from '@appsimple/shared-features/src/design-time/pages/import-export-page';
import { FlowModelerPage } from '@appsimple/shared-features/src/design-time/pages/flow-modeler-page';
import { StrategyPage } from '@appsimple/shared-features/src/design-time/pages/strategy-page';
import { StrategyCompletenessPage } from '@appsimple/shared-features/src/design-time/pages/strategy-completeness-page';
import { ArchitecturePage } from '@appsimple/shared-features/src/design-time/pages/architecture-page';
import { ArchitectureWizardPage } from '@appsimple/shared-features/src/design-time/pages/architecture-wizard-page';
import { SolutionIntentPage } from '@appsimple/shared-features/src/design-time/pages/solution-intent-page';
import { CapabilityOverviewPage } from '@appsimple/shared-features/src/design-time/pages/capability-overview-page';
import { FunctionOverviewPage } from '@appsimple/shared-features/src/design-time/pages/function-overview-page';
import { PageEditorPage } from '@appsimple/shared-features/src/design-time/pages/page-editor-page';
import { BusinessObjectEditorPage } from '@appsimple/shared-features/src/design-time/pages/business-object-editor-page';
import { FlowItemEditorPage } from '@appsimple/shared-features/src/design-time/pages/flow-item-editor-page';
import { StateModelEditorPage } from '@appsimple/shared-features/src/design-time/pages/state-model-editor-page';
import { DetailEditorPage } from '@appsimple/shared-features/src/design-time/pages/detail-editor-page';
import { SchemaCleanupPage } from '@appsimple/shared-features/src/design-time/pages/schema-cleanup-page';



// Data Objects
import { DataObjectsLanding } from '@appsimple/shared-features/src/data-objects/pages/data-objects-landing';
import { SpokeObjectsPage } from '@appsimple/shared-features/src/data-objects/pages/spoke-objects-page';
import { SpokeSchemaStudio } from '@appsimple/shared-features/src/data-objects/pages/spoke-schema-studio';

// Portal
import { LandingPage } from '../../features/portal/pages/landing-page';

export const router = createBrowserRouter([
  {
    path: "/unauthorized",
    element: <UnauthorizedPage />
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute requiredPermission="read:admin">
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <EmptyState title="Page Not Found" description="The route you requested does not exist." />
      </div>
    ),
    children: [
      {
        index: true,
        element: <SpokeAdminLandingPage />
      },
      {
        path: "theming",
        element: <ModuleGate moduleId="theming" fallback={<UnauthorizedPage />}><Outlet /></ModuleGate>,
        children: [
          { index: true, element: <Navigate to="brand" replace /> },
          { path: "brand", element: <BrandPage /> },
          { path: "components", element: <ComponentsPage /> }
        ]
      },
      {
        path: "site-structure",
        children: [
          { index: true, element: <Navigate to="pages" replace /> },
          { path: "pages", element: <ModuleGate moduleId="page-builder" fallback={<UnauthorizedPage />}><CmsPagesList /></ModuleGate> },
          { path: "pages/:id", element: <ModuleGate moduleId="page-builder" fallback={<UnauthorizedPage />}><CmsPageBuilder /></ModuleGate> },
          { path: "pages/:id/advanced", element: <ModuleGate moduleId="page-builder" fallback={<UnauthorizedPage />}><AdvancedPageBuilder /></ModuleGate> },
          { path: "navigation", element: <ModuleGate moduleId="page-builder" fallback={<UnauthorizedPage />}><CmsSitemapBuilder /></ModuleGate> },
          { path: "data-objects", element: <ModuleGate moduleId="data-objects" fallback={<UnauthorizedPage />}><DataObjectsLanding /></ModuleGate> },
          { path: "data-objects/studio", element: <ModuleGate moduleId="data-objects" fallback={<UnauthorizedPage />}><SpokeSchemaStudio /></ModuleGate> },
          { path: "data-objects/:modelName/schema", element: <ModuleGate moduleId="data-objects" fallback={<UnauthorizedPage />}><SpokeSchemaStudio /></ModuleGate> },
          { path: "data-objects/records", element: <ModuleGate moduleId="data-objects" fallback={<UnauthorizedPage />}><SpokeObjectsPage /></ModuleGate> } 
        ]
      },
      {
        path: "dashboards",
        element: <ModuleGate moduleId="operations" fallback={<UnauthorizedPage />}><Outlet /></ModuleGate>,
        children: [
          { index: true, element: <Navigate to="health" replace /> },
          { path: "health", element: <HealthDashboardPage /> },
          { path: "tickets", element: <TicketsDashboardPage /> },
          { path: "logs", element: <LogsDashboardPage /> },
          { path: "ai-validation", element: <AiValidationDashboardPage /> }
        ]
      },
      {
        path: "bindings",
        children: [
          { index: true, element: <Navigate to="tester" replace /> },
          { path: "tester", element: <ModuleGate moduleId="intelligence" fallback={<UnauthorizedPage />}><WorkflowTesterPage /></ModuleGate> }
        ]
      },
      {
        path: "messaging",
        element: <ModuleGate moduleId="messaging" fallback={<UnauthorizedPage />}><Outlet /></ModuleGate>,
        children: [
          { index: true, element: <Navigate to="email-templates" replace /> },
          { path: "email-templates", element: <EmailTemplatesPage /> },
          { path: "in-app-alerts", element: <InAppAlertsPage /> }
        ]
      },
      {
        path: "ai",
        element: <ModuleGate moduleId="intelligence" fallback={<UnauthorizedPage />}><Outlet /></ModuleGate>,
        children: [
          { index: true, element: <Navigate to="actions" replace /> },
          { path: "actions", element: <PageActionsPage /> },
          { path: "pages", element: <AdminPageManagementPage /> },
          { path: "agents", element: <AiAgentsPage /> },
          { path: "skills", element: <AiSkillsPage /> },
          { path: "workflows", element: <AiWorkflowsPage /> }
        ]
      },
      {
        path: "design-time",
        element: <SpokeBlueprintLoader />,
        children: [
          { index: true, element: <DesignTimeOverviewPage /> },
          { path: "strategy", element: <StrategyPage /> },
          { path: "strategy-completeness", element: <StrategyCompletenessPage /> },
          { path: "architecture", element: <ArchitecturePage /> },
          { path: "architecture-wizard", element: <ArchitectureWizardPage /> },
          { path: "capability/:capabilityId", element: <CapabilityOverviewPage /> },
          { path: "page/:pageId", element: <PageEditorPage /> },
          { path: "business-object/:objectId", element: <BusinessObjectEditorPage /> },
          { path: "flow-item/:id", element: <FlowItemEditorPage /> },
          { path: "state-model/:id", element: <StateModelEditorPage /> },
          { path: "detail/:detailId", element: <DetailEditorPage /> },
          { path: "function/:functionId", element: <FunctionOverviewPage /> },
          { path: "solution-intent", element: <SolutionIntentPage /> },
          { path: "solution-intent/:phaseId", element: <SolutionIntentPage /> },
          { path: "explorer", element: <BlueprintExplorerPage /> },
          { path: "value-streams", element: <ValueStreamDesignerPage /> },
          { path: "objects", element: <BusinessObjectStudioPage /> },
          { path: "requirements", element: <RequirementsTrackerPage /> },
          { path: "io", element: <ImportExportPage /> },
          { path: "flow-modeler", element: <FlowModelerPage /> },
          { path: "cleanup", element: <SchemaCleanupPage /> },
        ]
      }
    ]
  },
  {
    path: "/auth",
    element: <AuthShell />,
    children: [
      {
        path: "login",
        element: <LoginPage />
      },
    ]
  },
  {
    path: "/preview/:id",
    element: <CmsPagePreview />
  },
  {
    // All public routes — CMS catch-all handles everything including CRM pages
    path: "/",
    element: <PortalShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "*", element: <DynamicPageViewer /> }
    ]
  }
]);

