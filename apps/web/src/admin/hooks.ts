import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { MasterStatus } from '../auth/types';
import type { CategorySlug } from '../catalog/categories';

export type Overview = { customers: number; masters: number; pendingMasters: number };

export type AdminMaster = {
  userId: number;
  fullName: string;
  phone: string;
  status: MasterStatus;
  categories: CategorySlug[];
  districtIds: number[];
  about: string;
  documents: Array<{ id: number }>;
  appliedAt: string | null;
};

export type MasterDecision = 'approve' | 'reject';

const OVERVIEW_KEY = ['admin-overview'];
const MASTERS_KEY = ['admin-masters'];

export function useAdminOverview() {
  return useQuery({
    queryKey: OVERVIEW_KEY,
    retry: false,
    queryFn: () => api<Overview>('/admin/overview'),
  });
}

export function useAdminMasters(status: MasterStatus) {
  return useQuery({
    queryKey: [...MASTERS_KEY, status],
    queryFn: async () =>
      (await api<{ masters: AdminMaster[] }>(`/admin/masters?${new URLSearchParams({ status })}`)).masters,
  });
}

export function useDecideMaster() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, decision }: { userId: number; decision: MasterDecision }) =>
      (await api<{ master: AdminMaster }>(`/admin/masters/${userId}/${decision}`, { method: 'POST' })).master,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: MASTERS_KEY }),
        queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY }),
      ]),
  });
}

export function masterDocumentUrl(userId: number, documentId: number): string {
  return `/api/admin/masters/${userId}/documents/${documentId}`;
}
