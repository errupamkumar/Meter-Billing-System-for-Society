import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { createResource } from '@/lib/api/resource';
import { keys, useAppMutation } from '@/lib/query';
import type { Building, BuildingLookup, Company, Complex, RelationshipType, Unit, UnitLookup } from '@/types/api';

// ---------------------------------------------------------------- clients
export const companiesApi = createResource<Company, Omit<Company, 'id'> & { id?: string }>('/companies');
export const complexesApi = createResource<Complex, Omit<Complex, 'id'>, Complex>('/housing-complexes');
export const buildingsApi = createResource<Building, Omit<Building, 'id' | 'housingComplexName'>, Omit<Building, 'housingComplexName'>>('/buildings');
export const unitsApi = {
  ...createResource<Unit, { number: string; buildingId: string; areaSqFt: string }, { id: string; number: string; buildingId: string; areaSqFt: string }>('/units'),
  addResident: async (p: { unitId: string; userId: string; relationshipType: RelationshipType }) => {
    await api.post(`/units/${p.unitId}/residents/${p.userId}`, null, { params: { relationshipType: p.relationshipType } });
  },
  removeResident: async (p: { unitId: string; userId: string }) => {
    await api.delete(`/units/${p.unitId}/residents/${p.userId}`);
  },
};

export const lookupApi = {
  complexes: async () => (await api.get<Complex[]>('/lookup/complexes')).data,
  buildings: async () => (await api.get<BuildingLookup[]>('/lookup/buildings')).data,
  buildingsInComplex: async (complexId: string) => (await api.get<BuildingLookup[]>(`/lookup/complexes/${complexId}/buildings`)).data,
  units: async () => (await api.get<UnitLookup[]>('/lookup/units')).data,
  unitsInBuilding: async (buildingId: string) => (await api.get<UnitLookup[]>(`/lookup/buildings/${buildingId}/units`)).data,
};

// ---------------------------------------------------------------- queries
export const useCompanies = () => useQuery({ queryKey: keys.companies.all, queryFn: () => companiesApi.list() });
export const useComplexes = () => useQuery({ queryKey: keys.complexes.all, queryFn: () => complexesApi.list() });
export const useBuildings = () => useQuery({ queryKey: keys.buildings.all, queryFn: () => buildingsApi.list() });
export const useUnits = () => useQuery({ queryKey: keys.units.all, queryFn: () => unitsApi.list() });

/**
 * Residents as listed on units ("Name · A-101"). Staff cannot read /users or /residents (admin-only),
 * but they can read units, so staff pickers that target a resident are built from this.
 */
export function useResidentsFromUnits(enabled = true) {
  const q = useQuery({ queryKey: keys.units.all, queryFn: () => unitsApi.list(), enabled });
  const seen = new Map<string, string>();
  for (const unit of q.data ?? []) {
    for (const r of unit.residents ?? []) {
      if (!seen.has(r.userId)) seen.set(r.userId, `${r.name ?? 'Resident'} · ${unit.number}`);
    }
  }
  const data = [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  return { isLoading: q.isLoading, isError: q.isError, data };
}

export const useComplexLookup = () => useQuery({ queryKey: keys.complexes.lookup, queryFn: lookupApi.complexes, staleTime: 5 * 60_000 });
export const useBuildingLookup = () => useQuery({ queryKey: keys.buildings.lookup, queryFn: lookupApi.buildings, staleTime: 5 * 60_000 });
export const useUnitLookup = () => useQuery({ queryKey: keys.units.lookup, queryFn: lookupApi.units, staleTime: 60_000 });
export const useBuildingsInComplex = (complexId?: string) =>
  useQuery({ queryKey: keys.buildings.inComplex(complexId), queryFn: () => lookupApi.buildingsInComplex(complexId!), enabled: !!complexId });
export const useUnitsInBuilding = (buildingId?: string) =>
  useQuery({ queryKey: keys.units.inBuilding(buildingId), queryFn: () => lookupApi.unitsInBuilding(buildingId!), enabled: !!buildingId });

// ---------------------------------------------------------------- mutations
const propertyKeys = [keys.companies.all, keys.complexes.all, keys.complexes.lookup, keys.buildings.all, keys.buildings.lookup, keys.units.all, keys.units.lookup];

/** Create/update/delete for one entity, with consistent toasts and cache refresh. */
export function useEntityMutations<T, C, U>(
  client: { create: (b: C) => Promise<T>; update: (id: string, b: U) => Promise<T>; remove: (id: string) => Promise<void> },
  noun: string,
  onSaved?: () => void,
) {
  const create = useAppMutation<T, C>({
    mutationFn: client.create,
    success: `${noun} created`,
    error: `Could not create the ${noun.toLowerCase()}`,
    invalidate: propertyKeys,
    onSuccess: () => onSaved?.(),
  });
  const update = useAppMutation<T, { id: string; body: U }>({
    mutationFn: ({ id, body }) => client.update(id, body),
    success: `${noun} updated`,
    error: `Could not update the ${noun.toLowerCase()}`,
    invalidate: propertyKeys,
    onSuccess: () => onSaved?.(),
  });
  const remove = useAppMutation<void, string>({
    mutationFn: client.remove,
    success: `${noun} deleted`,
    error: `Could not delete the ${noun.toLowerCase()}`,
    invalidate: propertyKeys,
  });
  return { create, update, remove };
}

export const BUILDING_TYPES = ['Flats', 'Bungalow', 'Duplex', 'Villa', 'Commercial', 'Other'] as const;
export const RELATIONSHIPS: { value: RelationshipType; label: string }[] = [
  { value: 'OWNER', label: 'Owner' },
  { value: 'TENANT', label: 'Tenant' },
  { value: 'FAMILY_MEMBER', label: 'Family member' },
  { value: 'RESIDENT', label: 'Resident' },
];
