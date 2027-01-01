import { Drawer, Reference } from "./Clinical"
import {
  EligibilityPanel,
  EventHistory,
  ExecutionSummary,
  useFeatures,
} from "./Operations"
import {
  eventsFor,
  type WorkEvent,
  executionsFor,
  type Execution,
} from "./operationsApi"
import Pagination, { usePagination } from "./Pagination"
import { filterWorks } from "./workSearch"
import { matchesSearch } from "./textSearch"
import WorkStagePreview from "./WorkStagePreview"
import { useEffect, useState } from "react"
import { api, type TipoTrabalho, type Trabalho } from "./api"
import {
  listOrders,
  type ApiOrderSummary,
  type ApiOrderWork,
} from "./ordersApi"
function StageList({ work, monitor }: { work: Trabalho; monitor: boolean }) {
  const [stages, setStages] = useState<ApiOrderWork["stages"]>()
  const [events, setEvents] = useState<WorkEvent[]>()
  const [executions, setExecutions] = useState<Execution[]>()
  const [opened, open] = useState(false)
  const [failure, fail] = useState("")
  const [loading, setLoading] = useState(false)
  const [revision, refresh] = useState(0)
  useEffect(() => {
    if (!opened) return
    let active = true
    setLoading(true)
    fail("")
    Promise.allSettled([
      api.etapas(work.id),
      monitor ? executionsFor(work.id) : Promise.resolve([] as Execution[]),
      monitor ? eventsFor(work.id) : Promise.resolve([] as WorkEvent[]),
    ])
      .then(([stageResult, executionResult, historyResult]) => {
        if (!active) return
        if (stageResult.status === "fulfilled") setStages(stageResult.value)
        if (executionResult.status === "fulfilled")
          setExecutions(executionResult.value)
        if (historyResult.status === "fulfilled") setEvents(historyResult.value)
        if (
          historyResult.status === "rejected" ||
          stageResult.status === "rejected" ||
          executionResult.status === "rejected"
        ) {
          fail("Não foi possível atualizar todos os dados das etapas.")
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [opened, work.id, monitor, revision])
  return (
    <>
      <button
        className="btn btn-secondary"
        aria-expanded={opened}
        onClick={() => open(!opened)}
      >
        {opened
          ? "Fechar"
          : monitor
            ? "Ver execução e tempos"
            : "Ver etapas (" + work.stageCount + ")"}
      </button>
      {opened && (
        <Drawer title={work.typeName} close={() => open(false)}>
          <Reference id={work.id} />
          <button
            className="text-btn"
            disabled={loading}
            onClick={() => refresh((value) => value + 1)}
          >
            {failure ? "Tentar novamente" : "Atualizar"}
          </button>
          {loading && <p role="status">A carregar…</p>}
          {failure && <p role="alert">{failure}</p>}
          {monitor && executions && stages ? (
            <ExecutionSummary stages={stages} executions={executions} />
          ) : (
            <ol className="os-timeline">
              {stages?.map((stage) => (
                <li key={stage.id}>
                  {stage.position}. {stage.name}
                </li>
              ))}
            </ol>
          )}
          {monitor && events && <EventHistory events={events} />}
        </Drawer>
      )}
    </>
  )
}
export default function Trabalhos({
  openOrder,
}: {
  openOrder: (id: string) => void
}) {
  const { features, error: featureError } = useFeatures()
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([])
  const [tipos, setTipos] = useState<TipoTrabalho[]>([])
  const [pedidos, setPedidos] = useState<ApiOrderSummary[]>([])
  const [pedido, setPedido] = useState("")
  const [pesquisaPedido, setPesquisaPedido] = useState("")
  const [aGuardar, setAGuardar] = useState(false)
  const [pedidosPorId, setPedidosPorId] =
    useState<Map<string, ApiOrderSummary>>(new Map())
  const [estado, filtrar] = useState("")
  const [revision, refresh] = useState(0)
  const [pesquisa, setPesquisa] = useState("")
  const [aCarregar, setACarregar] = useState(true)
  const [temTrabalhos, setTemTrabalhos] = useState(false)
  const [erro, setErro] = useState("")
  const [erroPedidos, setErroPedidos] = useState("")
  const [aviso, setAviso] = useState<{
    nome: string
    id: string
    pedidoId: string
  } | null>(null)
  const [aCriar, setACriar] = useState(false)
  const [aPreparar, setAPreparar] = useState(false)
  const [idTipo, setIdTipo] = useState("")
  useEffect(() => {
    let current = true
    setACarregar(true)
    setErro("")
    setErroPedidos("")
    Promise.allSettled([api.listarTrabalhos(), listOrders()])
      .then(([works, orders]) => {
        if (!current) return
        if (works.status === "fulfilled") {
          setTrabalhos(works.value)
          setTemTrabalhos(true)
        } else setErro("Não foi possível carregar os trabalhos.")
        if (orders.status === "fulfilled") {
          setPedidosPorId(
            new Map(orders.value.map((order) => [order.id, order])),
          )
        } else
          setErroPedidos(
            "Não foi possível atualizar os estados dos pedidos. Os trabalhos disponíveis continuam visíveis.",
          )
      })
      .finally(() => {
        if (current) setACarregar(false)
      })
    return () => {
      current = false
    }
  }, [revision])
  const abrir = async () => {
    if (aPreparar) return
    setAPreparar(true)
    setAviso(null)
    setErro("")
    try {
      const [catalogo, encomendas] = await Promise.all([
        api.listarTipos(),
        listOrders(),
      ])
      setTipos(catalogo.filter((x) => x.active))
      setPedidos(
        encomendas.filter((x) => ["Novo", "Por aceitar"].includes(x.status)),
      )
      setACriar(true)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar.")
    } finally {
      setAPreparar(false)
    }
  }
  const criar = async () => {
    if (!idTipo || !pedido || aGuardar) return
    setAGuardar(true)
    try {
      const trabalho = await api.criarTrabalho(pedido, idTipo)
      setAviso({ nome: trabalho.typeName, id: trabalho.id, pedidoId: pedido })
      setErro("")
      setACriar(false)
      setIdTipo("")
      setPedido("")
      setPesquisaPedido("")
      setPesquisa("")
      filtrar("")
      refresh((value) => value + 1)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao criar.")
    } finally {
      setAGuardar(false)
    }
  }
  const tipoSelecionado = tipos.find((tipo) => tipo.id === idTipo)
  const pedidosFiltrados = pedidos.filter((p) =>
    matchesSearch(pesquisaPedido, [
      p.id,
      p.patient.name,
      p.clinicName,
      p.doctor.name,
    ]),
  )
  const visiveis = filterWorks(trabalhos, pedidosPorId, pesquisa, estado)
  const { items, pagination } = usePagination(
    visiveis,
    JSON.stringify([pesquisa, estado]),
  )
  return (
    <div className="page">
      <div className="page-title">
        <div>
          <p className="eyebrow">PRODUÇÃO</p>
          <h1>Trabalhos</h1>
          <p>
            Acompanhe o estado da encomenda e as etapas registadas para cada
            trabalho.
          </p>
        </div>
        {!aCriar && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={aPreparar}
            aria-busy={aPreparar}
            onClick={() => void abrir()}
          >
            <span>{aPreparar ? "A carregar opções…" : "Criar trabalho"}</span>
          </button>
        )}
      </div>
      {featureError && <p role="alert">{featureError}</p>}
      {features?.workflow && <EligibilityPanel />}
      {aviso && (
        <div className="inline-feedback" role="status">
          <span>
            Trabalho {aviso.nome} criado. ID {aviso.id}.
          </span>
          <button
            type="button"
            className="text-btn"
            onClick={() => openOrder(aviso.pedidoId)}
          >
            Abrir pedido
          </button>
        </div>
      )}
      {erro && (
        <div className="form-error-banner" role="alert">
          <span>{erro}</span>
        </div>
      )}
      {erroPedidos && (
        <div className="form-error-banner" role="alert">
          <span>{erroPedidos}</span>
        </div>
      )}
      {aCriar && (
        <form
          className="panel form-panel"
          onSubmit={(event) => {
            event.preventDefault()
            void criar()
          }}
        >
          <div className="form-grid">
            <label>
              <span>
                Tipo de trabalho <em>Obrigatório</em>
              </span>
              <select
                value={idTipo}
                onChange={(e) => setIdTipo(e.target.value)}
              >
                <option value="">Escolher…</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Pesquisar encomenda</span>
              <input
                type="search"
                value={pesquisaPedido}
                placeholder="Paciente, clínica, médico ou ID"
                onChange={(e) => {
                  setPesquisaPedido(e.target.value)
                  setPedido("")
                }}
              />
            </label>
            <label>
              <span>
                Encomenda <em>Obrigatório</em>
              </span>
              <select
                value={pedido}
                onChange={(e) => setPedido(e.target.value)}
              >
                <option value="">Escolher…</option>
                {pedidosFiltrados.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.patient.name} · {p.clinicName || "Sem clínica"} ·{" "}
                    {p.doctor.name} · {p.id}
                  </option>
                ))}
              </select>
            </label>
            {!pedidos.length && (
              <p>Não há encomendas disponíveis para adicionar trabalhos.</p>
            )}
            {pedidos.length > 0 && !pedidosFiltrados.length && (
              <p role="status">Nenhuma encomenda corresponde à pesquisa.</p>
            )}
          </div>
          {tipoSelecionado && (
            <WorkStagePreview stages={tipoSelecionado.stages} />
          )}
          {tipos.length === 0 && (
            <p>
              Não há tipos de trabalho ativos. Crie um primeiro em "Tipos de
              trabalho".
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={aGuardar}
              onClick={() => {
                setACriar(false)
                setIdTipo("")
                setPedido("")
                setPesquisaPedido("")
              }}
            >
              <span>Cancelar</span>
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!idTipo || !pedido || aGuardar}
            >
              <span>{aGuardar ? "A guardar…" : "Criar"}</span>
            </button>
          </div>
        </form>
      )}
      <div className="panel table-panel">
        <div className="filters">
          <label className="filter-search">
            <input
              value={pesquisa}
              type="search"
              aria-label="Pesquisar trabalhos"
              onChange={(e) => setPesquisa(e.target.value)}
              placeholder="Pesquisar trabalho, pedido, paciente, clínica ou médico…"
            />
          </label>
          <label className="filter-control">
            <span>Estado da encomenda</span>
            <select value={estado} onChange={(e) => filtrar(e.target.value)}>
              <option value="">Todos</option>
              {[
                "Novo",
                "Por aceitar",
                "Aceite",
                "Em processamento",
                "Concluído",
              ].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <button
            className="btn btn-secondary"
            disabled={aCarregar}
            onClick={() => refresh((value) => value + 1)}
          >
            Atualizar
          </button>
        </div>
        {temTrabalhos && (
          <div className="table-wrap os-records">
            <table>
              <thead>
                <tr>
                  <th>Tipo / Referência</th>
                  <th>Encomenda</th>
                  <th>Etapas</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <td data-label="Trabalho">
                      <b>{t.typeName}</b>
                      <Reference id={t.id} />
                    </td>
                    <td data-label="Encomenda">
                      <button
                        className="text-btn"
                        onClick={() => openOrder(t.orderId)}
                        title={t.orderId}
                      >
                        Pedido {t.orderId.slice(0, 8).toUpperCase()} ·{" "}
                        {t.position}
                      </button>
                      <p>
                        {pedidosPorId.has(t.orderId)
                          ? `${pedidosPorId.get(t.orderId)?.patient.name} · ${pedidosPorId.get(t.orderId)?.clinicName || "Sem clínica associada"}`
                          : "Dados do pedido indisponíveis"}
                      </p>
                      <p>
                        {pedidosPorId.get(t.orderId)?.status ??
                          "Estado indisponível"}
                      </p>
                    </td>
                    <td>
                      <StageList
                        work={t}
                        monitor={
                          !!features?.workflow &&
                          ["Aceite", "Em processamento", "Concluído"].includes(
                            pedidosPorId.get(t.orderId)?.status ?? "",
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {temTrabalhos && <Pagination {...pagination} label="Trabalhos" />}
        {aCarregar && <p role="status">A carregar…</p>}
        {!aCarregar && temTrabalhos && !erro && !visiveis.length && (
          <p>Sem trabalhos para mostrar.</p>
        )}
      </div>
    </div>
  )
}
