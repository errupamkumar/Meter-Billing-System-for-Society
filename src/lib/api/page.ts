/**
 * Spring Data page, as serialized by the backend. `normalizePage` also accepts the newer
 * `{ content, page: { ... } }` shape (Spring Data VIA_DTO mode) so the UI survives a future switch.
 */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

interface PageViaDto<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export function normalizePage<T>(data: Page<T> | PageViaDto<T> | T[] | null | undefined): Page<T> {
  if (!data) return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 0 };
  if (Array.isArray(data)) {
    return { content: data, totalElements: data.length, totalPages: data.length ? 1 : 0, number: 0, size: data.length };
  }
  if ('page' in data && data.page) {
    return { content: data.content ?? [], ...data.page };
  }
  const p = data as Page<T>;
  return {
    content: p.content ?? [],
    totalElements: p.totalElements ?? 0,
    totalPages: p.totalPages ?? 0,
    number: p.number ?? 0,
    size: p.size ?? 0,
  };
}

export interface PageRequest {
  page: number;
  size: number;
  sort?: string;
}
