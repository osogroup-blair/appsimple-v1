import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../app/providers/auth-provider";

interface Role {
  id: string;
  name: string;
  description?: string;
  permissions?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export function useRoles() {
  const { token } = useAuth();

  return useQuery<Role[]>({
    queryKey: ["rbac", "roles"],
    queryFn: async () => {
      const res = await fetch("/api/rbac/roles", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch roles");
      const data = await res.json();
      return data.data || data;
    },
    enabled: !!token,
  });
}
