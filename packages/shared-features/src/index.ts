export * from './registry';
export * from './spoke-config';
export * from './core/create-spoke-app';
export * from './core/contexts/spoke-provider';
export * from './core/components/module-gate';
export * from './core/components/page-gate';
export * from './core/components/app-sidebar';
export * from './core/components/protected-route';
export * from './core/providers/auth-provider';
export * from './core/providers/application-config-provider';

// Auth Pages
export * from './core/auth/pages/login-page';
export * from './core/auth/pages/signup-page';
export * from './core/auth/pages/auth-callback-page';

// Chat & Realtime
export * from './core/chat/chat-context';
export * from './core/chat/chat-overlay';
export * from './core/chat/chat-trigger';
export * from './core/chat/dom-scanner';
export * from './core/realtime/realtime-provider';
export * from './core/realtime/use-realtime';

// States
export * from './core/states/empty-state';
export * from './core/states/error-state';
export * from './core/states/loading-state';
export * from './core/states/error-boundary';

// Additional UI Components
export * from './core/components/metric-card';
export * from './core/components/theme-toggle';
export * from './core/components/dynamic-crud-form';

// Pages
export * from './core/dashboard/dashboard-page';
export * from './core/dashboard/spoke-admin-landing-page';

// Libs
export * from './core/lib/spoke-object-client';

// Shared Layout Components
export * from "./core/components/shared-app-header";
export * from "./core/components/shared-portal-header";
export * from "./core/components/shared-footer";

// Platform Features — Feature Flags
export * from './core/components/feature-flag-gate';
export * from './core/hooks/use-feature-flag';

// Platform Features — Plans & Entitlements
export * from './core/components/plan-gate';
export * from './core/components/upgrade-prompt';
export * from './core/hooks/use-plan';
export type { PlanInfo } from './spoke-config';

// Platform Features — Page-Level RBAC
export * from './core/components/page-access-gate';
export * from './core/components/access-denied';
export * from './core/hooks/use-page-access';

// Config
export * from './config/ai-agents';

// Workflows
export * from './core/hooks/use-workflow';
export * from './core/components/workflow-trigger';
export * from './core/hooks/use-spoke-action';
