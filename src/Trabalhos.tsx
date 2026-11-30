import { useEffect, useState } from "react";
import { api, type EstadoTrabalho, type TipoTrabalho, type Trabalho } from "./api";

const ESTADOS: { valor: EstadoTrabalho; nome: string; tom: string }[] = [
  { valor: "disponivel", nome: "Disponível", tom: "success" },
  { valor: "em_processamento", nome: "Em processamento", tom: "progress" },
  { valor: "em_pausa", nome: "Em pausa", tom: "paused" },
  { valor: "concluido", nome: "Concluído", tom: "neutral" },
  { valor: "entregue", nome: "Entregue", tom: "neutral" },
];
const infoEstado = (estado: EstadoTrabalho) => ESTADOS.find(e => e.valor === estado) ?? ESTADOS[0];

export default function Trabalhos() {
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([]);
  const [tipos, setTipos] = useState<TipoTrabalho[]>([]);
  const [estado, setEstado] = useState("");
  const [pesquisa, setPesquisa] = useState("");
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [aCriar, setACriar] = useState(false);
  const [idTipo, setIdTipo] = useState("");
  const [prazo, setPrazo] = useState("");
  const [prioridade, setPrioridade] = useState("normal");

  const carregar = async () => {
    setACarregar(true);
    try {
      setTrabalhos(await api.listarTrabalhos({ estado: estado || undefined, q: pesquisa.trim() || undefined }));
      setErro("");
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao carregar."); }
    finally { setACarregar(false); }
  };
  useEffect(() => { void carregar(); }, [estado]);
  useEffect(() => { api.listarTipos().then(t => setTipos(t.filter(x => x.ativo))).catch(() => {}); }, []);

  const criar = async () => {
    if (!idTipo) { setErro("Escolha o tipo de trabalho."); return; }
    try {
      const r = await api.criarTrabalho({ id_tipo_trabalho: Number(idTipo), prazo: prazo || undefined, prioridade });
      setAviso(`Trabalho ${r.codigo} criado.`);
      setErro(""); setACriar(false); setIdTipo(""); setPrazo(""); setPrioridade("normal");
      await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao criar."); }
  };

  const avancar = async (t: Trabalho) => {
    try { await api.avancar(t.id_trabalho); setAviso(`${t.codigo}: etapa concluída.`); await carregar(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Erro ao avançar."); }
  };

  const mudarEstado = async (t: Trabalho, novo: EstadoTrabalho) => {
    try { await api.mudarEstado(t.id_trabalho, novo); setAviso(`${t.codigo}: estado alterado para ${infoEstado(novo).nome}.`); await carregar(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Erro ao alterar o estado."); }
  };

  const eliminar = async (t: Trabalho) => {
    if (!window.confirm(`Eliminar o trabalho ${t.codigo}? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.eliminarTrabalho(t.id_trabalho);
      setAviso(`${t.codigo} foi eliminado.`);
      setErro("");
      await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao eliminar."); }
  };

  return <div className="page">
    <div className="page-title">
      <div>
        <p className="eyebrow">PRODUÇÃO / BASE DE DADOS</p>
        <h1>Trabalhos (BD)</h1>
        <p>Trabalhos reais gravados na base de dados através da api.</p>
      </div>
      {!aCriar && <button className="btn btn-primary" onClick={() => { setACriar(true); setAviso(""); }}><span>Criar trabalho</span></button>}
    </div>

    {aviso && <div className="inline-feedback"><span>{aviso}</span></div>}
    {erro && <div className="form-error-banner"><span>{erro}</span></div>}

    {aCriar && <section className="panel form-panel">
      <div className="form-grid">
        <label><span>Tipo de trabalho <em>Obrigatório</em></span>
          <select value={idTipo} onChange={e => setIdTipo(e.target.value)}>
            <option value="">Escolher…</option>
            {tipos.map(t => <option key={t.id_tipo_trabalho} value={t.id_tipo_trabalho}>{t.nome}</option>)}
          </select></label>
        <label><span>Prazo</span><input type="date" value={prazo} onChange={e => setPrazo(e.target.value)} /></label>
        <label><span>Prioridade</span>
          <select value={prioridade} onChange={e => setPrioridade(e.target.value)}>
            <option value="normal">Normal</option>
            <option value="urgente">Urgente</option>
          </select></label>
      </div>
      {tipos.length === 0 && <p>Não há tipos de trabalho ativos. Crie um primeiro em "Tipos de trabalho (BD)".</p>}
      <div className="form-actions">
        <button className="btn btn-secondary" onClick={() => setACriar(false)}><span>Cancelar</span></button>
        <button className="btn btn-primary" onClick={() => void criar()}><span>Criar</span></button>
      </div>
    </section>}

    <div className="panel table-panel">
      <div className="filters">
        <label className="filter-search">
          <input value={pesquisa} onChange={e => setPesquisa(e.target.value)} placeholder="Pesquisar código ou tipo…"
            onKeyDown={e => { if (e.key === "Enter") void carregar(); }} />
        </label>
        <button className="btn btn-secondary" onClick={() => void carregar()}><span>Pesquisar</span></button>
        <label className="filter-control"><span>Estado</span>
          <select value={estado} onChange={e => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map(s => <option key={s.valor} value={s.valor}>{s.nome}</option>)}
          </select></label>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Código / Tipo</th><th>Etapa atual</th><th>Progresso</th><th>Estado</th><th>Prazo</th><th>Prioridade</th><th></th></tr></thead>
        <tbody>{trabalhos.map(t => {
          const info = infoEstado(t.estado);
          const fechado = t.estado === "concluido" || t.estado === "entregue";
          return <tr key={t.id_trabalho}>
            <td><b>{t.tipo}</b><small className="mono">{t.codigo}</small></td>
            <td>{fechado ? "Fluxo concluído" : t.etapa_atual ?? "—"}</td>
            <td>{t.etapas_concluidas} / {t.total_etapas}</td>
            <td><span className={`badge badge-${info.tom}`}>{info.nome}</span></td>
            <td>{t.prazo ?? "—"}</td>
            <td>{t.prioridade}</td>
            <td style={{ display: "flex", gap: 8 }}>
              {!fechado && t.estado !== "em_pausa" && <button className="btn btn-primary" onClick={() => void avancar(t)}><span>Concluir etapa</span></button>}
              <select value={t.estado} aria-label="Mudar estado" onChange={e => void mudarEstado(t, e.target.value as EstadoTrabalho)}>
                {ESTADOS.map(s => <option key={s.valor} value={s.valor}>{s.nome}</option>)}
              </select>
              <button className="btn btn-danger" onClick={() => void eliminar(t)}><span>Eliminar</span></button>
            </td>
          </tr>;
        })}</tbody>
      </table></div>
      {aCarregar && <p>A carregar…</p>}
      {!aCarregar && !erro && trabalhos.length === 0 && <p>Sem trabalhos para mostrar.</p>}
    </div>
  </div>;
}
