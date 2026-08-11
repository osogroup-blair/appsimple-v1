import { create } from 'zustand';
import axios from 'axios';

export interface KeyValueParam {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

interface ExecutionMetrics {
  timeMs: number;
  sizeMb: string;
  status: number;
}

export interface StudioRequestDef {
  id: string;
  collectionId: string;
  name: string;
  method: string;
  url: string;
  headers: KeyValueParam[];
  queryParams: KeyValueParam[];
  body: string | null;
}

export interface StudioCollectionDef {
  id: string;
  name: string;
  requests: StudioRequestDef[];
}

export interface StudioState {
  // Request
  method: string;
  url: string;
  queryParams: KeyValueParam[];
  headers: KeyValueParam[];
  body: string;

  // Response
  responsePayload: any | null;
  responseHeaders: Record<string, string> | null;
  metrics: ExecutionMetrics | null;
  isExecuting: boolean;
  error: string | null;

  // Persistence
  collections: StudioCollectionDef[];
  activeRequestId: string | null;
  isLoadingCollections: boolean;

  // Actions
  setRequestProps: (props: Partial<Pick<StudioState, 'method' | 'url' | 'body'>>) => void;
  setQueryParams: (params: KeyValueParam[]) => void;
  setHeaders: (headers: KeyValueParam[]) => void;
  execute: () => Promise<void>;

  fetchCollections: () => Promise<void>;
  createCollection: (name: string) => Promise<void>;
  saveRequest: (collectionId: string, name: string) => Promise<void>;
  loadRequest: (request: StudioRequestDef) => void;
  deleteRequest: (id: string) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
}

export const useStudioStore = create<StudioState>((set: any, get: any) => ({
  method: 'GET',
  url: 'https://catfact.ninja/fact',
  queryParams: [{ id: '1', key: '', value: '', enabled: true }],
  headers: [
    { id: 'h1', key: 'Accept', value: 'application/json', enabled: true },
    { id: 'h2', key: 'Content-Type', value: 'application/json', enabled: true },
    { id: 'h3', key: '', value: '', enabled: true }
  ],
  body: '{\n  \n}',

  responsePayload: null,
  responseHeaders: null,
  metrics: null,
  isExecuting: false,
  error: null,

  collections: [],
  activeRequestId: null,
  isLoadingCollections: false,

  setRequestProps: (props: Partial<Pick<StudioState, 'method' | 'url' | 'body'>>) => set((state: StudioState) => ({ ...state, ...props })),
  setQueryParams: (params: KeyValueParam[]) => set({ queryParams: params }),
  setHeaders: (headers: KeyValueParam[]) => set({ headers }),

  execute: async () => {
    const state = get();
    set({ isExecuting: true, error: null, responsePayload: null, metrics: null, responseHeaders: null });

    // Transform explicit KeyValue arrays down to native generic maps
    const activeHeaders = state.headers
      .filter((h: KeyValueParam) => h.enabled && h.key.trim() !== '')
      .reduce((acc: Record<string, string>, h: KeyValueParam) => ({ ...acc, [h.key]: h.value }), {} as Record<string, string>);

    let finalUrl = state.url;
    // Map Query Parameters natively formatting literal strings into outbound execution URIs
    const activeParams = state.queryParams.filter((p: KeyValueParam) => p.enabled && p.key.trim() !== '');
    if (activeParams.length > 0) {
      try {
        const urlObj = new URL(finalUrl);
        activeParams.forEach((p: KeyValueParam) => urlObj.searchParams.append(p.key, p.value));
        finalUrl = urlObj.toString();
      } catch (e) {
        // Fallback for relative paths or invalid parsing
      }
    }

    let parsedBody;
    try {
      if (state.body && state.body.trim() !== '') {
        parsedBody = JSON.parse(state.body);
      }
    } catch (e: any) {
      set({ isExecuting: false, error: 'Invalid JSON Body format: ' + e.message });
      return;
    }

    try {
      // Connect specifically traversing our isolated Backend Node loop completely avoiding browser blocks
      const token = localStorage.getItem('token');
      
      const res = await axios.post('/api/admin/studio/execute', {
        method: state.method,
        url: finalUrl,
        headers: activeHeaders,
        body: parsedBody
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-app-source': 'admin-app'
        }
      });

      if (res.data.success) {
        set({
          responsePayload: res.data.data,
          responseHeaders: res.data.headers,
          metrics: res.data.execution,
          isExecuting: false
        });
      } else {
        set({
          error: res.data.error || 'Server error',
          metrics: res.data.execution,
          isExecuting: false
        });
      }

    } catch (error: any) {
      set({
        isExecuting: false,
        error: error.response?.data?.error || error.message || 'Fatal execution failure'
      });
    }
  },

  fetchCollections: async () => {
    set({ isLoadingCollections: true });
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/api/admin/studio/collections', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        set({ collections: res.data.data });
      }
    } catch (e) {
      console.error(e);
    } finally {
      set({ isLoadingCollections: false });
    }
  },

  createCollection: async (name: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('/api/admin/studio/collections', { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        const state = get();
        set({ collections: [...state.collections, res.data.data] });
      }
    } catch (e) {
      console.error(e);
    }
  },

  saveRequest: async (collectionId: string, name: string) => {
    const state = get();
    try {
      const token = localStorage.getItem('token');
      
      const payload = {
        name,
        method: state.method,
        url: state.url,
        headers: state.headers,
        queryParams: state.queryParams,
        body: state.body
      };

      if (state.activeRequestId) {
        // Update
        const res = await axios.patch(`/api/admin/studio/requests/${state.activeRequestId}`, payload, {
           headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.success) {
          get().fetchCollections(); 
        }
      } else {
        // Create
        const res = await axios.post(`/api/admin/studio/collections/${collectionId}/requests`, payload, {
           headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.success) {
          set({ activeRequestId: res.data.data.id });
          get().fetchCollections();
        }
      }
    } catch (e) {
      console.error(e);
    }
  },

  loadRequest: (request: StudioRequestDef) => {
    set({
      activeRequestId: request.id,
      method: request.method,
      url: request.url,
      headers: request.headers || [],
      queryParams: request.queryParams || [],
      body: request.body || ''
    });
  },

  deleteRequest: async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.delete(`/api/admin/studio/requests/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        if (get().activeRequestId === id) {
          set({ activeRequestId: null, method: 'GET', url: '', headers: [], queryParams: [], body: '' });
        }
        get().fetchCollections();
      }
    } catch (e) {
      console.error(e);
    }
  },

  deleteCollection: async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.delete(`/api/admin/studio/collections/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        // If the active request belongs to this collection, clear it
        const collection = get().collections.find((c: any) => c.id === id);
        if (collection && collection.requests.some((r: any) => r.id === get().activeRequestId)) {
          set({ activeRequestId: null, method: 'GET', url: '', headers: [], queryParams: [], body: '' });
        }
        get().fetchCollections();
      }
    } catch (e) {
      console.error(e);
    }
  }
}));
