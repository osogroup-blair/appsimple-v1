import { create } from 'zustand';

export interface PageDataQuery {
  id: string;
  name: string;
  model: string;
  operation: "findOne" | "findMany";
  parameters: Record<string, string>;
  bindTo: string;
}

export interface AgentFirstPageData {
  id: string;
  slug: string;
  version: string;
  page_code: {
    engine: string;
    source: string;
    transformSource: string;
    returnSource: string;
    dependencies: Record<string, string>;
  };
  page_data: {
    schema: Record<string, any>;
    mock_payload: Record<string, any>;
    dynamic_bindings: Array<{ target: string; source: string }>;
    queries: PageDataQuery[];
  };
  page_config: {
    seo: {
      metaTitle: string;
      metaDescription: string;
      canonicalUrl: string;
    };
    experiments: {
      active: boolean;
      allocations: Array<{ variant: string; weight: number }>;
    };
    permissions: {
      visibilityRoles: string[];
    };
    customCss?: string;
    visualStyles?: Record<string, any>;
    testSpecs?: {
      criteria: string[];
    };
  };
  page_agent_meta?: {
    systemInstructions?: string;
    contextHints?: Record<string, string>;
    allowedActions?: string[];
    agentOverrideId?: string | null;
    allowedDelegationAgents?: string[];
    actionBindings?: Record<string, {
      enabled: boolean;
      targetSelector?: string;
      targetDataPath?: string;
      description?: string;
    }>;
    runtimeActions?: Record<string, {
      enabled: boolean;
      defaultModel?: string;
      prefillData?: Record<string, any>;
    }>;
  };
}

export interface SandboxLog {
  id: string;
  type: 'log' | 'info' | 'warn' | 'error';
  message: any[];
  timestamp: Date;
}

export interface NetworkTrace {
  id: string;
  model: string;
  operation: string;
  url: string;
  payload?: any;
  response?: any;
  latency?: number;
  timestamp: Date;
  mocked: boolean;
}

interface AdvancedBuilderStore {
  page: AgentFirstPageData | null;
  isDirty: boolean;
  
  // Initialization
  loadPage: (page: AgentFirstPageData) => void;
  loadDraft: (page: AgentFirstPageData) => void;
  reset: () => void;
  
  // Agent / Generic Patch Method
  patch: (path: string, value: any) => void; // A simplified patch for agents
  
  // Specific Setters for GUI
  updateCodeSource: (source: string) => void;
  updateCodeDependencies: (deps: Record<string, string>) => void;
  updateTransformSource: (source: string) => void;
  updateReturnSource: (source: string) => void;
  
  updateDataPayload: (payload: Record<string, any>) => void;
  updateDataSchema: (schema: Record<string, any>) => void;
  
  updateSeo: (seo: AgentFirstPageData['page_config']['seo']) => void;
  updateExperiments: (experiments: AgentFirstPageData['page_config']['experiments']) => void;
  updatePermissions: (roles: string[]) => void;
  updateCustomCss: (css: string) => void;
  updateVisualStyles: (styles: Record<string, any>) => void;

  // Query Actions
  addQuery: (query: PageDataQuery) => void;
  updateQuery: (id: string, query: Partial<PageDataQuery>) => void;
  removeQuery: (id: string) => void;

  // Agent Metadata
  updateAgentMeta: (meta: Partial<NonNullable<AgentFirstPageData['page_agent_meta']>>) => void;
  updateTestSpecs: (specs: { criteria: string[] }) => void;

  // Sandbox Tracing State
  sandboxLogs: SandboxLog[];
  networkTraces: NetworkTrace[];
  simulatedRoute: { path: string; params: Record<string, string>; searchParams: Record<string, string> };
  
  addSandboxLog: (log: Omit<SandboxLog, 'id' | 'timestamp'>) => void;
  addNetworkTrace: (trace: Omit<NetworkTrace, 'id' | 'timestamp'>) => void;
  updateSimulatedRoute: (routeParams: Partial<AdvancedBuilderStore['simulatedRoute']>) => void;
  clearSandbox: () => void;
}

const DEFAULT_PAGE: AgentFirstPageData = {
  id: '',
  slug: '',
  version: '1.0.0',
  page_code: {
    engine: 'react-jsx',
    source: '',
    transformSource: '  // Data transformation logic\n  const title = data.title || "Hello World";\n  const description = data.description || "Start coding here.";',
    returnSource: '    <div className="p-4 border rounded shadow-sm bg-white">\n      <h1 className="text-xl font-bold">{title}</h1>\n      <p className="mt-2 text-gray-600">{description}</p>\n    </div>',
    dependencies: {
      '@appsimple/ui': '^1.0.0'
    }
  },
  page_data: {
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' }
      }
    },
    mock_payload: {
      title: 'Agent-First Editor',
      description: 'This is mock data injected from the GUI. Modify it in the Data tab.'
    },
    dynamic_bindings: [],
    queries: []
  },
  page_config: {
    seo: {
      metaTitle: 'Advanced Page',
      metaDescription: '',
      canonicalUrl: ''
    },
    experiments: {
      active: false,
      allocations: []
    },
    permissions: {
      visibilityRoles: []
    },
    customCss: '',
    visualStyles: {
       padding: '16px',
       backgroundColor: '#ffffff',
       borderRadius: '8px'
    },
    testSpecs: {
      criteria: []
    }
  },
  page_agent_meta: {
    systemInstructions: '',
    contextHints: {},
    allowedActions: ['builder_write_code', 'builder_add_query', 'builder_update_styles'],
    agentOverrideId: null,
    actionBindings: {}
  }
};

export const useAdvancedBuilderStore = create<AdvancedBuilderStore>((set) => ({
  page: null,
  isDirty: false,
  sandboxLogs: [],
  networkTraces: [],
  simulatedRoute: { path: '/', params: {}, searchParams: {} },

  loadPage: (page) => set({ page: migrateToSplitSource(page), isDirty: false, sandboxLogs: [], networkTraces: [] }),
  loadDraft: (draftPayload) => set((state) => {
    // Deep merge to ensure AI drafts don't wipe out structural requirements
    const newPage = migrateToSplitSource(draftPayload);
    newPage.page_data = {
      ...newPage.page_data,
      queries: state.page?.page_data?.queries || [],
      mock_payload: state.page?.page_data?.mock_payload || {},
    };
    if (state.page?.page_agent_meta?.actionBindings) {
      if (!newPage.page_agent_meta) newPage.page_agent_meta = {};
      newPage.page_agent_meta.actionBindings = state.page.page_agent_meta.actionBindings;
    }
    return { page: newPage, isDirty: true };
  }),
  reset: () => set({ page: null, isDirty: false, sandboxLogs: [], networkTraces: [] }),

  // Basic patch for naive agent simulation logic on nested paths.
  patch: (path, value) => set((state) => {
    if (!state.page) return state;
    
    // Simplistic dot-notation patching for simulation purposes
    const newPage = JSON.parse(JSON.stringify(state.page));
    const keys = path.split('.');
    let current = newPage;
    
    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (!current[key]) current[key] = {};
        current = current[key];
    }
    current[keys[keys.length - 1]] = value;
    
    return { page: newPage, isDirty: true };
  }),

  updateCodeSource: (source) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_code: { ...state.page.page_code, source } },
      isDirty: true
    };
  }),

  updateCodeDependencies: (deps) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_code: { ...state.page.page_code, dependencies: deps } },
      isDirty: true
    };
  }),

  updateTransformSource: (transformSource) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_code: { ...state.page.page_code, transformSource } },
      isDirty: true
    };
  }),

  updateReturnSource: (returnSource) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_code: { ...state.page.page_code, returnSource } },
      isDirty: true
    };
  }),

  updateDataPayload: (payload) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_data: { ...state.page.page_data, mock_payload: payload } },
      isDirty: true
    };
  }),

  updateDataSchema: (schema) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_data: { ...state.page.page_data, schema } },
      isDirty: true
    };
  }),

  updateSeo: (seo) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, seo } },
      isDirty: true
    };
  }),
  
  updateExperiments: (experiments) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, experiments } },
      isDirty: true
    };
  }),

  updatePermissions: (roles) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, permissions: { visibilityRoles: roles } } },
      isDirty: true
    };
  }),

  updateCustomCss: (css) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, customCss: css } },
      isDirty: true
    };
  }),

  updateVisualStyles: (styles) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, visualStyles: { ...state.page.page_config.visualStyles, ...styles } } },
      isDirty: true
    };
  }),

  addQuery: (query) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_data: { ...state.page.page_data, queries: [...(state.page.page_data.queries || []), query] } },
      isDirty: true
    };
  }),

  updateQuery: (id, queryData) => set((state) => {
    if (!state.page) return state;
    const currentQueries = state.page.page_data.queries || [];
    const queries = currentQueries.map(q => q.id === id ? { ...q, ...queryData } : q);
    return {
      page: { ...state.page, page_data: { ...state.page.page_data, queries } },
      isDirty: true
    };
  }),

  removeQuery: (id) => set((state) => {
    if (!state.page) return state;
    const queries = (state.page.page_data.queries || []).filter(q => q.id !== id);
    return {
      page: { ...state.page, page_data: { ...state.page.page_data, queries } },
      isDirty: true
    };
  }),

  updateAgentMeta: (meta) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_agent_meta: { ...state.page.page_agent_meta, ...meta } },
      isDirty: true
    };
  }),

  updateTestSpecs: (specs) => set((state) => {
    if (!state.page) return state;
    return {
      page: { ...state.page, page_config: { ...state.page.page_config, testSpecs: specs } },
      isDirty: true
    };
  }),

  addSandboxLog: (log) => set((state) => ({
    sandboxLogs: [...state.sandboxLogs, { ...log, id: Math.random().toString(36).substring(7), timestamp: new Date() }]
  })),

  addNetworkTrace: (trace) => set((state) => ({
    networkTraces: [...state.networkTraces, { ...trace, id: Math.random().toString(36).substring(7), timestamp: new Date() }]
  })),

  updateSimulatedRoute: (routeParams) => set((state) => ({
    simulatedRoute: { ...state.simulatedRoute, ...routeParams }
  })),

  clearSandbox: () => set({ sandboxLogs: [], networkTraces: [] })
}));

// Export helper to get a default scaffold immediately
export const createDefaultAgentPage = (id: string, slug: string): AgentFirstPageData => ({
  ...DEFAULT_PAGE,
  id,
  slug
});

// ─── Auto-Split Migration ─────────────────────────────────────────────────────
// Migrates legacy pages that only have `source` into `transformSource` + `returnSource`.

function migrateToSplitSource(page: AgentFirstPageData): AgentFirstPageData {
  // Defensive check: if page_code was somehow passed as a string from the AI
  let pageCodeObj = typeof page.page_code === 'string' 
    ? { source: page.page_code, transformSource: '', returnSource: '', dependencies: {}, engine: 'react' }
    : { ...page.page_code };

  pageCodeObj.dependencies = pageCodeObj.dependencies || {};

  // If already split, nothing to do
  if (pageCodeObj?.transformSource || pageCodeObj?.returnSource) {
    return { ...page, page_code: pageCodeObj };
  }

  const source = pageCodeObj?.source;
  if (!source) {
    return {
      ...page,
      page_code: {
        ...pageCodeObj,
        transformSource: '  // Data transformation logic',
        returnSource: '    <div>Start building here</div>',
      }
    };
  }

  // Try to split at `return (\n` or `return (`
  const returnMatch = source.match(/^(.*?)\breturn\s*\(\n?(.*?)\n?\s*\);?\s*\}\s*$/s);
  if (returnMatch) {
    // Extract the body before return (strip the function declaration line)
    let transformPart = returnMatch[1];
    // Remove `export default function AdvancedPage({ data }) {` wrapper
    transformPart = transformPart.replace(/^\s*export\s+default\s+function\s+\w+\s*\([^)]*\)\s*\{\s*\n?/, '');
    // Trim trailing whitespace but preserve indentation
    transformPart = transformPart.replace(/\n\s*$/, '');

    let returnPart = returnMatch[2];
    // Remove one level of indentation if present
    returnPart = returnPart.replace(/^\n/, '');

    return {
      ...page,
      page_code: {
        ...page.page_code,
        transformSource: transformPart || '  // Data transformation logic',
        returnSource: returnPart || '    <div>Migrate your JSX here</div>',
      }
    };
  }

  // Fallback: can't split, put everything in transform
  const strippedSource = source
    .replace(/^\s*export\s+default\s+function\s+\w+\s*\([^)]*\)\s*\{\s*\n?/, '')
    .replace(/\n?\s*\}\s*$/, '');

  return {
    ...page,
    page_code: {
      ...page.page_code,
      transformSource: strippedSource,
      returnSource: '    <div>Migrate your JSX here</div>',
    }
  };
}

/**
 * Compile the dual-editor sources into a single executable string for LiveProvider.
 * Falls back to legacy `source` field if split sources are empty.
 */
export function getCompiledSource(page: AgentFirstPageData): string {
  const { transformSource, returnSource, source } = page.page_code;

  // If we have split sources, stitch them
  if (transformSource || returnSource) {
    return [
      'function AdvancedPage({ data }) {',
      transformSource || '',
      '  return (',
      returnSource || '    <div />',
      '  );',
      '}',
    ].join('\n');
  }

  // Legacy fallback — strip export default
  if (source) {
    return source.replace('export default ', '');
  }

  return 'function AdvancedPage({ data }) { return <div />; }';
}
