import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../app/providers/auth-provider";

const API_BASE = "/api";

export function useUsers(filters?: { tenantId?: string; applicationId?: string }) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["admin-users", filters?.tenantId, filters?.applicationId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.tenantId) params.append("tenantId", filters.tenantId);
      if (filters?.applicationId) params.append("applicationId", filters.applicationId);
      
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/admin/users${queryStr}`, {
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch users");
      const json = await res.json();
      return json.data;
    },
    enabled: !!token,
  });
}

// Fetch Roles Hook (To populate the dropdown)
export function useRoles() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/data/Role`, {
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch roles");
      const json = await res.json();
      return json.data;
    },
    enabled: !!token,
  });
}

// Update User Role Mutation
export function useUpdateUserRole() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, roleId }: { userId: string; roleId: string }) => {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ roleId }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to update role"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Update User Tenant Mutation
export function useAssignUserTenant() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, tenantId }: { userId: string; tenantId: string | null }) => {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/tenant`, {
        method: "PATCH",
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ tenantId }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to update tenant bounds"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Create User Mutation
export function useCreateUser() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password, roleId, tenantId }: { email: string; password: string; roleId: string; tenantId?: string }) => {
      const res = await fetch(`${API_BASE}/admin/users`, {
        method: "POST",
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email, password, roleId, tenantId }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to create user"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Invite User Mutation
export function useInviteUser() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, roleId, tenantId }: { email: string; roleId: string; tenantId?: string }) => {
      const res = await fetch(`${API_BASE}/admin/users/invite`, {
        method: "POST",
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email, roleId, tenantId }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to invite user"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Delete User Mutation
export function useDeleteUser() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
        method: "DELETE",
        headers: { 'x-app-source': 'admin-app',  "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete user"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Assign Application Role
export function useAssignAppRole() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, applicationId, roleId }: { userId: string; applicationId: string; roleId: string }) => {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/app-roles`, {
        method: "POST",
        headers: { 'x-app-source': 'admin-app', "X-App-Source": "admin-app", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ applicationId, roleId }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to assign application role"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

// Revoke Application Role
export function useRevokeAppRole() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, applicationId, roleId }: { userId: string; applicationId: string; roleId: string }) => {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/app-roles/${applicationId}/${roleId}`, {
        method: "DELETE",
        headers: { 'x-app-source': 'admin-app', "X-App-Source": "admin-app", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to revoke application role"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
  });
}

