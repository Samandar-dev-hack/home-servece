import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import type { Role, SessionUser } from './types';

const ME_KEY = ['me'];

export function useMe() {
  return useQuery<SessionUser | null>({
    queryKey: ME_KEY,
    retry: false,
    queryFn: async () => {
      try {
        const { user } = await api<{ user: SessionUser }>('/auth/me');
        return user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      api<{ user: SessionUser }>('/auth/login', { method: 'POST', body: input }),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export type CodeSent = { expiresIn: number; resendIn: number };

export type RegisterInput = {
  email: string;
  phone: string;
  password: string;
  fullName: string;
  role: Extract<Role, 'CUSTOMER' | 'MASTER'>;
};

export function useRegisterStart() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      api<CodeSent>('/auth/register/start', { method: 'POST', body: input }),
  });
}

export function useRegisterVerify() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; code: string }) =>
      api<{ user: SessionUser }>('/auth/register/verify', { method: 'POST', body: input }),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export function usePasswordStart() {
  return useMutation({
    mutationFn: (input: { email: string }) =>
      api<CodeSent>('/auth/password/start', { method: 'POST', body: input }),
  });
}

export function usePasswordReset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; code: string; password: string }) =>
      api<{ user: SessionUser }>('/auth/password/reset', { method: 'POST', body: input }),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.setQueryData(ME_KEY, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
    },
  });
}
