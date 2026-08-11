import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

interface ApplicationManifest {
  appId: string;
  modules: Record<string, { enabled: boolean; locked?: boolean }>;
  config: Record<string, any>;
}

interface ApplicationConfigContextType {
  manifest: ApplicationManifest | null;
  isLoading: boolean;
  hasModule: (moduleId: string) => boolean;
}

const ApplicationConfigContext = createContext<ApplicationConfigContextType>({
  manifest: null,
  isLoading: true,
  hasModule: () => false,
});

export function ApplicationConfigProvider({ children, appId }: { children: ReactNode; appId: string }) {
  const { data: manifest, isLoading } = useQuery({
    queryKey: ['app-manifest', appId],
    queryFn: async () => {
      // Allow fetching without token since manifest dictates routing
      const token = localStorage.getItem('auth_token') || localStorage.getItem('admin-token');
      const headers: Record<string, string> = { 'x-tenant-source': appId };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const res = await fetch(`/api/apps-manifest/${appId}/manifest`, { headers });
      if (!res.ok) throw new Error('Failed to load application manifest');
      const json = await res.json();
      return json.data as ApplicationManifest;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground flex-col gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        {/* The loader message indicates Structural Topology sync */}
        <p className="font-mono text-sm tracking-widest text-indigo-600/80 animate-pulse">SYNCING APP MANIFEST...</p>
      </div>
    );
  }

  const hasModule = (moduleId: string) => {
    if (!manifest) return false;
    if (manifest.modules['core']?.enabled && moduleId === 'core') return true;
    return manifest.modules[moduleId]?.enabled === true;
  };

  return (
    <ApplicationConfigContext.Provider value={{ manifest: manifest || null, isLoading, hasModule }}>
      {children}
    </ApplicationConfigContext.Provider>
  );
}

export function useApplicationConfig() {
  return useContext(ApplicationConfigContext);
}
