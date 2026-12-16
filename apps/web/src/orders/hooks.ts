import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiUpload } from '../api/client';
import type { CreateOrderInput, OrderDetail, OrderSummary } from './types';

export const ORDER_REFRESH_MS = 20_000;

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api<{ orders: OrderSummary[] }>('/orders')).orders,
  });
}

export function useOrder(id: number) {
  return useQuery({
    queryKey: ['orders', id],
    enabled: Number.isInteger(id) && id > 0,
    refetchInterval: ORDER_REFRESH_MS,
    retry: false,
    queryFn: async () => (await api<{ order: OrderDetail }>(`/orders/${id}`)).order,
  });
}

export type CreateOrderResult = { order: OrderDetail; photosFailed: boolean };

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ input, photos }: { input: CreateOrderInput; photos: File[] }) => {
      const { order } = await api<{ order: OrderDetail }>('/orders', { method: 'POST', body: input });
      let photosFailed = false;
      for (const photo of photos) {
        try {
          await apiUpload(`/orders/${order.id}/photos`, photo);
        } catch {
          photosFailed = true;
        }
      }
      return { order, photosFailed } satisfies CreateOrderResult;
    },
    onSuccess: async ({ order }, { input }) => {
      queryClient.removeQueries({ queryKey: ['orders', order.id] });
      await queryClient.invalidateQueries({ queryKey: ['orders'], exact: true });
      if (input.address?.save) {
        await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      }
    },
  });
}

export function useCancelOrder(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason: string) =>
      (await api<{ order: OrderDetail }>(`/orders/${id}/cancel`, { method: 'POST', body: { reason } })).order,
    onSuccess: (order) => {
      queryClient.setQueryData(['orders', id], order);
      return queryClient.invalidateQueries({ queryKey: ['orders'], exact: true });
    },
  });
}

export function useConfirmOrder(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await api<{ order: OrderDetail }>(`/orders/${id}/confirm`, { method: 'POST' })).order,
    onSuccess: (order) => {
      queryClient.setQueryData(['orders', id], order);
      return queryClient.invalidateQueries({ queryKey: ['orders'], exact: true });
    },
  });
}

function fallbackKey(): string {
  const random = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${Date.now().toString(36)}-${random()}-${random()}`;
}

export function newClientKey(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    return fallbackKey();
  }
  return fallbackKey();
}
