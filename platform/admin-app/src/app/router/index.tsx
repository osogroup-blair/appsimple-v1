import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "../layouts/app-shell";
import { AuthShell } from "../layouts/auth-shell";
import { EmptyState, ProtectedRoute, DashboardPage } from '../../shared-features';


import { UsersListPage } from '../../features/users/pages/users-list-page';
import { SettingsPage } from '../../shared-features/settings/pages/settings-page';
import { TenantsListPage } from '../../shared-features/tenants/pages/tenants-list-page';
import { TenantDashboardPage } from '../../shared-features/tenants/pages/tenant-dashboard-page';
import { ApplicationRegistryPage } from '../../shared-features/settings/pages/application-registry-page';
import { TicketDashboardPage } from '../../shared-features/operations/support/pages/ticket-dashboard';
import { TicketDetailsPage } from '../../shared-features/operations/support/pages/ticket-details-page';
import { DataObjectsLibraryPage } from '../../shared-features/data-objects/pages/data-objects-library-page';
import { DataGridPage } from '../../shared-features/data-objects/pages/data-grid-page';
import { SchemaBuilderPage } from '../../shared-features/data-objects/pages/schema-builder-page';
import { DataSourcesPage } from '../../shared-features/data-objects/pages/data-sources-page';

import { DataObjectLayout } from '../../shared-features/data-objects/pages/data-object-layout';
import { DataMetadataPage } from '../../shared-features/data-objects/pages/data-metadata-page';
import { DataSyncRulesPage } from '../../shared-features/data-objects/pages/data-sync-rules-page';
import { SpokeObjectsPage } from '../../shared-features/data-objects/pages/spoke-objects-page';
import { LogsDashboardPage } from '../../shared-features/operations/logs/pages/logs-dashboard-page';
import { IamDashboardPage } from '../../features/iam/pages/iam-dashboard-page';
import { AuthenticationHubPage } from '../../features/iam/pages/authentication-hub-page';
import { DeveloperApiPage } from '../../shared-features/developer-tools/api-docs/pages/developer-api-page';
import { StudioSandboxPage } from '../../shared-features/developer-tools/studio/pages/studio-sandbox-page';
import { ChatbotStudioPage } from '../../shared-features/intelligence/pages/chatbot-studio-page';
import { AiWorkflowsPage } from '../../shared-features/intelligence/pages/ai-workflows-page';
import { WorkflowBuilderPage } from '../../shared-features/intelligence/pages/workflow-builder-page';
import { AiAgentsPage } from '../../shared-features/intelligence/pages/ai-agents-page';
import { AiSkillsPage } from '../../shared-features/intelligence/pages/ai-skills-page';
import { ToolManagementPage } from '../../shared-features/intelligence/pages/tool-management-page';
import { AiLogsPage } from '../../shared-features/intelligence/pages/ai-logs-page';
import { AiSettingsPage } from '../../shared-features/intelligence/pages/ai-settings-page';
import { KnowledgeStudioPage } from '../../shared-features/intelligence/pages/knowledge-studio-page';
import { IntegrationsHubPage } from '../../shared-features/intelligence/pages/integrations-hub-page';
import { NotificationsPage } from '../../shared-features/operations/notifications/pages/notifications-page';
import { ProfilePage } from '../../features/profile/pages/profile-page';

import { DesignTimeOverviewPage } from '../../shared-features/design-time/pages/design-time-overview-page';
import { BlueprintExplorerPage } from '../../shared-features/design-time/pages/blueprint-explorer-page';
import { ValueStreamDesignerPage } from '../../shared-features/design-time/pages/value-stream-designer-page';
import { BusinessObjectStudioPage } from '../../shared-features/design-time/pages/business-object-studio-page';
import { RequirementsTrackerPage } from '../../shared-features/design-time/pages/requirements-tracker-page';
import { ImportExportPage } from '../../shared-features/design-time/pages/import-export-page';
import { FlowModelerPage } from '../../shared-features/design-time/pages/flow-modeler-page';
import { SchemaCleanupPage } from '../../shared-features/design-time/pages/schema-cleanup-page';
import { StrategyPage } from '../../shared-features/design-time/pages/strategy-page';
import { StrategyCompletenessPage } from '../../shared-features/design-time/pages/strategy-completeness-page';
import { ArchitecturePage } from '../../shared-features/design-time/pages/architecture-page';
import { SolutionIntentPage } from '../../shared-features/design-time/pages/solution-intent-page';
import { CapabilityOverviewPage } from '../../shared-features/design-time/pages/capability-overview-page';
import { FunctionOverviewPage } from '../../shared-features/design-time/pages/function-overview-page';
import { PageEditorPage } from '../../shared-features/design-time/pages/page-editor-page';
import { BusinessObjectEditorPage } from '../../shared-features/design-time/pages/business-object-editor-page';
import { FlowItemEditorPage } from '../../shared-features/design-time/pages/flow-item-editor-page';
import { StateModelEditorPage } from '../../shared-features/design-time/pages/state-model-editor-page';
import { DetailEditorPage } from '../../shared-features/design-time/pages/detail-editor-page';

import { SandboxShell } from '../../shared-features/developer-tools/sandbox/layouts/sandbox-shell';
import { SandboxHomePage } from '../../shared-features/developer-tools/sandbox/pages/sandbox-home-page';
import { PrimitivesShowcase } from '../../shared-features/developer-tools/sandbox/pages/primitives-showcase';
import { FormsShowcase } from '../../shared-features/developer-tools/sandbox/pages/forms-showcase';
import { FeedbackShowcase } from '../../shared-features/developer-tools/sandbox/pages/feedback-showcase';
import { FeatureLayoutsShowcase } from '../../shared-features/developer-tools/sandbox/pages/feature-layouts-showcase';
import { AnimationsShowcase } from '../../shared-features/developer-tools/sandbox/pages/animations-showcase';
import { ComplexBlocksShowcase } from '../../shared-features/developer-tools/sandbox/pages/complex-blocks-showcase';
import { DataViewsShowcase } from '../../shared-features/developer-tools/sandbox/pages/data-views-showcase';
import { StateShowcase } from '../../shared-features/developer-tools/sandbox/pages/state-showcase';
import { LoginPage, AuthCallbackPage } from '../../shared-features';

import { AcceptInvitePage } from "../../pages/AcceptInvitePage";
import { UnauthorizedPage } from "../../pages/unauthorized-page";
import { FeatureFlagsPage } from "../../features/platform-features/pages/feature-flags-page";
import { PlansPage } from "../../features/platform-features/pages/plans-page";
import { SubscriptionsPage } from "../../features/platform-features/pages/subscriptions-page";
import { BillingPage } from "../../features/platform-features/pages/billing-page";
import { PageAccessPage } from "../../features/platform-features/pages/page-access-page";
import { GovernanceQueuePage } from "../../features/platform-features/pages/governance-queue-page";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/admin" replace />
  },
  {
    path: "/accept-invite",
    element: (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <AcceptInvitePage />
      </div>
    )
  },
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
        element: <DashboardPage />,
      },
      {
        path: "users",
        element: <UsersListPage />,
      },
      {
        path: "iam",
        element: <IamDashboardPage />,
      },
      {
        path: "authentication",
        element: <AuthenticationHubPage />,
      },
      {
        path: "support",
        element: <TicketDashboardPage />,
      },
      {
        path: "support/:id",
        element: <TicketDetailsPage />,
      },
      {
        path: "data",
        children: [
          {
            index: true,
            element: <DataObjectsLibraryPage />
          },
          {
            path: "schema",
            element: <SchemaBuilderPage />
          },
          {
            path: "spokes",
            element: <SpokeObjectsPage />
          },
          {
            path: ":modelName",
            element: <DataObjectLayout />,
            children: [
              { index: true, element: <Navigate to="entries" replace /> },
              { path: "entries", element: <DataGridPage /> },
              { path: "schema", element: <SchemaBuilderPage isEmbedded={true} /> },
              { path: "metadata", element: <DataMetadataPage /> },
              { path: "sync", element: <DataSyncRulesPage /> }
            ]
          }
        ]
      },
      {
        path: "storage",
        element: <DataSourcesPage />
      },
      {
        path: "logs",
        element: <LogsDashboardPage />
      },
      {
        path: "tenants",
        children: [
          { index: true, element: <TenantsListPage /> },
          { path: ":id", element: <TenantDashboardPage /> }
        ]
      },
      {
        path: "settings",
        children: [
          { index: true, element: <SettingsPage /> },
          { path: "applications", element: <ApplicationRegistryPage /> }
        ]
      },
      // Wiki moved to public router
      {
        path: "api",
        element: <DeveloperApiPage />
      },
      {
        path: "studio",
        element: <StudioSandboxPage />
      },
      {
        path: "intelligence",
        children: [
          { index: true, element: <Navigate to="chatbots" replace /> },
          { path: "chatbots", element: <ChatbotStudioPage /> },
          { path: "workflows", element: <AiWorkflowsPage /> },
          { path: "workflows/builder/:id", element: <WorkflowBuilderPage /> },
          { path: "agents", element: <AiAgentsPage /> },
          { path: "skills", element: <AiSkillsPage /> },
          { path: "tools", element: <ToolManagementPage /> },
          { path: "knowledge", element: <KnowledgeStudioPage /> },
          { path: "settings", element: <AiSettingsPage /> },
          { path: "logs", element: <AiLogsPage /> }
        ]
      },
      {
        path: "integrations",
        element: <IntegrationsHubPage />
      },
      {
        path: "design-time",
        children: [
          { index: true, element: <DesignTimeOverviewPage /> },
          { path: "strategy", element: <StrategyPage /> },
          { path: "strategy-completeness", element: <StrategyCompletenessPage /> },
          { path: "architecture", element: <ArchitecturePage /> },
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
      },
      {
        path: "notifications",
        element: <NotificationsPage />,
      },
      {
        path: "profile",
        element: <ProfilePage />,
      },
      {
        path: "platform",
        children: [
          { path: "governance-queue", element: <GovernanceQueuePage /> },
          { path: "flags", element: <FeatureFlagsPage /> },
          { path: "plans", element: <PlansPage /> },
          { path: "subscriptions", element: <SubscriptionsPage /> },
          { path: "billing", element: <BillingPage /> },
          { path: "access", element: <PageAccessPage /> },
        ]
      },
      {
        path: "*",
        element: (
          <div className="flex-1 p-12">
            <EmptyState title="Page Not Found" description="The admin dashboard route you requested does not exist." />
          </div>
        )
      }
    ],
  },
  {
    path: "/sandbox",
    element: <SandboxShell />,
    errorElement: (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <EmptyState title="Sandbox Page Not Found" description="This component sandbox route does not exist." />
      </div>
    ),
    children: [
      {
        index: true,
        element: <SandboxHomePage />,
      },
      {
        path: "primitives",
        element: <PrimitivesShowcase />,
      },
      {
        path: "forms",
        element: <FormsShowcase />,
      },
      {
        path: "feedback",
        element: <FeedbackShowcase />,
      },
      {
        path: "feature-layouts",
        element: <FeatureLayoutsShowcase />,
      },
      {
        path: "animations",
        element: <AnimationsShowcase />,
      },
      {
        path: "complex",
        element: <ComplexBlocksShowcase />,
      },
      {
        path: "data-views",
        element: <DataViewsShowcase />,
      },
      {
        path: "state",
        element: <StateShowcase />,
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
      {
        path: "callback",
        element: <AuthCallbackPage />
      }
    ]
  }
]);
