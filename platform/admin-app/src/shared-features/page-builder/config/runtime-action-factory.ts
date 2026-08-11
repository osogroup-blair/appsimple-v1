/**
 * Runtime Action Factory — creates scope-injectable JavaScript functions
 * that advanced page code can call directly to perform CRUD operations,
 * trigger workflows, navigate, or show toasts.
 *
 * Each function wraps a fetch() call to the API gateway.
 * Phase 1: Admin-only (uses admin token from localStorage).
 */

import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RuntimeActionConfig {
  enabled: boolean;
  defaultModel?: string;
  prefillData?: Record<string, any>;
}

// ─── Factory ──────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token') || '';
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

/**
 * Build scope-injectable functions from enabled runtime action configs.
 * Returns a Record<string, Function> to spread into the LiveProvider scope.
 */
export function buildRuntimeActionScope(
  enabledActions: string[],
  configs: Record<string, RuntimeActionConfig> = {},
  navigateFn?: (path: string) => void,
  onDataMutated?: () => void
): Record<string, (...args: any[]) => any> {
  const scope: Record<string, (...args: any[]) => any> = {};

  for (const actionId of enabledActions) {
    const config = configs[actionId] || { enabled: true };

    switch (actionId) {
      case 'trigger_workflow':
        scope.triggerWorkflow = async (workflowId: string, payload: any = {}) => {
          try {
            const res = await fetch(`/api/ai/workflows/${workflowId}/execute`, {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({ payload }),
            });
            const data = await res.json();
            if (res.ok) {
              toast.success(`Workflow executed successfully`);
              if (onDataMutated) onDataMutated();
              return data;
            } else {
              toast.error(`Workflow failed: ${data.error || res.statusText}`);
              return { error: data.error || res.statusText };
            }
          } catch (err: any) {
            toast.error(`Workflow error: ${err.message}`);
            return { error: err.message };
          }
        };
        break;

      case 'create_record':
        scope.createRecord = async (model?: string, data: any = {}) => {
          const targetModel = model || config.defaultModel;
          if (!targetModel) { toast.error('createRecord: no model specified'); return { error: 'no model' }; }
          const mergedData = { ...(config.prefillData || {}), ...data };
          try {
            const res = await fetch(`/api/admin/data/${targetModel}`, {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify(mergedData),
            });
            const result = await res.json();
            if (res.ok) {
              toast.success(`Created ${targetModel} record`);
              if (onDataMutated) onDataMutated();
              return result;
            } else {
              toast.error(`Create failed: ${result.error || res.statusText}`);
              return { error: result.error || res.statusText };
            }
          } catch (err: any) {
            toast.error(`Create error: ${err.message}`);
            return { error: err.message };
          }
        };
        break;

      case 'update_record':
        scope.updateRecord = async (model?: string, id?: string, data: any = {}) => {
          const targetModel = model || config.defaultModel;
          if (!targetModel || !id) { toast.error('updateRecord: model and id required'); return { error: 'missing args' }; }
          try {
            const res = await fetch(`/api/admin/data/${targetModel}/${id}`, {
              method: 'PATCH',
              headers: getAuthHeaders(),
              body: JSON.stringify(data),
            });
            const result = await res.json();
            if (res.ok) {
              toast.success(`Updated ${targetModel} record`);
              if (onDataMutated) onDataMutated();
              return result;
            } else {
              toast.error(`Update failed: ${result.error || res.statusText}`);
              return { error: result.error || res.statusText };
            }
          } catch (err: any) {
            toast.error(`Update error: ${err.message}`);
            return { error: err.message };
          }
        };
        break;

      case 'delete_record':
        scope.deleteRecord = async (model?: string, id?: string) => {
          const targetModel = model || config.defaultModel;
          if (!targetModel || !id) { toast.error('deleteRecord: model and id required'); return { error: 'missing args' }; }
          try {
            const res = await fetch(`/api/admin/data/${targetModel}/${id}`, {
              method: 'DELETE',
              headers: getAuthHeaders(),
            });
            if (res.ok) {
              toast.success(`Deleted ${targetModel} record`);
              if (onDataMutated) onDataMutated();
              return { success: true };
            } else {
              const result = await res.json();
              toast.error(`Delete failed: ${result.error || res.statusText}`);
              return { error: result.error || res.statusText };
            }
          } catch (err: any) {
            toast.error(`Delete error: ${err.message}`);
            return { error: err.message };
          }
        };
        break;

      case 'fetch_data':
        scope.fetchData = async (model?: string, query: any = {}) => {
          const targetModel = model || config.defaultModel;
          if (!targetModel) { toast.error('fetchData: no model specified'); return { error: 'no model' }; }
          try {
            const res = await fetch(`/api/admin/data/${targetModel}/query`, {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({ operation: 'findMany', where: query }),
            });
            const result = await res.json();
            if (res.ok) {
              return result.data || result;
            } else {
              toast.error(`Fetch failed: ${result.error || res.statusText}`);
              return { error: result.error || res.statusText };
            }
          } catch (err: any) {
            toast.error(`Fetch error: ${err.message}`);
            return { error: err.message };
          }
        };
        break;

      case 'show_toast':
        scope.showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
          toast[type]?.(message) || toast(message);
        };
        break;

      case 'navigate':
        scope.navigateTo = (path: string) => {
          if (navigateFn) {
            navigateFn(path);
          } else {
            window.location.href = path;
          }
        };
        break;
    }
  }

  return scope;
}

/** IDs of all runtime actions */
export const RUNTIME_ACTION_IDS = [
  'trigger_workflow',
  'create_record',
  'update_record',
  'delete_record',
  'fetch_data',
  'show_toast',
  'navigate',
] as const;
