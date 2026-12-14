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
      <div className="table-wrap"><table>
        <thead><tr><th>Nome</th><th>Identificador</th><th>Etapas</th><th>Estado</th><th></th></tr></thead>
        <tbody>{tipos.map(tipo => <tr key={tipo.id}>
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
      {!erro && tipos.length === 0 && <p>Ainda não há tipos de trabalho na base de dados.</p>}
    </div>
  </div>;
}
