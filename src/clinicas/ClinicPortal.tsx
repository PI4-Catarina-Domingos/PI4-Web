import Account from "../Account";
import { Reference } from "../Clinical";
import LaboratoryLogo from "../LaboratoryLogo";
import PatientRegistry, { WorkOdontogramPanel, useFeatures, useOdontogramFeatures } from "../Operations";
import Pagination, { usePagination } from "../Pagination";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionUser } from "../auth";
import type { ApiOrder, ApiOrderSummary } from "../ordersApi";
import {
  AdminApiError,
  type ClinicRecord,
  type ClinicDoctor,
  listClinicDoctors,
  type ClinicReportsPayload,
  getClinic,
  getClinicReports,
  getOrder,
  listClinicOrders,
} from "./clinicsApi";

const formatDatePt = (iso: string | null) => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-PT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

function DoctorDirectory() {
  const [doctors, setDoctors] = useState<ClinicDoctor[]>();
  const [query, search] = useState("");
  const [error, fail] = useState("");
  useEffect(() => {
    let current = true;
    listClinicDoctors().then(rows => { if (current) setDoctors(rows); }).catch(() => {
      if (current) fail("Não foi possível carregar os médicos da clínica.");
    });
    return () => { current = false; };
  }, []);
  const filtered = (doctors ?? []).filter(doctor =>
    [doctor.name, doctor.specialty].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const { items, pagination } = usePagination(filtered, query, 8);
  return <section className="panel form-panel clinic-directory" id="doctors">
    <h2>Médicos da clínica</h2>
    <label>Pesquisar por nome ou especialidade
      <input type="search" value={query} onChange={event => search(event.target.value)} />
    </label>
    {error ? <p role="alert">{error}</p> : !doctors ? <p role="status">A carregar médicos…</p> :
      items.length === 0 ? <p role="status">{doctors.length ? "Sem resultados." : "Sem médicos ativos associados."}</p> :
      <ul>{items.map(row => <li key={row.id}><b>{row.name}</b> {row.specialty && " · " + row.specialty}</li>)}</ul>}
    <Pagination {...pagination} label="Páginas de médicos" />
  </section>;
}

export default function ClinicPortal({
  session,
  onPasswordChanged,
  onLogout,
  logoutError,
  openOrder,
  closeOrder,
  orderId: selectedOrderId,
}: {
  session: SessionUser;
  onPasswordChanged?: () => void;
  onLogout: () => void;
  logoutError: string;
  openOrder: (id: string) => void;
  closeOrder: () => void;
  orderId: string;
}) {
  const [account, showAccount] = useState(false);
  const clinicId = session.clinicId;
  const { features } = useFeatures();
  const odontoFeatures = useOdontogramFeatures(Boolean(features?.patientRecords));
  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [reports, setReports] = useState<ClinicReportsPayload | null>(null);
  const portalRequest = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [orders, setOrders] = useState<ApiOrderSummary[] | null>(null);
  const [orderQuery, setOrderQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportsError, setReportsError] = useState("");

  const load = useCallback(async () => {
    if (!clinicId) {
      setLoading(false);
      return;
    }
    const revision = ++portalRequest.current;
    setSelectedOrder(null);
    setLoading(true);
    setError("");
    setReportsError("");
    try {
      const reportsRequest = getClinicReports({ clinicId })
        .then((data) => ({ data, error: "" }))
        .catch((cause: unknown) => ({
          data: null,
          error: cause instanceof AdminApiError
            ? cause.message
            : "Não foi possível carregar o resumo da clínica.",
        }));
      const [clinicData, clinicOrders, reportsResult] = await Promise.all([
        getClinic(clinicId),
        listClinicOrders(clinicId),
        reportsRequest,
      ]);
      if (portalRequest.current !== revision) return;
      if (clinicData.id !== clinicId || clinicOrders.some(order => order.clinicId !== clinicId)) {
        throw new Error("Clínica não disponível.");
      }
      setClinic(clinicData);
      setOrders(clinicOrders);
      setReports(reportsResult.data);
      setReportsError(reportsResult.error);
    } catch (cause) {
      if (portalRequest.current !== revision) return;
      setError(
        cause instanceof AdminApiError
          ? cause.message
          : "Não foi possível carregar os dados da clínica.",
      );
      setClinic(null);
      setReports(null);
      setOrders(null);
    } finally {
      if (revision === portalRequest.current) setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    void load();
    return () => { portalRequest.current++; };
  }, [load]);

  const canOpen = !loading && !!selectedOrderId && !!orders?.some(order => order.id === selectedOrderId);
  useEffect(() => {
    setSelectedOrder(null);
    setDetailError("");
    if (!canOpen) return;
    let current = true;
    setDetailLoading(true);
    void getOrder(selectedOrderId)
      .then(detail => {
        if (detail.clinicId !== clinicId || detail.id !== selectedOrderId) throw new Error();
        if (current) setSelectedOrder(detail);
      })
      .catch(() => { if (current) setDetailError("Não foi possível carregar o detalhe da encomenda."); })
      .finally(() => { if (current) setDetailLoading(false); });
    return () => { current = false; };
  }, [selectedOrderId, canOpen, clinicId]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (node.showModal) node.showModal();
    else node.setAttribute("open", "");
    return () => node.close?.();
  }, [canOpen]);

  const normalizedOrderQuery = orderQuery.trim().toLowerCase();
  const filteredOrders = (orders ?? []).filter(order =>
    (!status || order.status === status) &&
    [order.id, order.doctor.name, order.patient.name, String(order.workCount)]
      .join(" ").toLowerCase().includes(normalizedOrderQuery)
  ).sort((a, b) => sort === "patient" ? a.patient.name.localeCompare(b.patient.name, "pt-PT") :
    sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  const { items, pagination } = usePagination(filteredOrders, JSON.stringify([orderQuery, status, sort]));

  if (!clinicId) {
    return (
      <div className="login-page">
        <div className="login-card">
          <LaboratoryLogo />
          <p className="eyebrow">PORTAL / PERFIL CLÍNICA</p>
          <h1>{session.displayName}</h1>
          <p>{session.email}</p>
          <p className="login-help">
            Esta conta não tem nenhuma clínica associada. Contacte o administrador do laboratório.
          </p>
          <button type="button" onClick={onLogout}>
            Terminar sessão
          </button>
        </div>
      </div>
    );
  }

  if (account && onPasswordChanged) return (
    <main className="clinic-account">
      <button className="btn btn-secondary" onClick={() => showAccount(false)}>← Voltar ao portal</button>
      {logoutError && <p role="alert">{logoutError}</p>}
      <Account user={session} logout={onLogout} changed={onPasswordChanged} />
    </main>
  );

  const summary = reports?.summary.find(row => row.clinicId === clinicId);
  const statuses = [...new Set(orders?.map(order => order.status))];

  return (
    <main className="page admin-users-page clinic-portal">
      <header className="portal-head">
        <LaboratoryLogo />
        <span>Portal da clínica</span>
        {onPasswordChanged && <button className="btn btn-secondary" onClick={() => showAccount(true)}>A minha conta</button>}
      </header>
      <div className="page-title">
        <div>
          <p className="eyebrow">ÁREA RESERVADA · {session.displayName}</p>
          <h1>{clinic?.name || (loading ? "A carregar clínica…" : "Portal da Clínica")}</h1>
          <p>
            Dados da clínica e acompanhamento de encomendas.
          </p>
        </div>
        <div className="private-actions">
          <button
            type="button"
            className="admin-button secondary"
            onClick={() => void load()}
            disabled={loading}
          >
            Atualizar
          </button>
          <button type="button" className="admin-button secondary" onClick={onLogout}>
            Terminar sessão
          </button>
        </div>
      </div>

      {logoutError && <p className="admin-feedback error" role="alert">{logoutError}</p>}
      <nav className="private-actions" aria-label="Secções do portal">
        <a href="#profile">Dados da clínica</a>
        <a href="#doctors">Médicos</a>
        <a href="#orders">Encomendas e trabalhos</a>
      </nav>
      {error && (
        <div className="admin-feedback error" role="alert">
          {error}
        </div>
      )}
      {reportsError && (
        <div className="admin-feedback error" role="alert">
          {reportsError}
        </div>
      )}

      <div className="admin-user-kpis">
        <div>
          <small>Encomendas</small>
          <strong>{summary?.totalOrders ?? orders?.length ?? "—"}</strong>
        </div>
        <div>
          <small>Trabalhos</small>
          <strong>{summary ? summary.totalWorks : "—"}</strong>
        </div>
        <div>
          <small>Médicos ativos / Nomes de pacientes</small>
          <strong>
            {summary ? `${summary.distinctDoctors} / ${summary.distinctPatients}` : "—"}
          </strong>
        </div>
      </div>

      <section id="profile" className="panel admin-users-panel">
        <div className="page-title" style={{ marginBottom: "12px" }}>
          <div>
            <p className="eyebrow">FICHA DA ENTIDADE</p>
            <h2>Dados da clínica</h2>
          </div>
          {clinic && (
            <span className={`admin-status ${clinic.active ? "active" : "inactive"}`}>
              {clinic.active ? "Ativa" : "Inativa"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="admin-state">A carregar dados da clínica…</div>
        ) : clinic ? (
          <dl className="clinic-profile">
            <div><dt>NIF</dt><dd>{clinic.nif || "—"}</dd></div>
            <div><dt>Email</dt><dd>{clinic.email || "—"}</dd></div>
            <div><dt>Telefone</dt><dd>{clinic.phone || "—"}</dd></div>
            <div><dt>Morada</dt><dd>{clinic.address || "—"}</dd></div>
            <div><dt>Última encomenda</dt><dd>{formatDatePt(summary?.lastOrderAt ?? null)}</dd></div>
            <div><dt>Registo</dt><dd>{formatDatePt(clinic.createdAt)}</dd></div>
          </dl>
        ) : <p className="admin-state" role="status">A ficha da clínica está indisponível.</p>}
      </section>

      {!loading && !error && <>
        <DoctorDirectory />
        <PatientRegistry clinic={clinicId} openOrder={openOrder} />
      </>}
      <section id="orders" className="panel admin-users-panel">
        <div className="page-title" style={{ marginBottom: "12px" }}>
          <div>
            <p className="eyebrow">ACOMPANHAMENTO</p>
            <h2>Encomendas da clínica</h2>
          </div>
        </div>

        {!loading && orders && orders.length > 0 && (
          <div className="admin-user-filters clinic-order-filters">
            <label>
              <span>Pesquisar encomendas</span>
              <input
                value={orderQuery}
                onChange={(event) => setOrderQuery(event.target.value)}
                placeholder="Referência, médico ou paciente"
              />
            </label>
            <label>
              <span>Estado</span>
              <select value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">Todos</option>
                {[...new Set([...statuses, ...(status ? [status] : [])])].map(state => <option key={state}>{state}</option>)}
              </select>
            </label>
            <label>
              <span>Ordenar</span>
              <select value={sort} onChange={event => setSort(event.target.value)}>
                <option value="newest">Mais recentes</option><option value="oldest">Mais antigas</option>
                <option value="patient">Paciente A–Z</option>
              </select>
            </label>
          </div>
        )}

        {loading ? (
          <div className="admin-state">A carregar encomendas…</div>
        ) : orders === null ? (
          <p className="admin-state" role="status">A consulta de encomendas está indisponível.</p>
        ) : orders.length === 0 ? (
          <div className="admin-state">
            <b>Sem encomendas associadas.</b>
            <span>Ainda não existem encomendas registadas para esta clínica.</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="admin-state">
            <b>Sem resultados.</b>
            <span>Nenhuma encomenda corresponde à pesquisa atual.</span>
          </div>
        ) : (
          <div className="admin-users-table" role="group" aria-label="Encomendas">
            <div className="admin-user-row heading" aria-hidden="true">
              <span>Referência</span>
              <span>Médico</span>
              <span>Paciente</span>
              <span>Trabalhos</span>
              <span>Criada em</span>
              <span>Estado</span>
            </div>
            {items.map((order) => (
              <button
                className="admin-user-row clinic-order-row"
                type="button"
                key={order.id}
                onClick={() => void openOrder(order.id)}
                aria-label={`Consultar encomenda ${order.id}, ${order.doctor.name}, ${order.patient.name}, ${order.workCount} trabalhos, ${formatDatePt(order.createdAt)}, ${order.status}`}
              >
                <span data-label="Referência">
                  <b className="os-code" title={order.id}>{order.id.slice(0,8).toUpperCase()}</b>
                </span>
                <span data-label="Médico">{order.doctor.name}</span>
                <span data-label="Paciente">{order.patient.name}</span>
                <span data-label="Trabalhos">{order.workCount}</span>
                <span data-label="Criada em">{formatDatePt(order.createdAt)}</span>
                <span data-label="Estado">{order.status}</span>
              </button>
            ))}
          </div>
        )}
        {!loading && orders && <Pagination {...pagination} label="Páginas das encomendas da clínica" />}
      </section>

      {!loading && orders && selectedOrderId && !canOpen && (
        <p role="alert">Encomenda indisponível. <button className="text-btn" onClick={closeOrder}>Fechar</button></p>
      )}
      {canOpen && (
        <dialog ref={dialog} className="clinic-order-dialog" aria-label="Detalhe da encomenda"
          onCancel={event => { event.preventDefault(); closeOrder(); }}
          onMouseDown={event => { if (event.target === event.currentTarget) closeOrder(); }}>
          <div className="admin-user-drawer">
            <div className="admin-form-heading">
              <div>
                <p className="eyebrow">ENCOMENDA DA CLÍNICA</p>
                <h2>Pedido {selectedOrderId.slice(0,8).toUpperCase()}</h2>
                <Reference id={selectedOrderId} />
              </div>
              <button
                type="button"
                className="admin-close"
                onClick={closeOrder}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="admin-state">A carregar detalhe…</div>
            ) : detailError ? (
              <div className="admin-feedback error" role="alert">{detailError}</div>
            ) : selectedOrder && selectedOrder.id === selectedOrderId ? (
              <div className="clinic-order-detail">
                <section>
                  <small>Médico responsável</small>
                  <b>{selectedOrder.doctor.name}</b>
                </section>
                <section>
                  <small>Paciente</small>
                  <b>{selectedOrder.patient.name}</b>
                </section>
                <section>
                  <h3>Acompanhamento</h3>
                  <ol className="clinic-timeline" aria-label="Progresso da encomenda">
                    <li>Registo · <time dateTime={selectedOrder.createdAt}>{formatDatePt(selectedOrder.createdAt)}</time></li>
                    <li aria-current="step">Estado atual · <b>{selectedOrder.status}</b></li>
                  </ol>
                </section>

                <h3>Trabalhos associados</h3>
                {selectedOrder.works.length === 0 ? (
                  <p className="clinic-order-empty">Esta encomenda ainda não tem trabalhos associados.</p>
                ) : (
                  <div className="clinic-work-list">
                    {selectedOrder.works.map((work, index) => (
                      <article key={work.id}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <div>
                          <b>{work.typeName}</b>
                          {odontoFeatures.odontogram && (
                            <WorkOdontogramPanel
                              workId={work.id}
                              editable={odontoFeatures.odontogramWritesEnabled === true && ["Novo", "Por aceitar"].includes(selectedOrder.status)}
                            />
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                <section className="admin-unavailable-note">
                  <b>Informação reservada</b>
                  <p>
                    Apenas são apresentados dados autorizados à clínica. Notas internas,
                    responsáveis e histórico técnico não são disponibilizados.
                  </p>
                </section>
              </div>
            ) : null}
          </div>
        </dialog>
      )}
    </main>
  );
}