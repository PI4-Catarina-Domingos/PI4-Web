export function normalizeSearch(value?: string | null): string {
  return (value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT").trim();
}

export function matchesSearch(query: string, values: readonly (string | null | undefined)[]): boolean {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const fields = values.map(normalizeSearch);
  return terms.every(term => fields.some(field => field.includes(term)));
}
