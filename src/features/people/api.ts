import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { createResource } from '@/lib/api/resource';
import { keys, useAppMutation } from '@/lib/query';
import type { AccountRole, AccountStatus, ResidentDetail, UserAccount } from '@/types/api';

export interface CreateUserBody {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: AccountRole;
  status: AccountStatus;
}
export type UpdateUserBody = Omit<CreateUserBody, 'password'> & { id: string };

export const usersApi = createResource<UserAccount, CreateUserBody, UpdateUserBody>('/users');
export const residentsApi = {
  list: async () => (await api.get<ResidentDetail[]>('/residents')).data,
  get: async (userId: string) => (await api.get<ResidentDetail>(`/residents/${userId}`)).data,
};

/** All user accounts in the society (admin only). */
export const useUsers = (enabled = true) => useQuery({ queryKey: keys.users.all, queryFn: () => usersApi.list(), enabled });

/** Accounts filtered by role, for pickers (residents to assign, staff to assign tickets to). */
export function useUsersByRole(roles: AccountRole[], enabled = true) {
  const q = useUsers(enabled);
  return { ...q, data: q.data?.filter((u) => roles.includes(u.role)) };
}

export const useResidents = () => useQuery({ queryKey: keys.residents.all, queryFn: residentsApi.list });
export const useResident = (id: string) => useQuery({ queryKey: keys.residents.detail(id), queryFn: () => residentsApi.get(id), enabled: !!id });

export function useUserMutations(onSaved?: () => void) {
  const invalidate = [keys.users.all, keys.residents.all, keys.units.all];
  const create = useAppMutation<UserAccount, CreateUserBody>({
    mutationFn: usersApi.create,
    success: (u) => `Account created for ${u.name}`,
    error: 'Could not create the account',
    errorFallback: 'Check the details. The email may already be in use.',
    invalidate,
    onSuccess: () => onSaved?.(),
  });
  const update = useAppMutation<UserAccount, UpdateUserBody>({
    mutationFn: (b) => usersApi.update(b.id, b),
    success: 'Account updated',
    error: 'Could not update the account',
    errorFallback: 'Check the details. The email may already be in use.',
    invalidate,
    onSuccess: () => onSaved?.(),
  });
  const remove = useAppMutation<void, string>({
    mutationFn: usersApi.remove,
    success: 'Account deleted',
    error: 'Could not delete the account',
    invalidate,
  });
  return { create, update, remove };
}

export const ROLE_OPTIONS: { value: AccountRole; label: string }[] = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'RESIDENT', label: 'Resident' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'BILLING_USER', label: 'Billing user' },
  { value: 'VIEWER', label: 'Viewer (read-only finance)' },
];
