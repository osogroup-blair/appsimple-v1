import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from '../../core/providers/auth-provider';
import { APP_ID } from '../../config/env';

const API_BASE = "/api";

// Fetch List of Database Models
export function useDataModels() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["admin-data-models"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/data/models`, {
        headers: { 'x-app-source': APP_ID, Authorization: `Bearer ${token}` },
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
  return useQuery({
    queryKey: ["admin-model-data", modelName],
    queryFn: async () => {
      if (!modelName) return [];
      const res = await fetch(`${API_BASE}/admin/data/${modelName}`, {
        headers: { 'x-app-source': 'simple-app', Authorization: `Bearer ${token}` },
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, any>) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}`, {
        method: "POST",
        headers: { 'x-app-source': APP_ID, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, any> }) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}/${id}`, {
        method: "PATCH",
        headers: { 'x-app-source': 'simple-app', "Content-Type": "application/json", Authorization: `Bearer ${token}` },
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE}/admin/data/${modelName}/${id}`, {
        method: "DELETE",
        headers: { 'x-app-source': APP_ID, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete record"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] }); },
  });
}

