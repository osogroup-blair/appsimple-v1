import type { ReactNode } from "react";
import { ThemeProvider } from "@appsimple/ui";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { SpokeProvider } from "./contexts/spoke-provider";
import type { SpokeModuleConfig } from "../spoke-config";
import { AuthProvider } from "./providers/auth-provider";
import { useAuth } from "./providers/auth-provider";
import { RealtimeProvider } from "./realtime/realtime-provider";
import { useRealtimeToasts, useRealtime } from "./realtime/use-realtime";
import { Toaster as Sonner, toast } from "sonner";
import { Toaster } from "@appsimple/ui";

function RealtimeToastBridge() {
  const { user } = useAuth();
  useRealtimeToasts(user?.id);
  return null;
}

function BlueprintHotReloadBridge({ appId }: { appId: string }) {
  const queryClient = useQueryClient();
  useRealtime({
    BLUEPRINT_PUBLISHED: (data) => {
      if (data?.applicationId === appId) {
        toast.info(`Runtime engine synced to blueprint v${data.version}`);
        queryClient.invalidateQueries({ queryKey: ["cms_view"] });
        queryClient.invalidateQueries({ queryKey: ["spoke_manifest"] });
      }
    }
  });
  return null;
}

export interface SpokeAppConfig {
  appId: string;
  appName: string;
  defaultModuleConfig?: SpokeModuleConfig;
}

const queryClient = new QueryClient();

export function createSpokeProviders(config: SpokeAppConfig) {
  return function SpokeProviders({ children }: { children: ReactNode }) {
    return (
      <ThemeProvider defaultTheme="system" storageKey={`${config.appId}-theme`}>
        <QueryClientProvider client={queryClient}>
          <SpokeProvider appId={config.appId} appName={config.appName} defaultConfig={config.defaultModuleConfig}>
            <AuthProvider>
              <RealtimeProvider>
                <RealtimeToastBridge />
                <BlueprintHotReloadBridge appId={config.appId} />
                {children}
                <Toaster />
                <Sonner position="top-right" />
              </RealtimeProvider>
            </AuthProvider>
          </SpokeProvider>
        </QueryClientProvider>
      </ThemeProvider>
    );
  };
}

export function installSpokeInterceptor(appId: string) {
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    const [resource, fetchConfig] = args;
    const newHeaders = new Headers(fetchConfig?.headers || {});
    newHeaders.set('x-connected-app-id', appId);
    newHeaders.set('x-app-source', appId);
    return originalFetch(resource, { ...fetchConfig, headers: newHeaders });
  };
}
