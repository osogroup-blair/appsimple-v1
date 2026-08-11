/**
 * Blueprint API Client
 * ─────────────────────
 * Typed wrapper for the /admin/blueprints REST specs.
 * Follows the same fetch + token pattern as other admin API modules.
 */

const API_BASE = '/api';

// ─── Types ───────────────────────────────────────────────────

export interface BlueprintSummary {
  id: string;
  applicationId: string;
  tenantId: string | null;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  application: { id: string; name: string };
  versions: BlueprintVersionSummary[];
}

export interface BlueprintVersionSummary {
  id: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  label: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface BlueprintSection {
  id: string;
  versionId: string;
  sectionType: string;
  sectionKey: string;
  data: any;
  updatedAt: string;
}

export interface BlueprintVersionDetail extends BlueprintVersionSummary {
  sections: BlueprintSection[];
}

export interface SectionsResponse {
  versionId: string;
  version: number;
  status: string;
  sections: BlueprintSection[];
}

export interface ImportResult {
  blueprintId: string;
  versionId: string;
  version: number;
  sectionsCreated: number;
  sectionKeys: string[];
}

export interface ExportResult {
  blueprintId: string;
  versionId: string;
  version: number;
  status: string;
  project: any; // DesignTimeProject shape
}

export interface MigrationDiffComponent {
  schemaKey: string;
  differences: Array<{
    type: 'added' | 'modified' | 'deleted';
    field: string;
    details: string;
  }>;
}

export interface MigrationPlanResult {
  activeBlueprintVersionId: string | null;
  targetDraftVersionId: string;
  requiresAcknowledgement: boolean;
  destructiveActions: {
    droppedSchemas: string[];
    renamedSchemas: { old: string; new: string }[];
    droppedFields: Array<{ schema: string; field: string }>;
  };
  diff: {
    added: string[];
    modified: MigrationDiffComponent[];
    deleted: string[];
  };
}

export interface PublishResult {
  published?: { id: string; version: number; status: string };
  newDraft?: { id: string; version: number; status: string };
  syncStats?: { schemasCreated: number; pagesCreated: number };
  requiresApproval?: boolean;
  message?: string;
}

export interface PhasePushUnitResult {
  unitId: string;
  type: 'schema_compile' | 'business_object' | 'state_model' | 'state_flow_item' | 'page' | 'flow_item';
  artifactName: string;
  status: 'COMPLETE' | 'FAILED' | 'SKIPPED';
  runtimeId?: string;
  error?: string;
}

export interface PhasePushResult {
  success: boolean;
  runId: string | null;
  status?: string;
  schemasCreated: number;
  pagesCreated: number;
  workflowsCreated: number;
  seedTemplates: number;
  summary?: { unitsTotal: number; unitsComplete: number; unitsFailed: number };
  units?: PhasePushUnitResult[];
  message?: string;
}

export interface PhasePushLlmCall {
  id: string;
  callIndex: number;
  provider: string;
  model: string;
  purpose: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string | null;
  parsedOutput: any;
  success: boolean;
  durationMs: number | null;
  createdAt: string;
}

export interface PhasePushUnitDetail {
  id: string;
  unitType: string;
  artifactId: string;
  artifactName: string;
  status: string;
  runtimeId: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  llmCalls: PhasePushLlmCall[];
}

export interface PhasePushRunDetail {
  id: string;
  blueprintId: string;
  blueprintVersionId?: string | null;
  phaseId: string | null;
  applicationId: string | null;
  type?: string;
  status: string;
  triggeredBy: string | null;
  startedAt: string;
  completedAt: string | null;
  summary: { unitsTotal: number; unitsComplete: number; unitsFailed: number } | null;
  units: PhasePushUnitDetail[];
}

export interface SyncedAssetsResponse {
  schemas: Array<{ id: string; name: string; description: string; }>;
  pages: Array<{ id: string; title: string; slug: string; status: string; }>;
}

export interface DeploymentPlanResult {
  blueprintId: string;
  blueprintVersionId?: string;
  versionId?: string;
  phaseId?: string;
  status?: string;
  applicationId?: string;
  canActivate?: boolean;
  canBuild?: boolean;
  errors?: string[];
  counts: Record<string, number>;
  units: Array<{ unitType: string; artifactId: string; artifactName: string; artifactHash?: string }>;
}

// ─── Helper ──────────────────────────────────────────────────

function headers(token: string, json = false): Record<string, string> {
  const h: Record<string, string> = {
    'x-app-source': 'admin-app',
    'X-App-Source': 'admin-app',
    Authorization: `Bearer ${token}`,
  };
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Blueprint CRUD ──────────────────────────────────────────

export async function listBlueprints(token: string, filters?: { applicationId?: string; tenantId?: string }): Promise<BlueprintSummary[]> {
  const params = new URLSearchParams();
  if (filters?.applicationId) params.set('applicationId', filters.applicationId);
  if (filters?.tenantId) params.set('tenantId', filters.tenantId);
  const qs = params.toString() ? `?${params}` : '';
  const res = await fetch(`${API_BASE}/admin/blueprints${qs}`, { headers: headers(token) });
  return handleResponse(res);
}

export async function createBlueprint(
  token: string,
  data: { applicationId: string; tenantId?: string; name: string; description?: string }
): Promise<BlueprintSummary> {
  const res = await fetch(`${API_BASE}/admin/blueprints`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function generateBlueprint(
  token: string,
  data: { applicationId: string; tenantId?: string; prompt: string }
): Promise<BlueprintSummary> {
  const res = await fetch(`${API_BASE}/admin/blueprints/generate`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function getBlueprint(token: string, id: string): Promise<BlueprintSummary> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${id}`, { headers: headers(token) });
  return handleResponse(res);
}

export async function deleteBlueprint(token: string, id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  return handleResponse(res);
}

export async function deactivateBlueprint(token: string, id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${id}/deactivate`, {
    method: 'POST',
    headers: headers(token),
  });
  return handleResponse(res);
}

// ─── Cleanup ─────────────────────────────────────────────────

export async function getDetachedSchemas(token: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/admin/blueprints/cleanup/detached`, { headers: headers(token) });
  return handleResponse(res);
}

export async function purgeDetachedSchema(token: string, id: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/admin/blueprints/cleanup/detached/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  return handleResponse(res);
}

// ─── Versions ────────────────────────────────────────────────

export async function listVersions(token: string, blueprintId: string): Promise<BlueprintVersionSummary[]> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/versions`, { headers: headers(token) });
  return handleResponse(res);
}



export async function getActivationPlan(token: string, blueprintId: string, versionId: string): Promise<DeploymentPlanResult> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/versions/${versionId}/activation-plan`, {
    headers: headers(token),
  });
  return handleResponse(res);
}

export async function activateBlueprint(token: string, blueprintId: string, versionId: string, label?: string): Promise<{ success?: boolean; runId?: string; activated: { id: string, version: number, status: string }, newDraft: { id: string, version: number, status: string }, summary?: { unitsTotal: number; unitsComplete: number; unitsFailed: number } }> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/versions/${versionId}/activate`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify({ label }),
  });
  return handleResponse(res);
}

export async function pushPhaseToRuntime(token: string, blueprintId: string, phaseId: string): Promise<PhasePushResult> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/phases/${phaseId}/push`, {
    method: 'POST',
    headers: headers(token, true),
  });
  return handleResponse(res);
}

export async function getPhasePushPlan(token: string, blueprintId: string, phaseId: string): Promise<DeploymentPlanResult> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/phases/${phaseId}/push-plan`, {
    headers: headers(token),
  });
  return handleResponse(res);
}

export async function getMigrationPlan(token: string, blueprintId: string, versionId: string): Promise<MigrationPlanResult> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/versions/${versionId}/migration-plan`, { headers: headers(token) });
  return handleResponse(res);
}

// ─── Sections ────────────────────────────────────────────────

export async function getAllSections(token: string, blueprintId: string): Promise<SectionsResponse> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/sections`, { headers: headers(token) });
  return handleResponse(res);
}

export async function getSection(token: string, blueprintId: string, type: string, key: string): Promise<BlueprintSection> {
  const encodedKey = encodeURIComponent(key);
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/sections/${type}/${encodedKey}`, { headers: headers(token) });
  return handleResponse(res);
}

export async function putSection(token: string, blueprintId: string, type: string, key: string, data: any): Promise<BlueprintSection> {
  const encodedKey = encodeURIComponent(key);
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/sections/${type}/${encodedKey}`, {
    method: 'PUT',
    headers: headers(token, true),
    body: JSON.stringify({ data }),
  });
  return handleResponse(res);
}

export async function deleteSection(token: string, blueprintId: string, type: string, key: string): Promise<{ success: boolean }> {
  const encodedKey = encodeURIComponent(key);
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/sections/${type}/${encodedKey}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  return handleResponse(res);
}

// ─── Import / Export ─────────────────────────────────────────

export async function importBlueprint(token: string, blueprintId: string, project: any): Promise<ImportResult> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/import`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify({ project }),
  });
  return handleResponse(res);
}

export async function exportBlueprint(token: string, blueprintId: string, versionId?: string): Promise<ExportResult> {
  const qs = versionId ? `?versionId=${versionId}` : '';
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/export${qs}`, { headers: headers(token) });
  return handleResponse(res);
}

export async function getSyncedAssets(token: string, blueprintId: string): Promise<SyncedAssetsResponse> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/assets`, { headers: headers(token) });
  return handleResponse(res);
}
export async function generatePageDesign(token: string, blueprintId: string, pageId: string, editorType: 'block' | 'advanced', prompt: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/assets/pages/${pageId}/generate-design`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify({ editorType, prompt }),
  });
  return handleResponse(res);
}

export async function getPushHistory(token: string, blueprintId: string, phaseId: string): Promise<PhasePushRunDetail[]> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/phases/${phaseId}/push-history`, {
    headers: headers(token),
  });
  return handleResponse(res);
}

export async function getPushRun(token: string, blueprintId: string, runId: string): Promise<PhasePushRunDetail> {
  const res = await fetch(`${API_BASE}/admin/blueprints/${blueprintId}/push-runs/${runId}`, {
    headers: headers(token),
  });
  return handleResponse(res);
}

