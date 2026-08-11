import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from '../../core/providers/auth-provider';
import { useAppIdentity } from '../../core/contexts/spoke-provider';

const API_BASE = "/api";

// Fetch List of Database Models
export function useDataModels() {
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  return useQuery({
    queryKey: ["admin-data-models", appId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/data/models`, {
        headers: { 'x-app-source': appId,  "X-App-Source": appId, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch models");
      const json = await res.json();
      return json.data;
    },
    enabled: !!token,
  });
}

// Fetch Generic Data for a specific model
export function useModelData(modelName: string) {
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  return useQuery({
    queryKey: ["admin-model-data", modelName, appId],
    queryFn: async () => {
      if (!modelName) return [];
      const res = await fetch(`${API_BASE}/admin/data/${modelName}`, {
        headers: { 'x-app-source': appId,  "X-App-Source": appId, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch data for ${modelName}`);
      const json = await res.json();
      return json.data;
    },
    enabled: !!token && !!modelName,
  });
}

// Create a new record in a model
export function useCreateRecord(modelName: string) {
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, any>) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}`, {
        method: "POST",
        headers: { 'x-app-source': appId,  "X-App-Source": appId, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to create record"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] }); },
  });
}

// Update an existing record
export function useUpdateRecord(modelName: string) {
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, any> }) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}/${id}`, {
        method: "PATCH",
        headers: { 'x-app-source': appId,  "X-App-Source": appId, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to update record"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] }); },
  });
}

// Delete a record
export function useDeleteRecord(modelName: string) {
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}/${id}`, {
        method: "DELETE",
        headers: { 'x-app-source': appId,  "X-App-Source": appId, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete record"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] }); },
  });
}


// Deploy schema (Dynamic Data Models)
export function useDeploySchema() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { draftModels: any[] }) => {
      const res = await fetch(`${API_BASE}/admin/data/schema/deploy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to deploy schema");
      }
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-data-models"] });
    },
  });
}
