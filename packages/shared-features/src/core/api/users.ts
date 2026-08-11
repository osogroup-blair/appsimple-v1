import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';

export function useUsers(opts?: { tenantId?: string }) { const { token } = useAuth(); return useQuery({ queryKey: ['users', opts?.tenantId], queryFn: async () => { const params = opts?.tenantId ? `?tenantId=${opts.tenantId}` : ''; const r = await fetch(`/api/admin/data/User${params}`, { headers: { Authorization: `Bearer ${token}` } }); return r.ok ? r.json() : []; }, enabled: !!token }); }
export function useDeleteUser() { const qc = useQueryClient(); const { token } = useAuth(); return useMutation({ mutationFn: async (id: string) => { await fetch(`/api/admin/data/User/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }); }, onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }) }); }
export function useInviteUser() { return useMutation({ mutationFn: async (_args: any) => ({}) }); }
export function useAssignUserTenant() { return useMutation({ mutationFn: async (_args: any) => ({}) }); }