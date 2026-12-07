/** Registros por página en los listados */
export const PAGE_SIZE = 8;

/** Devuelve solo los elementos de la página indicada */
export function paginate<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}
