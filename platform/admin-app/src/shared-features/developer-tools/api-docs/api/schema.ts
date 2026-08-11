import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/providers/auth-provider';

const API_BASE = '/api';

export type PrismaField = {
  name: string;
  kind: string;
  isList: boolean;
  isRequired: boolean;
  isUnique: boolean;
  isId: boolean;
  type: string;
};

export type PrismaModel = {
  name: string;
  fields: PrismaField[];
  metadata?: {
    apps: string[];
    isFoundation: boolean;
    tags: string[];
  };
};

export function useSchemaModels() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['admin-models-schema'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/data/schema`, {
        headers: { 'x-app-source': 'admin-app',  
          'X-App-Source': 'admin-app',
          Authorization: `Bearer ${token}` 
        }
      });
      
      if (!res.ok) throw new Error('Failed to fetch comprehensive DMMF schema');
      const json = await res.json();
      return json.data as PrismaModel[];
    },
    enabled: !!token,
  });
}
