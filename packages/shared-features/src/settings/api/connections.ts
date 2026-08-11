import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from '../../core/providers/auth-provider';

export type DataSourceConnection = {
  id: string;
  name: string;
  engine: string;
  connectionUrl: string;
  isActive: boolean;
  applicationId?: string;
  application?: { name: string; id: string };
  createdAt: string;
};

export function useConnections() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["admin-connections"],
    queryFn: async () => {
      const res = await fetch("/api/admin/connections", {
        headers: { "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch connections");
      const json = await res.json();
      return json.data as DataSourceConnection[];
    },
    enabled: !!token,
  });
}

export function useCreateConnection() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<DataSourceConnection>) => {
      const res = await fetch("/api/admin/connections", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create connection");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-connections"] });
    },
  });
}

export function useUpdateConnection() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<DataSourceConnection> }) => {
      const res = await fetch(`/api/admin/connections/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update connection");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-connections"] });
    },
  });
}

export function useDeleteConnection() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/connections/${id}`, {
        method: "DELETE",
        headers: { "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete connection");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-connections"] });
    },
  });
}

export function useTestConnection() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: async (connectionUrl: string) => {
      const res = await fetch("/api/admin/connections/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ connectionUrl }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Database ping failed.");
      }
      return res.json();
    }
  });
}
