import { useEffect, useMemo, useState } from "react";
import Pagination, { usePagination } from "./Pagination";
import { matchesSearch } from "./textSearch";
import { sortOrders, type OrderSort } from "./orderSort";
import { listOrders, type ApiOrderSummary } from "./ordersApi";

type StatusFilter = "all" | "Novo" | "Por aceitar" | "Aceite" | "Em processamento" | "Concluído";

const filters: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "Novo", label: "Novos" },
  { value: "Por aceitar", label: "Por aceitar" },
  { value: "Aceite", label: "Aceites" },
  { value: "Em processamento", label: "Em curso" },
  { value: "Concluído", label: "Concluídos" },
];

export function canonicalStatus(value: string): string {
  const status = value.trim().toLocaleLowerCase("pt-PT");
  if (status.startsWith("novo")) return "Novo";
  if (status.startsWith("por aceitar")) return "Por aceitar";
  if (status.startsWith("aceite")) return "Aceite";
  if (status.startsWith("em processamento")) return "Em processamento";
  if (status.startsWith("conclu")) return "Concluído";
  return value || "Estado não definido";
}

export function statusTone(value: string): string {
  switch (canonicalStatus(value)) {
    case "Novo": return "accent";
    case "Por aceitar": return "warning";
    case "Aceite": return "success";
    case "Em processamento": return "progress";
    case "Concluído": return "neutral";
    default: return "neutral";
  }
}

function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function OrderStatus({ value }: { value: string }) {
  return <span className={`badge badge-${statusTone(value)}`}>{canonicalStatus(value)}</span>;
}

function LoadingRows() {
  return <div className="orders-skeleton" aria-label="A carregar pedidos" role="status">
    {Array.from({ length: 5 }, (_, index) => <div className="orders-skeleton-row" key={index}><i /><i /><i /><i /></div>)}
  </div>;
}

export default function OrdersPage({ openOrder, create }: { openOrder: (id: string) => void; create: () => void }) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<OrderSort>("newest");
  const [orders, setOrders] = useState<ApiOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listOrders()
      .then((result) => { if (active) { setOrders(result); setHasLoaded(true); } })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os pedidos.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const matches = useMemo(() => {
    return orders.filter(order => matchesSearch(query, [order.id, order.clinicName, order.patient.name, order.doctor.name]));
  }, [query, orders]);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    result.set("all", matches.length);
    for (const order of matches) {
      const state = canonicalStatus(order.status);
      result.set(state, (result.get(state) || 0) + 1);
    }
    return result;
  }, [matches]);

  const visibleOrders = useMemo(() => {
    const filtered = activeFilter === "all"
      ? [...matches]
      : matches.filter((order) => canonicalStatus(order.status) === activeFilter);
    return sortOrders(filtered, sort);
  }, [matches, activeFilter, sort]);
  const { items, pagination } = usePagination(visibleOrders, JSON.stringify([query, activeFilter, sort]));

  const resetFilters = () => { setQuery(""); setActiveFilter("all"); };

  return <div className="page orders-page">
    <header className="page-title orders-page-heading">
      <div>
        <p className="eyebrow">GESTÃO DE PEDIDOS</p>
        <h1>Pedidos</h1>
        <p>Consulte, pesquise e acompanhe as encomendas registadas.</p>
      </div>
      <div className="orders-heading-actions">
        <button className="btn btn-secondary" type="button" onClick={() => setReload((value) => value + 1)} disabled={loading}>
          <span aria-hidden="true">↻</span> Atualizar
        </button>
        <button className="btn btn-primary" type="button" onClick={create}>
          <span aria-hidden="true">+</span> Nova encomenda
        </button>
      </div>
    </header>

    {hasLoaded && <section className="orders-summary" aria-label="Resumo dos pedidos">
      <button type="button" className={`orders-summary-card ${activeFilter === "all" ? "selected" : ""}`} onClick={() => setActiveFilter("all")}>
        <span className="orders-summary-label">Total de pedidos</span><strong>{matches.length}</strong><small>Na pesquisa atual</small>
      </button>
      <button type="button" className={`orders-summary-card ${activeFilter === "Por aceitar" ? "selected" : ""}`} onClick={() => setActiveFilter("Por aceitar")}>
        <span className="orders-summary-label">Por aceitar</span><strong>{counts.get("Por aceitar") || 0}</strong><small>A aguardar validação</small>
      </button>
      <button type="button" className={`orders-summary-card ${activeFilter === "Em processamento" ? "selected" : ""}`} onClick={() => setActiveFilter("Em processamento")}>
        <span className="orders-summary-label">Em curso</span><strong>{counts.get("Em processamento") || 0}</strong><small>Em produção</small>
      </button>
      <button type="button" className={`orders-summary-card ${activeFilter === "Concluído" ? "selected" : ""}`} onClick={() => setActiveFilter("Concluído")}>
        <span className="orders-summary-label">Concluídos</span><strong>{counts.get("Concluído") || 0}</strong><small>Pedidos finalizados</small>
      </button>
    </section>}

    <section className="orders-list-section" aria-labelledby="orders-list-title">
      <div className="orders-list-heading">
        <div><p className="eyebrow">REGISTOS</p><h2 id="orders-list-title">Lista de encomendas</h2></div>
        {hasLoaded && <span className="orders-results-count">{visibleOrders.length} {visibleOrders.length === 1 ? "resultado" : "resultados"}</span>}
      </div>

      <div className="orders-toolbar">
        <label className="orders-search">
          <span className="orders-search-icon" aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar por paciente, médico, clínica ou ID" aria-label="Pesquisar pedidos" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Limpar pesquisa">×</button>}
        </label>
        <label className="orders-sort"><span>Ordenar</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as OrderSort)} aria-label="Ordenar pedidos">
            <option value="newest">Mais recentes</option><option value="oldest">Mais antigos</option><option value="patient">Paciente A–Z</option>
          </select>
        </label>
      </div>

      <nav className="orders-filters" aria-label="Filtrar pedidos por estado">
        {filters.map((filter) => <button type="button" key={filter.value} className={activeFilter === filter.value ? "active" : ""} onClick={() => setActiveFilter(filter.value)} aria-pressed={activeFilter === filter.value}>
          {filter.label}<span>{counts.get(filter.value) || 0}</span>
        </button>)}
      </nav>

      {error && <div className="orders-feedback" role="alert">
        <span className="orders-feedback-icon" aria-hidden="true">!</span>
        <div><h3>{hasLoaded ? "Não foi possível atualizar os pedidos" : "Não foi possível carregar os pedidos"}</h3><p>{error}{hasLoaded && " Os últimos resultados continuam disponíveis."}</p></div>
        <button className="btn btn-secondary" type="button" onClick={() => setReload((value) => value + 1)}>Tentar novamente</button>
      </div>}
      {loading && hasLoaded && <p role="status">A atualizar pedidos…</p>}
      {!hasLoaded ? (loading ? <LoadingRows /> : null) : visibleOrders.length === 0 ? <div className="orders-empty">
        <span className="orders-empty-icon" aria-hidden="true">⌂</span>
        <h3>{query || activeFilter !== "all" ? "Nenhum pedido corresponde aos filtros" : "Ainda não existem pedidos"}</h3>
        <p>{query || activeFilter !== "all" ? "Altere a pesquisa ou o estado selecionado para ver outros resultados." : "Crie a primeira encomenda para iniciar o acompanhamento."}</p>
        {query || activeFilter !== "all" ? <button className="btn btn-secondary" type="button" onClick={resetFilters}>Limpar filtros</button> : <button className="btn btn-primary" type="button" onClick={create}>Criar primeira encomenda</button>}
      </div> : <div className="orders-table-wrap">
        <table className="orders-table">
          <thead><tr><th>Encomenda</th><th>Clínica e médico</th><th>Paciente</th><th>Trabalhos</th><th>Estado</th><th aria-label="Abrir detalhe" /></tr></thead>
          <tbody>{items.map((order) => <tr key={order.id} tabIndex={0} onClick={() => openOrder(order.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openOrder(order.id); } }} aria-label={`Abrir pedido ${order.id}`}>
            <td><span className="orders-id">{order.id.slice(0, 8).toUpperCase()}</span><small>{dateLabel(order.createdAt)}</small></td>
            <td><strong>{order.clinicName || "Sem clínica associada"}</strong><small>{order.doctor.name}</small></td>
            <td><strong>{order.patient.name}</strong></td>
            <td><span className="orders-work-count">{order.workCount}</span><small>{order.workCount === 1 ? "trabalho" : "trabalhos"}</small></td>
            <td><OrderStatus value={order.status} /></td>
            <td><span className="orders-row-arrow" aria-hidden="true">→</span></td>
          </tr>)}</tbody>
        </table>
        </div>}
      {hasLoaded && <Pagination {...pagination} label="Páginas de pedidos" />}
    </section>
  </div>;
}
