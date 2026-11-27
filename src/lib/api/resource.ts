import { api } from './client';

/**
 * Typed CRUD client for a REST collection (`GET/POST /path`, `GET/PUT/DELETE /path/{id}`).
 * Adding a new admin-managed entity is one line: `export const thingsApi = createResource<Thing>('/things')`.
 */
export function createResource<T, TCreate = Partial<T>, TUpdate = TCreate>(path: string) {
  return {
    list: async (params?: Record<string, unknown>) => (await api.get<T[]>(path, { params })).data,
    get: async (id: string) => (await api.get<T>(`${path}/${encodeURIComponent(id)}`)).data,
    create: async (body: TCreate) => (await api.post<T>(path, body)).data,
    update: async (id: string, body: TUpdate) => (await api.put<T>(`${path}/${encodeURIComponent(id)}`, body)).data,
    remove: async (id: string) => {
      await api.delete(`${path}/${encodeURIComponent(id)}`);
    },
  };
}

/** Drop undefined/empty-string values so optional filters are not sent as `?x=`. */
export function cleanParams<T extends Record<string, unknown>>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Partial<T>;
}
