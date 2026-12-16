import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Address, NewAddress, ReversePlace } from '../orders/types';

export const ADDRESS_LIMIT = 10;

const ADDRESSES_KEY = ['addresses'];

export function useAddresses() {
  return useQuery({
    queryKey: ADDRESSES_KEY,
    queryFn: async () => (await api<{ addresses: Address[] }>('/addresses')).addresses,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewAddress) =>
      (await api<{ address: Address }>('/addresses', { method: 'POST', body: input })).address,
    onSuccess: (address) => {
      queryClient.setQueryData<Address[]>(ADDRESSES_KEY, (list) => (list ? [...list, address] : [address]));
      return queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<Address[]>(ADDRESSES_KEY, (list) => list?.filter((item) => item.id !== id));
      return queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
    },
  });
}

export function reversePlace(latitude: number, longitude: number): Promise<ReversePlace> {
  const query = new URLSearchParams({ lat: String(latitude), lon: String(longitude) });
  return api<ReversePlace>(`/geo/reverse?${query}`);
}
