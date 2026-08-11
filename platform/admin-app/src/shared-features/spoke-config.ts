export interface ModuleConfig {
  enabled: boolean;
  pages?: string[];
  locked?: boolean;
  reason?: string;   // "requires_plan_starter", etc.
  limits?: {
    maxRecords?: number | null;
    maxPages?: number | null;
    maxAgents?: number | null;
    maxApiCalls?: number | null;
  };
}

export interface PlanInfo {
  name: string;
  tier: number;
}

export interface SpokeModuleConfig {
  appId: string;
  modules: Record<string, ModuleConfig>;
  flags?: Record<string, boolean>;
  plan?: PlanInfo | null;
  limits?: Record<string, any>;
  config?: Record<string, any>;
}
