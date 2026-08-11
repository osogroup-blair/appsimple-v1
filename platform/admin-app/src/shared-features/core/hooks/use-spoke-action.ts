import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';

export function useExecuteSpokeAction(pageId?: string) {
  const { token } = useAuth();

  return useMutation({
    mutationFn: async ({ actionName, payload }: { actionName: string; payload: any }) => {
      // If we don't have a pageId context, we fallback to a global action route
      const url = pageId 
        ? `/api/public/spoke/pages/${pageId}/actions/${actionName}`
        : `/api/public/spoke/actions/${actionName}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ payload }),
      });
      
      if (!res.ok) {
        let err;
        try {
          err = await res.json();
        } catch (e) {
          throw new Error('Action execution failed');
        }
        throw new Error(err.error || 'Action execution failed');
      }
      
      return res.json();
    }
  });
}
