import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { keys } from '@/lib/query';
import type { AdminDashboardStats, ResidentDashboard, StaffDashboardStats } from '@/types/api';

export const dashboardApi = {
  admin: async () => (await api.get<AdminDashboardStats>('/admin/dashboard/stats')).data,
  staff: async () => (await api.get<StaffDashboardStats>('/staff/dashboard/stats')).data,
  resident: async () => (await api.get<ResidentDashboard>('/user/dashboard')).data,
};

export const useAdminStats = () => useQuery({ queryKey: keys.dashboard.admin, queryFn: dashboardApi.admin });
export const useStaffStats = () => useQuery({ queryKey: keys.dashboard.staff, queryFn: dashboardApi.staff });
export const useResidentDashboard = () => useQuery({ queryKey: keys.dashboard.resident, queryFn: dashboardApi.resident });
