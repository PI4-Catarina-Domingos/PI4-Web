import { useCallback, useEffect, useState } from "react";
import type { SessionUser } from "../auth";
import type { ApiOrderSummary } from "../ordersApi";
import {
  AdminApiError,
  type ClinicRecord,
  type ClinicReportsPayload,
  getClinic,
  getClinicReports,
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
  const [orders, setOrders] = useState<ApiOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!clinicId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [clinicData, reportsData, clinicOrders] = await Promise.all([
        getClinic(clinicId),
        getClinicReports({ clinicId }).catch(() => null),
        listClinicOrders(clinicId).catch(() => []),
      ]);
      setClinic(clinicData);
      setReports(reportsData);
      setOrders(clinicOrders);
    } catch (cause) {
      setError(
        cause instanceof AdminApiError
          ? cause.message
          : "Não foi possível carregar os dados da clínica.",
      );
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!clinicId) {
    return (
      <div className="login-page">
        <div className="login-card">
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

  return (
    <div className="page admin-users-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">PORTAL DA CLÍNICA · {session.displayName}</p>
          <h1>{clinic?.name || "A carregar clínica…"}</h1>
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

      <div className="admin-user-kpis">
        <div>
          <small>Encomendas</small>
          <strong>{summary ? summary.totalOrders : orders.length}</strong>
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
        ) : null}
      </section>

      <section className="panel admin-users-panel">
        <div className="page-title" style={{ marginBottom: "12px" }}>
          <div>
            <p className="eyebrow">ACOMPANHAMENTO</p>
            <h2>Encomendas da clínica</h2>
          </div>
        </div>

        {loading ? (
          <div className="admin-state">A carregar encomendas…</div>
        ) : orders.length === 0 ? (
          <div className="admin-state">
            <b>Sem encomendas associadas.</b>
            <span>Ainda não existem encomendas registadas para esta clínica.</span>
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
            {orders.map((order) => (
              <div className="admin-user-row" role="row" key={order.id}>
                <span>
                  <b>{order.id}</b>
                </span>
                <span>{order.doctor.name}</span>
                <span>{order.patient.name}</span>
                <span>{order.workCount}</span>
                <span>{formatDatePt(order.createdAt)}</span>
                <span>Registada</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}