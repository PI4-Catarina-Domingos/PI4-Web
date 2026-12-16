import { EligibilityPanel } from "./Operations";
import { useEffect, useState } from "react";
import { api, type TipoTrabalho, type Trabalho } from "./api";
import { listOrders, type ApiOrderSummary, type ApiOrderWork } from "./ordersApi";

export default function Trabalhos() {
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([]);
  const [tipos, setTipos] = useState<TipoTrabalho[]>([]);
  const [pedidos, setPedidos] = useState<ApiOrderSummary[]>([]);
  const [pedido, setPedido] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [etapas, setEtapas] = useState<Record<string, ApiOrderWork["stages"]>>({});
  const [pesquisa, setPesquisa] = useState("");
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [aCriar, setACriar] = useState(false);
  const [idTipo, setIdTipo] = useState("");
  const carregar = async () => {
    setACarregar(true);
    try {
      setTrabalhos(await api.listarTrabalhos(pesquisa));
      setErro("");
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao carregar."); }
    finally { setACarregar(false); }
  };
  useEffect(() => { void carregar(); }, []);
  const abrir = async () => {
    setAviso(""); setErro("");
    try {
      const [catalogo, encomendas] = await Promise.all([api.listarTipos(), listOrders()]);
      setTipos(catalogo.filter(x => x.active));
      setPedidos(encomendas.filter(x => ["Novo", "Por aceitar"].includes(x.status)));
      setACriar(true);
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao carregar."); }
  };

  const criar = async () => {
    if (!idTipo || !pedido || aGuardar) return;
    setAGuardar(true);
    try {
      const trabalho = await api.criarTrabalho(pedido, idTipo);
      setAviso(`Trabalho ${trabalho.typeName} criado.`);
      setErro(""); setACriar(false); setIdTipo(""); setPedido(""); setPesquisa("");
      setTrabalhos(await api.listarTrabalhos());
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao criar."); }
    finally { setAGuardar(false); }
  };

  const consultar = async (id: string) => {
    try {
      const rows = await api.etapas(id);
      setEtapas(current => ({ ...current, [id]: rows }));
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao carregar."); }
  };

  return <div className="page">
    <div className="page-title">
      <div>
        <p className="eyebrow">PRODUÇÃO</p>
        <h1>Trabalhos</h1>
        <p>As etapas correspondem à configuração em vigor na criação de cada trabalho.</p>
      </div>
      {!aCriar && <button className="btn btn-primary" onClick={() => void abrir()}><span>Criar trabalho</span></button>}
    </div>

    <EligibilityPanel />
    {aviso && <div className="inline-feedback"><span>{aviso}</span></div>}
    {erro && <div className="form-error-banner"><span>{erro}</span></div>}

    {aCriar && <section className="panel form-panel">
      <div className="form-grid">
        <label><span>Tipo de trabalho <em>Obrigatório</em></span>
          <select value={idTipo} onChange={e => setIdTipo(e.target.value)}>
            <option value="">Escolher…</option>
            {tipos.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></label>
        <label><span>Encomenda <em>Obrigatório</em></span>
          <select value={pedido} onChange={e => setPedido(e.target.value)}>
            <option value="">Escolher…</option>
            {pedidos.map(p => <option key={p.id} value={p.id}>{p.patient.name} · {p.id}</option>)}
          </select></label>
        {!pedidos.length && <p>Não há encomendas disponíveis para adicionar trabalhos.</p>}
      </div>
      {tipos.length === 0 && <p>Não há tipos de trabalho ativos. Crie um primeiro em "Tipos de trabalho".</p>}
      <div className="form-actions">
        <button className="btn btn-secondary" onClick={() => setACriar(false)}><span>Cancelar</span></button>
        <button className="btn btn-primary" disabled={!idTipo || !pedido || aGuardar} onClick={() => void criar()}><span>Criar</span></button>
      </div>
    </section>}

    <div className="panel table-panel">
      <div className="filters">
        <label className="filter-search">
          <input value={pesquisa} onChange={e => setPesquisa(e.target.value)} placeholder="Pesquisar trabalho, encomenda ou tipo…"
            onKeyDown={e => { if (e.key === "Enter") void carregar(); }} />
        </label>
        <button className="btn btn-secondary" onClick={() => void carregar()}><span>Pesquisar</span></button>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Tipo / Referência</th><th>Encomenda</th><th>Etapas</th></tr></thead>
        <tbody>{trabalhos.map(t => <tr key={t.id}>
          <td><b>{t.typeName}</b><small className="mono">{t.id}</small></td>
          <td>{t.orderId} · {t.position}</td>
          <td>{etapas[t.id]?.map(stage => <div key={stage.id}>{stage.position}. {stage.name}</div>)
            ?? <button className="btn btn-secondary" onClick={() => void consultar(t.id)}>Ver etapas ({t.stageCount})</button>}</td>
        </tr>)}</tbody>
      </table></div>
      {aCarregar && <p>A carregar…</p>}
      {!aCarregar && !erro && trabalhos.length === 0 && <p>Sem trabalhos para mostrar.</p>}
    </div>
  </div>;
}
