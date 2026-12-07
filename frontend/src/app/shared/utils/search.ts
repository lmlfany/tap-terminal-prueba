/** Quita acentos y pasa a minúsculas para comparar textos. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Indica si alguno de los valores contiene el término buscado. Sin término, todo coincide. */
export function matchesSearch(term: string, ...values: (string | null | undefined)[]): boolean {
  const needle = normalize(term);
  if (!needle) return true;
  return values.some((value) => value != null && normalize(value).includes(needle));
}
