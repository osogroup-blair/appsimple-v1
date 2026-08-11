import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SpokeModuleConfig, PlanInfo } from '../../spoke-config';

// Defaults
export const ADMIN_APP_DEFAULTS: SpokeModuleConfig = {
  appId: 'admin-app',
  modules: {
    "core": { "enabled": true, "locked": true },
    "identity": { "enabled": true, "locked": true, "pages": ["tenants", "users", "iam", "authentication"] },
    "intelligence": { "enabled": true, "locked": true, "pages": ["knowledge", "skills", "agents", "workflows", "tools", "settings"] },
    "page-builder": { "enabled": true, "locked": true, "pages": [] },
    "data-objects": { "enabled": true, "locked": true, "pages": ["data", "storage", "integrations"] },
    "design-time": { "enabled": true, "locked": true, "pages": ["strategy", "architecture", "explorer", "flow-modeler"] },
    "operations": { "enabled": true, "locked": true, "pages": ["logs", "notifications"] },
    "developer-tools": { "enabled": true, "locked": true, "pages": ["api", "studio"] },
    "messaging": { "enabled": true, "locked": true, "pages": [] },
    "theming": { "enabled": true, "locked": true, "pages": [] },
    "settings": { "enabled": true, "locked": true },
    "portal": { "enabled": true, "locked": true }
  }
};

export const SIMPLE_APP_DEFAULTS: SpokeModuleConfig = {
  appId: 'simple-app',
  modules: {
    "core": { "enabled": true },
    "identity": { "enabled": true },
    "intelligence": { "enabled": true, "pages": ["actions", "pages", "agents", "skills", "workflows"] },
    "page-builder": { "enabled": true, "pages": ["pages", "navigation"] },
    "data-objects": { "enabled": true, "pages": ["data-objects", "forms"] },
    "design-time": { "enabled": true },
    "operations": { "enabled": true, "pages": ["health", "tickets", "logs", "ai-validation"] },
    "developer-tools": { "enabled": false },
    "messaging": { "enabled": true, "pages": ["email-templates", "in-app-alerts"] },
    "theming": { "enabled": true, "pages": ["brand", "components"] },
    "settings": { "enabled": true },
    "portal": { "enabled": true }
  }
};

interface SpokeContextType {
  appId: string;
  appName: string;
  config: SpokeModuleConfig;
  flags: Record<string, boolean>;
  plan: PlanInfo | null;
  isLoading: boolean;
  error: Error | null;
  isModuleEnabled: (moduleId: string) => boolean;
  isPageEnabled: (moduleId: string, pageId: string) => boolean;
  isFeatureFlagEnabled: (key: string) => boolean;
  getModuleLimits: (moduleId: string) => Record<string, any> | null;
  refreshManifest: () => Promise<void>;
  activeBlueprint: any | null;
}

const SpokeContext = createContext<SpokeContextType | undefined>(undefined);

export interface SpokeProviderProps {
  children: React.ReactNode;
  appId: string;
  appName: string;
  apiBaseUrl?: string; // e.g. "http://localhost:11400"
  defaultConfig?: SpokeModuleConfig;
}

export const SpokeProvider: React.FC<SpokeProviderProps> = ({ 
  children, 
  appId, 
  appName,
  apiBaseUrl = '/api',
  defaultConfig
}) => {
  const fallbackConfig = defaultConfig || (appId === 'admin-app' ? ADMIN_APP_DEFAULTS : SIMPLE_APP_DEFAULTS);
  
  const [config, setConfig] = useState<SpokeModuleConfig>(fallbackConfig);
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [activeBlueprint, setActiveBlueprint] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchManifest = async () => {
    try {
      setIsLoading(true);
      // Construct exact URL for proxy or direct access
      const url = apiBaseUrl.endsWith('/api') ? `${apiBaseUrl}/apps/${appId}/manifest` : `${apiBaseUrl}/api/apps/${appId}/manifest`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API down or app not found');
      const data = await res.json();
      if (data.success && data.data) {
        setConfig(data.data as SpokeModuleConfig);
        if (data.data.flags) {
          setFlags(data.data.flags as Record<string, boolean>);
        }
        if (data.data.plan) {
          setPlan(data.data.plan as PlanInfo);
        }
        if (data.data.activeBlueprint) {
          setActiveBlueprint(data.data.activeBlueprint);
        }
        setError(null);
      } else {
        throw new Error('Invalid manifest format');
      }
    } catch (err) {
      console.warn('Failed to load runtime manifest. Falling back to static defaults.', err);
      // Keep fallbackConfig if fetch fails
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchManifest();
  }, [appId, apiBaseUrl]);

  const isModuleEnabled = (moduleId: string) => {
    const mod = config.modules[moduleId];
    if (mod?.locked) return true;
    return !!mod?.enabled;
  };

  const isPageEnabled = (moduleId: string, pageId: string) => {
    const mod = config.modules[moduleId];
    if (!mod?.enabled) return false;
    if (!mod.pages || mod.pages.length === 0) return true; // If pages array is empty or omitted, all pages allowed
    return mod.pages.includes(pageId);
  };

  const isFeatureFlagEnabled = (key: string) => {
    return flags[key] === true;
  };

  const getModuleLimits = (moduleId: string) => {
    const mod = config.modules[moduleId];
    return mod?.limits || null;
  };

  const value: SpokeContextType = {
    appId,
    appName,
    config,
    flags,
    plan,
    isLoading,
    error,
    isModuleEnabled,
    isPageEnabled,
    isFeatureFlagEnabled,
    getModuleLimits,
    refreshManifest: fetchManifest,
    activeBlueprint
  };

  return (
    <SpokeContext.Provider value={value}>
      {children}
    </SpokeContext.Provider>
  );
};

export const useSpokeModules = () => {
  const context = useContext(SpokeContext);
  if (context === undefined) {
    throw new Error('useSpokeModules must be used within a SpokeProvider');
  }
  return context;
};

export const useAppIdentity = () => {
  const context = useContext(SpokeContext);
  if (context === undefined) {
    throw new Error('useAppIdentity must be used within a SpokeProvider');
  }
  return {
    appId: context.appId,
    appName: context.appName
  };
};
