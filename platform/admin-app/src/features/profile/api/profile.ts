import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../app/providers/auth-provider';

export function useProfile() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await fetch('/api/auth/me', {
        headers: { 'x-app-source': 'admin-app',  Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to fetch profile');
      return data.data.user;
    },
    enabled: !!token
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { token, login } = useAuth();
  
  return useMutation({
    mutationFn: async (updates: { firstName?: string, lastName?: string, bio?: string }) => {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'x-app-source': 'admin-app', 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to update profile');
      return json.data.user;
    },
    onSuccess: (updatedUser) => {
      // Hot-reload the React Query cache
      queryClient.setQueryData(['me'], updatedUser);
      if (token) {
        // Hot-reload the AuthProvider context entirely so Sidebar/Headers update instantly!
        login(token, updatedUser);
      }
    }
  });
}
