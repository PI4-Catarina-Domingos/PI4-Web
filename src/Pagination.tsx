import { useState } from "react";

// Keep page changes local. Search terms may identify a patient and must stay out of shared URLs.
export function usePagination<T>(rows: readonly T[], filter: string, size = 15) {
  const [position, setPosition] = useState({ filter, page: 1 });
  const pages = Math.ceil(rows.length / size);
  const page = position.filter === filter ? Math.min(position.page, pages || 1) : 1;
  if (position.filter !== filter || page !== position.page) setPosition({ filter, page });
  return {
    items: rows.slice((page - 1) * size, page * size),
    pagination: { page, pages, change: (page: number) => setPosition({ filter, page }) },
  };
}

export default function Pagination({ page, pages, change, label }: {
  page: number; pages: number; change: (page: number) => void; label: string;
}) {
  if (pages <= 1) return null;
  return <nav className="list-pager" aria-label={label}>
    <button className="btn btn-secondary" type="button" disabled={page <= 1} onClick={() => change(page - 1)}>Anterior</button>
    <span role="status">Página {page} de {pages}</span>
    <button className="btn btn-secondary" type="button" disabled={page >= pages} onClick={() => change(page + 1)}>Seguinte</button>
  </nav>;
}
