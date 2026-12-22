import { EligibilityPanel, ExecutionSummary, useFeatures } from "./Operations";
import { executionsFor, type Execution } from "./operationsApi";
import Pagination, { usePagination } from "./Pagination";
import { useEffect, useState } from "react";
import { api, type TipoTrabalho, type Trabalho } from "./api";
import { listOrders, type ApiOrderSummary, type ApiOrderWork } from "./ordersApi";

function StageList({ work, monitor }: { work: Trabalho; monitor: boolean }) {
  const [detail, show] = useState<{ stages: ApiOrderWork["stages"]; executions: Execution[] }>();
  const [opened, open] = useState(false);
  const [failure, fail] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (!opened) return;
    let active = true;
    show(undefined); fail("");
    Promise.all([api.etapas(work.id), monitor ? executionsFor(work.id) : []])
      .then(([stages, executions]) => { if (active) show({ stages, executions }); })
      .catch(() => { if (active) fail("Não foi possível carregar as etapas."); });
    return () => { active = false; };
  }, [opened, work.id, monitor, revision]);
  return <>
    <button className="btn btn-secondary" aria-expanded={opened} onClick={() => open(!opened)}>
      {opened ? "Fechar" : monitor ? "Ver execução e tempos" : "Ver etapas (" + work.stageCount + ")"}
    </button>
    {opened && <>
      <button className="text-btn" onClick={() => refresh(value => value + 1)}>Atualizar</button>
      {failure ? <p role="alert">{failure}</p> : !detail ? <p role="status">A carregar…</p> :
        monitor ? <ExecutionSummary {...detail} /> :
          detail.stages?.map(stage => <div key={stage.id}>{stage.position}. {stage.name}</div>)}
    </>}
  </>;
}

export default function Trabalhos({ openOrder }: { openOrder: (id: string) => void }) {
  const { features, error: featureError } = useFeatures();
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([]);
  const [tipos, setTipos] = useState<TipoTrabalho[]>([]);
  const [pedidos, setPedidos] = useState<ApiOrderSummary[]>([]);
  const [pedido, setPedido] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [estados, setEstados] = useState<Map<string, string>>(new Map());
  const [estado, filtrar] = useState("");
  const [revision, refresh] = useState(0);
  const [pesquisa, setPesquisa] = useState("");
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [aCriar, setACriar] = useState(false);
  const [idTipo, setIdTipo] = useState("");
  useEffect(() => {
    let current = true;
    setACarregar(true);
    setTrabalhos([]);
    setErro("");
    Promise.all([api.listarTrabalhos(), listOrders()])
      .then(([rows, orders]) => {
        if (!current) return;
        setTrabalhos(rows);
        setEstados(new Map(orders.map(order => [order.id, order.status])));
      })
      .catch(() => { if (current) setErro("Não foi possível carregar a produção."); })
      .finally(() => { if (current) setACarregar(false); });
    return () => { current = false; };
  }, [revision]);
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
      filtrar(""); refresh(value => value + 1);
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao criar."); }
    finally { setAGuardar(false); }
  };

  const termo = pesquisa.trim().toLowerCase();
  const visiveis = trabalhos.filter(t => (!estado || estados.get(t.orderId) === estado) &&
    [t.typeName, t.id, t.orderId].some(text => text.toLowerCase().includes(termo)));
  const { items, pagination } = usePagination(visiveis, JSON.stringify([pesquisa, estado]));

  return <div className="page">
    <div className="page-title">
      <div>
        <p className="eyebrow">PRODUÇÃO</p>
        <h1>Trabalhos</h1>
        <p>Acompanhe o estado da encomenda e as etapas registadas para cada trabalho.</p>
      </div>
      {!aCriar && <button className="btn btn-primary" onClick={() => void abrir()}><span>Criar trabalho</span></button>}
    </div>

    {featureError && <p role="alert">{featureError}</p>}
    {features?.workflow && <EligibilityPanel />}
    {aviso && <div className="inline-feedback" role="status"><span>{aviso}</span></div>}
    {erro && <div className="form-error-banner" role="alert"><span>{erro}</span></div>}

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
          <input value={pesquisa} type="search" aria-label="Pesquisar trabalhos" onChange={e => setPesquisa(e.target.value)}
            placeholder="Pesquisar trabalho, encomenda ou tipo…" />
        </label>
        <label className="filter-control"><span>Estado da encomenda</span>
          <select value={estado} onChange={e => filtrar(e.target.value)}>
            <option value="">Todos</option>
            {["Novo", "Por aceitar", "Aceite", "Em processamento", "Concluído"].map(value =>
              <option key={value}>{value}</option>)}
          </select>
        </label>
        <button className="btn btn-secondary" disabled={aCarregar} onClick={() => refresh(value => value + 1)}>Atualizar</button>
      </div>
      {!aCarregar && <div className="table-wrap"><table>
        <thead><tr><th>Tipo / Referência</th><th>Encomenda</th><th>Etapas</th></tr></thead>
        <tbody>{items.map(t => <tr key={t.id}>
          <td><b>{t.typeName}</b><small className="mono">{t.id}</small></td>
          <td><button className="text-btn" onClick={() => openOrder(t.orderId)}>{t.orderId} · {t.position}</button>
            <p>{estados.get(t.orderId) ?? "Estado indisponível"}</p></td>
          <td><StageList work={t} monitor={!!features?.workflow &&
            ["Aceite", "Em processamento", "Concluído"].includes(estados.get(t.orderId) ?? "")}/></td>
        </tr>)}</tbody>
      </table></div>}
      {!aCarregar && <Pagination {...pagination} label="Trabalhos" />}
      {aCarregar && <p role="status">A carregar…</p>}
      {!aCarregar && !erro && !visiveis.length && <p>Sem trabalhos para mostrar.</p>}
    </div>
  </div>;
}
