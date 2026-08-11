import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const API_ROOT = "http://localhost:11400/admin/auth";

export function useIdpProviders() {
  return useQuery({
    queryKey: ["auth_providers"],
    queryFn: async () => {
      const res = await fetch(`${API_ROOT}/providers`);
      if (!res.ok) throw new Error("Failed to fetch Identity Providers");
      return res.json();
    }
  });
}

export function useCreateIdpProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`${API_ROOT}/providers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to create Identity Provider");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth_providers"] });
    }
  });
}

export function useDeleteIdpProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_ROOT}/providers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete Identity Provider");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth_providers"] });
    }
  });
}

export function useAuthBranding() {
  return useQuery({
    queryKey: ["auth_branding"],
    queryFn: async () => {
      const res = await fetch(`${API_ROOT}/branding`);
      if (!res.ok) throw new Error("Failed to fetch Auth Branding");
      return res.json();
    }
  });
}

export function useUpdateAuthBranding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`${API_ROOT}/branding`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to update Auth Branding");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth_branding"] });
    }
  });
}

export function useSecurityPolicy() {
  return useQuery({
    queryKey: ["auth_security"],
    queryFn: async () => {
      const res = await fetch(`${API_ROOT}/security`);
      if (!res.ok) throw new Error("Failed to fetch Security Policy");
      return res.json();
    }
  });
}

export function useUpdateSecurityPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`${API_ROOT}/security`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to update Security Policy");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth_security"] });
    }
  });
}
