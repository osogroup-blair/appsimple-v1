// @ts-nocheck
import type { ReactNode } from "react";
import { ThemeProvider, Toaster, Sonner } from "@appsimple/ui";
import { QueryProvider } from "@appsimple/ui";
import { AuthProvider, useAuth } from "./auth-provider";
import { RealtimeProvider, useRealtimeToasts, SpokeProvider } from '../../shared-features';

interface AppProvidersProps {
  children: ReactNode;
}

// Inner component so we have access to useAuth() for the currentUserId
function RealtimeToastBridge() {
  const { user } = useAuth();
  useRealtimeToasts(user?.id);
  return null;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider defaultTheme="system" storageKey="admin-theme">
      <QueryProvider>
        <SpokeProvider appId="admin-app" appName="AppSimple Admin">
          <AuthProvider>
          <RealtimeProvider>
            <RealtimeToastBridge />
            {children}
            <Toaster />
            <Sonner position="top-right" />
          </RealtimeProvider>
        </AuthProvider>
        </SpokeProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
