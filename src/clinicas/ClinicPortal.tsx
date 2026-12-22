import LaboratoryLogo from "../LaboratoryLogo";
import PatientRegistry from "../Operations";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionUser } from "../auth";
import type { ApiOrder, ApiOrderSummary } from "../ordersApi";
import {
  AdminApiError,
  type ClinicRecord,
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

export default function ClinicPortal({
  session,
  onLogout,
}: {
  session: SessionUser;
  onLogout: () => void;
}) {
  const clinicId = session.clinicId;
  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [reports, setReports] = useState<ClinicReportsPayload | null>(null);
  const detailRequest = useRef(0);
  const [orders, setOrders] = useState<ApiOrderSummary[] | null>(null);
  const [orderQuery, setOrderQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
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
    detailRequest.current++;
    setSelectedOrderId("");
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
      setClinic(clinicData);
      setOrders(clinicOrders);
      setReports(reportsResult.data);
      setReportsError(reportsResult.error);
    } catch (cause) {
      setError(
        cause instanceof AdminApiError
          ? cause.message
          : "Não foi possível carregar os dados da clínica.",
      );
      setClinic(null);
      setReports(null);
      setOrders(null);
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openOrder = async (orderId: string) => {
    const request = ++detailRequest.current;
    setSelectedOrderId(orderId);
    setSelectedOrder(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const detail = await getOrder(orderId);
      if (request === detailRequest.current) setSelectedOrder(detail);
    } catch (cause) {
      if (request !== detailRequest.current) return;
      setDetailError(
        cause instanceof AdminApiError
          ? cause.message
          : "Não foi possível carregar o detalhe da encomenda.",
      );
    } finally {
      if (request === detailRequest.current) setDetailLoading(false);
    }
  };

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

  const summary = reports?.summary[0];
  const normalizedOrderQuery = orderQuery.trim().toLowerCase();
  const filteredOrders = (orders ?? []).filter((order) => {
    if (!normalizedOrderQuery) return true;
    return [
      order.id,
      order.doctor.name,
      order.patient.name,
      String(order.workCount),
    ].join(" ").toLowerCase().includes(normalizedOrderQuery);
  });

  return (
    <main className="page admin-users-page clinic-portal">
      <LaboratoryLogo />
      <div className="page-title">
        <div>
          <p className="eyebrow">PORTAL DA CLÍNICA · {session.displayName}</p>
          <h1>{clinic?.name || (loading ? "A carregar clínica…" : "Portal da Clínica")}</h1>
          <p>
            {session.email} · Consulta da entidade clínica e encomendas associadas.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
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
          <small>Médicos / Pacientes</small>
          <strong>
            {summary ? `${summary.distinctDoctors} / ${summary.distinctPatients}` : "—"}
          </strong>
        </div>
      </div>

      <section className="panel admin-users-panel" style={{ marginBottom: "18px" }}>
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
          <div className="admin-users-table" role="table">
            <div className="admin-user-row heading" role="row">
              <span>NIF</span>
              <span>Email</span>
              <span>Telefone</span>
              <span>Morada</span>
              <span>Última encomenda</span>
              <span>Registo</span>
            </div>
            <div className="admin-user-row" role="row">
              <span>{clinic.nif || "—"}</span>
              <span>{clinic.email || "—"}</span>
              <span>{clinic.phone || "—"}</span>
              <span>{clinic.address || "—"}</span>
              <span>{formatDatePt(summary?.lastOrderAt ?? null)}</span>
              <span>{formatDatePt(clinic.createdAt)}</span>
            </div>
          </div>
        ) : <p className="admin-state" role="status">A ficha da clínica está indisponível.</p>}
      </section>

      {!loading && !error && <PatientRegistry clinic={clinicId} openOrder={openOrder} />}
      <section className="panel admin-users-panel">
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
          <div className="admin-users-table" role="table">
            <div className="admin-user-row heading" role="row">
              <span>Referência</span>
              <span>Médico</span>
              <span>Paciente</span>
              <span>Trabalhos</span>
              <span>Criada em</span>
              <span>Estado</span>
            </div>
            {filteredOrders.map((order) => (
              <button
                className="admin-user-row clinic-order-row"
                type="button"
                role="row"
                key={order.id}
                onClick={() => void openOrder(order.id)}
                aria-label={`Consultar encomenda ${order.id}`}
              >
                <span>
                  <b>{order.id}</b>
                </span>
                <span>{order.doctor.name}</span>
                <span>{order.patient.name}</span>
                <span>{order.workCount}</span>
                <span>{formatDatePt(order.createdAt)}</span>
                <span>{order.status}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedOrderId && (
        <div
          className="admin-drawer-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrderId("");
              setSelectedOrder(null);
              setDetailError("");
            }
          }}
        >
          <aside className="admin-user-drawer" aria-label="Detalhe da encomenda">
            <div className="admin-form-heading">
              <div>
                <p className="eyebrow">ENCOMENDA DA CLÍNICA</p>
                <h2>{selectedOrderId}</h2>
              </div>
              <button
                type="button"
                className="admin-close"
                onClick={() => {
                  setSelectedOrderId("");
                  setSelectedOrder(null);
                  setDetailError("");
                }}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="admin-state">A carregar detalhe…</div>
            ) : detailError ? (
              <div className="admin-feedback error" role="alert">{detailError}</div>
            ) : selectedOrder ? (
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
                  <small>Criada em</small>
                  <b>{formatDatePt(selectedOrder.createdAt)}</b>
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
          </aside>
        </div>
      )}
    </main>
  );
}