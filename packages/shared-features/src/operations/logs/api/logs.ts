import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from '../../../core/providers/auth-provider';

const API_BASE = "/api";

export type SystemLog = {
  id: string;
  severity: "INFO" | "WARN" | "ERROR" | "FATAL";
  source: string;
  message: string;
  metadata?: any;
  createdAt: string;
  userId?: string | null;
  user?: {
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  entity?: string;
  action?: string;
  entityId?: string;
};

export type LoggingRule = {
  id: string;
  sourceApp: string;
  routeGroup: string;
  method: string;
  pathPattern: string;
  entity: string;
  action: string;
  enabled: boolean;
};

export type SystemSetting = {
  id: string;
  key: string;
  value: string;
  description?: string;
};

export function useSystemLogs() {
  const { token } = useAuth();
  
  return useQuery({
    queryKey: ["admin-system-logs"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/telemetry`, {
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to fetch logs");
      const json = await res.json();
      return json.data as SystemLog[];
    },
    enabled: !!token,
    refetchInterval: 30000, // auto refresh every 30s
  });
}

export function useLoggingRules() {
  const { token } = useAuth();
  
  return useQuery({
    queryKey: ["admin-logging-rules"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/telemetry/rules`, {
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to fetch rules");
      const json = await res.json();
      return json.data as LoggingRule[];
    },
    enabled: !!token,
  });
}

export function useToggleRule() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const res = await fetch(`${API_BASE}/telemetry/rules/${id}`, {
        method: "PATCH",
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled }),
      });
      if (!res.ok) throw new Error("Failed to toggle rule");
      const json = await res.json();
      return json.data as LoggingRule;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-logging-rules"] }),
  });
}

export function useCreateRule() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Omit<LoggingRule, 'id' | 'enabled'>) => {
      const res = await fetch(`${API_BASE}/telemetry/rules`, {
        method: "POST",
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create rule");
      }
      const json = await res.json();
      return json.data as LoggingRule;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-logging-rules"] }),
  });
}

export function useDeleteRule() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE}/telemetry/rules/${id}`, {
        method: "DELETE",
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to delete rule");
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-logging-rules"] }),
  });
}

export function useSystemSettings() {
  const { token } = useAuth();
  
  return useQuery({
    queryKey: ["admin-system-settings"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/telemetry/settings`, {
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to fetch settings");
      const json = await res.json();
      return json.data as SystemSetting[];
    },
    enabled: !!token,
  });
}

export function useUpdateSetting() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const res = await fetch(`${API_BASE}/telemetry/settings/${key}`, {
        method: "PATCH",
        headers: { 'x-app-source': 'admin-app', 
          "X-App-Source": "admin-app",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ value }),
      });
      if (!res.ok) throw new Error("Failed to update setting");
      const json = await res.json();
      return json.data as SystemSetting;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-system-settings"] }),
  });
}
