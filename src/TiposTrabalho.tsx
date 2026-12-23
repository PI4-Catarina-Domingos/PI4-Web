import { useState } from "react";
import Pagination, { usePagination } from "./Pagination";
import type { TipoTrabalho } from "./api";

type Props<T extends Pick<TipoTrabalho, "id" | "active" | "name"> & { stages: {name: string}[] }> = {
  tipos: T[];
  erro: string;
  aviso: string;
  ocupado: boolean;
  novo: () => void;
  editar: (item: T) => void;
  alternarAtivo: (item: T) => void;
};

export default function TiposTrabalho<T extends Pick<TipoTrabalho, "id" | "active" | "name"> & { stages: {name: string}[] }>(
  { tipos, erro, aviso, ocupado, novo, editar, alternarAtivo }: Props<T>,
) {
  const [query, search] = useState("");
  const [active, filter] = useState("");
  const options = tipos.filter(tipo => (!active || active === String(tipo.active)) &&
    [tipo.id, tipo.name, ...tipo.stages.map(stage => stage.name)]
      .some(value => value.toLocaleLowerCase("pt-PT").includes(query.trim().toLocaleLowerCase("pt-PT"))));
  const { items, pagination } = usePagination(options, JSON.stringify([query, active]));
  return <div className="page">
    <div className="page-title">
      <div>
        <p className="eyebrow">CONFIGURAÇÃO / ADMIN</p>
        <h1>Tipos de trabalho</h1>
        <p>A configuração aplica-se aos novos trabalhos.</p>
      </div>
      <button className="btn btn-primary" disabled={ocupado} onClick={novo}><span>Novo tipo</span></button>
    </div>

    {aviso && <div className="inline-feedback"><span>{aviso}</span></div>}
    {erro && <div className="form-error-banner"><span>{erro}</span></div>}

    <div className="panel table-panel">
      <div className="filters">
        <label className="filter-search">
          <input type="search" aria-label="Pesquisar tipo de trabalho" placeholder="Pesquisar tipo, identificador ou etapa"
            value={query} onChange={event => search(event.target.value)} />
        </label>
        <label className="filter-control"><span>Estado</span>
          <select value={active} onChange={event => filter(event.target.value)}>
            <option value="">Todos</option><option value="true">Ativo</option><option value="false">Inativo</option>
          </select>
        </label>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Nome</th><th>Identificador</th><th>Etapas</th><th>Estado</th><th></th></tr></thead>
        <tbody>{items.map(tipo => <tr key={tipo.id}>
          <td><b>{tipo.name}</b></td>
          <td className="mono">{tipo.id}</td>
          <td>{tipo.stages.length ? tipo.stages.map(stage => stage.name).join(" → ") : "—"}</td>
          <td><span className={`badge badge-${tipo.active ? "success" : "neutral"}`}>{tipo.active ? "Ativo" : "Inativo"}</span></td>
          <td style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary" disabled={ocupado} onClick={() => void alternarAtivo(tipo)}><span>{tipo.active ? "Desativar" : "Ativar"}</span></button>
            <button className="btn btn-secondary" disabled={ocupado} onClick={() => editar(tipo)}><span>Editar</span></button>
          </td>
        </tr>)}</tbody>
      </table></div>
      <Pagination {...pagination} label="Tipos de trabalho" />
      {!erro && tipos.length > 0 && !options.length && <p role="status">Sem tipos de trabalho para estes filtros.</p>}
      {!erro && tipos.length === 0 && <p>Ainda não há tipos de trabalho na base de dados.</p>}
    </div>
  </div>;
}
