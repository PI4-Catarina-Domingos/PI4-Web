import { useEffect, useState } from "react";
import { adminRequest } from "./adminUsers";

type EventRow = {
  id: string;
  actorUserId: string | null;
  entityType: string;
  entityId: string;
  operation: string;
  changedFields: string[];
  occurredAt: string;
  outcome: string;
};
type AuditPage = {
  data: EventRow[];
  page: { hasMore: boolean; nextCursor: string | null };
};

export default function AuditPage() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("-occurredAt");
  const [history, setHistory] = useState(["0"]);
  const [result, setResult] = useState<AuditPage>();
  const [error, fail] = useState("");
  const [refresh, reload] = useState(0);
  const cursor = history[history.length - 1];
  useEffect(() => {
    let current = true;
    setResult(undefined);
    fail("");
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams({ q: query.trim(), cursor, sort, limit: "20" });
      adminRequest<AuditPage>("/api/v1/admin/audit?" + params)
        .then(value => {
          if (!Array.isArray(value.data) || !value.page) throw new Error("Resposta da auditoria inválida.");
          if (current) setResult(value);
        })
        .catch(reason => { if (current) fail(reason instanceof Error ? reason.message : "Não foi possível carregar a auditoria."); });
    }, 250);
    return () => { current = false; window.clearTimeout(timeout); };
  }, [cursor, query, sort, refresh]);

  const next = result?.page.hasMore && result.page.nextCursor;
  return <div className="page admin-users-page">
    <div className="page-title">
      <div><p className="eyebrow">ADMINISTRAÇÃO</p><h1>Auditoria</h1>
        <p>Consulte as operações registadas e os campos alterados. Os valores dos campos ficam reservados.</p></div>
      <button className="admin-button secondary" type="button" onClick={() => reload(n => n + 1)}>Atualizar</button>
    </div>
    <section className="panel admin-users-panel">
      <div className="admin-user-filters">
        <label><span>Entidade ou operação</span>
          <input type="search" maxLength={200} value={query} onChange={event => {
            setQuery(event.target.value); setHistory(["0"]);
          }} />
        </label>
        <label><span>Ordenar</span>
          <select value={sort} onChange={event => { setSort(event.target.value); setHistory(["0"]); }}>
            <option value="-occurredAt">Mais recentes</option><option value="occurredAt">Mais antigas</option>
          </select>
        </label>
      </div>
      {error ? <p className="admin-state" role="alert">{error}</p> :
        !result ? <p className="admin-state" role="status">A carregar eventos…</p> :
        result.data.length === 0 ? <p className="admin-state" role="status">Sem eventos para esta pesquisa.</p> :
        <div className="table-wrap">
          <table>
            <thead><tr><th>Momento</th><th>Entidade</th><th>Operação</th><th>Resultado</th><th>Referências e campos</th></tr></thead>
            <tbody>{result.data.map(row => <tr key={row.id}>
              <td><time dateTime={row.occurredAt}>{new Date(row.occurredAt).toLocaleString("pt-PT")}</time></td>
              <td>{row.entityType}</td><td>{row.operation}</td><td>{row.outcome}</td>
              <td><details><summary>Ver detalhes</summary>
                <p>Autor · {row.actorUserId || "—"}</p><p>Entidade · {row.entityId}</p>
                <p>Campos · {row.changedFields.join(", ") || "—"}</p>
              </details></td>
            </tr>)}</tbody>
          </table>
        </div>}
      <nav className="list-pager" aria-label="Páginas da auditoria">
        <button className="btn btn-secondary" disabled={history.length < 2}
          onClick={() => setHistory(h => h.slice(0, -1))}>Anterior</button>
        <span role="status">Página {history.length}</span>
        <button className="btn btn-secondary" disabled={!next}
          onClick={() => { if (next) setHistory(h => [...h, next]); }}>Seguinte</button>
      </nav>
    </section>
  </div>;
}
